'use strict';
window.XIII=(()=>{
const lines=["Брат, я тебя на пять минут оставил. Что опять случилось?","Ты пока беги, я ему объясню, как надо себя вести.","Я вообще-то за справкой пришёл.","Сейчас мы ему проведём открытый урок физкультуры.","Брат, ты мне скажи, ты специально его каждый раз находишь?","А куда мы так торопимся? Пара ещё не закончилась.","Латифова своего позови, я с ним ещё не договорил.","Я тебя по запаху энергетика найду.","Ты думал, я забыл про твою задолженность?","Вылезай из шкафа. Я сам здесь когда-то учился.","Брат, не открывай! Я ещё вообще не приехал!","Брат, открывай, я пришёл помочь.","Брат, отойди!"];
const units=['Столовая','Бассейн','Котельная','Актовый зал','Медфак','Библиотека','Кабинет ректора','Парковка','Стеклянный мост','Тринадцатый этаж'];
const monsters=['Лже-Латифов','Физрук','Слепой профессор','Уборщица','Вечный студент','Библиотекарша','Двойник','Человек без лица','Математик','Ректор'];
const tests=['Электрощит','Расписание','Связка ключей','Генератор','Ультрафиолет','Экзамен','Ведомость','Фотография','Радиоприёмник','Два коридора'];
const fullChallenge='Девятый вал';
const trials=['Одна жизнь|Поражение стирает прогресс этого забега по десяти главам.','Слепая ночь|Почти нет света. Фонарь работает 45 секунд на этаж.','Не оглядывайся|Резко обернёшься — враги ускорятся.','Последний вдох|В шкафу зажимай дыхание пробелом или кнопкой. Запас ограничен.','Проклятый этаж|Каждую минуту проходы меняются местами.','Тишина|Бег и сирена вызывают подкрепление.','Предательство|Встречай двух Латифовых. Настоящий оставляет следы.','Затопление|Вода поднимается. У тебя 150 секунд на локацию.','Безумие|Двери и люди иногда оказываются миражами.'];
const tools=['Баллончик|Ослепляет врагов прямо перед тобой в радиусе 5 м.','Сирена|Оглушает всех рядом. Очень громко!','Дым|Скрывает на 8 секунд.','Зеркальце|Смотри назад и за угол. Нажми ещё раз, чтобы убрать.','Датчик|Отмечает угрозы на плане 30 секунд.','Манекен|Оставляет ложную цель на 12 секунд.','Клин|Преграждает путь врагам. Ректор может выбить дверь.','УФ-фонарь|Проявляет тайники и надписи.','Растяжка|Звон банок предупредит о появлении врага.','Пульт|Переключает свет и закрывает или открывает решётки.'];
const endings=['Вся группа в сборе','Ночная смена','Под маской','Ведомость закрыта','Ректор Латифов'];
const trophies=[];
const badge=(event,label,n=1,desc='')=>trophies.push({event,label,n,desc});
for(const [e,label,n,d] of [
['heroCall','Латифов, родной',10,'Позови Латифова или дай команду «За мной»'],['closet','Я здесь живу',180,'Проведи 180 секунд в шкафах'],['distance','Кандидат в мастера спорта',10000,'Преодолей 10 км'],['perfect','Отличник',1,'Реши десять разных заданий без подсказок'],['clown','Главный клоун',1,'Найди все 10 приколов и закрой новую зачётку'],['pet','Кошачий авторитет',100,'Погладь кота 100 раз'],['death','Вечный второкурсник',50,'Попадись 50 раз'],['fridge','Последний пельмень',1,'Найди холодильник'],['alone','Сам разберусь',1,'Останови ректора без помощи героя'],['hell','Легенда Дагестана',1,'Пройди все 10 глав в режиме «'+fullChallenge+'»'],['degree','Диплом не куплен',1,'Заверши кампанию без навигатора'],['shoe','Мама пришла',1,'Найди легендарную тапочку'],['calm','Невозмутимый',5,'Выдержи 5 испугов подряд без урона'],['phone','Абонент недоступен',1,'Набери смотрителя с его телефона'],
['run','Сюжет открыт',1,'Начни новую главу'],['win','По ту сторону',1,'Найди выход'],['old','Первый корпус',1,'Пройди классическую игру'],['daily','В срок',1,'Выиграй испытание дня'],['edited','Архитектор',1,'Пройди свой уровень'],['saved','Крупным планом',1,'Сохрани кадр'],['shop','Стипендия',1,'Купи предмет'],['miles','Марафон',25,'Закончи 25 глав'],['friend','Не бросаем своих',1,'Спаси первого студента'],['allSafe','Староста',1,'Найди всех студентов в одной кампании'],['vault','Плёнка не горит',10,'Собери десять разных улик'],['hard','На грани',1,'Заверши главу с тремя усложнениями'],['jokes','Праздник в деканате',10,'Получи 10 новых зачётов'],['pelmeni','Диплом с бульоном',1,'Выиграй в автомате'],['heroStage','Первый раунд'],['heroWin','Чемпион'],['heroThrow','Ковёр вызывает'],['heroSweep','Сбил с ног'],['heroCounter','Ответный ход'],['heroRevive','Живее всех'],['heroCoat','Без пиджака'],['heroBreak','Сквозь стену'],['heroFinisher','Финишёр'],['heroHandshake','Знакомы'],['heroFlip','Высший пилотаж'],['heroAssist','Хорошая поддержка'],['heroUltimate','Брат, отойди'],['netPlay','Перекличка'],['netWin','Победа в сети'],['netSave','Спасатель'],['netGive','Держи'],['netGhost','Посмертно'],['netBetray','Свой среди чужих'],['netCatch','Поймал'],['netPower','Есть питание']])badge(e,label,n,d);
[units,tests,tools,trials,endings,['Знакомство','Ищу пару','Родительский чат','По причёске','Открытка','Караоке','В эфире','Вкусный приз','Стена позора','Нажал-таки'],['Сальто','Кожура','Занято!','Звонок мамы','Автомат','Кот в лифте','Отчислен','Пельмень','Подержи','Наблюдатель'],monsters].forEach((a,i)=>a.forEach((v,j)=>badge(['floor','test','tool','trial','finish','joke','gag','encounter'][i]+(i===5?61+j:i===6?71+j:j),['Выход','Зачёт','Снаряжение','Испытание','Финал','404','Пасхалка','Встреча'][i]+' · '+v.split('|')[0])));
badge('master','Декан в шоке',1,'Собери все остальные награды');
const byEvent=new Map(trophies.map(b=>[b.event,b]));
let data={points:0,xp:0,log:{},won:{},collection:{},deaths:[],look:'black',lamp:'milk',owned:['black','milk'],best:{},routes:{},lockers:{},cart:null};
try{Object.assign(data,JSON.parse(localStorage.getItem('k13.campus13')||'{}'))}catch{}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let saveTimer,toastTime,voiceTime,voice,ctx,root,active='',flags=Array(9).fill(false),session,tab,stage,editor,custom,playAudio,elapsed0;
function save(){try{localStorage.setItem('k13.campus13',JSON.stringify(data))}catch{}}
function defer(){if(!saveTimer)saveTimer=setTimeout(()=>{saveTimer=0;save()},1200)}
addEventListener('pagehide',save);
function tip(txt,id='medal13',ms=3000){
 let t=document.getElementById(id);if(!t){t=document.createElement('div');t.id=id;document.body.append(t)}
 t.textContent=txt;t.hidden=false;clearTimeout(t.timer);t.timer=setTimeout(()=>t.hidden=true,ms)
}
function award(e,n=1){
 if(!n)return;
 data.log[e]=(data.log[e]||0)+n;defer();
 const b=byEvent.get(e);if(!b||data.won[e]||data.log[e]<b.n)return;
 data.won[e]=Date.now();data.xp+=35;data.points+=8;
 tip('★  '+b.label+'   ·   +8 ЗБ');
 if(e==='heroFlip')award('gag71');if(e==='heroCoat')award('gag79');
 if(/^gag|^joke/.test(e)&&Array.from({length:10},(_,i)=>data.won['gag'+(i+71)]&&data.won['joke'+(i+61)]).every(Boolean))award('clown');
 if(e!=='master'&&trophies.slice(0,-1).every(b=>data.won[b.event]))award('master');
 save()
}
function death(cause){data.deaths.unshift(cause);data.deaths.length=Math.min(25,data.deaths.length);data.log.calm=0;award('death');save()}
function silence(){voice?.pause();voice=null;const t=document.getElementById('speech13');if(t)t.hidden=true}
function speak(i){
 silence();tip((i>=5&&i<=9?'Смотритель   /   ':'Латифов   /   ')+lines[i],'speech13',i===12?2100:4550);
 if(!ctx?.muted()&&playAudio!==false){voice=new Audio('voice/x'+i+'.mp3?v=13');voice.volume=.9;voice.play().catch(()=>{})}
}
const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10),daySeed=()=>Math.floor((Date.now()+10800000)/86400000);
function daily(){let d=daySeed();return{level:d%10,flags:flags.map((_,i)=>i===1+d%8||i===1+(d+3)%8),seed:d*531,daily:today()}}
function randomSeed(){return Math.floor(Math.random()*2147483647)}
const menu=(action,title,sub,cls='')=>'<button class="x13btn '+cls+'" data-x="'+action+'"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
const mainTabs=[['case','Кампания'],['test','Испытания'],['hero','Латифов'],['net','Онлайн'],['fun','Хахашки'],['record','Зачётка'],['shop','Магазин'],['work','Редактор']];
function show(k='case',html){
 active='hub';tab=k;silence();ctx.sound.pause(true);
 root.hidden=false;let r=Object.keys(data.won).length;
 let content=html||'';
 if(k==='case'){
   let c=data.cart;
   content='<div class="x13intro"><div class="x13sub">ДЕЛО 13 &nbsp; / &nbsp; 10 ГЛАВ</div><h2>Пропавшая группа</h2><p>Тринадцать лет назад на перекличку не явилась целая группа. В журнале стоят все подписи. Одна из них твоя.</p></div><div class="x13cols">'+(c?menu('continue','Продолжить · '+(c.level+1)+'/10',units[c.level]+' · с начала главы','bright'):'')+menu('start',c?'Начать заново':'Начать расследование','Десять локаций · пять финалов',c?'':'bright')+menu('intro','Ночь исчезновения','Пролог · за 13 лет до событий')+menu('guide','Как выжить','Управление и снаряжение')+menu('heroPlay','Брат, отойди','Отдельная глава Латифова')+'</div><h3>Одиночные вылазки</h3><div class="x13cols">'+units.map((u,i)=>menu('solo'+i,(i===9?'13':('0'+(i+1)))+'　'+u,monsters[i]+' · '+tests[i],data.won['floor'+i]?'passed':'')).join('')+'</div>'
 }else if(k==='test'){
   const d=daily(),all=flags.every(Boolean);
   content='<h2>Испытания</h2>'+menu('daily','Сегодня · '+units[d.level],d.flags.map((f,i)=>f?trials[i].split('|')[0]:'').filter(Boolean).join(' + ')+(data.best[d.daily]?' · '+data.best[d.daily].toFixed(1)+' с':''),'teal')+'<h3>Выбери правила кампании</h3><div class="x13cols">'+trials.map((v,i)=>{const [a,b]=v.split('|');return menu('flag'+i,(flags[i]?'✓ ':'＋ ')+a,b,flags[i]?'passed':'')}).join('')+menu('all',fullChallenge,all?'Снять все условия':'Включить девять усложнений сразу',all?'bright':'danger')+'</div><div class="x13stick">'+menu('startHard',all?'Начать · '+fullChallenge:'Начать · '+flags.filter(Boolean).length+' из 9',null,'bright')+'</div>'
 }else if(k==='record'){
   content='<h2>Зачётка</h2><p>'+r+' из '+trophies.length+' достижений · '+data.xp+' опыта · '+(Object.keys(data.collection).length)+' из 10 улик</p><div class="x13cols">'+menu('board','Таблица рекордов','Сетевые результаты')+menu('archive','Архив группы','Дневники, снимки и кассеты')+menu('gallery','Концовки','Сколько тайн ты раскрыл')+menu('voices','Фонотека','Фразы Латифова и Смотрителя')+'</div><h3>Достижения</h3><div class="x13cols">'+trophies.map(b=>'<div class="x13btn '+(data.won[b.event]?'passed':'')+'"><b>'+(data.won[b.event]?'★ ':'')+b.label+'</b><small>'+(b.desc||(b.event.startsWith('hero')?'Глава Латифова':b.event.startsWith('net')?'Сетевая игра':''))+' '+Math.min(Math.floor(data.log[b.event]||0),b.n)+' / '+b.n+'</small></div>').join('')+'</div>'
 }else if(k==='shop'){
 content='<h2>Магазин</h2><p>За каждое достижение начисляются 8 зачётных баллов. Новые костюмы доступны в главе Латифова. Цвет луча меняется во втором корпусе.</p><div class="x13cols">'+skins.map(([id,n,c,cat],i)=>menu('buy'+i,n,data[cat]===id?'Надето':data.owned.includes(id)?'Выбрать':c+' ЗБ',data[cat]===id?'passed':'')).join('')+'</div>'
 }else if(k==='guide'){
 content='<h2>Как выжить</h2><p>В каждой главе нужна печать. Найди оранжевый терминал, реши задание и вернись к зелёному лифту. Спасай студентов, собирай белые улики и ищи секреты под ультрафиолетом. Разные выборы открывают разные финалы.</p><p>WASD — движение, веди мышью по горизонтали в центре экрана для поворота, L — скрыть или вернуть курсор, Shift — бег, R — включить или выключить постоянный бег, C — красться, E — действие, F — фонарь, Q — использовать предмет, I — сумка, M — карта, H — Латифов, K — снимок, V — видеорегистратор, P — пауза. Пробел — задержать дыхание в укрытии. На телефоне двигайся левым стиком, смотри движением пальца по правой части экрана.</p><div class="x13cols">'+tools.map((s,i)=>menu('case',(i+1)%10+' · '+s.split('|')[0],s.split('|')[1])).join('')+'</div>'
 }else if(k==='voices')content='<h2>Фонотека</h2><div class="x13cols">'+lines.map((l,i)=>menu('speak'+i,'▷ '+(i>=5&&i<10?'Смотритель':'Латифов'),l)).join('')+'</div>';
 else if(k==='archive')content='<h2>Архив группы</h2>'+units.map((u,i)=>data.collection[i]?menu('tape'+i,u,data.collection[i]):'<p>'+u+'　/　плёнка не найдена</p>').join('');
 else if(k==='gallery')content='<h2>Финалы</h2>'+endings.map((n,i)=>'<h3>'+(data.won['finish'+i]?n:'???')+'</h3>').join('');
 else if(k==='fun')content='<h2>Комната 404</h2><p>Выбери занятие. Все розыгрыши и звонки вымышлены.</p><div class="x13cols">'+menu('jokes','Интернет 2007','Десять новых аттракционов','bright')+menu('cat','Кафедра хахашек','Кот, лента, открытки и таксофон')+'</div>';
 else if(k==='hero')content='<h2>Брат, отойди</h2><p>У Латифова своё дело во втором корпусе. Возьми на себя управление героем или прикрывай его во время поединка.</p>'+menu('heroPlay','Глава Латифова','Открыть','bright')+menu('shop','Сменить костюм','Перейти в магазин');
 else if(k==='net')content='<h2>Играть с друзьями</h2><p>Открой лобби и выбери способ соединения. Для голоса нужен доступ к микрофону. Качество связи зависит от сети участников.</p>'+menu('link','Сетевая игра','Создать или найти комнату','bright')+menu('board','Рекорды','Общая таблица игроков');
 root.innerHTML='<div class="x13shell"><header><button data-x="exit">‹　КОРПУС 13</button><span>УР. '+(1+Math.floor(data.xp/250))+'　·　'+data.points+' ЗБ</span></header><nav>'+mainTabs.map(([id,title])=>'<button data-x="'+id+'" class="'+(k===id?'active':'')+'">'+title+'</button>').join('')+'</nav><main>'+content+'</main></div>';
 root.querySelector('nav .active')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
const skins=[['black','Чёрный костюм',0,'look'],['blue','Синяя форма',35,'look'],['red','Бордовая форма',70,'look'],['milk','Лунный луч',0,'lamp'],['ice','Ледяной луч',20,'lamp'],['gold','Янтарный луч',55,'lamp'],['rose','Красный фильтр',85,'lamp']];

const symbols={'.':'Проход','#':'Стена','+':'Мебель',P:'Старт',E:'Лифт',X:'Противник',O:'Задание',R:'Студент',A:'Улика',H:'Шкаф',J:'Секрет',B:'Сумка'};
let brush='#';
function valid(g){
 if(typeof g!=='string'||g.length!==221||![...g].every(s=>symbols[s]))return false;
 for(const k of 'PEXO')if(g.split(k).length!==2)return false;
 const seen=new Set([g.indexOf('P')]);
 for(const j of seen)for(const d of [1,-1,17,-17])if(g[j+d]&&!['#','+'].includes(g[j+d]))seen.add(j+d);
 return [...g].every((v,i)=>i<17||i>=204||i%17===0||i%17===16?v==='#':v==='#'||v==='+'||seen.has(i))
}
function edit(){
 if(!editor){
 const [id,...s]=location.hash.slice(1).split(':');
 const g=s.join('').replaceAll('_','#').replaceAll('-','+');
 editor=valid(g)&&/^map[0-9]$/.test(id)?{level:+id[3],g}:data.draft||{level:0,g:Case13.grid(0,177)}
 }
 show('work','<h2>Свой корпус</h2><div class="x13edit"><div id="x13mesh"></div><div><p>Выбери инструмент и коснись клетки. Старт, лифт, задание и охотник переносятся одним нажатием.</p><div id="x13palette">'+Object.entries(symbols).map(([v,n])=>menu('paint'+v,v+' '+n,'',v===brush?'passed':'')).join('')+'</div><select id="x13style">'+units.map((u,i)=>'<option value="'+i+'" '+(editor.level===i?'selected':'')+'>'+u+'</option>').join('')+'</select><div class="x13cols">'+menu('try','Играть',null,'bright')+menu('share','Ссылка')+menu('reset','Новый план')+menu('store','Сохранить')+'</div><p id="x13valid"></p></div></div>');
 root.querySelector('#x13style').onchange=e=>editor.level=+e.target.value;
 drawEdit()
}
function drawEdit(){
 root.querySelector('#x13mesh').innerHTML=Array.from(editor.g,(v,i)=>'<button data-x="tile'+i+'" class="'+(v==='#'?'wall':v==='+'?'prop':v==='.'?'path':'pin')+'">'+(v==='#'||v==='.'?'':v)+'</button>').join('');
 root.querySelector('#x13valid').textContent=valid(editor.g)?'Все точки доступны.':'Открой проход ко всем клеткам и проверь P, E, O и X.'
}
function open(opts,k){
 ctx=opts;
 if(!root){root=document.createElement('section');root.id='x13';document.body.append(root);root.onclick=e=>{let b=e.target.closest('[data-x]');if(b)action(b.dataset.x)}}
 if(k==='work')edit();else if(k==='jokes')action('jokes');else show(k||'case')
}
function leave(){active='';root.hidden=true;silence();ctx.exit()}
function viewTape(i){
 const text=i<0?'2013 год. Дежурный отвёл студентов в подвал во время учебной тревоги. Дверь на лестнице закрылась сама. Только один из группы вернулся. Он больше не снимает форму смотрителя.':data.collection[i];
 show('clip','<div class="x13film"><canvas width="720" height="320"></canvas><div class="x13sub">VHS　/　'+(i<0?'ПРОЛОГ':units[i])+'</div><p>'+esc(text)+'</p>'+menu(i<0?'case':'archive','Назад')+'</div>');
 playback(root.querySelector('canvas'),i)
}
function playback(c,i){
 let t0=performance.now(),g=c.getContext('2d');
 function play(t){if(!c.isConnected)return;let a=(t-t0)/1000,k=a%9;
 g.fillStyle='#0c1919';g.fillRect(0,0,720,320);
 const v=360+Math.sin(k*2)*4;
 for(let j=0;j<20;j++){
 let w=90+Math.pow(1.17,j+k%1)*14;
 g.strokeStyle='rgba(183,225,199,'+(1-j/21)*.35+')';g.strokeRect(v-w,145-w*.45,w*2,w*1.1)
 }
 g.fillStyle='#69958b';g.fillRect(v-51,72,102,148);g.fillStyle='#233632';g.fillRect(v-47,76,94,142);
 for(let j=0;j<5;j++){let x=v+Math.sin(k*.7+j)*(.5+j)*28,y=192+9*j,m=1+(k+j*.3)*.17;g.fillStyle='#040d0d';g.beginPath();g.arc(x,y-48*m,6*m,0,7);g.fill();g.fillRect(x-9*m,y-42*m,18*m,30*m);for(let z of [-1,1])g.fillRect(x+z*(4+Math.sin(k*8)*3)*m-2*m,y-13*m,5*m,14*m)}
 g.fillStyle='rgba(0,0,0,.33)';for(let j=0;j<320;j+=3)g.fillRect(0,j,720,1);
 for(let j=0;j<42;j++){g.fillStyle='rgba(220,255,235,'+Math.random()*.23+')';g.fillRect(0,Math.random()*320,720,Math.random()*3)}
 g.fillStyle='#eef8ee';g.font='19px monospace';g.fillText('▶ PLAY   13.11.2013     CAM '+(i+2)+'     00:0'+Math.floor(k),26,41);
 requestAnimationFrame(play)
 }requestAnimationFrame(play)
}
function start(opt){
 silence();active='play';root.hidden=true;ctx.sound.start();ctx.sound.pause(false);award('run');
 const s=session=JSON.parse(JSON.stringify(opt));if(s.campaign){data.cart=s;save()}
 stage=Case13.play({...ctx,s,award,save,death,tip,speak,silence,playback,data,units,tests,tools,monsters,endings,finish:outcome})
}
function campaign(hard=false){
 const opt={level:0,campaign:true,flags:hard?[...flags]:flags.map(()=>false),seed:randomSeed(),friends:[],notes:[],spent:0};
 if(data.cart){custom=opt;return show('confirm','<h2>Новый забег</h2><p>Ты сейчас в главе «'+units[data.cart.level]+'». Начать заново? Останутся улики в архиве, уровень и награды.</p>'+menu('replace','Начать заново',null,'bright')+menu('case','Отмена'))}
 start(opt)
}
let next,retry;
function outcome(o){
 stage=null;const s=session;silence();if(o.home){show(s.editor?'case':s.daily?'test':'case');return}
 let title='Отчислен',msg=o.reason||'',sub='',win=o.won;
 retry=s;next=null;
 if(win){
   title=o.ending>=0?endings[o.ending]:'Глава пройдена';
   if(!s.editor&&!s.intro){
     award('floor'+s.level);award('win');award('miles');data.points+=12;data.xp+=75;
     if(s.flags.filter(Boolean).length>=3)award('hard');
     s.flags.forEach((v,i)=>{if(v)award('trial'+i)});
     const name=s.daily?'День '+s.daily:(s.campaign?'Глава ':'Вылазка ')+(s.level+1)+(s.flags.some(Boolean)?' / '+s.flags.map(Number).join(''):'');
     window.Link13?.record(name,o.time);
     if(s.daily){data.best[s.daily]=Math.min(data.best[s.daily]||1e8,o.time);award('daily')}
   }
   if(s.editor)award('edited');
   if(s.campaign){
     if(s.level<9){next={...s,level:s.level+1,seed:randomSeed(),friends:o.friends,notes:o.notes,helper:o.helper,guided:o.guided,spent:(s.spent||0)+o.time};data.cart=next}
     else{
       data.cart=null;award('finish'+o.ending);
       if(!o.guided)award('degree');if(!o.helper)award('alone');if(o.friends.length===10)award('allSafe');
       if(s.flags.every(Boolean)){award('hell');if(!data.owned.includes('rose'))data.owned.push('rose');data.points+=500;msg+=' Награда за «'+fullChallenge+'» — красный фильтр и 500 баллов.'}
       window.Link13?.record('Вся группа / '+s.flags.map(Number).join(''),s.spent+o.time)
     }
   }else if(o.ending>=0)award('finish'+o.ending);
 }else{
   death(units[s.level]+' · '+msg);
   if(s.campaign&&s.flags[0]){data.cart=null;retry={...s,level:0,seed:randomSeed(),spent:0,friends:[],notes:[],helper:false,guided:false};msg+=' По условию «Одна жизнь» возвращаемся в столовую.'}
 }
 save();
 sub=units[s.level]+'　/　'+o.time.toFixed(1)+' с'+(o.friends?'　/　Спасено '+o.friends.length:'');
 show('end','<div class="x13intro"><div class="x13sub">'+sub+'</div><h2>'+title+'</h2><p>'+esc(msg)+'</p></div><div class="x13cols">'+(next?menu('next','Дальше · '+units[next.level],null,'bright'):menu('retry',win?'Ещё раз':'Повторить',null,'bright'))+menu('case','К досье')+(s.editor?menu('work','Редактор'):'')+'</div>')
}
function action(k){
 if(k==='exit')return leave();
 if(k==='cat'){leave();return document.getElementById('fun7').click()}
 if(k==='start'||k==='startHard')return campaign(k==='startHard');
 if(k==='replace')return start(custom);
 if(k==='continue')return start(data.cart);
 if(k==='next'||k==='retry')return start(k==='next'?next:retry);
 if(k==='daily')return start(daily());
 if(k==='intro'||k.startsWith('tape'))return viewTape(k==='intro'?-1:+k.slice(4));
 if(k.startsWith('speak'))return speak(+k.slice(5));
 if(k.startsWith('solo'))return start({level:+k.slice(4),flags:flags.map(()=>false),seed:randomSeed()});
 if(k==='all'||k.startsWith('flag')){
   let scroll=root.querySelector('main').scrollTop;
   if(k==='all')flags.fill(!flags.every(Boolean));else{let i=+k.slice(4);flags[i]=!flags[i]}
   show('test');root.querySelector('main').scrollTop=scroll;return
 }
 if(k.startsWith('buy')){
   let [id,n,c,cat]=skins[+k.slice(3)];
   if(!data.owned.includes(id)){if(data.points<c)return tip('Не хватает '+(c-data.points)+' баллов');data.points-=c;data.owned.push(id);award('shop')}
   data[cat]=id;save();return show('shop')
 }
 if(['heroPlay','link','board','jokes'].includes(k)){
   const api=k==='heroPlay'?window.Hero13:k==='jokes'?window.Jokes13:window.Link13;
   active='extra';silence();root.hidden=true;ctx.sound.start();ctx.sound.pause(false);
   return api.open({...ctx,award,speak,owned:data.owned,silence,skin:data.look,deaths:data.deaths.slice(),board:k==='board',exit:()=>{ctx.resize();show(k==='jokes'?'fun':k==='heroPlay'?'hero':'net')}})
 }
 if(k==='work')return edit();
 if(k.startsWith('paint')){brush=k.slice(5);root.querySelectorAll('#x13palette button').forEach(b=>b.classList.toggle('passed',b.dataset.x===k));return}
 if(k.startsWith('tile')){
   const i=+k.slice(4);if(i<17||i>=204||i%17===0||i%17===16)return;
   let a=editor.g.split('');if('PEXO'.includes(brush))a=a.map(v=>v===brush?'.':v);a[i]=brush;editor.g=a.join('');return drawEdit()
 }
 if(k==='reset'){editor.g=Case13.grid(editor.level,randomSeed());return drawEdit()}
 if(['try','store','share'].includes(k)){
   if(!valid(editor.g))return tip('Проверь связность и четыре обязательных точки.');
   if(k==='try')return start({editor:true,level:editor.level,flags:flags.map(()=>false),seed:543,g:editor.g});
   if(k==='store'){data.draft={...editor};save();return tip('План сохранён в этом браузере')}
   const url=location.href.split('#')[0]+'#map'+editor.level+':'+editor.g.replaceAll('#','_').replaceAll('+','-');
   const field=document.createElement('input');field.value=url;field.readOnly=true;
   root.querySelector('#x13valid').replaceChildren(field);field.select();
   navigator.clipboard?.writeText(url).then(()=>tip('Ссылка скопирована')).catch(()=>tip('Скопируй выделенную ссылку'));return
 }
 show(k)
}
addEventListener('keydown',e=>{if(active==='hub'&&e.key==='Escape'){e.preventDefault();if(tab==='case')leave();else show('case')}});
return {open,award,death,valid,save,recent:()=>data.deaths.slice()}
})();
