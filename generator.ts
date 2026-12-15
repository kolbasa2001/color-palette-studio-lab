import {clamp,normalize,lch,display,delta,mod,type LCH} from './color.ts'
export const version='0.1.0-lab.1'
export const steps=[50,100,150,200,300,400,500,600,700,800,900,950]
export const samples=['#FFFFFF','#000000','#808080','#FFFF00','#0000FF','#00FF00','#FF0000','#F8FAFC','#020617','#6366F1']
export const profiles={
  Balanced:[.982,.16,.15,.68,.06,.32,1.35,-4,8],
  'Tailwind-like':[.975,.185,.09,.63,.08,.42,1.65,-6,12],
  'Material-like':[.99,.115,1/3,2/3,.035,.23,1.15,0,0],
  Vibrant:[.97,.17,.19,.70,.14,.56,2.1,-10,17],
  Neutral:[.986,.135,.21,.76,.024,.085,.38,0,0]
}
export type Options={base:string,profile:keyof typeof profiles,count:number,fixed:number|null,pins:Record<number,string>,spacing:'index'|'number',bend:number,chroma:number,hue:number}
export const initial:Options={base:'#3B82F6',profile:'Balanced',count:11,fixed:null,pins:{},spacing:'index',bend:0,chroma:1,hue:0}
export function sequence(count:number,required:number[],preferred:number[]=[]){
  const keep=new Set(required)
  if(!Number.isInteger(count)||count<8||count>12||required.some(s=>!steps.includes(s)))throw Error('Недопустимая ступень или длина')
  if(keep.size>count)throw Error('Для опор нужно минимум '+keep.size+' ступеней. Снимите закрепление или увеличьте шкалу.')
  for(const s of [...preferred,50,900,500,100,800,200,700,300,400,600,950,150])if(steps.includes(s)&&keep.size<count)keep.add(s)
  return [...keep].sort((a,b)=>a-b)
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export function generate(o:Options,roleSteps:number[]=[]){
  const [hi,lo,a,b,cl,cd,p,hl,hd]=profiles[o.profile]
  const used=Object.keys(o.pins).map(Number)
  if(o.fixed!==null && used.includes(o.fixed))throw Error('На этой ступени уже есть ручная опора.')
  if(o.count<used.length+1)throw Error('Для исходного цвета и опор нужно минимум '+(used.length+1)+' ступеней.')
  const ns=sequence(o.count,used.concat(o.fixed??[]),roleSteps),n=ns.length-1
  const base=normalize(o.base),src=lch(base)
  const X=ns.map((s,i)=>o.spacing==='index'?i/n:(s-ns[0])/(ns[n]-ns[0]))
  const q=(x:number)=>3*a*x*(1-x)**2+3*b*x*x*(1-x)+x**3
  const free=ns.filter(s=>!used.includes(s))
  const error=(s:number)=>Math.abs(lerp(hi,lo,q(X[ns.indexOf(s)]))-src.l)
  const anchor=o.fixed??free.reduce((s,k)=>error(k)<error(s)-1e-12?k:s)
  const locks={...o.pins,[anchor]:base}
  const keys=ns.map((s,i)=>locks[s]?i:-1).filter(i=>i>=0)
  const points=new Map<number,LCH>(keys.map(i=>[i,lch(locks[ns[i]])]))
  const first=keys[0],last=keys.at(-1)!
  // Virtual end points use the nearest real stop as their reference.
  function edge(i:number,j:number,left:boolean){
    if(i===j)return
    const ref=points.get(j)!
    points.set(i,{
      l:left?Math.max(hi,ref.l+.68*(1-ref.l)):Math.min(lo,ref.l*.55),
      c:ref.c*(left?cl:cd),
      h:mod(ref.h+(left?hl:hd)+(left?-1:1)*o.hue)
    })
  }
  edge(0,first,true);edge(n,last,false)
  const boundaries=[...points.keys()].sort((a,b)=>a-b)
  const colors=ns.map((step,i)=>{
    const exact=locks[step]
    let target=points.get(i)
    if(!target){
      const j=boundaries.findIndex(x=>x>i),u=boundaries[j-1],v=boundaries[j]
      const A=points.get(u)!,B=points.get(v)!
      const t=(X[i]-X[u])/(X[v]-X[u])
      const f=(q(X[i])-q(X[u]))/(q(X[v])-q(X[u]))
      const w=f+o.bend*f*(1-f)
      const g=u<first?1-(1-t)**p:v>last?t**p:t
      const ah=A.c?A.h:B.h,bh=B.c?B.h:A.h
      target={l:lerp(A.l,B.l,w),c:lerp(A.c,B.c,g),h:mod(ah+(mod(bh-ah+180)-180)*t)}
    }
    const requested={...target,c:exact?target.c:target.c*o.chroma}
    const {hex,mapped}=exact?{hex:normalize(exact),mapped:false}:display(requested)
    return {step,hex,mapped,target:requested,actual:lch(hex),role:step===anchor?'base':exact?'pin':'generated'}
  })
  const issues:string[]=[],seen=new Set<string>()
  if((src.l>.999999&&anchor!==ns[0])||(src.l<.000001&&anchor!==ns[n]))issues.push('Исходный цвет на границе светлоты. Попробуйте Auto или крайнюю ступень.')
  for(let i=0;i<colors.length;i++){
    const c=colors[i],prev=colors[i-1]
    if(prev&&prev.actual.l+1e-7<c.actual.l)issues.push('Нарушен порядок светлоты '+prev.step+' → '+c.step)
    seen.add(c.hex)
  }
  const duplicates=colors.length-seen.size
  if(duplicates)issues.push('Повторяющихся HEX сверх первого — '+duplicates+'. Измените позицию или число опор.')
  const gaps=colors.slice(1).map((c,i)=>delta(c.actual,colors[i].actual))
  const unresolved=roleSteps.filter(s=>!ns.includes(s))
  if(unresolved.length)issues.push('Требуют переназначения: '+unresolved.join(', '))
  return {colors,anchor,issues,duplicates,gaps,unresolved}
}
export type Color=ReturnType<typeof generate>['colors'][number]
