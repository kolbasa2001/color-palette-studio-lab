const score=r=>`<span class="score ${pass(r)?'':'fail'}">${icon(pass(r)?'check':'warn')}${r.toFixed(2)}:1</span>`
function example(b,t,title=themes[t]){
  return `<div class="demo ${t?'dark':''}"><div class="between"><h3 class="flex">${icon(t?'moon':'sun')}${title}</h3>
    <span class="num">Aa ${b.ink}</span></div>
    <div class="states">${b.list.map((c,i)=>btn(`role:${t}:${i}`,`<span class="weak">${labels[i]} · ${c.step}</span><span class="previewBtn" style="background:${c.hex};color:${b.ink}">Далее</span>${score(b.ratios[i])}`,'state',`Изменить ${themes[t]} ${labels[i]}`)).join('')}</div></div>`
}
function components(p,s){
  const groups=[buttonRoles(p,false,s),buttonRoles(p,true,s)]
  const title=`<div class="between"><h2>Основная кнопка</h2>${btn('page:'+(page==='audit'?'tokens':'audit'),(page==='audit'?'Токены':'Проверка')+icon('arrow'),'text link')}</div>`
  const preview=`<div class="card">${title}<span class="sub">${esc(p.name)} · Контраст текста от 4.5:1</span>
    <div class="examples">${groups.map((b,t)=>example(b,t)).join('')}</div>
    <div class="hint">${icon('edit')}Нажмите на состояние кнопки, чтобы изменить его токен.</div></div>`
  if(page==='tokens')return `<div class="card"><div class="between"><h2>Фон основной кнопки</h2>${btn('autoRoles',icon('reset')+'Вернуть авто','text')}</div>
    ${labels.map((label,i)=>`<div class="tokenRow"><h3>${label}</h3>${groups.map((b,t)=>`<div class="flex">${dot(b.list[i].hex)}<label>${themes[t]}<select aria-label="${themes[t]} ${label}" data-input="role-${t}-${i}">
    ${option('',p.roles[t][i]??'','Авто'+(p.roles[t][i]?'':' · '+b.list[i].step))}${s.colors.map(c=>option(c.step,p.roles[t][i])).join('')}</select></label>${score(b.ratios[i])}</div>`).join('')}</div>`).join('')}</div>`+preview
  if(page==='preview')return `<div class="card"><h2>Пример формы</h2><div class="examples">${groups.map((b,t)=>`<div class="demo ${t?'dark':''}"><h3>Пригласить в проект</h3>
    <div class="email">design@example.com</div>${btn('role:'+t+':0','Отправить приглашение','previewBtn wide liveDemo',themes[t]+' · Изменить Default',`style="--idle:${b.list[0].hex};--over:${b.list[1].hex};--press:${b.list[2].hex};color:${b.ink}"`)}</div>`).join('')}</div></div>`+preview
  return preview+groups.map((b,t)=>b.ok?`<div class="card"><h3 class="flex">${icon('check')}${themes[t]} · Все состояния проходят проверку</h3></div>`:
    `<div class="card"><h2>${themes[t]} · ${labels.filter((_,i)=>!pass(b.ratios[i])).join(', ')}</h2>
    <p class="hint">Недостаточный контраст текста для WCAG AA.</p>${b.best?`<div class="examples">${example(b,t,'Сейчас')}${example(b.best,t,'Предложение')}</div>
    <div class="bottom between"><span class="sub">Изменится только фон кнопки в ${themes[t]}.</span>${btn('apply:'+t,'Применить для '+themes[t],'btn primary')}</div>`:`<div class="bottom between">В этой шкале нет подходящей тройки.${btn('page:palettes','Изменить палитру','btn')}</div>`}</div>`).join('')+
    `<div class="card"><h2>Матрица контраста</h2><p class="hint">Зелёным отмечены пары с контрастом от 4.5:1.</p>
    <div class="tableWrap"><table><thead><tr><th></th>${s.colors.map(c=>`<th>${c.step}</th>`).join('')}</tr></thead>
    <tbody>${s.colors.map(c=>`<tr><th>${dot(c.hex)}${c.step}</th>${s.colors.map(d=>{
      const r=ratio(c.hex,d.hex)
      return `<td class="${pass(r)?'good':''}">${r.toFixed(2)}</td>`
    }).join('')}</tr>`).join('')}</tbody></table></div></div>`
}
