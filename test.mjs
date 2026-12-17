import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {display,normalize,lch,ratio,pass} from './color.ts'
import {generate,initial,profiles,samples,steps} from './generator.ts'
import {recommend,testGroup} from './buttons.ts'
import {demo,workspaceScale,validateWorkspace,changeControl,toggleSync,buttonRoles,setPreset} from './workspace.ts'
const G=(opts={})=>generate({...initial,...opts})
assert.equal(normalize('cde'),'#CCDDEE')
assert.throws(()=>normalize('#G00'))
assert.equal(pass(4.499),false)
assert.equal(pass(4.5),true)
assert.equal(ratio('#000','#FFF'),21)
assert(Math.abs(ratio('#3B82F6','#FFF')-3.67790115)<1e-7)
assert(Math.abs(lch('#f00').l-.62795536)<1e-7)
assert.equal(lch('#808080').c,0)
assert(display({l:.6,c:.45,h:90}).mapped)
for(let i=0;i<4096;i++){
 const h=normalize((i*2654435761%16777216).toString(16).padStart(6,'0'))
 assert.equal(display(lch(h)).hex,h)
}
const pins={150:'#BADCFF',400:'#8899FF',600:'#6060CC',950:'#020617'}
const full=generate({...initial,pins,count:12,fixed:500},[700])
const locked=generate({...initial,pins,count:8,fixed:500},[700])
assert.deepEqual(locked.colors.map(c=>c.step),[50,150,400,500,600,700,900,950])
assert.equal(locked.unresolved.length,0)
assert.equal(full.colors.length,12)
assert.deepEqual(generate({...initial,pins,count:8,fixed:500},[100,200,300,700]).unresolved,[700])
for(const profile in profiles)for(const step in pins){
 const r=G({profile,pins,count:12,fixed:500,hue:25,chroma:.7,bend:.4})
 assert.equal(r.colors.find(c=>c.step===Number(step)).hex,pins[step])
}
for(const x of [150,400,500,600,950])assert.equal(locked.colors.find(c=>c.step===x).hex,pins[x]??initial.base)
assert.throws(()=>G({fixed:150,pins}))
assert.throws(()=>G({count:8,pins:Object.fromEntries(steps.slice(0,8).map(s=>[s,'#000']))}))
assert(G({fixed:500,pins:{100:'#000000'}}).issues.length)
assert.equal(G({bend:.7,chroma:.6,hue:9}).anchor,G().anchor)
assert.equal(G({base:'#FFF'}).anchor,50)
assert.equal(G({base:'#000'}).anchor,950)
assert.equal(G({base:'#000',fixed:500}).duplicates,5)
for(const profile in profiles)for(const step of steps){
 const a=G({profile,count:8,fixed:step,base:'#fed123'})
 assert.equal(a.colors.find(c=>c.step===step).hex,'#FED123')
}
let metrics=[],manual=[]
const f=n=>Number(n.toFixed(5))
for(const spacing of ['index','number'])for(const base of samples)for(const profile in profiles)for(let count=8;count<=12;count++)for(const fixed of [null,500]){
 const o={base,spacing,profile,count,fixed}
 const result=G(o),{colors,anchor,duplicates,gaps}=result
 assert.deepEqual(result,G(o))
 assert.equal(colors.length,count)
 assert.equal(colors.find(c=>c.step===anchor).hex,base)
 assert.equal(new Set(colors.map(c=>c.step)).size,count)
 if(fixed)assert.equal(anchor,fixed)
 colors.forEach((c,i)=>{
   assert(!i||c.step>colors[i-1].step)
   assert(/^#[0-9A-F]{6}$/.test(c.hex))
   assert([...Object.values(c.target),...Object.values(c.actual)].every(Number.isFinite))
   if(['#808080','#000000','#FFFFFF'].includes(base))assert.equal(c.actual.c,0)
 })
 const avg=gaps.reduce((a,b)=>a+b)/gaps.length
 const cv=Math.sqrt(gaps.reduce((a,b)=>a+(b-avg)**2,0)/gaps.length)/avg
 metrics.push({spacing,base,profile,count,mode:fixed?'Fixed':'Auto',anchor,duplicates,inversion:colors.some((c,i)=>i&&colors[i-1].actual.l<c.actual.l-1e-7)?1:0,cv:f(cv),maxGap:f(Math.max(...gaps)),mapped:colors.filter(c=>c.mapped).length,loss:f(Math.max(...colors.map(c=>c.target.c-c.actual.c))),palette:colors.map(c=>c.hex).join(' ')})
 if(spacing==='index'&&profile==='Balanced'&&count===11&&!fixed){
   let row={base,anchor,hex:colors.map(c=>c.hex)}
   for(const dark of [false,true]){
    const {base:ref,best,changes}=recommend(colors,dark)
    if(best)assert(best.valid&&best.ratios.every(pass))
    row[dark?'dark':'light']={ref:ref.ratios.map(f),steps:best?.list.map(c=>c.step),after:best?.ratios.map(f),changes}
   }
   manual.push(row)
 }
}
assert.equal(metrics.length,1000)
const mean=(a,k)=>a.reduce((s,r)=>s+r[k],0)/a.length
const stats=Object.groupBy(metrics,r=>r.spacing+' '+r.mode)
for(let [n,a] of Object.entries(stats))console.log(n,JSON.stringify({N:a.length,dups:a.filter(r=>r.duplicates).length,inv:a.filter(r=>r.inversion).length,cv:f(mean(a,'cv')),max:f(mean(a,'maxGap')),mapped:f(mean(a,'mapped'))}))
for(const r of manual)console.log(r.base,r.anchor,r.light.steps,r.dark.steps,r.light.ref,r.dark.ref)
writeFileSync('runs.csv',[Object.keys(metrics[0]).join(','),...metrics.map(r=>Object.values(r).join(','))].join('\n')+'\n')
writeFileSync('groups.json',JSON.stringify(manual,null,2))
const summary={}
const compare=[]
for(const profile in profiles){
 const stats={initial:0,manual:0,suggest:0,edits:0,missing:0}
 for(const base of samples){
  const {colors}=G({profile,base})
  for(const dark of [false,true]){
   const {base:ref,best,changes}=recommend(colors,dark)
   const byHand=testGroup(colors,dark,dark?[400,300,200]:[600,700,800])
   const num=g=>g.ratios.filter(pass).length
   stats.initial+=num(ref);stats.manual+=num(byHand);stats.suggest+=num(best??ref)
   if(!best)stats.missing++
   else stats.edits+=changes
   compare.push([base,profile,dark?'Dark':'Light',num(ref),num(byHand),num(best??ref),best?.list.map(c=>c.step).join(' ')??'none',changes].join(','))
  }
 }
 summary[profile]=stats
}
console.table(summary)
writeFileSync('buttons.csv','base,profile,theme,initialAA,manualAA,suggestAA,proposal,edits\n'+compare.join('\n')+'\n')
const captured=G().colors.map(c=>c.hex)
assert.deepEqual(captured,['#F5F9FF','#DDEBFF','#BCD8FF','#95C0FF','#68A3FF','#3B82F6','#2C64CD','#2049A1','#153075','#0B1A4C','#040A27'])
assert.equal(recommend(G({fixed:950,base:'#FFF'}).colors,false).best,null)
assert.equal(recommend(G({fixed:50,base:'#000'}).colors,true).best,null)
// Deterministic stress set. Each of the 25 profile/count pairs runs 80 times.
const stress={repeats:0,inversions:0,noSolution:0,before:0,after:0}
for(let i=0;i<2000;i++){
 const base='#'+((i*2654435761+1234)%16777216).toString(16).padStart(6,'0')
 const r=G({base,profile:Object.keys(profiles)[i%5],count:8+Math.floor(i/5)%5})
 assert.equal(r.colors.find(c=>c.role==='base').hex,base.toUpperCase())
 if(r.duplicates)stress.repeats++
 if(r.colors.some((c,j)=>j&&c.actual.l>r.colors[j-1].actual.l+1e-7))stress.inversions++
 for(const dark of [true,false]){
   const {best,base:b}=recommend(r.colors,dark)
   stress.before+=b.ratios.filter(pass).length
   stress.after+=(best??b).ratios.filter(pass).length
   if(!best)stress.noSolution++
 }
}
console.log(stress)
assert.deepEqual(stress,{repeats:0,inversions:0,noSolution:0,before:10493,after:12000})
{
 const project=demo(),p=project.palettes[0]
 assert.deepEqual(workspaceScale(p).colors,generate(initial).colors)
 for(const c of workspaceScale(p).colors)if([300,700].includes(c.step))p.pins[c.step]=c.hex
 const original=workspaceScale(p).colors
 toggleSync(p,'bend')
 changeControl(p,'bend','dark',.5)
 const changed=workspaceScale(p).colors
 assert.deepEqual(changed.filter((c,i)=>c.hex!==original[i].hex).map(c=>c.step),[600,800,900])
 toggleSync(p,'bend')
 assert.equal(p.light.bend,.5)
 setPreset(p,'Neutral')
 assert.equal(p.dark.bend,0)
 assert.deepEqual(workspaceScale(p).colors.filter(c=>c.role==='pin').map(c=>c.hex),Object.values(p.pins))
 const lightBefore=buttonRoles(p,false)
 p.roles[1][1]=900
 assert.equal(buttonRoles(p,true).list[1].step,900)
 assert.deepEqual(buttonRoles(p,false),lightBefore)
 p.count=8
 validateWorkspace(project)
 assert.deepEqual(JSON.parse(JSON.stringify(project)),project)
 p.roles=[{0:50,1:100,2:150},{0:200,1:400,2:500}]
 p.fixed=800
 assert.throws(()=>validateWorkspace(project),/Не хватает места/)
}
{
 const project=demo(),p=project.palettes[0]
 const hexes=()=>workspaceScale(p).colors.map(c=>c.hex)
 const original=hexes()
 assert.equal(original.length,11)
 assert.equal(workspaceScale(p).colors[5].step,500)
 delete p.baseLocked
 validateWorkspace(project)
 assert.equal(p.baseLocked,true)
 assert.deepEqual(Object.values(p.synced),[true,true,true])
 for(const [key,value] of [['bend',.5],['chroma',.6],['hue',20]]){
   setPreset(p,'Balanced')
   p.baseLocked=false
   assert.deepEqual(hexes(),original)
   changeControl(p,key,'dark',value)
   assert.equal(p.light[key],value)
   const moved=hexes()
   assert.notEqual(moved[5],p.base)
   assert.equal(p.base,original[5])
   p.baseLocked=true
   assert.equal(hexes()[5],p.base)
   p.baseLocked=false
   assert.deepEqual(hexes(),moved)
 }
 p.pins={300:original[3],700:original[7]}
 p.fixed=500
 toggleSync(p,'chroma')
 const before=hexes()
 changeControl(p,'chroma','dark',.25)
 assert.deepEqual(hexes().slice(0,5),before.slice(0,5))
 assert.equal(hexes()[7],original[7])
 assert.notEqual(hexes()[5],original[5])
 assert.equal(workspaceScale(p).anchor,500)
 const restored=JSON.parse(JSON.stringify(project))
 validateWorkspace(restored)
 assert.deepEqual(workspaceScale(restored.palettes[0]),workspaceScale(p))
}
{
 const p=demo().palettes[0]
 p.baseLocked=false
 toggleSync(p,'bend')
 for(const base of [...samples,initial.base])for(const profile of Object.keys(profiles)){
   p.base=base
   setPreset(p,profile)
   for(const light of [-.8,-.4,0,.4,.8])for(const dark of [-.8,-.4,0,.4,.8]){
     changeControl(p,'bend','light',light)
     changeControl(p,'bend','dark',dark)
     assert.deepEqual(workspaceScale(p).warnings,[],JSON.stringify({base,profile,light,dark}))
   }
 }
}
console.log('PASS')
