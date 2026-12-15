import {ratio,pass,delta} from './color.ts'
import type {Color} from './generator.ts'
export const templates=[[500,600,700],[400,300,200]]
export const inks=['#FFFFFF','#0F172A']
export function testGroup(colors:Color[],dark:boolean,steps:number[],ink=inks[+dark]){
  const list=steps.map(s=>colors.find(c=>c.step===s)!)
  if(list.some(x=>!x))throw Error('Ступень отсутствует')
  const ratios=list.map(c=>ratio(c.hex,ink))
  const valid=list.slice(1).every((c,i)=>(c.actual.l-list[i].actual.l)*(dark?1:-1)>0&&delta(c.actual,list[i].actual)>=.035)
  return {list,ink,ratios,valid,ok:valid&&ratios.every(pass)}
}
export function recommend(colors:Color[],dark:boolean){
  const n=colors.length,template=templates[+dark]
  // Match each requested step to the nearest available step, in order, without collisions.
  const indexes:number[]=[],seq=dark?[...colors].reverse():colors
  for(const s of template){
    const from=(indexes.at(-1)??-1)+1,to=n-3+indexes.length
    let j=from
    for(let i=from+1;i<=to;i++)if(Math.abs(seq[i].step-s)<Math.abs(seq[j].step-s))j=i
    indexes.push(j)
  }
  const base=testGroup(colors,dark,indexes.map(i=>seq[i].step))
  if(base.ok)return {base,best:base,changes:0}
  let best:ReturnType<typeof testGroup>|null=null,changes=Infinity,distance=Infinity
  const allowed=seq.filter(c=>pass(ratio(base.ink,c.hex)))
  for(let i=0;i<allowed.length;i++)for(let j=i+1;j<allowed.length;j++)for(let k=j+1;k<allowed.length;k++){
    const stops=[allowed[i],allowed[j],allowed[k]]
    const edits=stops.filter((c,id)=>base.list[id].step!==c.step).length
    if(edits>changes)continue
    const dist=stops.reduce((s,c,id)=>s+delta(c.actual,base.list[id].actual),0)
    if(edits===changes&&dist>=distance)continue
    const candidate=testGroup(colors,dark,stops.map(s=>s.step))
    if(candidate.ok){best=candidate;changes=edits;distance=dist}
  }
  return {base,best,changes}
}
