const el=id=>document.getElementById(id)
const places=['Браузер','Шлюз R1','Провайдер R2','Сервер'],x=[138,446,754,1062],y=[137,137,137,137],color=['#56eac9','#b79aff','#ff9dc9','#ffca61']
for(let i=0;i<82;i++){let a=(i*173+19)%1200,b=(i*i*73+17)%206;el('sky').innerHTML+=i%8?'<circle cx="'+a+'" cy="'+b+'" r="'+(i%3*.55+.7)+'" fill="#dbcbff" opacity=".65"/>':'<path d="M'+a+' '+b+'v12m-6-6h12" stroke="#ffdf91" stroke-width="3"/>'}
places.forEach((p,i)=>{
 if(i)el('paths').innerHTML+='<path stroke="#150d3c" stroke-width="22" d="M'+x[i-1]+' '+y[i-1]+'L'+x[i]+' '+y[i]+'"/><path id="road'+i+'" class="pulse" stroke="#ae96ff" stroke-width="6" stroke-dasharray="8 12" d="M'+x[i-1]+' '+y[i-1]+'L'+x[i]+' '+y[i]+'"/>'
 el('nodes').innerHTML+='<g  aria-label="'+p+'"  class="node" transform="translate('+x[i]+' '+y[i]+') scale(.82)" color="'+color[i]+'"><ellipse class="pad" id="pad'+i+'" rx="96" ry="51" fill="none" stroke="currentColor" stroke-width="4"/><use href="#isle"/><use href="#tree" x="-60" y="-2"/><use href="#tree" transform="translate(57 1) scale(.7)"/><use href="#'+['pc','router','router','host'][i]+'"/></g>'
})
const names=['HTTP','TLS 1.3','TCP','IPv4','Ethernet II'],sizes=[40,62,82,102,120]
const framesBytes=frames.map(s=>s.toUpperCase().match(/../g))
const steps=[
 ['add',0,0],['add',1,0],['add',2,0],['add',3,0],['send',4,0],
 ['take',4,0],['ttl',3,0],['add',3,1],['send',4,1],
 ['take',4,1],['ttl',3,1],['add',3,2],['send',4,2],
 ['take',4,2],['take',3,2],['take',2,2],['take',1,2],['read',0,2],['done',0,2]]
