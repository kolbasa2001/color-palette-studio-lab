const controlSpec={bend:['Светлота',-.8,.8,.01],chroma:['Насыщенность',0,1.6,.01],hue:['Цветовой тон',-35,35,1]}
function tuning(p,key){
  const [name,min,max,step]=controlSpec[key],linked=p.synced[key]
  const attrs=side=>`aria-label="${name} · ${side==='light'?'Светлая':'Тёмная'}" data-control="${key}-${side}" min="${min}" max="${max}" step="${step}" value="${p[side][key]}"`
  const numeric=side=>`<input type="number" class="numBox" ${attrs(side)}>`
  const slider=side=>`<input type="range" ${attrs(side)} style="--pct:${100*(p[side][key]-min)/(max-min)}%">`
  const link=btn('sync:'+key,icon(linked?'link':'unlink'),'ic sync',(linked?'Разделить стороны':'Связать по последней правке')+' · '+name,`aria-pressed="${linked}"`)
  return `<div class="parameter" role="group" aria-label="${name}">
    <div class="between rangeTitle">${numeric('light')}<span>${name}</span>${numeric('dark')}</div>
    <div class="slider">${slider('light')}${link}${slider('dark')}</div></div>`
}
const curves={l:'L',c:'C',h:'H',d:'ΔE'}
function graph(s){
  const colors=s.colors
  const values=type=>colors.map((c,i)=>curve==='d'?(i?delta(c[type],colors[i-1][type]):0):c[type][curve])
  const actual=values('actual'),target=values('target')
  const max=curve==='l'?1:curve==='h'?360:Math.max(.01,...actual,...target)*1.12
  const x=i=>12+256*i/(colors.length-1),y=v=>105-94*v/max
  const line=a=>a.map((v,i)=>`${x(i)},${y(v)}`).join(' ')
  return `<svg viewBox="0 0 280 128" role="img" aria-label="Кривая ${curves[curve]}">
    ${[0,.25,.5,.75,1].map(t=>`<path stroke="var(--edge)" d="M12 ${y(t*max)}h256"/>`).join('')}
    <polyline fill="none" stroke="var(--sub)" stroke-dasharray="4 3" stroke-width="2" points="${line(target)}"/>
    <polyline fill="none" stroke="var(--ink)" stroke-width="1.5" points="${line(actual)}"/>
    ${colors.map((c,i)=>`<g>${c.role==='base'?`<circle cx="${x(i)}" cy="${y(actual[i])}" r="7" stroke="var(--focus)" fill="none" stroke-dasharray="${current().baseLocked?'none':'3 2'}"/>`:''}<circle cx="${x(i)}" cy="${y(actual[i])}" r="${c.step===shade?5:3}" fill="${c.hex}" stroke="var(--ink)"><title>${c.step} · ${actual[i].toFixed(3)}</title></circle>
    <text x="${x(i)}" y="122" font-size="9" text-anchor="middle" fill="var(--mid)">${c.step}</text></g>`).join('')}</svg>`
}
function colorField(type,value,label){
  return `<div class="field field-wrap"><input type="color" aria-label="${label} · выбор цвета" data-input="${type}" value="${value}">
  <input type="text" spellcheck="false" aria-label="${label} HEX" class="num" data-input="${type}" value="${value}">${ic('copy:'+value,'copy','Копировать '+value)}</div>`
}
function updateBaseReadout(s){
  const node=$('#baseResult')
  if(!node)return
  const base=s.colors.find(c=>c.role==='base')
  node.innerHTML=`<span>На кривой · ${base.step}</span>${btn('copy:'+base.hex,dot(base.hex)+base.hex+icon('copy'),'text num','Копировать '+base.hex)}`
}
function baseField(p,c){
  const locked=p.baseLocked
  const toggle=btn('baseLock',icon(locked?'lock':'unlock')+(locked?'Закреплён':'Свободен'),'text baseLock',locked?'Открепить базовый цвет от кривой':'Закрепить исходный HEX на кривой',`aria-pressed="${locked}"`)
  return `<div class="between baseTitle"><span>Базовый цвет</span>${toggle}</div>
    ${colorField('base',p.base,'Базовый цвет')}
    ${!locked&&c.role!=='base'?'<div class="between sub" id="baseResult"></div>':''}`
}
function shadeSection(c,p){
  const base=c.role==='base',locked=c.role==='pin'
  const role=base?'База':locked?'Опора':'Авто'
  const field=base?btn('copy:'+c.hex,dot(c.hex)+c.hex+icon('copy'),'text num shadeCopy','Копировать '+c.hex):
    `<span class="badge">${role}</span>`
  return `<div class="between"><h3>${base?'База':'Оттенок'} ${c.step}</h3>${field}</div>
    ${base?'':`<div class="selectShade flex">${colorField('shade',c.hex,'Оттенок')}${btn('pin',icon(locked?'unlock':'lock')+(locked?'Открепить':'Закрепить'),'btn')}</div>`}
    <div class="shadeValues num"><span>L <b>${c.actual.l.toFixed(3)}</b></span><span>C <b>${c.actual.c.toFixed(3)}</b></span><span>H <b>${c.actual.h.toFixed(1)}°</b></span></div>`
}
function editor(p,s){
  const c=s.colors.find(x=>x.step===shade)
  const field=(k,name,opts)=>`<label><span class="lbl">${name}</span><select data-input="${k}">${opts}</select></label>`
  return `<div class="editor">
  <div class="head between">${dot(p.base)}<h2 class="truncate">${esc(p.name)}</h2>${ic('rename:'+p.id,'edit','Переименовать')}${ic('close','close','Закрыть редактор')}</div>
  <div class="parts"><div class="part base">
    ${baseField(p,c)}
    <div class="pair">
      ${field('profile','Профиль',Object.keys(profiles).map(v=>option(v,p.profile)).join(''))}
      ${field('count','Ступени',[8,9,10,11,12].map(v=>option(v,p.count)).join(''))}
      ${field('fixed','Позиция базы',option('',p.fixed??'','Авто · '+s.anchor)+steps.filter(v=>!p.pins[v]).map(v=>option(v,p.fixed)).join(''))}
      ${field('spacing','Интервалы',option('index',p.spacing,'Равные')+option('number',p.spacing,'По номеру'))}
    </div></div>
    <div class="part shade">${shadeSection(c,p)}</div>
    <div class="part tuning"><div class="between"><h3>Форма шкалы</h3>${btn('reset',icon('reset')+'Сбросить','text reset')}</div>
    <div class="between sideNames"><span>${icon('sun')}Светлая</span><span>Тёмная${icon('moon')}</span></div>
    ${dimensions.map(k=>tuning(p,k)).join('')}</div>
    <div class="part plot"><div class="between"><h3>Кривые</h3><span class="sub">OKLCH</span></div>
    <div class="chartBtns"><div class="seg">${Object.keys(curves).map(k=>btn('curve:'+k,curves[k],curve===k?'on':'')).join('')}</div></div>
    <div class="graph">${graph(s)}</div><div class="legend"><i></i>В sRGB <i class="dash"></i>Задано</div></div>
  </div></div>`
}
