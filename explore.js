(()=>{
const tabs=['Игра','Карта OSI','Байты','Маршрут','Сервер','Сигнал','Ответ']
const titles=['','Как устроен кадр','От байта к полю','Три кадра одного запроса','Что видит получатель','Биты на линии','Путь ответа']
const hashes=['game','map','bytes','route','server','signal','reply']
let tab=0,hop=0,pos=22,layer=3,observer=0,media=0,signal='01001101'.split(''),tick=0,timer=null
const root=el('explore')
const btn=(action,text,cls='')=>'<button type="button" class="'+cls+'" data-do="'+action+'">'+text+'</button>'
const group=(key,values,val)=>values.map((name,i)=>btn(key+':'+i,name,val===i?'chosen':'')).join('')
const note=s=>'<div class="callout">'+s+'</div>'
const row=(a,b)=>'<div class="detail"><b>'+a+'</b><code>'+b+'</code></div>'
const grid=(a,b)=>'<div class="layout"><section>'+a+'</section><section class="night">'+b+'</section></div>'
const hex=(start,end,i=hop)=>framesBytes[i].slice(start,end).join(' ')
const binary=h=>parseInt(h,16).toString(2).padStart(8,'0')
const attributes=[
[0,6,'MAC назначения','Приёмник текущего кадра. На первом участке это шлюз, на последнем — сервер.'],
[6,12,'MAC источника','Адрес передающего интерфейса на этом участке.'],
[12,14,'EtherType','08 00 указывает, что внутри находится IPv4.'],
[14,15,'Версия и IHL','Старшие четыре бита задают версию 4. Младшие — пять слов по 4 байта.'],
[15,16,'DSCP и ECN','Класс обслуживания и уведомление о перегрузке. Здесь оба равны нулю.'],
[16,18,'Длина IPv4','102 байта с заголовком IP. Ethernet и FCS не входят.'],
[18,20,'Идентификатор','Поле используется для сборки фрагментов. Здесь пакет не фрагментируется.'],
[20,22,'Флаги и смещение','DF установлен. Фрагментация запрещена, смещение нулевое.'],
[22,23,'TTL','Каждый из двух роутеров в этом опыте вычитает единицу. При исчерпании TTL пересылка прекращается.'],
[23,24,'Протокол','6 означает TCP. Для UDP было бы 17.'],
[24,26,'Сумма IPv4','Защищает от случайных ошибок в заголовке IPv4. Пересчитывается после изменения TTL.'],
[26,30,'IP источника','192.0.2.10 · компьютер с браузером. NAT выключен.'],
[30,34,'IP назначения','203.0.113.9 · сервер. Одинаков на всех трёх участках.'],
[34,36,'Порт источника','51514 · локальный порт клиента. Ответ вернётся на этот порт.'],
[36,38,'Порт назначения','443 · порт сервера. По одному номеру нельзя подтвердить HTTPS.'],
[38,42,'SEQ','1001 · номер первого байта полезной нагрузки TCP в этом сегменте.'],
[42,46,'ACK','7001 · следующий ожидаемый байт от сервера.'],
[46,48,'Длина и флаги TCP','Пять слов по 4 байта. Установлены PSH и ACK. PSH не определяет границы HTTP.'],
[48,50,'Окно TCP','8192 · значение поля окна до возможного масштабирования.'],
[50,52,'Сумма TCP','Покрывает псевдозаголовок и сегмент. TTL в расчёт не входит.'],
[52,54,'Срочный указатель','Флаг URG не установлен, поле не используется.'],
[54,55,'Внешний тип TLS','0x17 · application_data. Внутренний тип защищён.'],
[55,57,'Legacy Record Version','03 03 · поле совместимости. Версия TLS 1.3 согласована при рукопожатии.'],
[57,59,'Длина записи после заголовка','57 байт, включая тег. С пятью байтами заголовка запись занимает 62 байта.'],
[59,100,'Шифротекст','Зашифрованы 40 байт HTTP и один байт внутреннего типа. Сопоставлять отдельные байты с буквами запроса нельзя.'],
[100,116,'Тег AES-GCM','16 байт для проверки подлинности записи. Получатель проверяет тег перед передачей текста приложению.'],
[116,120,'FCS','CRC-32 кадра без последних четырёх байтов. Выявляет случайные ошибки при передаче.']]
function bytes(){
 const [a,b,name,description]=attributes.find(([s,e])=>s<=pos&&pos<e)
 const val=framesBytes[hop][pos],bits=binary(val)
 const cells=framesBytes[hop].map((v,j)=>'<button data-do="byte:'+j+'" aria-label="Байт '+j+', '+v+'" class="l'+(j<14||j>=116?4:j<34?3:j<54?2:1)+(j===pos?' pick':j>=a&&j<b?' related':'')+'">'+v+'</button>').join('')
 return grid('<h2>Ethernet II · 120 байт</h2><div class="bytes">'+cells+'</div>'+note('Выбери любой октет. Рамка объединяет байты поля. Нумерация с нуля, старший бит значения слева.'),'<small>БАЙТ '+pos+' · ПОЛЕ '+a+'–'+(b-1)+'</small><h2>'+name+'</h2><div class="giant">0x'+val+' <small>DEC '+parseInt(val,16)+'</small></div><div class="binary">'+[...bits].map(b=>'<span>'+b+'</span>').join('')+'</div><p>'+description+'</p>'+note('Этот байт по участкам<br><b>'+framesBytes.map(f=>f[pos]).join(' → ')+'</b>')+'<div class="flex">'+btn('byte:'+Math.max(0,pos-1),'← Байт')+btn('byte:'+Math.min(119,pos+1),'Байт →')+'</div>')
}
const levels=['L1 · Сигнал','L2 · Ethernet II','L3 · IPv4','L4 · TCP','TLS 1.3','L5–L6 · Функции','L7 · HTTP']
const detail=[
'Физический уровень кодирует и передаёт биты кадра. Приёмник восстанавливает такт и данные. Отдельный заголовок L1 к длине кадра не прибавляется.',
'MAC определяет местного получателя. В конце кадра расположена FCS. На маршрутизаторе эта оболочка снимается и создаётся заново.',
'IPv4 задаёт адреса конечных узлов. Роутер сверяет адрес назначения с таблицей маршрутов и меняет TTL.',
'TCP доставляет упорядоченный поток байтов между сокетами. В этом опыте одна запись TLS поместилась в один сегмент.',
'Запись включает заголовок, шифротекст и тег. У TLS есть настоящая граница записи, универсального номера OSI у него нет.',
'Управление диалогом и преобразование представления часто выполняют библиотеки приложения. Cookie и JSON не создают обязательных оболочек L5 и L6.',
'HTTP задаёт смысл сообщения. После проверки записи сервер получает метод GET, путь /lab и заголовок Host.']
function mapView(){
 let inner='<div class="packet">▧ Шифротекст с тегом · 57 Б</div>'
 for(let k=4;k>=0;k--)inner='<div class="unit '+(k?'l'+(5-k):'outer')+'"><div class="cap">'+btn('layer:'+k,levels[k],layer===k?'chosen':'')+'<span>'+(k?[120,102,82,62][k-1]+' Б':'Медь')+'</span></div>'+inner+'</div>'
 return grid(inner+'<div class="pills">'+[5,6].map(k=>btn('layer:'+k,levels[k],layer===k?'chosen':'')).join('')+'</div>', '<small>МОДЕЛЬ OSI / СТЕК TCP/IP</small><h2>'+levels[layer]+'</h2><p>'+detail[layer]+'</p>'+[note('Биты → символы → сигнал'),row('MAC цели',mac(hop,0)),row('TTL',64-hop),row('Порты','51514 → 443'),row('Длина','5 + 41 + 16 Б'),'<div class="summary">L5 · состояние диалога<br>L6 · формат, кодировка, сжатие</div>',row('Запрос','40 Б')][layer]+'<div class="flex">'+(layer===0?btn('tab:5','Посмотреть сигнал'):layer>4?btn('tab:4','На сервер'):btn('byte:'+([0,0,22,34,54][layer]),'К байтам поля →'))+'</div>'+note('Приём идёт от сигнала к данным. При отправке порядок обратный. Размер прямоугольников условный.'))
}
function routeView(){
 return '<div class="comparison">'+framesBytes.map((f,i)=>'<section class="'+(i===hop?'night':'')+'"><small>УЧАСТОК 0'+(i+1)+'</small><h2>'+places[i]+' → '+places[i+1]+'</h2><div class="giant">'+(64-i)+' <small>TTL</small></div>'+row('MAC от',mac(i,6))+row('MAC к',mac(i,0))+row('Сумма IPv4',hex(24,26,i))+row('Сумма TCP',hex(50,52,i))+row('FCS',hex(116,120,i))+btn('frame:'+i,'Сравнить байты')+'</section>').join('')+'</div>'+note('Адреса 192.0.2.10 → 203.0.113.9 и все 82 байта TCP совпадают. Меняются адреса Ethernet, TTL, сумма IPv4 и FCS. На первом участке сравнение ведётся со вторым.')+diff()
}
function diff(){
 const other=hop?hop-1:1,lo=Math.min(hop,other),hi=lo+1
 return '<div class="flex">'+framesBytes[lo].map((v,j)=>v===framesBytes[hi][j]?'':btn('byte:'+j,'№'+j+' · '+v+' → '+framesBytes[hi][j],'l'+(j<14||j>=116?4:3))).join('')+'</div>'
}
function server(){
 const open=observer===1
 return grid('<h2>Одна запись · три взгляда</h2><div class="pills">'+group('observer',['Провайдер','Сервер','Ошибка тега'],observer)+'</div><div class="terminal">'+(open?'GET /lab HTTP/1.1↵\nHost: lab.example↵\n↵':hex(54,59)+'\n\n'+hex(59,100)+'\n\n'+hex(100,116))+'</div>'+note(open?'↵ обозначает CRLF. Из 41 байта один задаёт внутренний тип 0x17. В HTTP передано 40 байт.':'Сверху вниз — заголовок 5 Б, шифротекст 41 Б и тег 16 Б. Вариант ошибки моделирует отказ проверки, показаны исходные байты.'),'<small>TLS 1.3 · AES-128-GCM</small><h2>'+['Без ключей','Тег проверен','Запись отклонена'][observer]+'</h2><p>'+['По заголовкам можно считать сегменты и байты. Число запросов к /lab нельзя узнать из одного счётчика порта 443.','TCP собрал поток. TLS передал приложению открытые данные. HTTP выбирает обработчик по первой строке.','Даже при верных суммах на других уровнях ошибка аутентификации не позволяет передать данные HTTP.'][observer]+'</p>'+row('Порт','443')+row('HTTP',open?'GET /lab':'Недоступен')+'<div class="flex">'+btn(open?'tab:6':'observer:1',open?'Собрать ответ →':'Показать на сервере')+'</div>')
}
function player(n){
 return '<section class="player">'+btn('back','◀')+btn('play',timer?'Ⅱ Пауза':'▶ Пуск','primary')+btn('forward','▶')+'<input type="range" min="0" max="'+(n-1)+'" value="'+tick+'" aria-label="Позиция воспроизведения"><b>'+(tick+1)+' / '+n+'</b></section>'
}
function signalView(){
 let path='',last='',labels=''
 const count=media===2?4:8
 for(let i=0;i<count;i++){
 const w=640/count,x=i*w
 const v=media===2?signal.slice(i*2,i*2+2).join(''):signal[i]
 labels+='<path d="M'+x+' 0V200" stroke="#7f75a4" stroke-dasharray="4 5"/><text x="'+(x+w/2)+'" y="27" text-anchor="middle" fill="white" font-size="21">'+v+'</text>'
 if(!media){let y=+v?154:62;path+=(i?'V':'M0 ')+y+'h40V'+(216-y)+'h40'}
 if(media===1)path+=(i?'V':'M0 ')+(+v?62:154)+'h80'
 if(media===2){let ang=parseInt(v,2)*Math.PI/2+Math.PI/4;for(let j=0;j<=80;j++)path+=(i||j?'L':'M')+(x+j*2)+' '+(108-48*Math.sin(ang+Math.PI*j/20)).toFixed(2)}
 }
 const w=640/count
 return grid('<h2>Редактор битов</h2><div class="flex">'+signal.map((v,i)=>btn('bit:'+i,v,'key '+(+v?'l3':''))).join('')+'</div><svg class="scope" viewBox="0 0 640 200" role="img" aria-label="Сигнал для '+signal.join('')+'"><rect x="'+(tick*w)+'" width="'+w+'" height="200" fill="#493680"/>'+labels+'<path d="'+path+'" stroke="#bdfa71" stroke-width="4" fill="none"/></svg><div class="pills">'+group('media',['Медь','Оптика','Радио'],media)+'</div>','<small>ПРИЁМНИК · СИМВОЛ '+(tick+1)+'</small><h2>'+['10BASE-T','Два уровня света','Четыре фазы'][media]+'</h2><p>'+['В середине бита переход вверх означает 1, вниз — 0. На границах битов возможны дополнительные переходы.','Условная модель. Высокая интенсивность соответствует единице, низкая — нулю.','Учебная QPSK. Парам 00, 01, 10 и 11 соответствуют фазы 45°, 135°, 225° и 315°.'][media]+'</p>'+row('Восстановлено',signal.slice(0,(tick+1)*(media===2?2:1)).join(''))+note('Измени любой бит. Время замедлено, синхронизация уже выполнена. Показан отдельный учебный фрагмент.'))+player(count)
}
function reply(){
 const t=['Ответ HTTP','Защита TLS','Сегмент TCP','Пакет IPv4','Кадр Ethernet','Сигнал','Кадр Ethernet','Пакет IPv4','Сегмент TCP','Защита TLS','Ответ HTTP','Объект JSON']
 const d=Math.min(tick,10-tick),size=[82,104,124,144,162]
 let s=d<=0?'<div class="terminal">'+(d===0?'HTTP/1.1 200 OK\nContent-Type: application/json\nContent-Length: 11\n\n':'')+'{"ok":true}</div>':'<div class="packet">▧ Защищённое содержимое</div>'
 for(let k=1;k<=Math.min(d,4);k++)s='<div class="unit l'+k+'"><div class="cap">'+names[k]+'<span>'+size[k]+' Б</span></div>'+s+'</div>'
 if(d===5)s='<div class="unit outer">L1 · передача сигнала'+s+'</div>'
 return grid('<h2>'+t[tick]+'</h2>'+s,'<small>'+(tick<5?'СЕРВЕР':tick===5?'КАНАЛЫ И МАРШРУТИЗАТОРЫ':'БРАУЗЕР')+'</small><div class="giant">'+(d<0?11:size[Math.min(d,4)])+' Б</div><p>'+['Заголовочная часть с первой строкой и пустой строкой занимает 71 байт. Тело — 11 байт.','TLS добавляет внутренний тип, тег и заголовок записи.','Порты развернулись. Сервер отправляет с 443 на 51514.','У ответа свои адреса источника и назначения, свой начальный TTL 64.','MAC указывает на ближайший шлюз.','На каждом участке передаётся новый кадр. Два роутера уменьшают TTL до 62. Размер показан для MAC-кадра.','Браузерный компьютер принимает кадр, сетевой адаптер проверяет FCS.','IP передаёт полезную нагрузку TCP.','TCP выдаёт упорядоченные байты записи. Следующий ACK клиента — 7105.','Успешная проверка тега позволяет открыть ответ.','HTTP читает статус и выделяет тело согласно Content-Length.','Приложение декодирует UTF-8 и читает логическое значение true.'][tick]+'</p>'+row('TCP','443 → 51514')+row('SEQ / ACK','7001 / 1063')+note('Ответ представлен по длинам. Два промежуточных хопа свёрнуты в шаг передачи.'))+player(12)
}
function stop(){clearInterval(timer);timer=null}
function limit(){return tab===6?11:media===2?3:7}
function draw(){
 el('game').hidden=!!tab;root.hidden=!tab
 el('tabs').innerHTML=group('tab',tabs,tab)+'<a href="map.html">7 эскизов ↗</a>'
 if(!tab)return
 let switcher=tab<=3?'<div class="chooser">'+group('hop',['ПК → R1','R1 → R2','R2 → Сервер'],hop)+'</div>':''
 root.innerHTML='<div class="top"><div><small>ЛАБОРАТОРИЯ · ШАГ ИГРЫ '+step+' / 18</small><h1>'+titles[tab]+'</h1></div>'+switcher+'</div>'+[null,mapView,bytes,routeView,server,signalView,reply][tab]()
 const slider=root.querySelector('input')
 if(slider)slider.oninput=e=>{stop();tick=+e.target.value;const panel=root.querySelector('.layout');const tmp=document.createElement('div');tmp.innerHTML=tab===5?signalView():reply();panel.replaceWith(tmp.firstChild);slider.nextElementSibling.textContent=(tick+1)+' / '+(limit()+1);root.querySelector('[data-do=play]').textContent='▶ Пуск'}
}
function change(n){
 if(!tab){hop=steps[step][2];layer=[6,4,3,2,1][steps[step][1]];observer=step>=17?1:0;pos=[59,54,34,22,0][steps[step][1]]}
 stop();tab=n;tick=0;draw()
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-do]')
 if(!target)return
 const [action,num]=target.dataset.do.split(':'),k=+num
 const playing=!!timer
 stop()
 if(action==='tab'){change(k);history.replaceState(null,'','#'+hashes[tab]);return}
 if(action==='hop'||action==='frame')hop=k
 if(action==='layer')layer=k
 if(action==='observer')observer=k
 if(action==='byte'){pos=k;tab=2;history.replaceState(null,'','#bytes')}
 if(action==='media'){media=k;tick=0}
 if(action==='bit')signal[k]=signal[k]==='0'?'1':'0'
 if(action==='back')tick=Math.max(0,tick-1)
 if(action==='forward')tick=Math.min(limit(),tick+1)
 if(action==='play'&&!playing){
 if(tick===limit())tick=0
 timer=setInterval(()=>{tick++;if(tick>=limit())stop();draw()},1050)
 }
 draw()
 if(action==='frame')root.querySelector('.flex').scrollIntoView({block:'nearest'})
 document.querySelector('[data-do="'+target.dataset.do+'"]')?.focus({preventScroll:true})
})
el('reset').addEventListener('click',()=>{change(0);history.replaceState(null,'','#game')})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){stop();draw()}})
change(Math.max(0,hashes.indexOf(location.hash.slice(1))))
})()