let step=0,max=0,selected=0,v=64,drag=null,suppress=false
const start=[4,8,12], mac=(i,k)=>framesBytes[i].slice(k,k+6).join(':')
const fields=['GET /lab','Запись с тегом','51514 → 443','192.0.2.10 → 203.0.113.9','MAC + тип + FCS']
const why=['HTTP передаёт метод, путь и заголовки.','TLS скрывает запрос и добавляет тег проверки.','TCP назначает порты и номера байтов потока.','IPv4 задаёт конечные адреса и предел переходов.','Ethernet доставляет пакет на один участок. FCS проверяет целостность кадра.']
const on=(id,fn)=>el(id).onclick=fn
function feedback(msg,bad=false){el('feedback').className=bad?'err':'';el('feedback').textContent=msg}
function go(k,msg=''){
 step=k;max=Math.max(k,max)
 try{sessionStorage.setItem('osi-progress',JSON.stringify([step,max]))}catch{}
 render();if(msg)feedback(msg)
}
function advance(msg){go(step+1,msg)}
function render(){
 const [mode,d,i]=steps[step],node=step<5?0:step<9?1:step<13?2:3
 v=64-i
 selected=i
 el('phase').textContent=places[node].toUpperCase()+'  /  '+['ОТПРАВИТЕЛЬ','ПЕРЕСЫЛКА','ПЕРЕСЫЛКА','ПОЛУЧАТЕЛЬ'][node]
 el('title').textContent=({add:node?'Собери новый кадр':'Упакуй запрос',take:node===3?'Распакуй запрос':'Сними входной кадр',ttl:'Обнови TTL',send:'Передай сигнал',read:'Прочитай запрос',done:'Запрос доставлен!'})[mode]
 el('unit').textContent=['Запрос HTTP','Запись TLS','Сегмент TCP','Пакет IPv4','Кадр Ethernet'][d]
 el('size').textContent=sizes[d]+' Б'
 el('num').textContent=step+' / 18'
 el('scrub').value=step;el('prev').disabled=!step;el('next').disabled=step>=max
 el('routeNames').innerHTML=places.map((p,k)=>'<span class="'+(k===node?'active':'')+'">'+p+'</span>').join('')
 el('ship').style.transform='translate('+(x[node]+(node===3?-88:88))+'px,53px) scale(.8)'
 places.forEach((p,k)=>{el('pad'+k).style.opacity=k===node?1:.1;if(k)el('road'+k).setAttribute('stroke',k<=node?'#bafa61':'#ae96ff')})
 let html=d?'<div class="payload">▧ Шифротекст · 57 Б</div>':'<div class="payload">GET /lab HTTP/1.1<br>Host: lab.example</div>'
 for(let a=1;a<=d;a++){
 const label=names[a]+(a===3?' · TTL '+(64-i):'')
 const handle=mode==='take'?'<button class="handle" data-part="'+a+'" aria-label="Снять '+names[a]+'">⠿ '+label+'</button>':label
 html='<div class="layer l'+a+'"><div class="label">'+handle+'<span>'+sizes[a]+' Б</span></div>'+html+(a===4?'<div class="sub">FCS · '+framesBytes[i].slice(-4).join(' ')+'</div>':'')+'</div>'
 }
 el('stack').innerHTML=html
 const strip=[[4,14,'MAC'],[3,20,'IP'],[2,20,'TCP'],[1,62,'TLS'],[4,4,'FCS']]
 el('strip').innerHTML=(d?strip.filter(a=>a[0]<=d):[[0,40,'HTTP']]).map(([a,n,l])=>'<span class="l'+a+'" style="flex:'+n+'">'+l+' '+n+'</span>').join('')
 el('metrics').innerHTML=d===4?'MAC '+mac(i,6)+' → '+mac(i,0):d===3?fields[3]+' · Сумма '+framesBytes[i].slice(24,26).join(''):fields[d]
 const parts=el('parts')
 el('task').textContent=({add:'+ ДОБАВИТЬ СЛОЙ',take:'− РАЗОБРАТЬ СЛОЙ',send:'L1 · ФИЗИЧЕСКАЯ СРЕДА',ttl:'L3 · МАРШРУТИЗАЦИЯ',read:'L7 · ПРИЛОЖЕНИЕ',done:'★ ФИНИШ'})[mode]
 let instruction='',tip=''
 if(mode==='add'){
 instruction=node?'Выбери MAC следующего узла. Перетащи заголовок на пакет или нажми на него.':'Перетащи нужный блок на данные или нажми на него.'
 let options=node?[2,0,1]:[3,1,4,2].filter(a=>a>d)
 parts.innerHTML=options.map(a=>'<button class="handle l'+(node?4:a)+'" data-part="'+a+'">⠿ '+(node?'MAC '+mac(a,0):names[a])+'<b>'+(node?places[a+1]:'+'+(sizes[a]-sizes[a-1])+' Б')+'</b></button>').join('')
 tip=node?'Дальше по маршруту — '+places[node+1]+'. IP сервера остаётся прежним.':why[d+1]
 }else if(mode==='take'){
 instruction='Перетащи внешний заголовок в анализатор или нажми на его название.'
 parts.innerHTML='<div id="sink">↓ Сюда снятый слой</div>'
 tip=d===4?'Приёмник проверяет FCS и снимает заголовок и хвост кадра.':why[d]
 }else if(mode==='ttl'){
 instruction='Вычти один из TTL. Меняй биты вручную или используй кнопку.'
 parts.innerHTML='<output id="dec"></output><div class="bits"></div><button id="minus">− 1 от TTL</button><button id="check" class="primary">Применить →</button>'
 const bits=parts.querySelector('.bits')
 function paint(){el('dec').textContent='Было '+(64-i)+' → станет '+v;[...bits.children].forEach((b,k)=>{b.textContent=+(!!(v&(128>>k)));b.setAttribute('aria-pressed',b.textContent==='1')})}
 for(let k=0;k<8;k++){let b=document.createElement('button');b.setAttribute('aria-label','Разряд '+(128>>k));b.onclick=()=>{v^=128>>k;paint()};bits.append(b)}
 paint();on('minus',()=>{v=Math.max(0,v-1);paint()})
 on('check',()=>v===63-i?advance('TTL обновлён. Пересчитана сумма IPv4. TCP остался прежним.'):feedback(v?'Нужно '+(63-i)+'. Измени биты.':'При нуле пакет отбрасывается. Вернись к исходному TTL минус один.',true))
 tip='Слева бит с весом 128. В псевдозаголовке TCP нет TTL.'
 }else if(mode==='send'){
 instruction='Кадр готов. Отправь его на следующий остров или проверь, что будет при ошибке.'
 parts.innerHTML='<button class="primary" id="send">⚡ Передать → '+places[i+1]+'</button><button id="fault">Перевернуть бит в пути</button>'
 on('send',()=>advance('Получатель восстановил биты и проверил FCS. Кадр принят.'))
 on('fault',()=>{const bytes=framesBytes[i].slice(0,-4),old=bytes[60];bytes[60]=(parseInt(old,16)^1).toString(16).padStart(2,'0').toUpperCase();feedback('Байт 60 изменён: '+old+' → '+bytes[60]+'. Получена FCS '+framesBytes[i].slice(-4).join(' ')+', вычислена '+crc(bytes)+'. Кадр отброшен. Повтори отправку.',true);el('fault').disabled=true;el('send').textContent='Повторить без ошибки →'})
 tip='Сигнал кодирует весь кадр. Заголовок L1 не добавляется.'
 }else if(mode==='read'){
 instruction='Направь запрос обработчику по пути из первой строки HTTP.'
 parts.innerHTML='<button id="wrong">GET /home</button><button id="correct">GET /lab</button>'
 on('wrong',()=>feedback('Прочитай путь между GET и HTTP/1.1.',true));on('correct',()=>advance())
 tip='В этом примере нет отдельных конвертов L5 и L6.'
 }else{
 instruction='HTTP/1.1 200 OK · {"ok":true}'
 parts.innerHTML='<button class="primary" id="again">↻ Повторить маршрут</button><a href="quiz.html">★ Пройти квиз про ответ</a>'
 on('again',reset)
 tip='Три разных кадра. TTL 64 → 63 → 62. Все 82 байта TCP совпадают. Сравни участки ниже.'
 }
 el('instruction').textContent=instruction;feedback(tip)
 document.querySelectorAll('[data-part]').forEach(b=>{b.onclick=()=>{if(!suppress)act(+b.dataset.part)};b.onpointerdown=begin})
 inspect()
}
function act(a){
 const [mode,d,i]=steps[step]
 if(mode==='take'){
 if(a!==d)return feedback('Сначала сними внешний слой '+names[d]+'. Внутренние данные ещё не переданы дальше.',true)
 advance(['','Тег проверен, HTTP расшифрован.','TCP проверил сумму и собрал поток.','Пакет адресован серверу. Протокол 6 означает TCP.','Ethernet снят вместе с FCS. Внутри 102 байта IPv4.'][d])
 }else if(mode==='add'){
 if(step>4&&a!==i)return feedback('Этот MAC принадлежит другому участку. Следующий узел — '+places[i+1]+'.',true)
 if(step<=4&&a!==d+1)return feedback('Пока рано. '+why[d+1],true)
 advance(why[d+1])
 }
}
function begin(e){
 if(e.button!==0||drag)return
 const b=e.currentTarget
 b.setPointerCapture(e.pointerId)
 drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,target:el(steps[step][0]==='take'?'sink':'stack')}
}
document.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(!drag.copy&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
 if(!drag.copy){drag.copy=drag.b.cloneNode(true);drag.copy.classList.add('ghost');drag.copy.setAttribute('aria-hidden','true');document.body.append(drag.copy)}
 drag.copy.style.left=e.clientX+10+'px';drag.copy.style.top=e.clientY+6+'px'
 drag.target.classList.toggle('ready',drag.target.contains(document.elementFromPoint(e.clientX,e.clientY)))
})
function finish(e){
 if(!drag||drag.id!==e.pointerId)return
 const {b,copy,target}=drag;drag=null
 if(!copy)return
 copy.remove();target.classList.remove('ready');suppress=true;setTimeout(()=>suppress=false,0)
 if(e.type==='pointerup'&&target.contains(document.elementFromPoint(e.clientX,e.clientY)))act(+b.dataset.part)
}
document.addEventListener('pointerup',finish);document.addEventListener('pointercancel',finish)

