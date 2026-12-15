const $=id=>document.getElementById(id)
const opt=(n,v=n)=>'<option value="'+v+'">'+n+'</option>'
const fmt=(x,n=2)=>x.toFixed(n).replace('.',',')
const stripOf=g=>'<span class="band">'+g.colors.map(c=>'<i style="background:'+c.hex+'" title="'+c.step+' · '+c.hex+'"></i>').join('')+'</span>'
const cv=g=>{let m=g.gaps.reduce((s,x)=>s+x,0)/g.gaps.length;return m?Math.sqrt(g.gaps.reduce((s,x)=>s+(x-m)**2,0)/g.gaps.length)/m:null}
const spread=g=>cv(g)===null?'—':fmt(cv(g))
let state=structuredClone(initial),selected=500,tab='profiles',metric='l',history=[],timer,saved=[false,false],drag=null,allMode=false
function msg(s){$('msg').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',4300)}
function change(patch,prior=state){
  try{
    const next={...state,...patch};generate(next)
    if(JSON.stringify(prior)!==JSON.stringify(next)){
      history.push({state:prior,saved:[...saved],selected});if(history.length>80)history.shift()
      state=next;saved=[false,false]
    }
    if('base' in patch||'fixed' in patch||'profile' in patch)selected=generate(state).anchor
    draw()
  }catch(e){msg(e.message);draw()}
}
function preset(profile){change({profile,bend:0,chroma:1,hue:0})}
function edit(hex){
  const g=generate(state)
  if(selected===g.anchor)change({base:hex})
  else change({pins:{...state.pins,[selected]:hex}})
}
function copy(s){
  const fallback=()=>window.prompt('Скопируйте значение',s)
  if(!navigator.clipboard)return fallback()
  navigator.clipboard.writeText(s).then(()=>msg('Скопировано'),fallback)
}
$('count').innerHTML=[8,9,10,11,12].map(n=>opt(n)).join('')
$('profile').innerHTML=Object.keys(profiles).map(n=>opt(n)).join('')
$('fixed').innerHTML=opt('Auto','')+steps.map(n=>opt(n)).join('')
$('samples').innerHTML=samples.map(c=>'<button type="button" aria-label="'+c+'" title="'+c+'" data-base="'+c+'" style="background:'+c+'"></button>').join('')
$('samples').onclick=e=>{if(e.target.dataset.base)change({base:e.target.dataset.base})}
$('picker').onchange=e=>change({base:normalize(e.target.value)})
for(const id of ['base','edit']){
 $(id).onchange=e=>{try{const hex=normalize(e.target.value);if(id==='edit')edit(hex);else change({base:hex})}catch(err){msg(err.message);draw()}}
 $(id).onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){draw();e.target.blur()}}
}
$('count').onchange=e=>change({count:+e.target.value})
$('profile').onchange=e=>preset(e.target.value)
for(const el of document.querySelectorAll('[data-bg]'))el.onclick=()=>{
 const panel=$('strip').parentElement
 panel.style.background=el.dataset.bg;panel.classList.toggle('dim',el.dataset.bg!=='#FFFFFF')
 for(const choice of document.querySelectorAll('[data-bg]'))choice.setAttribute('aria-pressed',el===choice)
}
$('fixed').onchange=e=>change({fixed:+e.target.value||null})
$('spacing').onchange=e=>change({spacing:e.target.value})
for(const id of ['bend','chroma','hue']){
 $(id).oninput=e=>{if(!drag)drag=state;state={...state,[id]:+e.target.value};draw()}
 $(id).onchange=()=>{if(drag){const old=drag;drag=null;change({},old)}}
}
$('undo').onclick=()=>{if(history.length){const h=history.pop();state=h.state;selected=h.selected;saved=h.saved;draw()}}
$('reset').onclick=()=>change(structuredClone(initial))
$('clear').onclick=()=>change({pins:{}})
$('copy').onclick=()=>copy(generate(state).colors.map(c=>c.hex).join('\n'))
$('one').onclick=()=>copy(generate(state).colors.find(c=>c.step===selected).hex)
$('pin').onclick=()=>{
 const g=generate(state),c=g.colors.find(c=>c.step===selected)
 if(c.role==='base'){change({fixed:state.fixed?null:selected});return}
 const pins={...state.pins}
 if(pins[selected])delete pins[selected];else pins[selected]=c.hex
 change({pins})
}
$('strip').onclick=e=>{let b=e.target.closest('button');if(b){selected=+b.dataset.step;draw();$('strip').querySelector('.selected').focus({preventScroll:true})}}
$('all').onclick=()=>{tab='profiles';allMode=!allMode;draw()}
for(const el of document.querySelectorAll('[data-tab]'))el.onclick=()=>{tab=el.dataset.tab;allMode=false;draw()}
function draw(){
 const g=generate(state)
 let c=g.colors.find(t=>t.step===selected)??g.colors.find(t=>t.step===g.anchor)
 selected=c.step
 for(const id of ['base','count','profile','spacing','bend','chroma','hue'])$(id).value=state[id]
 $('picker').value=state.base
 $('fixed').value=state.fixed??''
 $('undo').disabled=!history.length
 $('clear').disabled=!Object.keys(state.pins).length
 $('chromaV').textContent=fmt(state.chroma)+'×'
 $('bendV').textContent=fmt(state.bend)
 $('hueV').textContent=state.hue+'°'
 $('all').textContent=allMode?'Свернуть':'Все 10'
 $('title').textContent=state.profile+((state.bend||state.chroma!==1||state.hue)?' · Custom':'')
 $('sub').textContent=state.base+'  ·  '+(state.fixed?'Fixed':'Auto')+' '+g.anchor+'  ·  '+state.count+' оттенков'
 $('strip').style.minWidth=Math.max(625,state.count*63)+'px'
 $('strip').innerHTML=g.colors.map(t=>'<button aria-pressed="'+(t.step===selected)+'" data-step="'+t.step+'" title="'+t.step+' '+t.hex+(t.mapped?' · снижена цветность':'')+'" class="sw '+(t.step===selected?'selected':'')+'" style="--sw:'+t.hex+'"><i>'+(t.role==='base'?'<em>База</em>':t.role==='pin'?'<em>Опора</em>':'')+(t.mapped?'<u></u>':'')+'</i><strong>'+t.step+'</strong><small>'+t.hex+'</small></button>').join('')
 $('legend').innerHTML='<span>◦ Снижена цветность для sRGB · <b>'+g.colors.filter(t=>t.mapped).length+'</b></span><span>Опоры · <b>'+Object.keys(state.pins).length+'</b></span><span>Разброс шагов · <b>'+spread(g)+'</b></span>'
 $('warn').textContent=g.issues.join(' · ')
 $('num').textContent=c.step
 $('edit').value=c.hex
 $('coords').textContent='L '+fmt(c.actual.l*100,1)+'%   C '+fmt(c.actual.c,3)+'   H '+(c.actual.c?fmt(c.actual.h,1)+'°':'—')
 $('pin').textContent=c.role==='base'?(state.fixed?'Вернуть Auto':'Фиксировать здесь'):c.role==='pin'?'Снять опору':'Закрепить'
 $('note').textContent=(c.role==='base'?'Изменение HEX здесь меняет исходный цвет. Выбери другую ступень, чтобы закрепить оттенок.':'Изменение HEX закрепляет ступень. Снятие опоры сразу возвращает её под управление генератора.')+(c.mapped?' Цветность уменьшена с '+fmt(c.target.c,3)+' до '+fmt(c.actual.c,3)+'.':'')
 for(const el of document.querySelectorAll('[data-tab]'))el.setAttribute('aria-pressed',el.dataset.tab===tab)
 show(g)
}
function mini(name,g,data,active,end){return '<button class="mini" aria-pressed="'+active+'" '+data+'><span>'+name+'</span>'+stripOf(g)+'<small>'+end+'</small></button>'}
function show(g){
 let v=$('view')
 if(tab==='profiles'){
  let sets=allMode?samples:[state.base]
  v.innerHTML='<div class="meta">Выбери профиль, чтобы применить его настройки. Справа указана позиция исходного цвета.</div>'+sets.map(base=>(allMode?'<h3 style="margin-top:16px">'+base+'</h3>':'')+Object.keys(profiles).map(profile=>{
   const r=generate({...state,base,profile,chroma:1,bend:0,hue:0})
   return mini(profile,r,'data-p="'+profile+'" data-hex="'+base+'"',profile===state.profile&&base===state.base&&state.chroma===1&&!state.bend&&!state.hue,'→ '+r.anchor)
  }).join('')).join('')
  v.querySelectorAll('[data-p]').forEach(x=>x.onclick=()=>{allMode=false;change({profile:x.dataset.p,base:x.dataset.hex,chroma:1,bend:0,hue:0});$('title').scrollIntoView({block:'nearest'})})
 }else if(tab==='curve'){
  const vars={l:'Светлота',c:'Цветность',h:'Тон',gap:'ΔE OK'}
  v.innerHTML='<div class="row"><div class="meta"><select id="metric" aria-label="Параметр">'+Object.entries(vars).map(([k,t])=>opt(t,k)).join('')+'</select></div><small>Пунктир — запрос, линия — итоговый HEX</small></div><div class="plot"></div>'
  $('metric').value=metric;$('metric').onchange=e=>{metric=e.target.value;show(g)}
  const data=key=>g.colors.map((c,i)=>metric==='gap'?(i?delta(c[key],g.colors[i-1][key]):null):metric==='h'&&!c[key].c?null:c[key][metric])
  const actual=data('actual'),want=data('target')
  const max=metric==='l'?1:metric==='h'?360:Math.max(.05,...actual,...want)*1.1
  const X=i=>54+i*680/(actual.length-1),Y=y=>184-159*y/max
  let out='<svg class="chart" viewBox="0 0 760 220" font-size="12" fill="#58616d">'
  for(let j=0;j<=4;j++){let y=max*j/4;out+='<path d="M47 '+Y(y)+'H745" stroke="#e1e3e7"/><text x="40" y="'+(Y(y)+4)+'" text-anchor="end">'+fmt(y,metric==='h'?0:3)+'</text>'}
  for(const a of [want,actual]){
   a.forEach((y,i)=>{
    if(y===null)return
    if(i&&a[i-1]!==null)out+='<path d="M'+X(i-1)+' '+Y(a[i-1])+'L'+X(i)+' '+Y(y)+'" '+(a===want?'stroke="#9ca9bb" stroke-dasharray="5 4"':'stroke="#212a3d"')+' stroke-width="2"/>'
   })
  }
  g.colors.forEach((c,i)=>{const a=actual[i];out+='<text x="'+X(i)+'" y="208" text-anchor="middle">'+c.step+'</text>';if(a!==null)out+='<circle cx="'+X(i)+'" cy="'+Y(a)+'" r="'+(c.step===selected?7:4)+'" stroke="#18212a" fill="'+c.hex+'"><title>'+c.step+' · '+fmt(a,4)+'</title></circle>'})
  v.querySelector('.plot').innerHTML=out+'</svg>'
  v.insertAdjacentHTML('beforeend','<p class="hint">'+(metric==='gap'?'Точка показывает расстояние OKLab до предыдущей ступени. У первой нет пары.':metric==='h'?'У нейтрального серого тон не определён. Значения 0° и 360° совпадают.':'Выбери оттенок в верхнем ряду, чтобы выделить точку на графике.')+'</p>')
 }else if(tab==='compare'){
  v.innerHTML='<h3>Распределение оттенков</h3>'+['index','number'].map((spacing,i)=>{
   let r=generate({...state,spacing});return mini(i?'По номерам':'По порядку',r,'data-space="'+spacing+'"',state.spacing===spacing,spread(r))
  }).join('')+'<p class="hint">Справа — коэффициент вариации ΔE OK между соседними цветами. Чем ближе к нулю, тем равномернее шаги. Для одноцветной шкалы коэффициент не определён. Сравни 8 и 12 оттенков.</p>'
  v.querySelectorAll('[data-space]').forEach(x=>x.onclick=()=>change({spacing:x.dataset.space}))
 }else{
  const group=(t,detail)=>'<div class="trio">'+t.list.map((c,i)=>'<div>'+['Default','Hover','Active'][i]+'<span style="background:'+c.hex+';color:'+t.ink+'">Далее</span><b class="'+(pass(t.ratios[i])?'':'bad')+'">'+(pass(t.ratios[i])?'✓ ':'× ')+fmt(t.ratios[i],Math.abs(t.ratios[i]-4.5)<.01?4:2)+'</b><br>'+c.step+'</div>').join('')+'</div>'
  v.innerHTML='<h3>Обычный текст · WCAG AA ≥ 4,5:1</h3><div class="sheet">'+[false,true].map((dark,i)=>{
   const {base,best,changes}=recommend(g.colors,dark)
   return '<div class="theme '+(dark?'night':'')+'"><b>'+(dark?'Dark':'Light')+' · '+base.ink+'</b><p>'+(saved[i]?'Применено':'Исходные назначения')+'</p>'+group(saved[i]?best:base)+(best&&changes?'<p>'+(saved[i]?'Было':'Предложение · замен '+changes)+'</p>'+group(saved[i]?base:best)+'<button data-apply="'+i+'">'+(saved[i]?'Вернуть назначения':'Применить к теме')+'</button>':base.ok?'Все три пары прошли':'Подходящей тройки нет. Попробуйте Auto или измените шкалу.')+'</div>'
  }).join('')+'</div><p class="hint">Проверяется текст на заливке. Алгоритм меняет только назначения фона. Применённый вариант действует до следующей правки шкалы. Разные состояния проверяются также на порядок светлоты и экспериментальный порог ΔE OK ≥ 0,035.</p>'
  v.querySelectorAll('[data-apply]').forEach(x=>x.onclick=()=>{const i=+x.dataset.apply;history.push({state,selected,saved:[...saved]});if(history.length>80)history.shift();saved[i]=!saved[i];draw()})
 }
}
draw()
