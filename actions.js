const pop=$('#popover'),modal=$('#dialog')
// A change on blur may precede the click that caused it. Keep the target
// mounted through that click, including when a HEX edit moves the base.
let pendingButton=false,needsRender=false
function finishEdit(){
  pendingButton=false
  if(needsRender){needsRender=false;render()}
}
document.addEventListener('pointerdown',e=>{
  pendingButton=!!e.target.closest('[data-act]')&&['number','text'].includes(document.activeElement.type)
},true)
document.addEventListener('pointerup',()=>{if(pendingButton)setTimeout(finishEdit,100)},true)
document.addEventListener('pointercancel',finishEdit,true)
function menu(el,html){
  pop.innerHTML=html
  pop.hidden=false
  const r=el.getBoundingClientRect()
  pop.style.left=clamp(r.left,6,innerWidth-pop.offsetWidth-6)+'px'
  pop.style.top=clamp(r.bottom+5,6,innerHeight-pop.offsetHeight-6)+'px'
}
function form(title,html,done,submit){
  modal.innerHTML=`<form><div class="between"><h2>${esc(title)}</h2>${ic('cancel','close','Закрыть','type="button"')}</div>
    ${html}<div class="warn" id="err"></div><div class="flex foot">${btn('cancel','Отмена','btn','','type="button"')}<button type="submit" class="btn primary">${done}</button></div></form>`
  modal.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    try{submit(new FormData(e.target));modal.close()}catch(err){$('#err').textContent=err.message}
  }
  modal.showModal()
  modal.querySelector('input')?.select()
}
function nameForm(title,value,apply,add=false){
  form(title,`<label for="name">Название</label><input id="name" name="name" type="text" maxlength="60" required value="${esc(value)}">
    ${add?'<label for="color">Базовый HEX</label><input class="num" type="text" id="color" name="color" value="#3B82F6" required>':''}`,add?'Добавить':'Сохранить',fd=>{
    const name=fd.get('name').trim()
    if(!name)throw Error('Введите название')
    apply(name,add?normalize(fd.get('color')):null)
  })
}
async function copyText(s){
  try{await navigator.clipboard.writeText(s);message(s.length===7?s+' скопирован':'Шкала скопирована')}
  catch{
    form('Скопируйте текст вручную',`<textarea readonly>${esc(s)}</textarea>`,'Готово',()=>{})
    modal.querySelector('textarea').select()
  }
}
function download(format){
  let filename='palette.'+format,content
  if(format==='json')content=JSON.stringify(data,null,2)
  if(format==='txt')content=workspaceScale(current()).colors.map(c=>c.hex).join('\n')
  if(format==='css')content=':root {\n'+data.palettes.map(p=>{
    const key=p.name.toLowerCase().replace(/[^a-zа-яё0-9]+/gu,'-').replace(/^-|-$/g,'')||'color'
    return workspaceScale(p).colors.map(c=>`  --${key}-${p.id}-${c.step}: ${c.hex};`).join('\n')
  }).join('\n')+'\n}\n'
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
  a.download=filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
    const next=JSON.parse(await file.text())
    validateWorkspace(next)
    form('Открыть проект?',`<p>${esc(next.name)} · Палитр ${next.palettes.length}</p><p>Текущий проект будет заменён. До перезагрузки замену можно отменить.</p>`,'Открыть',()=>commit(()=>{
      data=next;choose(next.palettes[0].id)
    }))
  }catch{message('Не удалось открыть проект. Проверьте формат JSON и все ступени.')}
}
function choose(id,step=null){
  page='palettes'
  active=id
  shade=step
  opened=true
  $('#side').scrollTop=0
}
function reveal(){
  const row=$('.chosen')
  if(!row)return
  const bar=$('#top').offsetHeight+10
  const r=row.querySelector('.paletteBody').getBoundingClientRect()
  // Measure the settled panel even while it slides into view.
  const bottom=innerHeight-(matchMedia('(max-width:850px)').matches?$('#side').offsetHeight:0)
  if(r.top<bar||r.bottom>bottom)window.scrollBy(0,r.top-bar)
  const cell=row.querySelector('.selected'),scroller=row.querySelector('.rampScroll')
  if(!cell)return
  const bounds=scroller.getBoundingClientRect(),c=cell.getBoundingClientRect()
  if(c.left<bounds.left+4||c.right>bounds.right-4)scroller.scrollLeft+=c.left+c.width/2-bounds.left-bounds.width/2
}
const newId=()=>crypto.randomUUID()
const item=(a,k,title,disabled=false)=>btn(a,icon(k)+title,a.startsWith('delete')?'danger':'','',disabled?'disabled':'')
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')||e.target.closest('.paletteTop')?.querySelector('.title')
  pop.hidden=true
  if(!b)return
  const [a,k,i]=b.dataset.act.split(':')
  const id=b.closest('.palette')?.dataset.id||k
  const pos=data.palettes.findIndex(x=>x.id===id)
  const x=data.palettes[pos],p=current(),s=workspaceScale(p)
  const newShade=a==='swatch'&&b.getAttribute('aria-pressed')!=='true'
  const newCurve=a==='curve'&&curve!==k
  switch(a){
    case 'cancel':modal.close();return
    case 'undo':historyStep(past,future);return
    case 'redo':historyStep(future,past);return
    case 'page':page=k;render();window.scrollTo(0,0);return
    case 'project':return menu(b,`<small>Текущий проект</small>`+item('projectName','edit','Переименовать')+item('download:json','save','Сохранить JSON')+'<hr>'+item('import','import','Открыть из JSON')+item('new','plus','Новый проект')+item('demo','reset','Вернуть пример'))
    case 'projectName':return nameForm('Название проекта',data.name,name=>commit(()=>data.name=name))
    case 'new':return nameForm('Новый проект','Мой проект',name=>commit(()=>{
      data={name,palettes:[demo().palettes[0]]};choose('p')
    }))
    case 'demo':return form('Вернуть пример?','<p>Пример заменит текущий проект. До перезагрузки это действие можно отменить.</p>','Вернуть',()=>commit(()=>{data=demo();choose('p')}))
    case 'theme':return menu(b,Object.entries(modes).map(([v,n])=>item('tone:'+v,v,n+(tone===v?' ✓':''))).join(''))
    case 'tone':tone=k;break
    case 'export':return menu(b,'<small>Текущая палитра</small>'+item('copyAll:'+p.id,'copy','Копировать HEX')+item('download:txt','export','HEX · TXT')+'<hr><small>Весь проект</small>'+item('download:css','export','Переменные CSS')+item('download:json','export','Проект JSON'))
    case 'download':return download(k)
    case 'import':$('#file').click();return
    case 'copy':{
      const source=b.closest('.field')?.querySelector('[type=text]')?.dataset.input
      return copyText(source==='base'?p.base:source==='shade'?s.colors.find(c=>c.step===shade).hex:k)
    }
    case 'copyAll':return copyText(workspaceScale(x).colors.map(c=>c.hex).join('\n'))
    case 'close':opened=false;break
    case 'select':choose(id,id===active?shade:null);break
    case 'swatch':if(id!==active)choose(id,+k);else{shade=+k;opened=true}break
    case 'curve':curve=k;break
    case 'more':return menu(b,item('rename:'+id,'edit','Переименовать')+item('copyAll:'+id,'copy','Копировать шкалу')+'<hr>'+item('up:'+id,'up','Переместить выше',!pos)+item('lower:'+id,'lower','Переместить ниже',pos===data.palettes.length-1)+'<hr>'+item('delete:'+id,'trash','Удалить',data.palettes.length===1))
    case 'rename':return nameForm('Название палитры',x.name,name=>commit(()=>x.name=name))
    case 'add':return nameForm('Добавить палитру','Палитра '+(data.palettes.length+1),(name,hex)=>{
      commit(()=>{const q=palette(newId(),name,hex);data.palettes.push(q);choose(q.id)})
      reveal()
    },true)
    case 'duplicate':commit(()=>{
      const q=structuredClone(x)
      q.id=newId();q.name+=' · копия'
      data.palettes.splice(pos+1,0,q);choose(q.id,id===active?shade:null)
    });reveal();return
    case 'delete':return form('Удалить палитру?',`<p>${esc(x.name)} и её назначения будут удалены.</p>`,'Удалить',()=>commit(()=>data.palettes.splice(pos,1)))
    case 'up':case 'lower':return commit(()=>{data.palettes.splice(pos,1);data.palettes.splice(pos+(a==='up'?-1:1),0,x)})
    case 'baseLock':case 'sync':
      commit(()=>{
        if(a==='sync')toggleSync(p,k)
        else p.baseLocked=!p.baseLocked
      })
      $('#side [data-act="'+b.dataset.act+'"] .icon')?.classList.add('toggled')
      return
    case 'pin':return commit(()=>{
      if(shade===s.anchor)return
      else if(p.pins[shade])delete p.pins[shade]
      else p.pins[shade]=s.colors.find(c=>c.step===shade).hex
    })
    case 'reset':return commit(()=>setPreset(p,p.profile))
    case 'role':page='tokens';render();$(`[data-input="role-${k}-${i}"]`).focus();return
    case 'autoRoles':return commit(()=>p.roles=[{},{}])
    case 'apply':return commit(()=>p.roles[+k]=Object.fromEntries(buttonRoles(p,!!+k,s).best.list.map((c,j)=>[j,c.step])))
    default:return
  }
  syncSelection()
  save()
  render()
  if(newShade)$('.selected .sample')?.classList.add('picked')
  if(newCurve)$('.graph svg')?.classList.add('changed')
  if(['swatch','select'].includes(a))reveal()
  if(a==='swatch'){
    const panel=$('#side'),part=$('.part.shade')
    if(part.offsetTop+part.offsetHeight>panel.scrollTop+panel.clientHeight||part.offsetTop<panel.scrollTop+50)
      panel.scrollTop=part.offsetTop-52
  }
})
document.addEventListener('click',finishEdit)
function updateSlider(p,el){
  const [key,side]=el.dataset.control.split('-')
  if(!el.value||!el.validity.valid)throw Error(`Допустимый диапазон от ${el.min} до ${el.max}`)
  changeControl(p,key,side,+el.value)
}
document.addEventListener('input',e=>{
  const el=e.target
  if(el.type!=='range')return
  const p=structuredClone(current())
  updateSlider(p,el)
  const s=workspaceScale(p)
  const [key]=el.dataset.control.split('-')
  for(const field of $$('[data-control^="'+key+'-"]')){
    const side=field.dataset.control.split('-')[1]
    if(field!==el)field.value=p[side][key]
    if(field.type==='range')field.style.setProperty('--pct',100*(field.value-field.min)/(field.max-field.min)+'%')
  }
  $('.chosen .rampScroll').innerHTML=ramp(p,s)
  $('.part.shade').innerHTML=shadeSection(s.colors.find(c=>c.step===shade),p)
  $('.graph').innerHTML=graph(s)
  updateBaseReadout(s)
})
document.addEventListener('change',e=>{
  const el=e.target,key=el.dataset.input,v=el.value
  if(el.dataset.control)return commit(p=>updateSlider(p,el))
  if(!key)return
  if(key==='active'){active=v;shade=null;syncSelection();save();render();return}
  commit(p=>{
    if(key==='profile')setPreset(p,v)
    if(key==='spacing')p.spacing=v
    if(key==='count')p.count=+v
    if(key==='fixed'){p.fixed=+v||null;shade=null}
    if(key==='base'||key==='shade'&&shade===workspaceScale(p).anchor){p.base=normalize(v);shade=null}
    else if(key==='shade')p.pins[shade]=normalize(v)
    if(key.startsWith('role-')){
      const [,t,i]=key.split('-')
      if(v)p.roles[t][i]=+v
      else delete p.roles[t][i]
    }
  })
})
document.addEventListener('keydown',e=>{
  if(modal.open)return
  if(e.key==='Escape'){
    if(!pop.hidden){pop.hidden=true;return}
    if(e.target.type==='text'){render();return}
    if(page==='palettes'){opened=false;render()}
  }
  if(e.key==='Enter'&&['text','number'].includes(e.target.type))e.target.blur()
  if(['text','number','textarea'].includes(e.target.type))return
  if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)){
    e.preventDefault()
    if(e.shiftKey||e.code==='KeyY')historyStep(future,past)
    else historyStep(past,future)
  }
})
window.addEventListener('resize',()=>pop.hidden=true)
window.addEventListener('scroll',()=>pop.hidden=true)
syncSelection()
save()
render()
reveal()
