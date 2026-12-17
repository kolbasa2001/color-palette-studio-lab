const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,html,cls='text',title='',attrs='')=>`<button class="${cls}" data-act="${a}" ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''} ${attrs}>${html}</button>`
const ic=(a,k,title,attrs='')=>btn(a,icon(k),'ic',title,attrs)
const option=(v,s,label=v)=>`<option value="${esc(v)}" ${v===s?'selected':''}>${esc(label)}</option>`
const dot=hex=>`<span class="dot" style="--color:${hex}"></span>`
const tabs={palettes:'Палитры',tokens:'Токены',preview:'Превью',audit:'Проверка'}
const modes={system:'Системная',sun:'Светлая',moon:'Тёмная'}
const labels=['Default','Hover','Active'],themes=['Light','Dark']
const os=matchMedia('(prefers-color-scheme: dark)')
const storageKey='cps-local-ux-1'
let data=demo(),active='p',shade=null,tone='system',page='palettes',opened=true,curve='l',saved=false
let past=[],future=[],timer
function current(){return data.palettes.find(p=>p.id===active)||data.palettes[0]}
function syncSelection(){
  active=current().id
  const scale=workspaceScale(current())
  if(!scale.colors.some(c=>c.step===shade))shade=scale.anchor
}
try{
  const cache=JSON.parse(localStorage.getItem(storageKey))
  if(cache){
    validateWorkspace(cache.data)
    data=cache.data
    active=cache.active
    shade=cache.shade
    tone=Object.hasOwn(modes,cache.tone)?cache.tone:'system'
    saved=true
  }
}catch{}
function save(){
  try{
    localStorage.setItem(storageKey,JSON.stringify({data,active,shade,tone}))
    saved=true
  }catch{saved=false}
}
function message(s){
  clearTimeout(timer)
  const toast=$('#toast')
  toast.textContent=s
  toast.classList.add('visible')
  timer=setTimeout(()=>toast.classList.remove('visible'),2900)
}
const snapshot=()=>structuredClone({data,active,shade})
function restore(s){({data,active,shade}=s)}
function commit(fn){
  const before=snapshot()
  try{
    fn(current())
    validateWorkspace(data)
    syncSelection()
    if(JSON.stringify(data)!==JSON.stringify(before.data)){
      past.push(before)
      if(past.length>100)past.shift()
      future=[]
    }
  }catch(e){restore(before);message(e.message)}
  save()
  if(pendingButton)needsRender=true
  else render()
}
function historyStep(from,to){
  if(!from.length)return
  to.push(snapshot())
  restore(from.pop())
  opened=true
  save()
  render()
}
function theme(){
  document.documentElement.dataset.tone=tone==='moon'||tone==='system'&&os.matches?'dark':'light'
}
os.addEventListener('change',theme)
function header(){
  return `<div class="flex"><div class="brand">${logo}<span>Color Palette Studio</span></div><span class="slash">/</span>
  ${btn('project',`<span class="truncate">${esc(data.name)}</span>${icon('down')}`,'project text','Меню проекта')}</div>
  <nav class="tabs">${Object.entries(tabs).map(([id,name])=>btn('page:'+id,icon(id)+name+(page===id?'<span class="tabLine"></span>':''),'','',page===id?'aria-current="page"':'')).join('')}</nav>
  <div class="actions history">${ic('undo','undo','Отменить (Ctrl+Z)',past.length?'':'disabled')}${ic('redo','redo','Повторить (Ctrl+Shift+Z)',future.length?'':'disabled')}
  <span class="line"></span>${ic('theme',tone,'Тема интерфейса · '+modes[tone])}${btn('export',icon('export')+'<span>Экспорт</span>','btn primary','Экспорт')}</div>`
}
function ramp(p,s){
  return `<div class="ramp" style="--n:${s.colors.length};min-width:${s.colors.length*56}px">${s.colors.map(c=>{
    const fg=ratio(c.hex,'#fff')>4.5?'white':'#17181b',chosen=active===p.id&&opened&&shade===c.step
    const mark=c.role==='pin'?icon('lock'):c.role==='base'?`<span class="marker"></span>${p.baseLocked?icon('lock'):''}`:''
    return `<div class="swatch ${chosen?'selected':''}">${btn('swatch:'+c.step,mark,'sample',`${p.name} ${c.step} · ${c.hex}${c.role==='base'?(p.baseLocked?' · База закреплена':' · База на кривой'):c.role==='pin'?' · Опора':''}`,`aria-pressed="${chosen}" style="--color:${c.hex};--fg:${fg}"`)}
    ${btn('copy:'+c.hex,icon('copy'),'ic minicopy','Копировать '+c.hex)}<span class="step">${c.step}</span>
    ${btn('copy:'+c.hex,c.hex,'hex','Скопировать '+c.hex)}</div>`
  }).join('')}</div>${s.warnings.map(x=>`<div class="warn">${esc(x)}</div>`).join('')}`
}
function strip(p){
  const selected=opened&&p.id===active
  const scale=workspaceScale(p)
  return `<section class="palette ${selected?'chosen':''}" data-id="${p.id}">
  <div class="paletteBody"><div class="between paletteTop"><div class="flex">
  ${btn('select',dot(p.base)+`<span class="truncate">${esc(p.name)}</span>`,'title','Редактировать '+p.name)}
  ${btn('copy:'+p.base,p.base,'chipcopy num','Копировать базовый цвет')}<span class="sep">·</span><span class="label">${p.profile}</span></div>
  <div class="actions">${ic('duplicate','copy','Дублировать палитру')}${ic('more','more','Действия с палитрой')}</div></div>
  <div class="rampScroll">${ramp(p,scale)}</div></div>
  </section>`
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function renderHeader(){
  const previous=$('.tabs [aria-current]')
  const moving=previous && previous.dataset.act!=='page:'+page && !reducedMotion.matches
  const from=moving && previous.querySelector('.tabLine').getBoundingClientRect()
  $('#top').innerHTML=header()
  if(!from)return
  // The header is rebuilt, so start at the last visible underline position.
  const line=$('.tabLine'),to=line.getBoundingClientRect()
  if(to.width)line.animate([
    {transform:`translateX(${from.left-to.left}px) scaleX(${from.width/to.width})`},
    {transform:'none'}
  ],{duration:190,easing:'cubic-bezier(.22,.75,.25,1)'})
}
function render(){
  needsRender=false
  const scroll=$$('.rampScroll').map(el=>[el.closest('.palette').dataset.id,el.scrollLeft])
  const sideY=$('#side').scrollTop
  const focus=document.activeElement
  const key=focus.dataset.control||focus.dataset.input
  syncSelection()
  theme()
  const p=current(),s=workspaceScale(p),home=page==='palettes'
  renderHeader()
  const bar=home?`${btn('add',icon('plus')+'Добавить','btn primary')}`:
    `<select class="rowSelect" data-input="active" aria-label="Палитра">${data.palettes.map(x=>option(x.id,active,x.name)).join('')}</select>`
  $('#canvas').innerHTML=`<div class="inside"><div class="bar"><div class="flex"><h1>${tabs[page]}</h1>${home?`<span class="badge">${data.palettes.length}</span>`:''}</div>${bar}</div>
    ${home?data.palettes.map(strip).join(''):components(p,s)}
    <div class="between footer sub"><div class="flex">${icon(saved?'check':'warn')}${saved?'Сохранено в этом браузере':'Автосохранение недоступно · экспортируйте JSON'}</div><span>Color Palette Studio · Локальная версия</span></div></div>`
  $('#side').innerHTML=home&&opened?editor(p,s):''
  if(home&&opened)updateBaseReadout(s)
  $('#side').scrollTop=sideY
  for(const [id,left] of scroll){
    const row=$(`[data-id="${id}"] .rampScroll`)
    if(row)row.scrollLeft=left
  }
  if(key&&focus.type!=='text'&&focus.type!=='color')$(`[data-control="${key}"][type="${focus.type}"],[data-input="${key}"]`)?.focus({preventScroll:true})
}
