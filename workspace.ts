import {generate,initial,profiles,steps,type Options} from './generator.ts'
import {normalize,ratio,pass,clamp,display,lch,mod} from './color.ts'
import {recommend,inks} from './buttons.ts'

export const dimensions=['bend','chroma','hue'] as const
type Parameter=typeof dimensions[number]
type Side='light'|'dark'
type Controls=Pick<Options,Parameter>
const defaults=():Controls=>({bend:0,chroma:1,hue:0})
export function palette(id:string,name:string,base:string,profile:Options['profile']='Balanced'){
  return {...structuredClone(initial),id,name,base:normalize(base),profile,baseLocked:true,
    light:defaults(),dark:defaults(),
    synced:{bend:true,chroma:true,hue:true},
    last:{bend:'light',chroma:'light',hue:'light'} as Record<Parameter,Side>,
    roles:[{},{}] as Record<number,number>[]}
}
export type Scale=ReturnType<typeof palette>
export function changeControl(p:Scale,key:Parameter,side:Side,value:number){
  p[side][key]=value
  p.last[key]=side
  if(p.synced[key])p[side==='light'?'dark':'light'][key]=value
}
export function toggleSync(p:Scale,key:Parameter){
  p.synced[key]=!p.synced[key]
  if(p.synced[key])p.dark[key]=p.light[key]=p[p.last[key]][key]
}
export function setPreset(p:Scale,profile:Options['profile']){
  if(!Object.hasOwn(profiles,profile))throw Error('Неизвестный профиль')
  p.profile=profile
  p.dark=defaults()
  p.light=defaults()
}
// In free mode the original scale is a reference, never the previous render.
// Manual pins bound each lightness segment. The base is a sample on the curve.
function freeCurve(p:Scale,reference:ReturnType<typeof generate>){
  const {colors,anchor}=reference
  const mid=colors.findIndex(c=>c.step===anchor)
  const center=defaults()
  for(const key of dimensions)center[key]=(p.light[key]+p.dark[key])/2
  const targets=colors.map((c,i)=>{
    if(c.role==='pin')return c.target
    const control=i<mid?p.light:i>mid?p.dark:center
    const {l,c:chroma,h}=c.target
    // Let pure white darken and pure black lighten, within the sRGB limits.
    const high=colors.slice(0,i).reverse().find(x=>x.role==='pin')?.target.l??(control.bend>0?1.05:1)
    const floor=colors.slice(i+1).find(x=>x.role==='pin')?.target.l??-.05
    // Reserve near-black values that would otherwise round to the same 8-bit HEX.
    const low=control.bend>0?Math.max(.055,floor):floor
    const bend=high>low&&l>low&&l<high?(high-l)*(l-low)/(high-low):0
    return {l:l-control.bend*bend,c:chroma*control.chroma,h:mod(h+control.hue)}
  })
  // Keep the idle half intact and reserve a fraction of each original gap
  // if opposing bends would push the two sides through the shared point.
  if(p.light.bend!==p.dark.bend){
    const origin=colors[mid].target.l
    const base=targets[mid]
    if(!p.light.bend&&mid>0)base.l=Math.min(base.l,.2*origin+.8*targets[mid-1].l)
    if(!p.dark.bend&&mid+1<targets.length)base.l=Math.max(base.l,.2*origin+.8*targets[mid+1].l)
    for(let i=0;i<colors.length;i++){
      if(i===mid||colors[i].role==='pin')continue
      const limit=base.l+.15*(colors[i].target.l-origin)
      targets[i].l=clamp(i<mid?Math.max(targets[i].l,limit):Math.min(targets[i].l,limit))
    }
  }
  return colors.map((c,i)=>{
    if(c.role==='pin')return c
    const target=targets[i],{hex,mapped}=display(target)
    return {...c,target,actual:lch(hex),hex,mapped}
  })
}
export function workspaceScale(p:Scale){
  const preferred=[...new Set(p.roles.flatMap(r=>Object.values(r)))]
  const left=generate({...p,...(p.baseLocked?p.light:defaults())},preferred)
  let colors
  if(p.baseLocked){
    const right=generate({...p,...p.dark},preferred)
    colors=left.colors.map((c,i)=>c.step<=left.anchor?c:right.colors[i])
  }else colors=freeCurve(p,left)
  const duplicates=colors.length-new Set(colors.map(c=>c.hex)).size
  const warnings:string[]=[]
  if(duplicates)warnings.push('Повторы HEX · '+duplicates+'. Измените позицию или число опор.')
  if(colors.some((c,i)=>i&&colors[i-1].actual.l+1e-7<c.actual.l))warnings.push('Нарушен порядок светлоты. Проверьте опоры.')
  return {colors,anchor:left.anchor,unresolved:left.unresolved,warnings}
}
export function buttonRoles(p:Scale,dark:boolean,scale=workspaceScale(p)){
  const {base,best}=recommend(scale.colors,dark)
  const list=base.list.map((c,i)=>scale.colors.find(x=>x.step===p.roles[+dark][i])??c)
  const ink=inks[+dark],ratios=list.map(c=>ratio(ink,c.hex))
  return {list,ink,ratios,best,ok:ratios.every(pass)}
}
export function demo(){
  const primary=palette('p','Primary','#3B82F6')
  const neutral=palette('n','Neutral','#71717A','Neutral')
  const variant=palette('v','Primary · вариант',primary.base,'Vibrant')
  return {name:'Цветовая система',palettes:[primary,neutral,variant]}
}
export function validateWorkspace(project:ReturnType<typeof demo>){
  if(!project || typeof project.name!=='string'|| !project.name.trim()||!Array.isArray(project.palettes)|| !project.palettes.length||project.palettes.length>100)throw Error('Проект должен содержать от 1 до 100 палитр')
  const ids=new Set()
  for(const p of project.palettes){
    if(typeof p.name!=='string'||!p.name.trim()||typeof p.id!=='string'||!/^[a-zA-Z0-9-]+$/.test(p.id)||ids.has(p.id))throw Error('Проверьте название и идентификатор палитры')
    ids.add(p.id)
    p.base=normalize(p.base)
    if(p.baseLocked===undefined)p.baseLocked=true
    if(typeof p.baseLocked!=='boolean')throw Error('Проверьте закрепление базового цвета')
    if(typeof p.profile!=='string'||!Object.hasOwn(profiles,p.profile)||!['number','index'].includes(p.spacing)||!p.pins||typeof p.pins!=='object'||Array.isArray(p.pins))throw Error('Проверьте профиль и опоры')
    for(const s of Object.keys(p.pins)){
      if(String(+s)!==s||!steps.includes(+s))throw Error('Проверьте ступени')
      p.pins[+s]=normalize(p.pins[+s])
    }
    for(const key of dimensions){
      if(typeof p.synced[key]!=='boolean'||!['light','dark'].includes(p.last[key]))throw Error('Проверьте синхронизацию')
      if(p.synced[key]&&p.light[key]!==p.dark[key])throw Error('Значения связанных сторон должны совпадать')
      for(const ctrl of [p.light,p.dark]){
        const v=ctrl[key]
        if(!Number.isFinite(v)||(key==='bend'?Math.abs(v)>.8:key==='chroma'?v<0||v>1.6:Math.abs(v)>35))throw Error('Неверные параметры шкалы')
      }
    }
    if(!Array.isArray(p.roles)||p.roles.length!==2||p.roles.some(r=>!r||typeof r!=='object'||Object.keys(r).some(k=>!['0','1','2'].includes(k)||!steps.includes(r[+k]))))throw Error('Проверьте назначения')
    if(workspaceScale(p).unresolved.length)throw Error('Не хватает места для назначенных ступеней. Измените назначения в разделе «Токены».')
  }
}
