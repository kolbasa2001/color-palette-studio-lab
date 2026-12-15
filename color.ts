// Linear sRGB ↔ OKLab matrices by Björn Ottosson, public domain, 2021-01-25.
// https://bottosson.github.io/posts/oklab/
export type LCH={l:number,c:number,h:number}
export const clamp=(n:number,min=0,max=1)=>Math.min(max,Math.max(min,n))
export const mod=(a:number)=>(a%360+360)%360
export function normalize(value:string){
  let s=value.trim().replace(/^#/,'').toUpperCase()
  if(/^[A-F0-9]{3}$/.test(s)) s=s.split('').map(x=>x+x).join('')
  if(!/^[A-F0-9]{6}$/.test(s))throw Error('Введите HEX из 3 или 6 знаков')
  return '#'+s
}
export function linear(hex:string){
  return normalize(hex).slice(1).match(/../g)!.map(x=>{
    const a=parseInt(x,16)/255
    return a<=.04045?a/12.92:((a+.055)/1.055)**2.4
  })
}
export function lch(hex:string):LCH{
  const [r,g,b]=linear(hex)
  const x=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
  const y=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
  const z=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
  const l=.2104542553*x+.793617785*y-.0040720468*z
  const a=1.9779984951*x-2.428592205*y+.4505937099*z
  const d=.0259040371*x+.7827717662*y-.808675766*z
  const c=Math.hypot(a,d)
  return c<1e-7?{l:r===1?1:l,c:0,h:0}:{l,c,h:mod(Math.atan2(d,a)*180/Math.PI)}
}
function rgb({l,c,h}:LCH){
  const a=c*Math.cos(h*Math.PI/180),b=c*Math.sin(h*Math.PI/180)
  const x=(l+.3963377774*a+.2158037573*b)**3
  const y=(l-.1055613458*a-.0638541728*b)**3
  const z=(l-.0894841775*a-1.291485548*b)**3
  return [4.0767416621*x-3.3077115913*y+.2309699292*z,
    -1.2684380046*x+2.6097574011*y-.3413193965*z,
    -.0041960863*x-.7034186147*y+1.707614701*z]
}
const inside=(v:number[])=>v.every(n=>n>=-1e-7 && n<=1.0000001)
export function display(p:LCH){
  let v=rgb(p),mapped=!inside(v)
  if(mapped){
    let lo=0,hi=p.c
    for(let k=0;k<24;k++){
      const c=(lo+hi)/2
      if(inside(rgb({...p,c})))lo=c
      else hi=c
    }
    v=rgb({...p,c:lo})
  }
  const hex='#'+v.map(x=>Math.round(255*clamp(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('').toUpperCase()
  return {hex,mapped}
}
export function delta(p:LCH,q:LCH){
  return Math.sqrt(Math.max(0,(p.l-q.l)**2+p.c*p.c+q.c*q.c-2*p.c*q.c*Math.cos((p.h-q.h)*Math.PI/180)))
}
export function ratio(fg:string,bg:string){
  const lum=(s:string)=>{const [r,g,b]=linear(s);return .2126*r+.7152*g+.0722*b}
  const a=lum(fg),b=lum(bg)
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
}
export const pass=(r:number)=>r>=4.5