function crc(bytes){
 let c=0xffffffff
 for(const byte of bytes){
  c^=parseInt(byte,16)
  for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0)
 }
 return [0,8,16,24].map(n=>((~c>>>n)&255).toString(16).padStart(2,'0').toUpperCase()).join(' ')
}
function inspect(snapshot=false){
 const [mode,d,i]=steps[step]
 const reached=start.filter(k=>max>=k).length
 el('hops').innerHTML=framesBytes.map((b,k)=>'<button class="'+(k===selected?'current':'')+'" '+(k>=reached?'disabled':'')+'>'+places[k]+' → '+places[k+1]+(k>=reached?'<code>Ждёт сборки кадра</code>':'<code>MAC '+mac(k,6)+'<br>→ '+mac(k,0)+'<br>TTL '+(64-k)+' · IPv4 '+b.slice(24,26).join('')+'<br>FCS '+b.slice(-4).join(' ')+'</code>')+'</button>').join('')
 ;[...el('hops').children].forEach((b,k)=>b.onclick=()=>{selected=k;el('hex').hidden=false;inspect(true)})
 const k=selected,b=framesBytes[k],partial=!snapshot&&d<4
 const data=partial?(d?b.slice([0,54,34,14,0][d],d===4?120:116):Array.from(new TextEncoder().encode('GET /lab HTTP/1.1\r\nHost: lab.example\r\n\r\n'),v=>v.toString(16).padStart(2,'0').toUpperCase())):b
 el('hex').innerHTML='<p>'+(partial?names[d]+' · текущая сборка':'Кадр '+(k+1)+(k?' · рамкой отмечены отличия от предыдущего кадра':''))+' · '+data.length+' Б</p><div class="bytes">'+data.map((v,j)=>{const pos=j+(partial?[0,54,34,14,0][d]:0),a=partial&&!d?0:pos<14||pos>=116?4:pos<34?3:pos<54?2:1;return '<span title="'+names[a]+' · байт '+j+'" class="l'+a+(!partial&&k&&v!==framesBytes[k-1][j]?' changed':'')+'">'+v+'</span>'}).join('')+'</div>'
 el('toggle').textContent=el('hex').hidden?'Показать байты':'Скрыть байты'
}
function reset(){max=0;el('hex').hidden=true;go(0)}
on('prev',()=>go(step-1));on('next',()=>go(step+1));on('reset',reset)
on('toggle',()=>{el('hex').hidden=!el('hex').hidden;selected=steps[step][2];inspect()})
el('scrub').oninput=e=>go(Math.min(max,+e.target.value))
try{
 const [current,limit]=JSON.parse(sessionStorage.getItem('osi-progress')||'[0,0]')
 if(Number.isInteger(current)&&Number.isInteger(limit)&&current>=0&&current<=limit&&limit<steps.length){step=current;max=limit}
}catch{}
render()
