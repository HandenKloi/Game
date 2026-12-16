(()=>{'use strict';
/* Aethernfall 4.0 — mobile 2.5D action RPG. One file, no dependencies. */
const VERSION='5.9.0';
const $=id=>document.getElementById(id);
const cv=$('game');let ctx=cv.getContext('2d',{alpha:false});
const mm=$('minimap'),mctx=mm.getContext('2d');
const TAU=Math.PI*2,ISO=.8,CH=512,CELL=200,WW=2800,WH=1800,GO=240;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot,rnd=Math.random;
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const easeOut=t=>1-(1-t)*(1-t);
function rng(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function h2(x,y,s){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(h2(xi,yi,s),h2(xi+1,yi,s),u),lerp(h2(xi,yi+1,s),h2(xi+1,yi+1,s),u),v)}
function rgba(hex,a){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;if(k<0){r*=1+k;g*=1+k;b*=1+k}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
const parse=s=>{try{return JSON.parse(s)||null}catch{return null}};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];

/* ---------- settings & quality ---------- */
const QUAL={low:{fin:0,res:1,light:0,atmo:12,decal:.55,parts:110,chunk:.75},mid:{fin:1,res:1.5,light:1,atmo:24,decal:1,parts:200,chunk:1.15},high:{fin:1,res:2,light:1,atmo:38,decal:1.3,parts:300,chunk:1.5}};
const TIERS=['low','mid','high'];
const settings=Object.assign({quality:'auto',fps:60,sfx:2,music:2,shake:true,perf:false},parse(store.get('aef_settings_v4')));
if('sound' in settings){if(settings.sound===false)settings.sfx=settings.music=0;delete settings.sound}// 4.3.1: one sound switch became music + sfx levels
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const mem=navigator.deviceMemory||0,cores=navigator.hardwareConcurrency||4;
let autoTier=mem&&mem<=2?'low':(ios||cores>=6)?'high':'mid';
const tierName=()=>settings.quality==='auto'?autoTier:settings.quality;
let Q=QUAL[tierName()];
const saveSettings=()=>store.set('aef_settings_v4',JSON.stringify(settings));

/* ---------- world data ---------- */
const ZONES={
 mistwood:{i:0,name:'Туманный лес',next:'stonevale',seed:101,tex:'grass',pathTex:'dirt',ambient:'#71889f',atmo:'mist',portalCol:'cool',
  pal:{base:'#0d1a13',ground:'#2b4a32',hi:'#4b7347',lo:'#1a3324',path:'#6a6047',edge:'#3f3a2c',water:'#173f4a',waterHi:'#6fb3bb',tree:['#163021','#2b5533','#62934f'],rock:['#58615f','#8b9492','#4d7a45'],accent:'#9fd08a'},
  camp:{x:420,y:600},npc:{x:575,y:540,name:'Следопыт Тавин',look:{cloak:'#4a5a2e',cloak2:'#36431f',tunic:'#6b6a3a',hood:'#3f4d27',w:'bow'}},portal:{x:2480,y:900},bossAt:{x:2080,y:1420},boss:'alpha',
  roads:[[[-160,640],[420,680],[880,720],[1300,900],[1750,880],[2150,860],[2480,920]],[[1450,900],[1720,1160],[2080,1420]]],
  ponds:[{x:1120,y:430,rx:190,ry:120},{x:1680,y:1560,rx:150,ry:90},{x:640,y:1340,rx:210,ry:130}],
  props:[['pine',.4],['tree',.3],['bush',.2],['rock',.07],['stump',.03]],nProps:190,border:['pine','pine','tree'],
  nodes:[['herb',14],['wood',6]],
  packs:[['wolf','wolf'],['raider','raider'],['wolf','raider'],['raider','raider','wolf'],['wolf','wolf','wolf'],['raider','raider'],['wolf','raider'],['raider','wolf']],
  quest:{title:'Следы в тумане',steps:[{k:'talk',t:'Поговорите с Тавином'},{k:'collect',r:'herb',n:3,t:'Соберите целебные травы'},{k:'kill',e:'raider',n:4,t:'Прогоните налётчиков'},{k:'boss',t:'Одолейте Вожака стаи'},{k:'portal',t:'Войдите в портал'}]},
  talk:['Ари, ты вовремя. Лес кишит волками, а налётчики жгут тропы. Собери травы для раненых, прогони налётчиков и найди Вожака стаи — пока он жив, портал на востоке не откроется.','Целебные травы растут у воды — ищи белые цветы.','Налётчики держатся у дороги. Бей первым и уходи от замаха — красный сектор показывает удар.','Логово Вожака на юго-востоке. Когда он прижимается к земле — жди рывка и уходи вбок.','Портал открыт. В Каменной долине руины ещё помнят старую войну.']},
 stonevale:{i:1,name:'Каменная долина',next:'ashfield',seed:202,tex:'dirt',pathTex:'stone',ambient:'#a8957f',atmo:'dust',portalCol:'fire',
  pal:{base:'#1a1c16',ground:'#59603f',hi:'#7f8659',lo:'#3b412c',path:'#8d8470',edge:'#5e5646',water:'#264f5a',waterHi:'#86c1c4',tree:['#3f3a1c','#7a7030','#c9b35a'],rock:['#6f6a5f','#a8a190','#5d6a40'],accent:'#e0c07a'},
  camp:{x:420,y:1320},npc:{x:575,y:1260,name:'Отшельник Орм',look:{cloak:'#5a5650',cloak2:'#45423d',tunic:'#77726a',hood:'#4b4842',w:'staff',orb:'#8fe8ff'}},portal:{x:2470,y:480},bossAt:{x:1700,y:420},boss:'guardian',
  roads:[[[-160,1380],[420,1380],[900,1200],[1350,1010],[1850,800],[2470,520]],[[1350,1010],[1580,700],[1700,420]]],
  ponds:[{x:1150,y:1480,rx:170,ry:95},{x:2200,y:1280,rx:200,ry:115}],
  props:[['rock',.34],['pillar',.15],['tree',.14],['bush',.2],['monolith',.05],['pine',.12]],nProps:160,border:['rock','rock','pine'],
  nodes:[['ore',13],['herb',6]],
  packs:[['golem'],['archer','raider'],['archer','archer'],['golem','archer'],['raider','raider','archer'],['golem'],['archer','raider'],['raider','archer']],
  quest:{title:'Эхо старой войны',steps:[{k:'talk',t:'Поговорите с Ормом'},{k:'collect',r:'ore',n:3,t:'Добудьте серебряную руду'},{k:'kill',e:'archer',n:3,t:'Разгоните лучников'},{k:'boss',t:'Усмирите Стража руин'},{k:'portal',t:'Войдите в портал'}]},
  talk:['Ты прошла через туман? Тогда слушай. Руины стерегут древние машины, а в скалах засели лучники. Мне нужна серебряная руда — и тишина на тропе. А Страж руин на севере держит путь к пеплу.','Серебро блестит в скалах голубым светом. Его видно издалека.','Лучники бьют издалека: смотри на тонкую линию прицела и уходи с неё.','Страж бьёт по земле — круг под ним загорается. Выйди из круга до удара.','Путь к Пепельным полям открыт. Там горячо, Ари.']},
 ashfield:{i:2,name:'Пепельные поля',next:'frostpass',seed:303,tex:'dirt',pathTex:'stone',ambient:'#93635f',atmo:'ember',portalCol:'violet',
  pal:{base:'#110b0a',ground:'#3d2d28',hi:'#5a4237',lo:'#251a17',path:'#5e4a3f',edge:'#33261f',lava:'#ff6a1f',lavaHi:'#ffd27a',tree:['#241915','#43302a','#6e4a38'],rock:['#2e262a','#55474d',null],accent:'#ff9a5a'},
  camp:{x:2380,y:1360},npc:{x:2230,y:1300,name:'Смотритель Вейл',look:{cloak:'#5a2424',cloak2:'#431a1a',tunic:'#3a2a2a',hood:'#451c1c',w:'staff',orb:'#ffb15a'}},portal:{x:380,y:440},bossAt:{x:1250,y:470},boss:'ember',
  roads:[[[2960,1420],[2380,1420],[1850,1220],[1350,1000],[850,720],[380,470]],[[1350,1000],[1300,720],[1250,470]]],
  ponds:[{x:1760,y:520,rx:190,ry:100,lava:1},{x:860,y:1380,rx:230,ry:125,lava:1},{x:2060,y:860,rx:120,ry:70,lava:1}],
  props:[['dead',.38],['obsidian',.3],['rock',.2],['bush',.12]],nProps:150,border:['dead','obsidian','rock'],
  nodes:[['wood',13],['ore',6]],
  packs:[['imp','imp'],['brute'],['imp','brute'],['imp','imp','imp'],['brute','imp'],['imp','imp'],['brute'],['imp','imp']],
  quest:{title:'Осколок пламени',steps:[{k:'talk',t:'Поговорите с Вейлом'},{k:'collect',r:'wood',n:3,t:'Соберите обугленную древесину'},{k:'kill',e:'imp',n:5,t:'Развейте бесов'},{k:'boss',t:'Сразите Повелителя пепла'},{k:'portal',t:'Войдите в портал'}]},
  talk:['Пепел движется, Ари. Повелитель пепла пробудился, и бесы летят на его зов. Собери древесину для сигнального огня, развей бесов и закончи это.','Обугленные брёвна лежат по всему полю — бери те, что ещё тлеют.','Бесы плюются огнём. Подойди вплотную — вблизи они беспомощны.','Повелитель держится у западного разлома. Огненное кольцо — уходи рывком сквозь щель.','Огонь угас. Портал ведёт на север, к Ледяному перевалу: оттуда уже месяц не приходят караваны.']},
 frostpass:{i:3,name:'Ледяной перевал',next:'heart',seed:404,tex:'dirt',texA:.1,pathTex:'stone',ambient:'#8fa6c4',atmo:'snow',portalCol:'green',
  pal:{base:'#0c121a',ground:'#c3d0dc',hi:'#edf3f9',lo:'#93a7bb',path:'#7d8794',edge:'#56606c',water:'#4f86a8',waterHi:'#dff4ff',tree:['#173027','#2a4f3d','#5a8669'],rock:['#646f7d','#a3afbe','#eef5fb'],accent:'#a8ecff',snow:1},
  camp:{x:460,y:980},npc:{x:615,y:920,name:'Проводница Сола',look:{cloak:'#3e5a78',cloak2:'#2c4259',tunic:'#5a6e84',hood:'#dfe8f0',w:'staff',orb:'#a8ecff'}},portal:{x:2470,y:540},bossAt:{x:1760,y:1420},boss:'frostlord',
  roads:[[[-160,1020],[460,1040],[950,1000],[1400,830],[1900,720],[2470,580]],[[1400,830],[1560,1150],[1760,1420]]],
  ponds:[{x:960,y:560,rx:220,ry:120,ice:1},{x:2160,y:1240,rx:190,ry:105,ice:1},{x:560,y:1480,rx:170,ry:90,ice:1}],
  props:[['snowpine',.46],['rock',.18],['crystal',.1],['dead',.1],['bush',.08],['stump',.08]],nProps:180,border:['snowpine','snowpine','rock'],
  nodes:[['wood',12],['ore',8]],
  packs:[['icewolf','icewolf'],['wraith','icewolf'],['troll'],['icewolf','icewolf','icewolf'],['wraith','wraith'],['troll','wraith'],['icewolf','wraith'],['troll']],
  quest:{title:'Голос бурана',steps:[{k:'talk',t:'Поговорите с Солой'},{k:'collect',r:'wood',n:3,t:'Соберите дрова для сигнального костра'},{k:'kill',e:'wraith',n:4,t:'Развейте морозных духов'},{k:'boss',t:'Одолейте Хозяина бурана'},{k:'portal',t:'Вернитесь через портал'}]},
  talk:['Ари? Тебя прислал Вейл? Хорошо. Перевал замело: буран не утихает уже месяц, и это не погода. Хозяин бурана проснулся в ледяном круге на юге. Сначала дрова: без сигнального костра нас не найдут.','Сухие брёвна лежат под соснами — стряхни снег и неси. Мокрые не горят.','Костёр горит, спасибо. Теперь духи: они летят на тепло и гасят его. Их ледяные стрелы замедляют — не стой на месте, уходи рывком.','Тише стало… Слышишь? Это он зовёт. Хозяин бурана ждёт в ледяном круге. Когда земля под ногами засветится — беги: оттуда бьют шипы.','Буран уходит. Портал на востоке ведёт обратно в Туманный лес — круг замкнулся. Но горы помнят, Ари. Возвращайся.']},
 heart:{i:4,name:'Сердце Падения',next:'mistwood',seed:505,tex:'dirt',texA:.12,pathTex:'stone',ambient:'#7f6f9e',atmo:'star',portalCol:'gold',
  pal:{base:'#09070d',ground:'#2b2535',hi:'#463c5a',lo:'#17121f',path:'#4a4458',edge:'#2a2433',water:'#3a2a5a',waterHi:'#d8c4ff',lava:'#9a5cff',lavaHi:'#f2e2ff',lavaGlow:'violet',crack:'170,120,255',cry:['#6a44b8','#d2b8ff','#2a2238'],rune:'#d6aaff',obsEdge:'rgba(200,150,255,.65)',tree:['#1a1524','#2e2640','#5a4a7a'],rock:['#2c2838','#5a5470',null],accent:'#c9a0ff'},
  camp:{x:440,y:1380},npc:{x:595,y:1320,name:'Смотритель Вейл',look:{cloak:'#5a2424',cloak2:'#431a1a',tunic:'#3a2a2a',hood:'#451c1c',w:'staff',orb:'#e0b0ff'}},portal:{x:2460,y:430},bossAt:{x:1560,y:760},boss:'kair',
  roads:[[[-160,1400],[440,1430],[900,1300],[1250,1080],[1540,860]],[[1250,1080],[1900,820],[2460,520]]],
  ponds:[{x:1000,y:540,rx:190,ry:100,lava:1},{x:2150,y:1280,rx:220,ry:115,lava:1},{x:1720,y:1540,rx:150,ry:80,lava:1}],
  props:[['dead',.28],['crystal',.26],['obsidian',.2],['rock',.14],['monolith',.06],['stump',.06]],nProps:170,border:['obsidian','crystal','rock'],
  nodes:[['ore',12],['herb',6]],
  packs:[['voidwolf','voidwolf'],['starknight'],['starcaster','voidwolf'],['shardgolem'],['voidwolf','voidwolf','voidwolf'],['starknight','starcaster'],['starcaster','starcaster'],['shardgolem','starcaster']],
  quest:{title:'Сердце звезды',steps:[{k:'talk',t:'Поговорите с Вейлом'},{k:'collect',r:'ore',n:4,t:'Соберите звёздный камень для оберега'},{k:'kill',e:'starknight',n:4,t:'Одолейте звёздных рыцарей'},{k:'boss',t:'Остановите Звёздного следопыта'},{k:'portal',t:'Вернитесь домой через портал'}]},
  talk:['Ты дошла, Ари. И я дошёл — колени ругаются, но я здесь. Смотри: снег чёрный, а небо светится снизу. Сердце Этерна бьётся в центре кратера. Сначала оберег: без него звезда услышит твоё желание раньше тебя. Принеси звёздного камня.','Звёздный камень светится в скалах. Бери тёплый: холодный уже отдал свет.','Оберег готов. Теперь рыцари. Это не люди, Ари. Это желания тех, кто дошёл сюда до тебя. Каждый хотел защитить Сердце — и Сердце сделало их стражами.','Рыцари пали… Ари, послушай. У Сердца стоит следопыт в плаще твоего отца. Я не знаю, что от него осталось. Звезда исполнила его желание. Я боюсь узнать какое.','Сердце затихло. Впервые за двадцать лет я не слышу, как оно бьётся. Иди домой, Ари, портал ведёт в Туманный лес. А я ещё посмотрю на небо. Теперь это просто небо.']}
};
const NODE={herb:{label:'Сорвать траву',name:'Трава'},wood:{label:'Взять древесину',name:'Древесина'},ore:{label:'Добыть руду',name:'Руда'}};
const ET={
 wolf:{n:'Волк',hp:60,dmg:8,spd:150,r:16,range:42,wind:.42,rec:.5,cd:.9,aggro:340,xp:9,gold:[1,3],atk:['lunge','melee'],draw:'wolf',h:36},
 raider:{n:'Налётчик',hp:110,dmg:12,spd:96,r:17,range:48,wind:.55,rec:.6,cd:1.1,aggro:300,xp:14,gold:[3,7],atk:['melee'],draw:'raider',h:60,drop:['wood',.2]},
 archer:{n:'Лучник',hp:80,dmg:11,spd:92,r:16,range:330,wind:.75,rec:.9,cd:1.6,aggro:430,xp:14,gold:[3,7],atk:['shot'],ranged:1,draw:'archer',h:60,drop:['herb',.18]},
 golem:{n:'Голем',hp:220,dmg:17,spd:58,r:24,range:56,wind:.8,rec:.9,cd:1.4,aggro:260,xp:24,gold:[5,10],atk:['melee','slam'],heavy:1,draw:'golem',h:70,drop:['ore',.35]},
 imp:{n:'Бес',hp:70,dmg:11,spd:112,r:15,range:300,wind:.65,rec:.9,cd:1.5,aggro:400,xp:14,gold:[3,7],atk:['shot'],ranged:1,draw:'imp',h:52,drop:['ore',.12]},
 brute:{n:'Громила',hp:250,dmg:21,spd:72,r:24,range:60,wind:.8,rec:.9,cd:1.4,aggro:280,xp:26,gold:[6,12],atk:['melee','slam'],heavy:1,draw:'brute',h:82,drop:['wood',.3]},
 alpha:{n:'Вожак стаи',hp:900,dmg:18,spd:170,r:28,range:60,wind:.6,rec:.7,cd:.8,aggro:470,xp:160,gold:[60,90],atk:['lunge','melee','lunge'],boss:1,draw:'wolf',s:1.8,h:62},
 guardian:{n:'Страж руин',hp:1300,dmg:24,spd:66,r:36,range:80,wind:.75,rec:.8,cd:.9,aggro:430,xp:260,gold:[90,130],atk:['melee','slam','slam'],boss:1,heavy:1,draw:'golem',s:1.6,h:108},
 icewolf:{n:'Ледяной волк',hp:85,dmg:11,spd:160,r:17,range:42,wind:.4,rec:.5,cd:.85,aggro:360,xp:12,gold:[2,4],atk:['lunge','melee'],draw:'wolf',h:38,fur:'#c6d4e2',dark:'#7b8ca2',eye:'#8fe8ff'},
 troll:{n:'Снежный тролль',hp:300,dmg:23,spd:66,r:26,range:62,wind:.85,rec:.95,cd:1.5,aggro:280,xp:30,gold:[7,13],atk:['melee','slam'],heavy:1,draw:'troll',h:90,drop:['wood',.3]},
 wraith:{n:'Морозный дух',hp:90,dmg:12,spd:100,r:16,range:300,wind:.7,rec:.9,cd:1.6,aggro:420,xp:18,gold:[4,8],atk:['shot'],ranged:1,draw:'wraith',h:58,shot:'frost',drop:['ore',.15]},
 frostlord:{n:'Хозяин бурана',hp:1700,dmg:22,spd:80,r:30,range:330,wind:.7,rec:.8,cd:.85,aggro:470,xp:480,gold:[160,220],atk:['spikes','fan','nova','spikes'],boss:1,ranged:1,draw:'wraith',s:1.6,h:110,shot:'frost'},
 skel:{n:'Скелет',hp:95,dmg:12,spd:90,r:16,range:46,wind:.55,rec:.6,cd:1.1,aggro:340,xp:15,gold:[2,6],atk:['melee'],draw:'skel',h:60,drop:['ore',.08]},
 skelarch:{n:'Скелет-лучник',hp:70,dmg:11,spd:86,r:15,range:320,wind:.8,rec:.9,cd:1.7,aggro:420,xp:15,gold:[2,6],atk:['shot'],ranged:1,arrow:1,draw:'skelarch',h:60},
 lich:{n:'Костяной король',hp:1000,dmg:18,spd:76,r:26,range:62,wind:.7,rec:.8,cd:.95,aggro:520,xp:220,gold:[80,120],atk:['melee','fan','nova','melee'],boss:1,draw:'lich',s:1.6,h:96,shot:'soul',summon:'skel'},
 ilich:{n:'Ледяной лич',hp:1050,dmg:19,spd:76,r:26,range:62,wind:.7,rec:.8,cd:.95,aggro:520,xp:240,gold:[90,130],atk:['melee','spikes','fan','nova'],boss:1,draw:'ilich',s:1.6,h:96,shot:'frost',summon:'skel'},
 warden:{n:'Древний страж',hp:1250,dmg:24,spd:62,r:34,range:80,wind:.75,rec:.8,cd:.9,aggro:520,xp:260,gold:[90,130],atk:['melee','slam','slam','lunge'],boss:1,heavy:1,draw:'golem',s:1.5,h:104,summon:'skel'},
 exec:{n:'Палач копей',hp:1300,dmg:26,spd:80,r:30,range:70,wind:.8,rec:.8,cd:.9,aggro:520,xp:300,gold:[100,150],atk:['melee','slam','lunge','melee'],boss:1,heavy:1,draw:'exec',s:2,h:120,summon:'imp'},
 voidwolf:{n:'Пустотный волк',hp:95,dmg:12,spd:170,r:17,range:42,wind:.38,rec:.5,cd:.8,aggro:380,xp:16,gold:[3,6],atk:['lunge','melee'],draw:'wolf',h:38,fur:'#3a2f4f',dark:'#1f1830',eye:'#e0b0ff'},
 starknight:{n:'Звёздный рыцарь',hp:230,dmg:19,spd:84,r:18,range:52,wind:.6,rec:.6,cd:1.1,aggro:340,xp:30,gold:[7,13],atk:['melee','lunge','melee'],draw:'starknight',h:64,drop:['ore',.3]},
 starcaster:{n:'Звездочёт',hp:110,dmg:13,spd:92,r:16,range:320,wind:.7,rec:.9,cd:1.5,aggro:430,xp:22,gold:[5,9],atk:['shot','shot','fan'],ranged:1,draw:'starcaster',h:60,shot:'soul',drop:['herb',.2]},
 shardgolem:{n:'Осколочный голем',hp:330,dmg:24,spd:56,r:25,range:58,wind:.8,rec:.9,cd:1.4,aggro:270,xp:36,gold:[8,15],atk:['melee','slam'],heavy:1,draw:'golem',h:72,drop:['ore',.4],gb:'#4a4260',gl:'#8a7ab8',gr:'#e0b0ff'},
 kair:{n:'Звёздный следопыт',hp:2200,dmg:25,spd:92,r:28,range:64,wind:.65,rec:.75,cd:.8,aggro:480,xp:620,gold:[200,280],atk:['lunge','fan','spikes','melee','nova'],boss:1,draw:'kair',s:1.6,h:100,shot:'soul',summon:'voidwolf',spk:'star'},
 voidlich:{n:'Пожиратель света',hp:1150,dmg:21,spd:78,r:26,range:62,wind:.7,rec:.8,cd:.95,aggro:520,xp:280,gold:[110,160],atk:['melee','spikes','fan','nova'],boss:1,draw:'voidlich',s:1.6,h:96,shot:'soul',summon:'starknight',spk:'star'},
 ember:{n:'Повелитель пепла',hp:1500,dmg:20,spd:88,r:28,range:330,wind:.7,rec:.8,cd:.8,aggro:470,xp:380,gold:[130,180],atk:['fan','nova','shot'],boss:1,ranged:1,draw:'ember',s:1.3,h:96}
};
// skill runes (5.1): every skill has its base form and two variants that open with level; one is worn at a time
const RUNES={s1:[{n:'Вихрь',d:'Два оборота клинком вокруг себя'},{n:'Огненный вихрь',lvl:6,d:'Поджигает задетых врагов: урон ещё 3 секунды'},{n:'Буря клинков',lvl:10,d:'Кружит вдвое дольше, бьёт чаще и затягивает врагов к вам'}],
 s2:[{n:'Искра',d:'Три снаряда веером, каждый пробивает трёх врагов'},{n:'Цепная молния',lvl:8,d:'Один мощный разряд перескакивает ещё на трёх врагов рядом'},{n:'Ледяная искра',lvl:12,d:'Пять осколков широким веером, замедляют врагов на 2,5 с'}],
 s3:[{n:'Небесный удар',d:'Прыжок к врагу, удар по площади и оглушение'},{n:'Метеор',lvl:11,d:'Шире и сильнее, поджигает врагов; перезарядка на 3 с дольше'},{n:'Громовой прыжок',lvl:15,d:'После приземления ещё два толчка расходятся кругами'}]};
const SK={s1:{lvl:2,cd:7,st:30,n:'Вихрь'},s2:{lvl:4,cd:4.5,st:22,n:'Искра'},s3:{lvl:7,cd:9,st:35,n:'Небесный удар'},pot:{lvl:1,cd:1.2,st:0,n:'Зелье'},
 a1:{lvl:5,cd:6,st:26,n:'Клинковый рывок',alt:'s1'},a2:{lvl:6,cd:5,st:24,n:'Звёздный шар',alt:'s2'},a3:{lvl:9,cd:14,st:30,n:'Щит Этерна',alt:'s3'}};
// arsenal (5.8): every slot also holds a second skill with its own two runes; P.alt[slot]=1 wears it. The slot keeps
// its cooldown, button and hit source ('s1'..'s3'), so talents, cd filters, daily tasks and the skill hook need nothing new
const ALT={s1:'a1',s2:'a2',s3:'a3'};
RUNES.a1=[{n:'Клинковый рывок',d:'Рывок сквозь врагов: удар всем на пути, неуязвимость на время рывка'},{n:'Отголосок',lvl:9,d:'Через полсекунды тень повторяет рывок: ещё 60% урона'},{n:'Тройной рывок',lvl:13,d:'Ещё два рывка в течение 2 секунд, каждый — 75% урона'}];
RUNES.a2=[{n:'Звёздный шар',d:'Медленный шар проходит сквозь врагов и обжигает всех вокруг себя'},{n:'Сверхновая',lvl:10,d:'В конце пути шар взрывается: большой урон по площади'},{n:'Притяжение',lvl:14,d:'Шар тянет врагов к себе и замедляет их'}];
RUNES.a3=[{n:'Щит Этерна',d:'5 с поглощает урон до 35% здоровья, затем вспышка отбрасывает врагов'},{n:'Отражение',lvl:13,d:'Половина поглощённого урона бьёт обидчика, в конце — веер из восьми осколков'},{n:'Воодушевление',lvl:17,d:'Пока щит держится: +25% урона и удары на четверть быстрее'}];
const SKI={s1:'M19.5 12a7.5 7.5 0 1 1-2.6-5.7M19.5 4v4.5H15',s2:'M13 2.5 5 13.5h6l-1 8 8-11h-6z',s3:'M12 3v10M8 9l4 4 4-4M4 20.5h16M6.5 17.5 4 20.5M17.5 17.5l2.5 3',
 a1:'M3 12h13M12 7l5 5-5 5M3 7.5h5M3 16.5h5M20.5 5v14',a2:'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
 a3:'M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6zM12 8.5v7M8.5 12h7'};
const SWORDS=['Меч следопыта','Закалённый меч','Серебряный клинок','Рунный клинок','Клинок зари','Пламенная грань'];
const ARMORS=['Кожаная куртка','Стёганый доспех','Кольчуга','Чешуйчатый доспех','Латы стража','Пепельные латы'];
const BLADE=['#c9d0d8','#dde4ec','#eef3f8','#a9e6ff','#ffe7a8','#ffb27a'];

/* ---------- state ---------- */
const P={x:0,y:0,vx:0,vy:0,r:14,dir:0,face:1,phase:0,moving:false,flash:0,hp:120,st:100,stDelay:0,level:1,xp:0,gold:20,inv:{herb:0,wood:0,ore:0},pot:2,sword:0,armor:0,
 atkT:0,atkDur:.3,combo:0,lastSwing:-9,atkHit:false,buffer:0,swingSide:1,dashT:0,dashX:0,dashY:0,dashCd:0,lastDodge:-9,iframes:0,perfectReady:false,spinT:0,spinTicks:0,empower:0,dead:false,lastHurt:-9,cd:{s1:0,s2:0,s3:0,pot:0},runes:{s1:0,s2:0,s3:0,a1:0,a2:0,a3:0},alt:{s1:0,s2:0,s3:0},shield:null,bd:null,echo:null,recast:null,after:[],lvlFx:0,slowT:0,leapT:0,lz:0};
const maxHp=()=>Math.round(filt('maxHp',120+(P.level-1)*14+P.armor*28));
const pDmg=()=>Math.round(filt('dmg',20+(P.level-1)*3+P.sword*7)*(P.shield&&P.shield.ru===2?1.25:1)*(P.bless&&P.bless.k==='fury'&&time<P.bless.t?1.3:1));
const armorRed=()=>clamp(filt('armor',Math.min(.5,P.armor*.06)),0,.75);
const xpNeed=l=>Math.round(45*l**1.4+25);
let zoneId='mistwood',Z=ZONES[zoneId],cycle=0;
const qs={mistwood:{s:0,c:0},stonevale:{s:0,c:0},ashfield:{s:0,c:0},frostpass:{s:0,c:0},heart:{s:0,c:0}};
let props=[],grid=[],gw=0,gh=0,nodes=[],enemies=[],pickups=[],shots=[],texts=[],atmo=[],respawns=[],cracks=[],roadSegs=[];
const parts=[],lights=[],dl=[],ghosts=[];
let time=0,paused=false,hitstop=0,slow=0,shake=0,transitioning=false,boss=null,camp={},objT=null,objCache=0;
const cam={x:0,y:0};

/* ---------- mods ---------- */
const MODS=[],ITEM={},TABS=[{id:'bag',label:'Сумка'},{id:'set',label:'Настройки'}];let modRaw={},modvRaw={},initing=null,booted=false,capture=null,panel=null;
// Mod error log: every failure is counted; 3 failures in a row of the same hook disable the mod for this session.
const MODERR={};const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const modName=m=>m.name||m.id||'мод';
function modOk(m,n){if(m._st&&m._st[n])m._st[n]=0}
function modFail(m,n,e){console.error(`[mod ${m.id}] ${n}`,e);if(!m)return;const r=MODERR[m.id]||(MODERR[m.id]={n:0,off:false,last:''});r.n++;r.last=`${n}: ${e&&e.message||e}`;
 const st=m._st||(m._st={});st[n]=(st[n]||0)+1;if(st[n]>=3&&!m.off&&booted)disableMod(m)}
function disableMod(m){m.off=true;MODERR[m.id].off=true;try{if(m.id&&m.save)modRaw[m.id]=m.save()}catch{}
 if(capture){capture=null}if(panel&&panel.mod===m)closeSheet();
 toast(`Мод «${modName(m)}» отключён из-за ошибок`);if(!ui.sheet.classList.contains('hidden'))renderSheet()}
const MOD_BUDGET=1.0; // ms per frame per mod before its update is halved (only when the frame rate suffers)
// below ground a mod's world hooks (its NPCs, props, weather) are skipped unless it opts in with dungeon:true or a list of hook names
const WORLD=new Set(['zone','ready','update','ground','draw','lights','emissive','overlay','interact','minimap','npcChoices']);
const live=(m,n)=>!m.off&&(!DG||!WORLD.has(n)||m.dungeon===true||(Array.isArray(m.dungeon)&&m.dungeon.includes(n)));
function hook(n,...a){for(const m of MODS)if(m[n]&&live(m,n)){const t=performance.now();try{m[n](...a);modOk(m,n)}catch(e){modFail(m,n,e)}m._ms+=performance.now()-t}}
function updMods(dt){for(const m of MODS)if(m.update&&live(m,'update')){let d=dt;if(m.half){m._acc+=dt;if((m._flip=!m._flip))continue;d=m._acc;m._acc=0}
 const t=performance.now();try{m.update(d);modOk(m,'update')}catch(e){modFail(m,'update',e)}m._ms+=performance.now()-t}}
function modBudget(frames){if(paused||document.hidden||!frames)return;const target=Math.min(settings.fps,60),slow=pf.fps<target*.9;
 for(const m of MODS){m.avg=m._ms/frames;m._ms=0;if(m.off)continue;
  if(!m.half){if(m.avg>MOD_BUDGET&&slow){if(++m._over>=3){m.half=true;m._over=0;m._acc=0;console.warn(`[mod ${m.id}] over budget (${m.avg.toFixed(2)} ms) — update every other frame`)}}else m._over=0}
  else if(!slow){if(++m._under>=10){m.half=false;m._under=0}}else m._under=0}}
function filt(n,v,...a){for(const m of MODS){if(m.off)continue;const f=m.filters&&m.filters[n];if(f)try{const r=f(v,...a);if(r!==undefined&&r===r)v=r;modOk(m,'f'+n)}catch(e){modFail(m,'f'+n,e)}}return v}
function gather(n,...a){const out=[];for(const m of MODS)if(m[n]&&live(m,n))try{const r=m[n](...a);if(r&&r.length)out.push(...r);modOk(m,n)}catch(e){modFail(m,n,e)}return out}
let W=innerWidth,H=innerHeight,DPR=1,Zm=1,S=1,CR=1;

/* ---------- save ---------- */
// test link …/?zone=frostpass: a separate save slot that starts in that zone at level 7, so a phone can check a late zone; the main save is never touched
const TRY=(()=>{try{const z=new URLSearchParams(location.search).get('zone');return z&&Object.prototype.hasOwnProperty.call(ZONES,z)?z:null}catch{return null}})();
const SAVE=TRY?'aethernfall_try_'+TRY:'aethernfall_save_v40',SAVE_PREV=SAVE+'_prev';
let lastBackup=0,saveWarned=false,noSave=false,restoredFromPrev=false;
const validSave=s=>!!(s&&typeof s==='object'&&s.p&&typeof s.p==='object');
function saveStr(){const mods=Object.assign({},modRaw),modv=Object.assign({},modvRaw);for(const m of MODS)if(m.id&&m.save&&!m.off)try{mods[m.id]=m.save();modv[m.id]=m.version|0||1}catch(e){modFail(m,'save',e)}return JSON.stringify({v:4,zoneId,cycle,qs,dgs,mods,modv,p:{level:P.level,xp:P.xp,gold:P.gold,inv:P.inv,pot:P.pot,sword:P.sword,armor:P.armor,hp:Math.round(P.hp),runes:P.runes,alt:P.alt}})}
// Main slot + a backup slot refreshed at most once a minute from the last good main save.
function save(){if(noSave)return;const str=saveStr(),now=Date.now();
 if(now-lastBackup>=60000){const cur=store.get(SAVE);if(cur&&cur!==str&&validSave(parse(cur))){store.set(SAVE_PREV,cur);lastBackup=now}}
 if(!store.set(SAVE,str)&&!saveWarned){saveWarned=true;toast('Не удалось сохранить: память заполнена')}}
let saveT=0;const saveSoon=()=>{saveT=.8};
function load(){
 let s=parse(store.get(SAVE));
 if(!validSave(s)){const b=parse(store.get(SAVE_PREV));if(validSave(b)){s=b;restoredFromPrev=true}else s=null}
 if(!s&&TRY){const q={};for(let z='mistwood';z!==TRY;z=ZONES[z].next)q[z]={s:4,c:0};s={zoneId:TRY,cycle:0,qs:q,p:{level:ZONES[TRY].i>=4?12:7,gold:300,pot:5,sword:ZONES[TRY].i>=4?3:2,armor:ZONES[TRY].i>=4?3:2,inv:{herb:3,wood:3,ore:3}}}}
 if(!s){const o=parse(store.get('aethernfall_save_v34'));if(o&&o.player)s={zoneId:o.zoneId,p:{level:o.player.level,gold:o.player.gold,inv:o.player.inv}}}
 if(!s)return;
 zoneId=ZONES[s.zoneId]?s.zoneId:'mistwood';cycle=clamp(s.cycle|0,0,9);
 if(s.qs)for(const k in qs)if(s.qs[k])qs[k]={s:clamp(s.qs[k].s|0,0,4),c:Math.max(0,s.qs[k].c|0)};
 if(s.dgs&&typeof s.dgs==='object')for(const k in s.dgs)if(ZONES[k]&&s.dgs[k])dgs[k]={best:clamp(s.dgs[k].best|0,0,3),clears:clamp(s.dgs[k].clears|0,0,999),deep:clamp(s.dgs[k].deep|0,0,999),sec:clamp(s.dgs[k].sec|0,0,9999),oath:clamp(s.dgs[k].oath|0,0,9999),runes:clamp(s.dgs[k].runes|0,0,9999)};
 const p=s.p||{},inv=p.inv||{};
 P.level=clamp(p.level|0||1,1,60);P.xp=Math.max(0,+p.xp||0);P.gold=Math.max(0,p.gold|0);
 P.inv={herb:0,wood:0,ore:0};for(const k in inv)if(/^[a-z_0-9]{1,24}$/i.test(k))P.inv[k]=Math.max(0,inv[k]|0);modRaw=s.mods&&typeof s.mods==='object'?s.mods:{};modvRaw=s.modv&&typeof s.modv==='object'?s.modv:{};
 P.pot=p.pot==null?2:clamp(p.pot|0,0,5);P.sword=clamp(p.sword|0,0,5);P.armor=clamp(p.armor|0,0,5);
 P.hp=p.hp>0?Math.min(p.hp,maxHp()):maxHp();
 P.runes={s1:0,s2:0,s3:0,a1:0,a2:0,a3:0};if(p.runes&&typeof p.runes==='object')for(const k in P.runes)P.runes[k]=clamp(p.runes[k]|0,0,2);
 P.alt={s1:0,s2:0,s3:0};if(p.alt&&typeof p.alt==='object')for(const k in P.alt)P.alt[k]=p.alt[k]?1:0;P.shield=P.bd=P.echo=P.recast=null;
}

/* ---------- textures & sprites ---------- */
const TEX={};
function loadTextures(onStep){
 const names=['grass','dirt','stone','water'];let done=0;
 return Promise.all(names.map(n=>new Promise(res=>{const im=new Image();const fin=ok=>{if(im._d)return;im._d=1;if(ok)TEX[n]=im;onStep(++done/names.length);res()};im.onload=()=>fin(1);im.onerror=()=>fin(0);setTimeout(()=>fin(0),2500);im.src=`assets/textures/${n}.png`})));
}
const sprites=new Map(),glows=new Map();
let shRec=null;const scrB=document.createElement('canvas'),scrT=document.createElement('canvas');
// Cached sprite. fin=1: the baked shadowE() shadow is kept apart; fin=2: for art with its own shadow (mods), shadow pixels are told apart by alpha.
// Either way the body gets an outline, soft light and ambient occlusion once, at cache time.
function sprite(key,d,draw,fin){let s=sprites.get(key);if(s)return s;const w=Math.max(1,Math.ceil(d.w*S)),h=Math.max(1,Math.ceil(d.h*S)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 if(!fin||!Q.fin){g.scale(S,S);g.translate(d.ax,d.ay);draw(g)}
 else{scrB.width=w;scrB.height=h;const b=scrB.getContext('2d');b.setTransform(S,0,0,S,d.ax*S,d.ay*S);let sh=null;if(fin===1)shRec=sh=[];try{draw(b)}finally{shRec=null}
  if(sh){g.setTransform(S,0,0,S,d.ax*S,d.ay*S);for(const a of sh)shadowE(g,a[0],a[1],a[2])}g.setTransform(1,0,0,1,0,0);finishSprite(g,b,w,h,d,fin===2)}
 s={c,w:d.w,h:d.h,ax:d.ax,ay:d.ay};sprites.set(key,s);return s}
function finishSprite(g,b,w,h,d,thr){
 const o=Math.max(1,S*1.15),by=d.ay*S;
 scrT.width=w;scrT.height=h;const t=scrT.getContext('2d');
 if(thr){const id=b.getImageData(0,0,w,h),a=id.data;for(let i=0;i<a.length;i+=4){a[i]=12;a[i+1]=8;a[i+2]=14;a[i+3]=a[i+3]>110?158:0}t.putImageData(id,0,0)}
 else{t.drawImage(scrB,0,0);t.globalCompositeOperation='source-in';t.fillStyle='rgba(12,8,14,.62)';t.fillRect(0,0,w,h)}
 // light + AO on the body (inside the silhouette only)
 b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='source-atop';
 let gr=b.createLinearGradient(0,0,0,by+4*S);gr.addColorStop(0,'rgba(255,238,190,.2)');gr.addColorStop(.55,'rgba(255,238,190,0)');gr.addColorStop(1,'rgba(8,6,16,.3)');b.fillStyle=gr;b.fillRect(0,0,w,h);
 gr=b.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(255,240,205,.12)');gr.addColorStop(.5,'rgba(255,240,205,0)');gr.addColorStop(1,'rgba(10,8,24,.2)');b.fillStyle=gr;b.fillRect(0,0,w,h);
 b.globalCompositeOperation='source-over';
 for(const[x,y]of[[o,0],[-o,0],[0,o],[0,-o],[o*.7,o*.7],[-o*.7,o*.7],[o*.7,-o*.7],[-o*.7,-o*.7]])g.drawImage(scrT,x,y);
 g.drawImage(scrB,0,0)}
function blit(s,x,y,k=1){ctx.drawImage(s.c,x-s.ax*k,y-s.ay*k,s.w*k,s.h*k)}
const GLOW={warm:'#ffe2b8',fire:'#ffa04a',cool:'#a8ecff',lava:'#ff6a2a',green:'#c4ffa8',white:'#ffffff',violet:'#e7b8ff',red:'#ff5050',gold:'#ffd36a'};
function glowSpr(c){let s=glows.get(c);if(s)return s;s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32),col=GLOW[c]||c;gr.addColorStop(0,rgba(col,1));gr.addColorStop(.3,rgba(col,.5));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(0,0,64,64);glows.set(c,s);return s}
function glow(x,y,r,c,a){ctx.globalAlpha=a;ctx.drawImage(glowSpr(c),x-r,y-r,r*2,r*2)}

/* ---------- prop art ---------- */
const PD={tree:{w:140,h:176,ax:70,ay:156,sp:74,cr:15},pine:{w:100,h:184,ax:50,ay:166,sp:58,cr:12},bush:{w:76,h:60,ax:38,ay:46,sp:42,cr:0},rock:{w:100,h:80,ax:50,ay:56,sp:58,cr:22},stump:{w:56,h:46,ax:28,ay:34,sp:44,cr:12},pillar:{w:64,h:144,ax:32,ay:128,sp:64,cr:15},monolith:{w:72,h:150,ax:36,ay:134,sp:90,cr:18},dead:{w:170,h:224,ax:85,ay:210,sp:62,cr:10},snowpine:{w:100,h:184,ax:50,ay:166,sp:58,cr:12},crystal:{w:84,h:104,ax:42,ay:84,sp:60,cr:16},obsidian:{w:96,h:100,ax:48,ay:78,sp:62,cr:22},tent:{w:140,h:110,ax:70,ay:84,sp:0,cr:40},herb:{w:50,h:44,ax:25,ay:32},wood:{w:70,h:50,ax:35,ay:36},ore:{w:70,h:70,ax:35,ay:50}};
function shadowE(g,rx,ry,a=.32){if(shRec){shRec.push([rx,ry,a]);return}g.fillStyle=`rgba(0,0,0,${a})`;g.beginPath();g.ellipse(rx*.15,0,rx,ry,0,0,TAU);g.fill()}
function blob(g,x,y,r){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}
const DRAW={
 tree(g,R,p){const[dk,md,hi]=p.tree;shadowE(g,44,14);g.fillStyle='#4a3527';g.beginPath();g.moveTo(-8,2);g.quadraticCurveTo(-4,-34,-6,-70);g.lineTo(6,-70);g.quadraticCurveTo(4,-34,9,2);g.closePath();g.fill();g.fillStyle='#2f2118';g.beginPath();g.moveTo(2,2);g.quadraticCurveTo(4,-34,2,-70);g.lineTo(6,-70);g.quadraticCurveTo(4,-34,9,2);g.closePath();g.fill();
  const bl=[],n=6+(R()*3|0);for(let i=0;i<n;i++){const a=R()*TAU,d=R()*28;bl.push([Math.cos(a)*d*1.3,-98+Math.sin(a)*d*.85,22+R()*14])}
  g.fillStyle=dk;g.beginPath();for(const b of bl)blob(g,b[0]+4,b[1]+7,b[2]);g.fill();
  const gr=g.createRadialGradient(-20,-128,6,0,-96,66);gr.addColorStop(0,hi);gr.addColorStop(.5,md);gr.addColorStop(1,dk);g.fillStyle=gr;g.beginPath();for(const b of bl)blob(g,b[0],b[1],b[2]*.92);g.fill();
  g.fillStyle=rgba(hi,.5);for(let i=0;i<16;i++){const b=bl[i%bl.length];g.beginPath();g.ellipse(b[0]-b[2]*.5+R()*b[2]*.6,b[1]-b[2]*.6+R()*b[2]*.5,2.5+R()*3,1.8+R()*2,R()*3,0,TAU);g.fill()}},
 pine(g,R,p){const[dk,md,hi]=p.tree;shadowE(g,32,11);g.fillStyle='#3a281d';g.fillRect(-4,-30,8,32);
  for(let k=0;k<4;k++){const w=36-k*7+R()*4,yb=-22-k*29,ht=48;const gr=g.createLinearGradient(-w,0,w,0);gr.addColorStop(0,hi);gr.addColorStop(.42,md);gr.addColorStop(1,dk);g.fillStyle=gr;g.beginPath();g.moveTo(-w,yb);g.quadraticCurveTo(-w*.3,yb-ht*.45,0,yb-ht);g.quadraticCurveTo(w*.3,yb-ht*.45,w,yb);g.quadraticCurveTo(0,yb+8,-w,yb);g.fill()}},
 snowpine(g,R,p){DRAW.pine(g,R,p);const r2=rng(R()*1e6|0);g.fillStyle='#eef5fb';g.beginPath();g.ellipse(2,0,22,6,0,0,TAU);g.fill();
  for(let k=0;k<4;k++){const w=36-k*7+2,yb=-22-k*29,ht=48,j=r2()*.08;g.fillStyle='#eef5fb';g.beginPath();g.moveTo(-w*.66,yb-ht*(.3+j));g.quadraticCurveTo(-w*.25,yb-ht*.62,0,yb-ht);g.quadraticCurveTo(w*.22,yb-ht*.62,w*.58,yb-ht*(.34+j));
   g.quadraticCurveTo(w*.3,yb-ht*.24,w*.1,yb-ht*.36);g.quadraticCurveTo(-w*.15,yb-ht*.22,-w*.34,yb-ht*.34);g.quadraticCurveTo(-w*.5,yb-ht*.22,-w*.66,yb-ht*(.3+j));g.fill();
   g.fillStyle='rgba(120,150,185,.35)';g.beginPath();g.moveTo(0,yb-ht);g.quadraticCurveTo(w*.22,yb-ht*.62,w*.58,yb-ht*(.34+j));g.quadraticCurveTo(w*.3,yb-ht*.24,w*.1,yb-ht*.36);g.closePath();g.fill()}},
 crystal(g,R,p){const C=p.cry||['#5c9cc4','#bfe8fb','#eef5fb'];shadowE(g,30,10,.25);const n=3+(R()*3|0),sh=[];for(let i=0;i<n;i++)sh.push({x:(i-(n-1)/2)*13+(R()-.5)*6,h:30+R()*46,w:7+R()*6,l:(R()-.5)*.5});sh.sort((a,b)=>b.h-a.h);
  g.fillStyle=C[2];g.beginPath();g.ellipse(0,0,30,9,0,0,TAU);g.fill();
  for(const c of sh){g.save();g.translate(c.x,0);g.rotate(c.l);g.fillStyle=C[0];g.beginPath();g.moveTo(-c.w,0);g.lineTo(-c.w*.7,-c.h*.8);g.lineTo(0,-c.h);g.lineTo(c.w*.7,-c.h*.8);g.lineTo(c.w,0);g.closePath();g.fill();
   g.fillStyle=C[1];g.beginPath();g.moveTo(-c.w,0);g.lineTo(-c.w*.7,-c.h*.8);g.lineTo(0,-c.h);g.lineTo(0,0);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.85)';g.fillRect(-c.w*.45,-c.h*.7,1.6,c.h*.5);g.restore()}},
 bush(g,R,p){const[dk,md,hi]=p.tree;shadowE(g,26,8,.28);g.fillStyle=dk;g.beginPath();blob(g,-13,-10,13);blob(g,11,-11,14);blob(g,0,-20,14);g.fill();const gr=g.createRadialGradient(-8,-28,2,0,-14,28);gr.addColorStop(0,hi);gr.addColorStop(1,md);g.fillStyle=gr;g.beginPath();blob(g,-13,-12,11);blob(g,11,-13,12);blob(g,0,-22,12);g.fill();
  if(p.snow){g.fillStyle='#eef5fb';g.beginPath();blob(g,-12,-21,7);blob(g,10,-22,8);blob(g,0,-31,7);g.fill()}
  else if(R()<.5&&p!==ZONES.ashfield.pal){g.fillStyle=R()<.5?'#d9556a':'#efe8f8';for(let i=0;i<6;i++){g.beginPath();g.arc(-15+R()*30,-28+R()*18,1.9,0,TAU);g.fill()}}},
 rock(g,R,p){const[b,l,m]=p.rock;shadowE(g,38,12);const n=8,pts=[];for(let i=0;i<=n;i++){const a=Math.PI+i/n*Math.PI,rr=26+R()*9;pts.push([Math.cos(a)*rr*1.25,Math.sin(a)*rr*(.95+R()*.3)+4])}
  g.fillStyle=b;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const q of pts)g.lineTo(q[0],q[1]);g.quadraticCurveTo(0,12,pts[0][0],pts[0][1]);g.fill();
  g.fillStyle=l;g.globalAlpha=.6;g.beginPath();g.moveTo(pts[1][0]*.92,pts[1][1]*.9);for(let i=2;i<6;i++)g.lineTo(pts[i][0]*.84,pts[i][1]*.84);g.lineTo(pts[5][0]*.2,pts[5][1]*.25+6);g.lineTo(pts[1][0]*.5,2);g.closePath();g.fill();g.globalAlpha=1;
  g.fillStyle='rgba(0,0,0,.26)';g.beginPath();g.moveTo(pts[6][0]*.55,pts[6][1]*.5);g.lineTo(pts[7][0],pts[7][1]);g.lineTo(pts[8][0],pts[8][1]);g.quadraticCurveTo(14,10,0,8);g.closePath();g.fill();
  if(m&&R()<.6){g.fillStyle=rgba(m,.85);g.beginPath();g.ellipse(pts[4][0]*.5-4,pts[4][1]*.78,13,5,-.2,0,TAU);g.fill()}
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.2;g.beginPath();g.moveTo(-4,pts[4][1]*.6);g.lineTo(2,-6);g.lineTo(-2,4);g.stroke()},
 stump(g){shadowE(g,20,7);g.fillStyle='#4a3527';g.beginPath();g.moveTo(-14,0);g.lineTo(-12,-17);g.lineTo(12,-17);g.lineTo(14,0);g.quadraticCurveTo(0,5,-14,0);g.fill();g.fillStyle='rgba(0,0,0,.28)';g.fillRect(4,-17,9,17);g.fillStyle='#8a6a48';g.beginPath();g.ellipse(0,-17,12,5,0,0,TAU);g.fill();g.strokeStyle='#5e4530';g.lineWidth=1;g.beginPath();g.ellipse(0,-17,7,3,0,0,TAU);g.stroke()},
 pillar(g,R,p){const[b,l,m]=p.rock;shadowE(g,26,9);const h=74+R()*38;g.fillStyle=shade(b,-.15);g.fillRect(-20,-13,40,13);g.fillStyle=l;g.fillRect(-20,-15,40,3);const gr=g.createLinearGradient(-14,0,14,0);gr.addColorStop(0,l);gr.addColorStop(.55,b);gr.addColorStop(1,shade(b,-.4));g.fillStyle=gr;g.fillRect(-13,-h,26,h-13);g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1.2;for(const x of[-6,0,6]){g.beginPath();g.moveTo(x,-h+4);g.lineTo(x,-14);g.stroke()}
  g.fillStyle=l;g.beginPath();g.moveTo(-13,-h);g.lineTo(-8,-h-8-R()*8);g.lineTo(-1,-h-3);g.lineTo(5,-h-12-R()*6);g.lineTo(13,-h);g.closePath();g.fill();if(m){g.fillStyle=rgba(m,.75);g.beginPath();g.ellipse(-6,-20-R()*20,7,12,.2,0,TAU);g.fill()}},
 monolith(g,R,p){const[b,l]=p.rock;shadowE(g,30,10);g.fillStyle=b;g.beginPath();g.moveTo(-18,0);g.lineTo(-15,-104);g.lineTo(-4,-118);g.lineTo(14,-108);g.lineTo(18,0);g.quadraticCurveTo(0,6,-18,0);g.fill();g.fillStyle=l;g.globalAlpha=.5;g.beginPath();g.moveTo(-18,0);g.lineTo(-15,-104);g.lineTo(-4,-118);g.lineTo(-2,0);g.fill();g.globalAlpha=1;
  g.strokeStyle=p.rune||'#8fe8ff';g.lineWidth=2.2;g.lineCap='round';for(let i=0;i<4;i++){const y=-38-i*17;g.beginPath();g.moveTo(-6,y);g.lineTo(0,y-6);g.lineTo(6,y);i%2?g.moveTo(0,y-6):g.lineTo(0,y+5);g.lineTo(0,y+3);g.stroke()}},
 dead(g,R){shadowE(g,32,10,.3);g.lineCap='round';const br=(x,y,a,len,w,d)=>{if(d>4||len<7)return;const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;g.strokeStyle='#251a17';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();g.strokeStyle='#5f3d2f';g.lineWidth=Math.max(.8,w*.32);g.beginPath();g.moveTo(x-w*.25,y);g.lineTo(x2-w*.25,y2);g.stroke();const k=d<2?2:1+(R()<.5);for(let i=0;i<=k;i++)br(x2,y2,a+(R()-.5)*1.15,len*(.58+R()*.22),w*.62,d+1)};br(0,0,-Math.PI/2+(R()-.5)*.25,50+R()*14,10,0)},
 obsidian(g,R,p){shadowE(g,36,11);const n=3+(R()*3|0),sh=[];for(let i=0;i<n;i++)sh.push({x:(i-(n-1)/2)*15+(R()-.5)*6,h:28+R()*40,w:9+R()*8,l:(R()-.5)*12});sh.sort((a,b)=>b.h-a.h);for(const s of sh){g.fillStyle='#1b1418';g.beginPath();g.moveTo(s.x-s.w,2);g.lineTo(s.x+s.l,-s.h);g.lineTo(s.x+s.w,2);g.closePath();g.fill();g.fillStyle='#4a3846';g.beginPath();g.moveTo(s.x-s.w,2);g.lineTo(s.x+s.l,-s.h);g.lineTo(s.x-s.w*.1,2);g.closePath();g.fill();g.strokeStyle=p.obsEdge||'rgba(255,120,50,.6)';g.lineWidth=1.3;g.beginPath();g.moveTo(s.x+s.l,-s.h);g.lineTo(s.x+s.w,2);g.stroke()}},
 tent(g){shadowE(g,60,17,.35);g.fillStyle='#5e412c';g.beginPath();g.moveTo(-52,4);g.lineTo(-6,-64);g.lineTo(46,-60);g.lineTo(58,0);g.closePath();g.fill();g.fillStyle='#9a7048';g.beginPath();g.moveTo(-52,4);g.lineTo(-6,-64);g.lineTo(30,4);g.closePath();g.fill();g.strokeStyle='rgba(255,230,190,.25)';g.lineWidth=2;for(let i=1;i<4;i++){g.beginPath();g.moveTo(-52+i*20,4);g.lineTo(-6+i*1.5,-62);g.stroke()}g.fillStyle='#24180f';g.beginPath();g.moveTo(-24,4);g.lineTo(-9,-36);g.lineTo(6,4);g.fill();g.strokeStyle='#3a2818';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(-6,-64);g.lineTo(-11,-74);g.moveTo(-6,-64);g.lineTo(-1,-74);g.stroke()},
 herb(g){shadowE(g,16,5,.25);for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.42;g.fillStyle=i%2?'#3f7a3a':'#5a9a48';g.save();g.translate(0,-3);g.rotate(a);g.beginPath();g.ellipse(9,0,9,3.6,0,0,TAU);g.fill();g.restore()}for(const[x,y]of[[-6,-15],[2,-19],[8,-12],[-1,-10]]){g.fillStyle='#f6f2ff';for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.26)*2.4,y+Math.sin(k*1.26)*2.4,1.7,0,TAU);g.fill()}g.fillStyle='#ffd65a';g.beginPath();g.arc(x,y,1.3,0,TAU);g.fill()}},
 wood(g,R,p){shadowE(g,30,8);const ash=p===ZONES.ashfield.pal;for(const[x,y]of[[-11,-6],[11,-6],[0,-17]]){g.fillStyle=ash?'#2e211b':'#6a4a30';g.beginPath();g.roundRect?g.roundRect(x-17,y-6,34,12,5):g.rect(x-17,y-6,34,12);g.fill();g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x-15,y+1,30,4);g.fillStyle=ash?'#ff8a3a':'#c99c66';g.beginPath();g.ellipse(x+16,y,4,6,0,0,TAU);g.fill();g.strokeStyle=ash?'#a83a12':'#8a6440';g.lineWidth=1;g.beginPath();g.ellipse(x+16,y,2,3,0,0,TAU);g.stroke()}},
 ore(g,R,p){shadowE(g,28,9);g.fillStyle=p.rock[0];g.beginPath();g.moveTo(-26,2);g.lineTo(-20,-16);g.lineTo(-2,-24);g.lineTo(18,-14);g.lineTo(26,2);g.quadraticCurveTo(0,8,-26,2);g.fill();g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.moveTo(6,-20);g.lineTo(18,-14);g.lineTo(26,2);g.lineTo(8,4);g.fill();
  for(const[x,h,l]of[[-8,34,-.25],[4,44,.08],[13,26,.35]]){g.save();g.translate(x,-10);g.rotate(l);g.fillStyle='#5aa8d8';g.beginPath();g.moveTo(-5,0);g.lineTo(0,-h);g.lineTo(5,0);g.closePath();g.fill();g.fillStyle='#dff6ff';g.beginPath();g.moveTo(-5,0);g.lineTo(0,-h);g.lineTo(0,0);g.closePath();g.fill();g.restore()}}
};
const propSprite=(type,v)=>sprite(`${zoneId}:${type}:${v}`,PD[type],g=>DRAW[type](g,rng(Z.seed*31+v*977+type.length*131),Z.pal),1);

/* ---------- world generation ---------- */
function buildRoads(){roadSegs=[];for(const r of Z.roads)for(let i=0;i<r.length-1;i++)roadSegs.push([r[i][0],r[i][1],r[i+1][0],r[i+1][1]])}
function roadDist(x,y){let m=1e9;for(const s of roadSegs){const dx=s[2]-s[0],dy=s[3]-s[1],t=clamp(((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy),0,1);const d=hyp(x-s[0]-dx*t,y-s[1]-dy*t);if(d<m)m=d}return m}
function inPond(x,y,pad){for(const p of Z.ponds){const dx=(x-p.x)/(p.rx+pad),dy=(y-p.y)/(p.ry+pad);if(dx*dx+dy*dy<1)return true}return false}
const cellOf=(x,y)=>clamp(Math.floor((y+GO)/CELL),0,gh-1)*gw+clamp(Math.floor((x+GO)/CELL),0,gw-1);
function addProp(type,x,y,v,s){const d=PD[type];const o={dk:'prop',type,x,y,v,s,cr:d.cr*s};props.push(o);grid[cellOf(x,y)].push(o);return o}
function nearProp(x,y,r){const cx=Math.floor((x+GO)/CELL),cy=Math.floor((y+GO)/CELL);for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){if(i<0||j<0||i>=gw||j>=gh)continue;for(const o of grid[j*gw+i])if(hyp(o.x-x,o.y-y)<r)return true}return false}
function pick(list,r){let a=0;for(const[k,w]of list){a+=w;if(r<=a)return k}return list[0][0]}
function genZone(){
 const R=rng(Z.seed);
 props=[];nodes=[];enemies=[];pickups=[];shots=[];texts=[];respawns=[];parts.length=0;boss=null;
 gw=Math.ceil((WW+GO*2)/CELL);gh=Math.ceil((WH+GO*2)/CELL);grid=Array.from({length:gw*gh},()=>[]);
 buildRoads();
 camp={tent:{dk:'tent',x:Z.camp.x-40,y:Z.camp.y-40},fire:{dk:'fire',x:Z.camp.x+38,y:Z.camp.y+12}};
 grid[cellOf(camp.tent.x,camp.tent.y)].push({x:camp.tent.x,y:camp.tent.y,cr:40,dk:'hidden'});
 grid[cellOf(camp.fire.x,camp.fire.y)].push({x:camp.fire.x,y:camp.fire.y,cr:14,dk:'hidden'});
 const clear=[[Z.camp.x,Z.camp.y,240],[Z.npc.x,Z.npc.y,90],[Z.portal.x,Z.portal.y,190],[Z.bossAt.x,Z.bossAt.y,290]];
 const free=(x,y,pad)=>{if(x<50||y<50||x>WW-50||y>WH-50)return false;for(const c of clear)if(hyp(x-c[0],y-c[1])<c[2]+pad)return false;return roadDist(x,y)>=58+pad&&!inPond(x,y,30+pad)};
 placeGate(clear,free);
 for(const[type,n]of Z.nodes){let k=0,t=0;while(k<n&&t++<800){let x=150+R()*(WW-300),y=150+R()*(WH-300);if(type==='herb'&&R()<.6){const p=Z.ponds[R()*Z.ponds.length|0];const a=R()*TAU;x=p.x+Math.cos(a)*(p.rx+60+R()*90);y=p.y+Math.sin(a)*(p.ry+55+R()*70)}
  if(!free(x,y,8)||hyp(x-Z.camp.x,y-Z.camp.y)<320||nodes.some(o=>hyp(o.x-x,o.y-y)<130))continue;nodes.push({dk:'node',type,x,y,alive:true,resp:0,ph:R()*TAU});k++}}
 let t=0;while(props.length<Z.nProps&&t++<Z.nProps*40){const x=R()*WW,y=R()*WH;if(R()>vnoise(x/420,y/420,Z.seed)*1.5-.1)continue;if(!free(x,y,0)||nodes.some(o=>hyp(o.x-x,o.y-y)<70))continue;const type=pick(Z.props,R());if(nearProp(x,y,PD[type].sp))continue;addProp(type,x,y,R()*4|0,.85+R()*.35)}
 for(let k=0;k<8;k++){const a=k/8*TAU+.3;addProp('rock',Z.bossAt.x+Math.cos(a)*300,Z.bossAt.y+Math.sin(a)*300,R()*4|0,.6+R()*.25)}
 const bt=Z.border,edge=(x,y)=>addProp(bt[R()*bt.length|0],x,y,R()*4|0,.9+R()*.4);
 for(let x=-180;x<WW+180;x+=56+R()*20){edge(x,-20-R()*70);edge(x,-110-R()*60);edge(x,WH+30+R()*50);edge(x,WH+110+R()*60)}
 for(let y=40;y<WH;y+=56+R()*20){edge(-30-R()*60,y);edge(-120-R()*60,y);edge(WW+30+R()*60,y);edge(WW+120+R()*60,y)}
 cracks=[];if(Z.ponds[0].lava)for(let i=0;i<34;i++){let x=R()*WW,y=R()*WH*ISO;const pl=[[x,y]];let a=R()*TAU;for(let k=0;k<5+R()*5;k++){a+=(R()-.5)*1.4;x+=Math.cos(a)*(26+R()*34);y+=Math.sin(a)*(18+R()*26);pl.push([x,y])}cracks.push(pl)}
 const homes=[];
 Z.packs.forEach((pk,i)=>{for(let t=0;t<300;t++){const x=220+R()*(WW-440),y=200+R()*(WH-400);if(hyp(x-Z.camp.x,y-Z.camp.y)<620||hyp(x-Z.portal.x,y-Z.portal.y)<260||hyp(x-Z.bossAt.x,y-Z.bossAt.y)<380||(gate&&hyp(x-gate.x,y-gate.y)<340)||inPond(x,y,60)||homes.some(h=>hyp(h[0]-x,h[1]-y)<330))continue;homes.push([x,y]);pk.forEach((type,j)=>spawnEnemy(type,x+Math.cos(j*2.1)*50,y+Math.sin(j*2.1)*50,i));return}});
 if(qcur()&&qcur().k==='boss')spawnBoss();
}
function spawnEnemy(type,x,y,pack){const d=ET[type],zi=Z.i,c=1+cycle*.6;const hm=d.boss?c:(1+zi*.75)*c,dm=d.boss?1+cycle*.45:(1+zi*.55)*(1+cycle*.45);
 const e={dk:'enemy',type,d,x,y,hx:x,hy:y,r:d.r,hp:d.hp*hm,max:d.hp*hm,dmg:d.dmg*dm,rew:(1+zi*.7)*(1+cycle*.5),st:'idle',t:0,windT:1,cd:rnd(),aim:0,face:rnd()<.5?1:-1,phase:rnd()*6,moving:false,flash:0,kx:0,ky:0,pack,wx:x,wy:y,wt:0,showHp:0,dead:0,boss:!!d.boss,strafe:1,atk:null,ls:0,hitDone:false,summoned:false,enraged:false};
 enemies.push(e);return e}
function spawnBoss(){if(boss&&!boss.dead)return;boss=spawnEnemy(Z.boss,Z.bossAt.x,Z.bossAt.y,'boss')}

/* ---------- ground chunks ---------- */
const chunks=new Map();
function chunk(ix,iy){const key=ix+','+iy;let c=chunks.get(key);if(c){chunks.delete(key);chunks.set(key,c);return c}
 const t0=performance.now();c=document.createElement('canvas');const n=Math.ceil(CH*CR),k=n/CH;c.width=c.height=n;const g=c.getContext('2d',{alpha:false});g.setTransform(k,0,0,k,-ix*CH*k,-iy*CH*k);/* whole pixels: a part-painted last column showed as a dark grid */paintGround(g,ix*CH,iy*CH);chunks.set(key,c);
 {const d=performance.now()-t0;pf.chN++;pf.chSum+=d;if(d>pf.chMax)pf.chMax=d}
 while(chunks.size>22)chunks.delete(chunks.keys().next().value);return c}
function smoothPath(g,pts){g.beginPath();g.moveTo(pts[0][0],pts[0][1]*ISO);for(let i=1;i<pts.length-1;i++)g.quadraticCurveTo(pts[i][0],pts[i][1]*ISO,(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2*ISO);const l=pts[pts.length-1];g.lineTo(l[0],l[1]*ISO)}
function paintGround(g,x0,y0){
 if(DG){paintDungeon(g,x0,y0);return}
 const p=Z.pal,WI=WH*ISO,sd=Z.seed;
 g.fillStyle=p.ground;g.fillRect(x0,y0,CH,CH);
 const tx=TEX[Z.tex];if(tx){g.globalAlpha=Z.texA||.26;g.fillStyle=g.createPattern(tx,'repeat');g.fillRect(x0,y0,CH,CH);g.globalAlpha=1}
 const st=120;for(let j=Math.floor((y0-210)/st);j<=Math.floor((y0+CH+210)/st);j++)for(let i=Math.floor((x0-210)/st);i<=Math.floor((x0+CH+210)/st);i++){const h=h2(i,j,sd);const col=h<.42?p.lo:h>.68?p.hi:null;if(!col)continue;const cx=(i+h2(i,j,sd+1))*st,cy=(j+h2(i,j,sd+2))*st,r=80+h2(i,j,sd+4)*120,a=.2+h2(i,j,sd+3)*.3;const gr=g.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,rgba(col,a));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(cx-r,cy-r,r*2,r*2)}
 {const s2=340;for(let j=Math.floor((y0-370)/s2);j<=Math.floor((y0+CH+370)/s2);j++)for(let i=Math.floor((x0-370)/s2);i<=Math.floor((x0+CH+370)/s2);i++){const cx=(i+h2(i,j,sd+22))*s2,cy=(j+h2(i,j,sd+23))*s2,r=170+h2(i,j,sd+24)*190,col=h2(i,j,sd+21)<.5?p.lo:p.hi;const gr=g.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,rgba(col,.32));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(cx-r,cy-r,r*2,r*2)}}
 // boss arena
 g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=14;g.beginPath();g.ellipse(Z.bossAt.x,Z.bossAt.y*ISO,250,250*ISO,0,0,TAU);g.stroke();g.strokeStyle=rgba(p.accent,.12);g.lineWidth=3;g.stroke();
 // roads
 g.lineCap='round';g.lineJoin='round';const pt=TEX[Z.pathTex];
 for(const r of Z.roads){smoothPath(g,r);g.strokeStyle=rgba(p.edge,.35);g.lineWidth=112;g.stroke();g.strokeStyle=rgba(p.edge,.7);g.lineWidth=90;g.stroke();g.strokeStyle=p.path;g.lineWidth=72;g.stroke();if(pt){g.strokeStyle=g.createPattern(pt,'repeat');g.globalAlpha=.3;g.lineWidth=68;g.stroke();g.globalAlpha=1}}
 // road edges: pebbles and grass tufts
 for(const r of Z.roads)for(let i=0;i<r.length-1;i++){const ax=r[i][0],ay=r[i][1],bx=r[i+1][0],by=r[i+1][1],L=hyp(bx-ax,by-ay);if(!L)continue;const nx=-(by-ay)/L,ny=(bx-ax)/L;
  for(let d=0;d<L;d+=20){const di=d|0,h=h2(di,i,sd+31),off=(h<.5?-1:1)*(38+h2(di,i,sd+32)*14),t=d/L,x=ax+(bx-ax)*t+nx*off,y=(ay+(by-ay)*t+ny*off)*ISO;if(x<x0-14||x>x0+CH+14||y<y0-14||y>y0+CH+14)continue;const k=h2(di,i,sd+33);
   if(k<.5){g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(x+1,y+1.4,3.2+k*3,1.9+k,0,0,TAU);g.fill();g.fillStyle=Z.i===2?'#4a3a34':Z.i===3?'#7d8794':Z.i===4?'#3e3850':'#8c8878';g.beginPath();g.ellipse(x,y,3+k*3,1.8+k,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.ellipse(x-.8,y-.7,1.4,.7,0,0,TAU);g.fill()}
   else if(Z.i!==2){g.strokeStyle=rgba(Z.i===3?(k<.75?'#9a9a7e':'#6f7562'):k<.75?p.hi:p.lo,.9);g.lineWidth=1.3;g.beginPath();for(let q=0;q<4;q++){g.moveTo(x+q*2-3,y);g.quadraticCurveTo(x+q*2-3,y-4,x+q*2.6-4+k*3,y-7-h2(di,q,34)*4)}g.stroke()}}}
 // lava cracks
 for(const c of cracks){g.beginPath();g.moveTo(c[0][0],c[0][1]);for(const q of c)g.lineTo(q[0],q[1]);const cc=Z.pal.crack;g.strokeStyle=cc?`rgba(${cc},.16)`:'rgba(255,90,20,.16)';g.lineWidth=9;g.stroke();g.strokeStyle=cc?`rgba(${cc},.8)`:'rgba(255,140,60,.8)';g.lineWidth=2;g.stroke()}
 // ponds
 for(const w of Z.ponds){const cx=w.x,cy=w.y*ISO,rx=w.rx,ry=w.ry*ISO;if(cx+rx+40<x0||cx-rx-40>x0+CH||cy+ry+40<y0||cy-ry-40>y0+CH)continue;
  if(w.lava){g.fillStyle='#160d0b';g.beginPath();g.ellipse(cx,cy,rx+24,ry+18,0,0,TAU);g.fill();const gr=g.createRadialGradient(cx,cy,0,cx,cy,rx);gr.addColorStop(0,p.lavaHi);gr.addColorStop(.45,p.lava);gr.addColorStop(1,'#7a2208');g.fillStyle=gr;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,TAU);g.fill();
   g.strokeStyle='rgba(255,120,40,.4)';g.lineWidth=6;g.beginPath();g.ellipse(cx,cy,rx+1,ry+1,0,0,TAU);g.stroke();g.strokeStyle='rgba(255,210,120,.5)';g.lineWidth=1.6;g.stroke();
   g.fillStyle='rgba(30,14,10,.75)';for(let k=0;k<9;k++){const a=h2(k,w.x,7)*TAU,d=h2(k,w.y,8)*.75;const px=cx+Math.cos(a)*rx*d,py=cy+Math.sin(a)*ry*d;g.beginPath();g.ellipse(px,py,10+h2(k,3,9)*18,5+h2(k,4,9)*8,a,0,TAU);g.fill()}}
  else if(w.ice){g.fillStyle=rgba(p.hi,.9);g.beginPath();g.ellipse(cx,cy,rx+22,ry+16,0,0,TAU);g.fill();
   let gr=g.createRadialGradient(cx-rx*.3,cy-ry*.4,0,cx,cy,rx*1.05);gr.addColorStop(0,'#e8f7ff');gr.addColorStop(.55,'#a9d4ec');gr.addColorStop(1,'#6f9fc0');g.fillStyle=gr;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,TAU);g.fill();
   g.save();g.clip();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.4;for(let k=0;k<7;k++){let x=cx+(h2(k,w.x,11)-.5)*rx*1.4,y=cy+(h2(k,w.y,12)-.5)*ry*1.4,a=h2(k,3,13)*TAU;g.beginPath();g.moveTo(x,y);for(let q=0;q<4;q++){a+=(h2(k,q,14)-.5)*1.6;x+=Math.cos(a)*(18+h2(k,q,15)*26);y+=Math.sin(a)*(10+h2(k,q,16)*14);g.lineTo(x,y)}g.stroke()}
   g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(cx-rx*.35,cy-ry*.35,rx*.35,ry*.18,-.2,0,TAU);g.fill();g.restore();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=3;g.beginPath();g.ellipse(cx,cy,rx+2,ry+2,0,0,TAU);g.stroke()}
  else{g.fillStyle=rgba(p.lo,.9);g.beginPath();g.ellipse(cx,cy,rx+20,ry+15,0,0,TAU);g.fill();g.fillStyle='#2e2a1d';g.beginPath();g.ellipse(cx,cy,rx+7,ry+5,0,0,TAU);g.fill();const gr=g.createRadialGradient(cx-rx*.3,cy-ry*.4,0,cx,cy,rx*1.1);gr.addColorStop(0,shade(p.waterHi,-.25));gr.addColorStop(.6,p.water);gr.addColorStop(1,shade(p.water,-.35));g.fillStyle=gr;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,TAU);g.fill();
   if(TEX.water){g.save();g.clip();g.globalAlpha=.22;g.fillStyle=g.createPattern(TEX.water,'repeat');g.fillRect(cx-rx,cy-ry,rx*2,ry*2);g.restore()}
   g.strokeStyle=rgba(p.waterHi,.2);g.lineWidth=8;g.beginPath();g.ellipse(cx,cy,rx-5,ry-4,0,0,TAU);g.stroke();g.strokeStyle='rgba(235,248,255,.3)';g.lineWidth=2.2;g.setLineDash([9,13]);g.lineDashOffset=w.x%22;g.beginPath();g.ellipse(cx,cy,rx+1,ry+1,0,0,TAU);g.stroke();g.setLineDash([]);
   g.strokeStyle=rgba(p.waterHi,.35);g.lineWidth=2;g.beginPath();g.ellipse(cx,cy,rx-6,ry-5,0,Math.PI*1.1,Math.PI*1.7);g.stroke();
   g.strokeStyle=rgba(p.tree[1],.9);g.lineWidth=1.6;for(let k=0;k<26;k++){const a=h2(k,w.x,5)*TAU,bx=cx+Math.cos(a)*(rx+4),by=cy+Math.sin(a)*(ry+3);g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(bx+2,by-8,bx+(h2(k,1,5)-.5)*8,by-14-h2(k,2,5)*8);g.stroke()}}}
 // decals
 const ds=32,dens=.22*Q.decal;
 for(let j=Math.floor(y0/ds)-1;j<=Math.floor((y0+CH)/ds)+1;j++)for(let i=Math.floor(x0/ds)-1;i<=Math.floor((x0+CH)/ds)+1;i++){if(h2(i,j,sd+9)>dens)continue;const x=(i+h2(i,j,11))*ds,y=(j+h2(i,j,12))*ds,wy=y/ISO;if(inPond(x,wy,20))continue;const t=h2(i,j,13),road=roadDist(x,wy)<34;
  if(road||t>.8){g.fillStyle=Z.i===2?'#2a201c':'#77746a';g.beginPath();g.ellipse(x,y,2.4+t*2,1.6+t,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(x-.6,y-.6,1.1,.6,0,0,TAU);g.fill();continue}
  if(Z.i===0){if(t<.55){g.strokeStyle=rgba(t<.3?p.hi:'#6fa35a',.85);g.lineWidth=1.4;g.beginPath();for(let k=0;k<4;k++){g.moveTo(x+k*2.2-3,y);g.quadraticCurveTo(x+k*2-3,y-5,x+k*3.2-5+t*4,y-8-h2(i,k,3)*5)}g.stroke()}else if(t<.7){const fc=['#f2eefc','#ffd65a','#c99cf0'][j&1?i%3:0];g.fillStyle=fc;for(let k=0;k<3;k++){g.beginPath();g.arc(x+k*4-4,y-(k&1)*3,1.6,0,TAU);g.fill()}}else{g.fillStyle=rgba('#c4843a',.7);g.beginPath();g.ellipse(x,y,3.2,1.6,t*6,0,TAU);g.fill()}}
  else if(Z.i===1){if(t<.55){g.strokeStyle='rgba(176,166,110,.85)';g.lineWidth=1.3;g.beginPath();for(let k=0;k<3;k++){g.moveTo(x+k*2.6-3,y);g.lineTo(x+k*3.6-5+t*3,y-9-h2(i,k,3)*4)}g.stroke()}else{g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1;g.beginPath();g.moveTo(x-6,y);g.lineTo(x,y+2);g.lineTo(x+5,y-1);g.stroke()}}
  else if(Z.i===3){if(t<.4){g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(x,y,1.1+t*1.5,0,TAU);g.fill();g.fillStyle='rgba(150,190,230,.5)';g.fillRect(x-3,y-.4,6,.8)}else if(t<.55){g.strokeStyle='rgba(140,140,110,.8)';g.lineWidth=1.2;g.beginPath();for(let k=0;k<3;k++){g.moveTo(x+k*2.6-3,y);g.lineTo(x+k*3.4-5+t*3,y-8-h2(i,k,3)*4)}g.stroke()}else{g.fillStyle='rgba(110,135,165,.28)';g.beginPath();g.ellipse(x,y,5+t*3,2.2,0,0,TAU);g.fill()}}
  else if(Z.i===4){if(t<.35){g.fillStyle='rgba(205,160,255,.75)';g.beginPath();g.arc(x,y,1.1+t*1.6,0,TAU);g.fill()}else if(t<.6){g.fillStyle='rgba(14,10,20,.55)';g.beginPath();g.ellipse(x,y,3+t*5,1.6+t*2,0,0,TAU);g.fill()}else{g.strokeStyle='rgba(150,120,200,.5)';g.lineWidth=1.2;g.beginPath();g.moveTo(x-4,y);g.lineTo(x,y-5-t*3);g.lineTo(x+3,y);g.stroke()}}
  else{if(t<.45){g.fillStyle='rgba(255,120,40,.7)';g.beginPath();g.arc(x,y,1.2,0,TAU);g.fill()}else if(t<.6){g.strokeStyle='rgba(220,210,190,.55)';g.lineWidth=1.6;g.beginPath();g.moveTo(x-4,y);g.lineTo(x+4,y-1);g.stroke()}else{g.fillStyle='rgba(20,14,12,.6)';g.beginPath();g.ellipse(x,y,4,2,0,0,TAU);g.fill()}}}
 // outside the world
 if(x0<0||y0<0||x0+CH>WW||y0+CH>WI){g.fillStyle=p.base;if(x0<0)g.fillRect(x0,y0,-x0,CH);if(y0<0)g.fillRect(x0,y0,CH,-y0);if(x0+CH>WW)g.fillRect(WW,y0,x0+CH-WW,CH);if(y0+CH>WI)g.fillRect(x0,WI,CH,y0+CH-WI);
  const edgeG=(ax,ay,bx,by,rx,ry,rw,rh)=>{const gr=g.createLinearGradient(ax,ay,bx,by);gr.addColorStop(0,rgba(p.base,1));gr.addColorStop(1,rgba(p.base,0));g.fillStyle=gr;g.fillRect(rx,ry,rw,rh)};
  edgeG(0,0,90,0,0,y0,90,CH);edgeG(WW,0,WW-90,0,WW-90,y0,90,CH);edgeG(0,0,0,70,x0,0,CH,70);edgeG(0,WI,0,WI-70,x0,WI-70,CH,70)}
}

/* ---------- audio ----------
   Graph: samples/synth → sfx bus ─┬────────────→ mix → compressor → master → speakers
                                   └→ reverb send ┘
          ambience loops → amb bus → mix;  music (<audio> + MediaElementSource, crossfaded pair) → music bus → mix.
   Samples (CC0, assets/audio/CREDITS.md) decode after the first tap; until then, and for any name without a
   sample, the old oscillator synth plays. Music streams from <audio> instead of a decoded buffer: a 160 s
   stereo track decodes to ~56 MB, too much for an iPhone. */
const AU='assets/audio/',LV=[0,.45,1];
const SAMP={swing:['swing1','swing2','swing3'],hit:['hit1','hit2','hit3','hit4'],metal:['metal1','metal2','metal3'],slam:['slam1','slam2'],coin:['coin1','coin2','coin3'],cloth:['cloth1','cloth2'],pick:['pick1','pick2'],potion:['potion1','potion2'],magic:['magic'],spell:['spell'],bell:['bell'],gong:['gong'],ring:['ring'],click:['click'],unsheathe:['unsheathe'],step:['step1','step2','step3','step4','step5','step6'],boss:['boss'],growl:['growl'],splash:['splash'],plop:['plop'],wood:['wood']};
const AMB=['fire','rain'];
const A={c:null,sfx:null,mus:null,amb:null,vs:null,nb:null,last:{},buf:{},loaded:0,want:0,amb0:{},ambs:{},m:{cur:null,el:[],g:[],i:0,hold:0},on:false};
const audioOn=()=>settings.sfx>0||settings.music>0;
function audioInit(){
 if(A.c){if(A.c.state!=='running'&&audioOn()&&!document.hidden)A.c.resume().catch(()=>{});
  // iOS refused a music start outside a tap: retry it inside this one
  const m=A.m;if(m.blocked!=null&&m.cur){const i=m.blocked;m.blocked=null;m.el[i].play().catch(()=>{m.blocked=i})}return}
 if(!audioOn())return;
 try{const C=window.AudioContext||window.webkitAudioContext,c=A.c=new C();
  const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=8;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;
  const master=c.createGain();master.gain.value=.9;comp.connect(master);master.connect(c.destination);
  const bus=()=>{const g=c.createGain();g.connect(comp);return g};A.sfx=bus();A.amb=bus();A.mus=bus();
  // short room reverb from a generated impulse: gives hits a body instead of a dry click
  const len=c.sampleRate*1.1|0,ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(rnd()*2-1)*Math.pow(1-i/len,3.2)}
  const cv=c.createConvolver();cv.buffer=ir;A.vs=c.createGain();A.vs.gain.value=.22;A.vs.connect(cv);cv.connect(A.sfx);
  const b=c.createBuffer(1,c.sampleRate*.6,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;A.nb=b;
  // two <audio> elements for crossfades; play() is primed inside this tap so iOS lets them start later
  for(let i=0;i<2;i++){const el=new Audio();el.loop=true;el.preload='none';const g=c.createGain();g.gain.value=0;try{c.createMediaElementSource(el).connect(g);g.connect(A.mus)}catch{A.m.raw=true}A.m.el.push(el);A.m.g.push(g)}
  audioLevels();if(c.state==='suspended')c.resume().catch(()=>{});loadSounds();
  // start the zone track inside this tap; prime the second element with a blip of silence for later crossfades
  musicTick(0);const el=A.m.el[A.m.i^1];el.src=silentWav();el.play().then(()=>el.pause()).catch(()=>{});
 }catch(e){console.warn('audio',e);A.c=null}}
function audioLevels(){if(!A.c)return;const dk=paused?.45:1,key=settings.sfx*10+settings.music+dk;if(A.lv===key)return;A.lv=key;const t=A.c.currentTime;A.sfx.gain.setTargetAtTime(LV[settings.sfx|0],t,.05);A.amb.gain.setTargetAtTime(LV[settings.sfx|0]*.7*dk,t,.3);A.mus.gain.setTargetAtTime(LV[settings.music|0]*.55*dk,t,.3)}
function loadSounds(){if(A.want)return;const dec=ab=>new Promise((ok,no)=>A.c.decodeAudioData(ab,ok,no));
 const get=(k,path)=>{A.want++;fetch(AU+path).then(r=>{if(!r.ok)throw new Error(r.status+' '+path);return r.arrayBuffer()}).then(dec).then(b=>{A.buf[k]=b;A.loaded++}).catch(e=>console.warn('audio',e.message||e))};
 for(const k in SAMP)for(const f of SAMP[k])get(f,`sfx/${f}.mp3`);for(const k of AMB)get('amb:'+k,`amb/${k}.mp3`)}
function tone(f1,f2,dur,type,vol,dl=0){vol*=.6;const c=A.c,t=c.currentTime+dl,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(A.sfx);o.start(t);o.stop(t+dur+.03)}
function noise(dur,f,q,vol,dl=0){vol*=.6;const c=A.c,t=c.currentTime+dl,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=A.nb;fl.type='bandpass';fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(Math.max(80,f*.5),t+dur);fl.Q.value=q;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(A.sfx);s.start(t);s.stop(t+dur+.02)}
// one sample from a set, with ±6% pitch and ±10% level so repeats never sound identical; false if not loaded yet
function samp(k,vol=1,rate=1,dl=0,verb=1){const L=SAMP[k],b=L&&A.buf[L[rnd()*L.length|0]];if(!b)return false;const c=A.c,s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate*(.94+rnd()*.12);g.gain.value=vol*(.9+rnd()*.2);s.connect(g);g.connect(A.sfx);if(verb)g.connect(A.vs);s.start(c.currentTime+dl);return true}
const SFX={swing:()=>samp('swing',.5)||noise(.13,2600,1.1,.22),hit:()=>{if(!samp('hit',.85))tone(170,60,.11,'square',.07),noise(.08,900,1,.25)},metal:()=>samp('metal',.55),
 kill:()=>{if(!samp('slam',.55,1.15))noise(.22,520,.8,.18);tone(220,45,.28,'sawtooth',.04)},hurt:()=>{if(!samp('hit',.95,.7))noise(.1,700,1,.15);tone(170,70,.22,'sawtooth',.07)},
 dodge:()=>samp('cloth',.75,1.15)||noise(.2,1300,.7,.16),coin:()=>samp('coin',.55)||(tone(1320,0,.07,'triangle',.05),tone(1760,0,.09,'triangle',.045,.05)),
 pick:()=>samp('pick',.8)||tone(620,980,.12,'triangle',.07),lvl:()=>{samp('gong',.6);[523,659,784,1046].forEach((f,i)=>tone(f,0,.22,'triangle',.07,i*.08))},
 quest:()=>samp('bell',.55)||[392,523,659].forEach((f,i)=>tone(f,0,.2,'sine',.08,i*.09)),spin:()=>{if(samp('swing',.7,.75))samp('swing',.5,.9,.12);else noise(.42,1700,.6,.22)},
 spark:()=>samp('magic',.4,1.3)||tone(900,1900,.16,'sine',.06),slam:()=>{samp('slam',.9,.8);tone(95,30,.45,'sine',.24)},perfect:()=>samp('ring',.55)||(tone(880,1760,.28,'sine',.08),tone(1320,0,.2,'triangle',.04,.06)),
 portal:()=>samp('spell',.55)||tone(220,880,.7,'sine',.08),shot:()=>samp('swing',.3,1.7,0,0)||noise(.1,3200,2,.08),fire:()=>samp('magic',.45,.8)||noise(.25,600,.6,.12),
 death:()=>{samp('slam',1,.6);tone(300,55,.9,'sawtooth',.08)},potion:()=>samp('potion',.7)||tone(480,960,.25,'sine',.08),deny:()=>samp('click',.5,1,0,0)||tone(220,180,.12,'square',.04),
 boss:()=>{samp('boss',.9);samp('growl',.6,.85,.15);tone(70,50,1.1,'sine',.1)},draw:()=>samp('unsheathe',.45)};
function sfx(n){if(!settings.sfx||!A.c)return;const now=performance.now();if(now-(A.last[n]||0)<45)return;A.last[n]=now;if(A.c.state==='suspended')A.c.resume().catch(()=>{});try{SFX[n]()}catch{}}
// footsteps on the planted foot of the walk cycle; quieter and lower off the road (grass)
let stepN=0;function stepTick(){if(!A.c||!settings.sfx||!P.moving||P.dashT>0)return;const n=Math.floor(P.phase/Math.PI-.5);if(n===stepN)return;stepN=n;const road=roadDist(P.x,P.y)<34;samp('step',road?.3:.2,road?1:.82,0,0)}
// looping ambience: callers set a target level each frame (0..1); the tick ramps toward it
function amb(k,v){A.amb0[k]=v}
function ambTick(){
 if(camp.fire){const d=hyp(P.x-camp.fire.x,P.y-camp.fire.y);amb('fire',clamp(1-(d-50)/480,0,1)*.85)}
 const t=A.c.currentTime;for(const k of AMB){const v=A.amb0[k]||0,b=A.buf['amb:'+k];let s=A.ambs[k];
  if(v>.01&&!s&&b){const src=A.c.createBufferSource(),g=A.c.createGain();src.buffer=b;src.loop=true;src.loopStart=.03;src.loopEnd=b.duration-.03;g.gain.value=0;src.connect(g);g.connect(A.amb);src.start(t,rnd()*b.duration*.8);s=A.ambs[k]={src,g,v:0}}
  if(!s)continue;if(Math.abs(s.v-v)>.02||(v<=.01&&s.v>0)){s.v=v>.01?v:0;s.g.gain.setTargetAtTime(s.v,t,.4)}
  if(s.v>0)s.off=0;else if(!s.off)s.off=t;else if(t-s.off>2){try{s.src.stop()}catch{}delete A.ambs[k]}}}
// zone track, or the boss track while a boss fight is on screen (held 4 s so a step out of range doesn't flip it)
function musicTick(dt){const m=A.m;let want=null;
 if(settings.music&&!document.hidden){if(uic.boss)m.hold=4;else m.hold=Math.max(0,m.hold-dt);want=m.hold>0&&boss&&!boss.dead?'boss':zoneId}
 if(want!==m.cur){m.cur=want;musicStart(want,.6);return}
 // iOS restarts <audio loop> with a ~0.6 s hole (heard on a phone recording): 1.5 s before the end the
 // track crossfades into a fresh copy of itself on the other element; loop stays on only as a fallback
 const el=m.el[m.i];if(want&&!el.paused&&(m.seamTest||el.duration>8&&el.currentTime>el.duration-1.5))musicStart(want,.35)}
function musicStart(want,tau){const m=A.m,t=A.c.currentTime,o=m.i,old=m.el[o];m.seamTest=0;
 m.g[o].gain.cancelScheduledValues(t);m.g[o].gain.setTargetAtTime(0,t,tau);old.loop=false;setTimeout(()=>{if(m.el[m.i]!==old||!m.cur)old.pause()},2600);
 if(!want)return;m.i=o^1;const el=m.el[m.i],g=m.g[m.i];el.loop=true;el.src=AU+`music/${want}.mp3`;el.currentTime=0;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);g.gain.setTargetAtTime(1,t,tau);el.play().catch(()=>{m.blocked=m.i})}
function silentWav(){const n=441,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,str)=>{for(let i=0;i<str.length;i++)b.setUint8(o+i,str.charCodeAt(i))};
 w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,44100,true);b.setUint32(28,88200,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);
 return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
let audT=0;function audioTick(dt){if(!A.c)return;audT+=dt;if(audT<.1)return;dt=audT;audT=0;audioLevels();if(document.hidden)return;if(settings.sfx)ambTick();musicTick(dt)}
function audioHidden(h){if(!A.c)return;if(h){for(const el of A.m.el)el.pause();A.m.cur=null;A.c.suspend().catch(()=>{})}else if(audioOn())A.c.resume().catch(()=>{})}

/* ---------- ui ---------- */
const ui={hp:$('hp').firstChild,st:$('st').firstChild,xp:$('xp').firstChild,stWrap:$('st'),lvl:$('lvl'),obj:$('obj'),objText:$('objText'),boss:$('boss'),bossName:$('bossName'),bossFill:$('bossFill'),toasts:$('toasts'),use:$('use'),hurt:$('hurt'),bless:$('bless'),perf:$('perf'),pot:$('potN'),joy:$('joy'),knob:$('knob'),sheet:$('sheet'),sheetBody:$('sheetBody'),dialog:$('dialog'),fade:$('fade')};
const btns={};document.querySelectorAll('.btn').forEach(b=>btns[b.dataset.a]=b);
const uic={};
function showCard(){const el=document.getElementById('bossCard');if(!el||!bossCard)return;el.querySelector('b').textContent=bossCard.n;el.querySelector('small').textContent=bossCard.t;el.classList.remove('hidden');el.classList.remove('go');void el.offsetWidth;el.classList.add('go');clearTimeout(showCard.tm);showCard.tm=setTimeout(()=>el.classList.add('hidden'),2600)}
function setBar(el,k,v){v=clamp(v,0,1);if(Math.abs((uic[k]??-1)-v)<.002)return;uic[k]=v;el.style.transform=`scaleX(${v})`}
function setTxt(el,k,v){if(uic[k]===v)return;uic[k]=v;el.textContent=v}
function toast(t){const el=document.createElement('div');el.className='toast';el.textContent=t;ui.toasts.appendChild(el);while(ui.toasts.children.length>3)ui.toasts.firstChild.remove();setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),420)},2300)}
function qcur(){return Z.quest.steps[qs[zoneId].s]}
function objText(){if(DG)return dgText();const st=qcur();if(!st)return'';return st.n?`${st.t} · ${qs[zoneId].c}/${st.n}`:st.t}
function updateObj(pulse){setTxt(ui.objText,'obj',objText());objCache=0;if(pulse){ui.obj.classList.remove('pulse');void ui.obj.offsetWidth;ui.obj.classList.add('pulse')}}
let useTarget=null;
function uiTick(){
 const mh=maxHp();setBar(ui.hp,'hp',P.hp/mh);setBar(ui.st,'st',P.st/100);setBar(ui.xp,'xp',P.xp/xpNeed(P.level));setTxt(ui.lvl,'lvl',String(P.level));
 const low=P.st<22;if(uic.low!==low){uic.low=low;ui.stWrap.classList.toggle('low',low)}
 const danger=!P.dead&&P.hp/mh<.28;if(!hurtT){const o=danger?.35+Math.sin(time*5)*.12:0;ui.hurt.style.opacity=o.toFixed(2)}
 for(const k of['s1','s2','s3','pot']){const id=skillOf(k),b=btns[k],s=SK[id],locked=P.level<s.lvl;if(uic['id'+k]!==id){uic['id'+k]=id;const pa=b.querySelector('path');if(pa&&SKI[id])pa.setAttribute('d',SKI[id]);b.setAttribute('aria-label',s.n);b.classList.toggle('alt',id!==k)}
  const rc=id==='a1'&&P.recast&&P.recast.n>0&&time<P.recast.until;if(uic['rc'+k]!==rc){uic['rc'+k]=rc;b.classList.toggle('recast',rc)}const cd=rc?0:clamp((P.cd[k]-time)/s.cd,0,1);const q=Math.round(cd*50)/50;if(uic['cd'+k]!==q){uic['cd'+k]=q;b.style.setProperty('--cd',q)}
  if(uic['lk'+k]!==locked){uic['lk'+k]=locked;b.classList.toggle('locked',locked);if(k!=='pot')b.querySelector('em').textContent=locked?s.lvl:''}
  const dim=!locked&&(k==='pot'?P.pot<=0:P.st<s.st);if(uic['dm'+k]!==dim){uic['dm'+k]=dim;b.classList.toggle('dim',dim)}}
 setTxt(ui.pot,'pot',String(P.pot));
 {const on=P.bless&&time<P.bless.t,el=ui.bless;if(uic.bl!==!!on){uic.bl=!!on;el.classList.toggle('hidden',!on)}if(on){const B=BLESS[P.bless.k],left=Math.ceil(P.bless.t-time),k=Math.round((P.bless.t-time)/60*40)/40;if(uic.blk!==P.bless.k){uic.blk=P.bless.k;el.style.setProperty('--bc',B.hex)}if(uic.blq!==k){uic.blq=k;el.style.setProperty('--k',k)}setTxt(el.querySelector('span'),'blt',`${B.n} ${left}`)}}
 const dodgeDim=P.st<22;if(uic.dd!==dodgeDim){uic.dd=dodgeDim;btns.dodge.classList.toggle('dim',dodgeDim)}
 useTarget=P.dead?null:interactTarget();const label=useTarget?useTarget.label:'';if(uic.use!==label){uic.use=label;ui.use.textContent=label;ui.use.classList.toggle('hidden',!label)}
 const showBoss=boss&&!boss.dead&&boss.st!=='idle'&&boss.st!=='return'&&hyp(boss.x-P.x,boss.y-P.y)<1000;if(uic.boss!==showBoss){uic.boss=showBoss;uic.bph=0;ui.boss.classList.toggle('hidden',!showBoss)}
 if(showBoss&&uic.bph!==(boss.ph||1)){uic.bph=boss.ph||1;ui.bossName.textContent=`${boss.d.n} · фаза ${ROMN[uic.bph]}`;ui.boss.classList.remove('flash');void ui.boss.offsetWidth;if(uic.bph>1)ui.boss.classList.add('flash')}
 if(showBoss)setBar(ui.bossFill,'bf',boss.hp/boss.max);
 if(settings.perf)setTxt(ui.perf,'perf',`${Math.round(pf.fps)} fps · ${pf.ms.toFixed(1)} ms · ${tierName()}`+(pf.chN?`\nземля ${(pf.chSum/pf.chN).toFixed(1)}/${pf.chMax.toFixed(1)} ms · зона ${pf.zoneMs.toFixed(0)} ms · старт ${(pf.boot/1000).toFixed(1)} s`:'')+(MODS.length?'\n'+MODS.map(m=>`${m.id} ${m.off?'off':m.avg.toFixed(2)+(m.half?'½':'')}`).join(' · '):''));
}
let hurtT=0;
function hurtFlash(){ui.hurt.style.opacity='1';hurtT=1;setTimeout(()=>{hurtT=0},180)}

/* ---------- gameplay ---------- */
function addText(x,y,t,c,s=15){if(texts.length>40)texts.shift();texts.push({x,y,t,c,s,life:.9,max:.9})}
function part(x,y,vx,vy,life,size,color,add,z=0,vz=0,grav=0){if(parts.length>=Q.parts)return;parts.push({x,y,z,vx,vy,vz,grav,life,max:life,size,color,add})}
function burst(x,y,color,n,spd,add=true,size=3,z=18){for(let i=0;i<n;i++){const a=rnd()*TAU,v=spd*(.25+rnd()*.75);part(x,y,Math.cos(a)*v,Math.sin(a)*v,.3+rnd()*.45,size*(.6+rnd()*.8),color,add,z+rnd()*14,rnd()*80,160)}}
function shakeAdd(v){shake=Math.min(16,shake+v)}
function gainXP(n){P.xp+=Math.round(filt('xp',n));let up=false;while(P.xp>=xpNeed(P.level)){P.xp-=xpNeed(P.level);P.level++;up=true;for(const k in SK)if(SK[k].lvl===P.level)setTimeout(()=>toast(SK[k].alt?`Новый навык: ${SK[k].n} — выберите во вкладке «Герой» → «Навыки»`:`Открыт навык: ${SK[k].n}`),600)}
 if(up){P.hp=maxHp();P.st=100;P.lvlFx=1;toast(`Уровень ${P.level}`);sfx('lvl');burst(P.x,P.y,'gold',26,190);saveSoon()}}
function nearestEnemy(r){let b=null,bd=r;for(const e of enemies){if(e.dead||(DG&&!dLos(P.x,P.y,e.x,e.y)))continue;const d=hyp(e.x-P.x,e.y-P.y)-e.r;if(d<bd){bd=d;b=e}}return b}
function attack(){
 if(P.dead||transitioning)return;
 if(P.atkT>0||P.spinT>0||P.dashT>0||P.leapT>0||P.bd){P.buffer=.3;return}
 const chain=time-P.lastSwing<.75;P.combo=chain?P.combo%3+1:1;P.lastSwing=time;P.atkDur=P.atkT=(P.combo===3?.36:.27)*(P.shield&&P.shield.ru===2?.75:1);P.atkHit=false;P.swingSide=P.combo===2?-1:1;
 const t=nearestEnemy(170);if(t){P.dir=Math.atan2(t.y-P.y,t.x-P.x);const d=hyp(t.x-P.x,t.y-P.y)-t.r;if(d>40){const s=Math.min(d-34,70)*6;P.vx+=Math.cos(P.dir)*s;P.vy+=Math.sin(P.dir)*s}}
 else if(hyp(inp.x,inp.y)>.2)P.dir=Math.atan2(inp.y,inp.x);
 sfx('swing');
}
function swingHit(){const c=P.combo,R=c===3?106:90,arc=c===3?1.4:1.1,mul=c===3?1.7:1;let n=0,stone=0;
 for(const e of enemies){if(e.dead)continue;const dx=e.x-P.x,dy=e.y-P.y,d=hyp(dx,dy);if(d>R+e.r)continue;const a=Math.atan2(dy,dx);if(d>e.r+P.r+6&&Math.abs(angDiff(a,P.dir))>arc)continue;hitEnemy(e,pDmg()*mul,c===3?280:110,a,c===3,'swing'+c);n++;if(e.d.draw==='golem')stone=1}
 if(DG)dgSwing(R);
 if(n){hitstop=c===3?.08:.045;shakeAdd(c===3?5:2.2);sfx('hit');if(stone)sfx('metal')}}
function hitEnemy(e,base,kb,a,stagger,src){if(e.dead)return 0;if(e.invT>time&&base<1e6){if(rnd()<.3)addText(e.x+(rnd()-.5)*20,e.y-e.d.h*(e.d.s||1)-4,'—','#bbb',13);return 0}base=filt('dmgVs',base,e,src);
 const crit=time<P.empower||rnd()<filt('crit',.1),amt=Math.max(1,Math.round(base*(crit?filt('critMul',1.8):1)*(.9+rnd()*.2)));
 e.hp-=amt;e.flash=.1;e.showHp=3;
 // a hit bigger than the whole health bar (never in play, only in tests) goes straight through
 if(e.boss&&base<1e6){const ph=e.ph||1,th=ph===1?.66:ph===2?.33:0;if(th&&e.hp<e.max*th&&e.hp+amt>=e.max*th){e.hp=Math.ceil(e.max*th);bossPhase(e,ph+1)}}
 const k=e.boss?kb*.15:e.d.heavy?kb*.5:kb;e.kx+=Math.cos(a)*k;e.ky+=Math.sin(a)*k;
 if(stagger&&!e.boss&&e.st==='wind'){e.st='stun';e.t=.5;addText(e.x,e.y-e.d.h*(e.d.s||1)-18,'Сбит','#9fe6ff',13)}
 addText(e.x+(rnd()-.5)*16,e.y-e.d.h*(e.d.s||1)-4,crit?amt+'!':String(amt),crit?'#ffd36a':'#ffffff',crit?20:15);
 burst(e.x,e.y,'warm',crit?9:5,150,true,2.6,e.d.h*.5*(e.d.s||1));burst(e.x,e.y,'#5a1a1a',3,90,false,2.2,e.d.h*.4);
 if(Q.fin){fx.push({k:'ring',x:e.x,y:e.y,R:crit?50:30,t:0,life:.26,c:crit?'gold':'warm'});if(e.d.heavy||e.d.draw==='golem')burst(e.x,e.y,'white',5,230,true,1.8,e.d.h*.55*(e.d.s||1))}
 if(e.st==='idle'||e.st==='return')aggro(e);
 hook('hit',e,amt,crit,src);
 if(e.hp<=0&&!e.dead)killEnemy(e);return amt}
function killEnemy(e){e.dead=.001;e.hp=0;const d=e.d,s=d.s||1;
 burst(e.x,e.y,d.draw==='imp'||d.draw==='ember'?'fire':d.draw==='golem'?'cool':'warm',e.boss?40:16,e.boss?260:170,true,3.4,d.h*.5*s);
 burst(e.x,e.y,d.draw==='golem'?'#6f6a5f':LOOK[d.draw]&&LOOK[d.draw].ribs?'#d8d0b8':'#3a2420',e.boss?20:8,130,false,3,d.h*.4*s);
 sfx('kill');hitstop=Math.max(hitstop,.06);
 gainXP(d.xp*e.rew);
 const g=Math.round((d.gold[0]+rnd()*(d.gold[1]-d.gold[0]))*e.rew);const coins=e.boss?10:Math.min(4,1+(g/4|0));for(let i=0;i<coins;i++)drop('gold',Math.max(1,Math.round(g/coins)),e.x,e.y);
 if(d.drop&&rnd()<d.drop[1])drop(d.drop[0],1,e.x,e.y);
 if(rnd()<.03||e.boss)drop('pot',1,e.x,e.y);
 if(e.boss){for(const[r]of Z.nodes)for(let i=0;i<3;i++)drop(r,1,e.x,e.y);slow=.9;shakeAdd(12);toast(`${d.n} повержен`);sfx('boss');boss=null}
 else if(!e.summoned&&!DG)respawns.push({type:e.type,x:e.hx,y:e.hy,pack:e.pack,at:time+40+rnd()*20});
 questEvent('kill',e.type);if(e.boss&&!DG)questEvent('boss');hook('kill',e);if(DG&&e.dgGuard)dgGuardDown(e);
 saveSoon()}
function drop(kind,n,x,y){const a=rnd()*TAU,v=60+rnd()*90;pickups.push({dk:'pick',kind,n,x,y,z:10,vz:180+rnd()*140,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,ph:rnd()*6})}
function collect(pk){
 if(pk.kind==='gold'){pk.n=Math.max(1,Math.round(filt('gold',pk.n)));P.gold+=pk.n;addText(P.x,P.y-60,'+'+pk.n,'#ffd36a',13);sfx('coin')}
 else if(pk.kind==='pot'){if(P.pot>=5){P.gold+=15;addText(P.x,P.y-60,'+15','#ffd36a',13)}else{P.pot++;addText(P.x,P.y-60,'+1 зелье','#ff9aa8',13)}sfx('pick')}
 else{const it=ITEM[pk.kind]||NODE[pk.kind]||{name:pk.kind};P.inv[pk.kind]=(P.inv[pk.kind]||0)+pk.n;addText(P.x,P.y-60,`+${pk.n} ${it.name.toLowerCase()}`,it.color||(pk.kind==='herb'?'#b6f09a':pk.kind==='ore'?'#bfeaff':'#e2b98a'),13);sfx('pick');questEvent('collect',pk.kind,pk.n)}
 hook('collect',pk.kind,pk.n);saveSoon()}
function aggro(e){if(e.st!=='idle'&&e.st!=='return')return;e.st='chase';e.strafe=rnd()<.5?-1:1;e.cd=Math.max(e.cd,.35+rnd()*.5);
 if(e.boss&&!e.met){e.met=1;sfx('boss');bossCard={n:e.d.n,t:BTITLE[e.type]||'',t0:time};showCard()}
 for(const o of enemies)if(o!==e&&!o.dead&&o.pack===e.pack&&(o.st==='idle'||o.st==='return')){o.st='chase';o.strafe=rnd()<.5?-1:1;o.cd=Math.max(o.cd,.5+rnd()*.7)}}
function startWind(e,d,force){const D=e.d,s=D.s||1,L=e.atks||D.atk;let a=force||L[rnd()*L.length|0];
 if(!force){if(a==='chain'&&d<70)a='melee';if(a==='blink'&&d<120)a='melee';if(a==='wave'&&d>420)a='rain';if(a==='rain'&&d>560)a=D.ranged?'shot':'melee'}
 if(a==='lunge'&&d<70)a='melee';if(a==='nova'&&d>280)a='fan';if(a==='spikes'&&d>440)a='fan';if(a==='slam'&&d>110*s+20)a='melee';if(a==='melee'&&D.ranged)a='shot';
 if(a==='melee'&&D.ranged&&force)a='shot';e.atk=a;e.st='wind';e.windT=e.t=(TW[a]||D.wind*(a==='slam'||a==='nova'||a==='spikes'?1.35:1))*(e.enraged?.8:1)*(e.ph===3?.9:1);
 if(a==='rain'){const o=rnd()*TAU,k=e.windT*.8;e.rn=[{x:P.x,y:P.y},{x:P.x+P.vx*k,y:P.y+P.vy*k}];for(let i=0;i<(e.ph===3?4:3);i++){const an=o+i*2.1,r=90+rnd()*70;e.rn.push({x:P.x+Math.cos(an)*r,y:P.y+Math.sin(an)*r})}}
 if(a==='pool'){const o=rnd()*TAU;e.pl=[{x:P.x,y:P.y},{x:P.x+Math.cos(o)*120,y:P.y+Math.sin(o)*120},{x:P.x-Math.cos(o+.8)*120,y:P.y-Math.sin(o+.8)*120}]}
 if(a==='blink'){const bd=P.dir+Math.PI;e.bk={x:P.x+Math.cos(bd)*70,y:P.y+Math.sin(bd)*70}}
 if(a==='chain')e.chainN=3;e.aim=Math.atan2(P.y-e.y,P.x-e.x);if(a==='lunge')e.lunge=(D.boss?260:170);
 // ice spikes: three marked spots (where the player stands, where she is heading, one beside) erupt when the wind-up ends
 if(a==='spikes'){const k=e.windT*.8,o=rnd()*TAU;e.spk=[{x:P.x,y:P.y},{x:P.x+P.vx*k,y:P.y+P.vy*k},{x:P.x+Math.cos(o)*110,y:P.y+Math.sin(o)*110}];if(e.enraged)e.spk.push({x:P.x-Math.cos(o)*110,y:P.y-Math.sin(o)*110})}}
function strike(e){const D=e.d,a=e.atk,s=D.s||1,dx=P.x-e.x,dy=P.y-e.y,d=hyp(dx,dy);
 e.st='rec';e.t=D.rec;
 if(a==='melee'){const R=D.range+e.r*.4+P.r;if(d<R+6&&Math.abs(angDiff(Math.atan2(dy,dx),e.aim))<1.05)hurtPlayer(e.dmg,e,D.heavy);sfx('swing')}
 else if(a==='lunge'){e.st='lunge';e.t=.26;e.ls=e.lunge/.26;e.hitDone=false;sfx('dodge')}
 else if(a==='slam'){const R=110*s+20;if(d<R+P.r)hurtPlayer(e.dmg*1.3,e,true);shockwave(e.x,e.y,R);shakeAdd(e.boss?11:7);sfx('slam')}
 else if(a==='shot'){fire(e,e.aim,(D.arrow||e.type==='archer')?460:330)}
 else if(a==='fan'){for(let k=-2;k<=2;k++)fire(e,e.aim+k*.21,320)}
 else if(a==='nova'){const o=rnd()*TAU;for(let k=0;k<14;k++)fire(e,o+k/14*TAU,250)}
 else if(a==='rain'){let hit=false;for(const q of e.rn||[]){fx.push({k:'ring',x:q.x,y:q.y,R:56,t:0,life:.35,c:'fire'});burst(q.x,q.y,e.d.shot==='frost'?'cool':e.d.shot==='soul'?'violet':'fire',10,180,true,3,10);if(!hit&&hyp(P.x-q.x,P.y-q.y)<52+P.r){hit=true;hurtPlayer(e.dmg*1.1,q,true)}}e.rn=null;shakeAdd(7);sfx('slam')}
 else if(a==='pool'){const c=e.d.shot==='frost'?'cool':e.d.shot==='soul'?'violet':'fire';for(const q of e.pl||[]){pools.push({x:q.x,y:q.y,R:62,t:0,life:5,c,dmg:e.dmg*.35,tk:0});burst(q.x,q.y,c,10,140,true,3,6)}e.pl=null;sfx('fire')}
 else if(a==='spiral'){e.st='spiral';e.t=2;e.sk=0;e.sa=e.aim;sfx('magic')}
 else if(a==='chain'){e.chainN--;e.st='lunge';e.t=.26;e.ls=(D.boss?300:200)/.26;e.hitDone=false;sfx('dodge')}
 else if(a==='blink'){const b=e.bk;e.bk=null;if(b&&!(DG&&dSolidAt(b.x,b.y))&&b.x>60&&b.y>60&&b.x<WW-60&&b.y<WH-60){burst(e.x,e.y,'violet',18,200,true,3,30);e.x=b.x;e.y=b.y;burst(e.x,e.y,'violet',18,200,true,3,30)}sfx('magic');e.atk='melee';e.st='wind';e.windT=e.t=.34;e.aim=Math.atan2(P.y-e.y,P.x-e.x)}
 else if(a==='wave'){waves.push({x:e.x,y:e.y,t:0,life:1.1,R:420,dmg:e.dmg*1.15,hit:false,c:e.d.shot==='frost'?'cool':e.d.shot==='soul'?'violet':'fire'});shakeAdd(8);sfx('slam')}
 else if(a==='spikes'){let hit=false;for(const q of e.spk||[]){const v=e.d.spk==='star';spikes.push({x:q.x,y:q.y,t:0,life:.75,v});burst(q.x,q.y,v?'violet':'cool',8,150,true,2.6,10);if(!hit&&hyp(P.x-q.x,P.y-q.y)<SPK_R+P.r){hit=true;hurtPlayer(e.dmg*1.2,q,true)}}e.spk=null;shakeAdd(6);sfx('slam');sfx('metal')}}
const SPK_R=54,spikes=[];
function fire(e,a,spd,quiet){const arrow=!!(e.d.arrow||e.type==='archer'),kind=arrow?'arrow':e.d.shot||'fire';shots.push({x:e.x+Math.cos(a)*e.r,y:e.y+Math.sin(a)*e.r,z:arrow?34:30*(e.d.s||1),vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,r:arrow?6:9,dmg:e.dmg,life:2.4,hostile:true,kind,a});if(!quiet)sfx(arrow?'shot':kind==='frost'?'spark':'fire')}
function shockwave(x,y,R){fx.push({k:'ring',x,y,R,t:0,life:.45,c:'warm'});for(let i=0;i<18;i++){const a=i/18*TAU;part(x+Math.cos(a)*R*.8,y+Math.sin(a)*R*.8,Math.cos(a)*60,Math.sin(a)*60,.5,4,'#8a7a66',false,2,60,200)}}
const fx=[],scorch=[],pools=[],waves=[];
/* 5.7 boss phases: at 66% and 33% a boss roars (1.2 s, untouchable) and switches to a harder set of attacks */
const BPH={alpha:{2:['lunge','melee','lunge','wave'],3:['chain','melee','chain','wave']},
 guardian:{2:['melee','slam','rain','slam'],3:['wave','rain','chain','slam']},
 ember:{2:['shot','fan','pool','fan'],3:['spiral','pool','rain','fan']},
 frostlord:{2:['spikes','pool','fan','spikes'],3:['spiral','wave','spikes','pool']},
 kair:{2:['blink','fan','spikes','melee'],3:['blink','spiral','rain','chain']},
 lich:{2:['melee','pool','fan','nova'],3:['spiral','pool','rain','melee']},
 ilich:{2:['spikes','pool','fan','melee'],3:['spiral','spikes','rain','wave']},
 warden:{2:['slam','chain','rain','melee'],3:['wave','chain','rain','slam']},
 exec:{2:['chain','slam','melee','rain'],3:['wave','chain','rain','slam']},
 voidlich:{2:['blink','pool','fan','spikes'],3:['spiral','blink','rain','pool']}};
const BTITLE={alpha:'Хозяин Туманного леса',guardian:'Последний страж руин',ember:'Владыка Пепельных полей',frostlord:'Голос бурана',kair:'Охотник за светом',
 lich:'Король склепа',ilich:'Хранитель вечного льда',warden:'Страж древних глубин',exec:'Хозяин заброшенных копей',voidlich:'Тьма под звёздами'};
const TW={rain:1,pool:.8,spiral:.7,chain:.45,blink:.6,wave:.85};
let bossCard=null;
const ROMN=['','I','II','III'];
function bossPhase(e,n){e.ph=n;e.invT=time+1.2;e.st='roar';e.t=1.2;e.atk=null;e.spk=null;e.rn=e.pl=e.bk=null;e.chainN=0;e.enraged=true;
 const ph=BPH[e.type];e.atks=ph&&ph[n]?ph[n]:null;bossFlash=time;
 addText(e.x,e.y-e.d.h*(e.d.s||1)-24,`Фаза ${ROMN[n]}`,'#ff9a70',20);shakeAdd(10);sfx('boss');shockwave(e.x,e.y,160);fx.push({k:'ring',x:e.x,y:e.y,R:220,t:0,life:.6,c:'fire'});
 if(n===2){const D=e.d,sm=e.type==='alpha'?'wolf':e.type==='frostlord'?'icewolf':D.summon;if(sm)for(let k=0;k<2;k++){const w=spawnEnemy(sm,e.x+(k?60:-60),e.y+40,'boss');w.summoned=true;w.st='chase';w.cd=1;if(DG){w.dg=1;w.los=true}}}}
let bossFlash=-9;
function hurtPlayer(dmg,src,heavy){
 if(P.dead)return;
 if(time<P.iframes){if(time-P.lastDodge<.34&&P.perfectReady){P.perfectReady=false;perfect()}return}
 let amt=Math.max(1,Math.round(filt('taken',dmg*(1-armorRed())*(.9+rnd()*.2),src)*(blessOn('stone')?.7:1)));
 if(blessOn('stone')&&src&&src.d&&!src.dead)hitEnemy(src,pDmg()*.35,60,Math.atan2(src.y-P.y,src.x-P.x),false,'thorns');
 if(P.shield){amt=shieldTake(amt,src);if(amt<=0){P.iframes=time+.2;sfx('metal');return}}
 P.hp-=amt;hook('hurt',amt,src);P.iframes=time+.45;P.flash=.12;P.lastHurt=time;hurtFlash();shakeAdd(heavy?9:5);sfx('hurt');
 addText(P.x,P.y-58,'−'+amt,'#ff7a70',16);
 if(navigator.vibrate)try{navigator.vibrate(heavy?40:20)}catch{}
 if(src){const a=Math.atan2(P.y-src.y,P.x-src.x),k=heavy?420:240;P.vx+=Math.cos(a)*k;P.vy+=Math.sin(a)*k}
 if(P.hp<=0){P.hp=Math.max(0,filt('lethal',0));if(P.hp<=0){P.hp=0;die()}}}
// frost shots slow the player for a moment (blue aura, shown once per chill)
function chill(){if(P.dead)return;if(time>P.slowT)addText(P.x,P.y-76,'Замедление','#a8ecff',13);P.slowT=time+2.2;burst(P.x,P.y,'cool',10,90,true,2.4,30)}
function perfect(){hook('perfect');slow=.75;P.st=Math.min(100,P.st+40);P.empower=time+2.5;addText(P.x,P.y-70,'Идеально!','#9fe6ff',17);sfx('perfect');fx.push({k:'ring',x:P.x,y:P.y,R:90,t:0,life:.5,c:'cool'})}
function die(){P.dead=true;hook('die');P.atkT=P.spinT=P.dashT=P.leapT=P.lz=P.slowT=0;sfx('death');burst(P.x,P.y,'red',20,140);
 setTimeout(()=>{ui.fade.classList.add('on');setTimeout(()=>{if(DG)exitDungeon();const lost=Math.floor(P.gold*.1);P.gold-=lost;P.dead=false;P.shield=P.bd=P.echo=P.recast=P.bless=null;P.hp=maxHp();P.st=100;P.x=Z.camp.x+70;P.y=Z.camp.y+60;P.vx=P.vy=0;cam.x=P.x;cam.y=P.y;
  for(const e of enemies)if(!e.dead&&e.st!=='idle'){e.st='return'}shots=[];ui.fade.classList.remove('on');toast(lost?`Вы очнулись у костра · −${lost} золота`:'Вы очнулись у костра');saveSoon()},550)},1000)}
function noStamina(){sfx('deny');btnFlash(btns.dodge)}
function btnFlash(b){b.animate?.([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:200})}
const dustC=()=>Z.i===2?'#6a5048':Z.i===3?'#eef4fa':'#b4a88e';
function dodge(){
 if(P.dead||transitioning||P.dashT>0||P.leapT>0||P.bd||time<P.dashCd)return;
 if(P.st<22){noStamina();return}
 P.st-=22;P.stDelay=.6;let ax=inp.x,ay=inp.y;if(hyp(ax,ay)<.2){ax=Math.cos(P.dir);ay=Math.sin(P.dir)}const l=hyp(ax,ay);ax/=l;ay/=l;P.dir=Math.atan2(ay,ax);
 P.dashT=.2;P.dashX=ax*760;P.dashY=ay*760;P.iframes=time+.3;P.lastDodge=time;P.perfectReady=true;P.dashCd=time+.42*(blessOn('wind')?.5:1);P.atkT=0;sfx('dodge');hook('dodge');if(Q.fin)burst(P.x,P.y,dustC(),9,130,false,3.4,2)}
function skill(k){
 const id=skillOf(k),s=SK[id];if(P.dead||transitioning||P.leapT>0||P.bd)return;
 if(P.level<s.lvl){toast(`${s.n} откроется на ${s.lvl} уровне`);sfx('deny');return}
 if(id==='a1'&&P.recast&&P.recast.n>0&&time<P.recast.until){P.recast.n--;bladeDash(.75);return}
 if(P.cd[k]>time)return;
 if(k==='pot'){if(P.pot<=0){toast('Нет зелий — сварите в сумке');sfx('deny');return}if(P.hp>=maxHp()){toast('Здоровье полное');return}P.pot--;const h=Math.round(maxHp()*.45);P.hp=Math.min(maxHp(),P.hp+h);addText(P.x,P.y-60,'+'+h,'#8fe08a',17);burst(P.x,P.y,'green',22,120,true,3,30);sfx('potion');P.cd.pot=time+s.cd;saveSoon();return}
 if(P.st<s.st){noStamina();return}
  const ru=runeOf(id);P.st-=s.st;P.stDelay=.6;P.cd[k]=time+(s.cd+(id==='s3'&&ru===1?3:0))*clamp(filt('cd',1,k),.3,2);hook('skill',k);
 if(id==='a1'){P.recast=ru===2?{n:2,until:time+2}:null;bladeDash(1);return}
 if(id==='a2'){starOrb(ru);return}
 if(id==='a3'){aegis(ru);return}
 if(k==='s1'){P.spin=ru;if(ru===2){P.spinT=.92;P.spinNext=.86;P.spinStep=.16}else{P.spinT=.46;P.spinNext=.4;P.spinStep=.24}P.atkT=0;sfx('spin')}
 else if(k==='s3')leap();
 else{const t=nearestEnemy(420);const a=t?Math.atan2(t.y-P.y,t.x-P.x):P.dir;P.dir=a;
  if(ru===1){shots.push({x:P.x+Math.cos(a)*20,y:P.y+Math.sin(a)*20,z:26,vx:Math.cos(a)*820,vy:Math.sin(a)*820,r:12,dmg:pDmg()*1.7,life:.6,hostile:false,kind:'spark',hit:[],pierce:1,a,chain:3});sfx('spark');sfx('magic')}
  else{const n=ru===2?2:1,sp=ru===2?.22:.16;for(let i=-n;i<=n;i++){const b=a+i*sp;shots.push({x:P.x+Math.cos(b)*20,y:P.y+Math.sin(b)*20,z:26,vx:Math.cos(b)*650,vy:Math.sin(b)*650,r:10,dmg:pDmg()*(ru===2?.95:1.15),life:.62,hostile:false,kind:ru===2?'frost':'spark',hit:[],pierce:ru===2?2:3,a:b,slow:ru===2})}sfx('spark')}}}
const runeOf=k=>{const r=(P.runes||{})[k]|0,d=RUNES[k]&&RUNES[k][r];return d&&(!d.lvl||P.level>=d.lvl)?r:0};
function setRune(k,i){const d=RUNES[k]&&RUNES[k][i];if(!d||(d.lvl&&P.level<d.lvl))return false;P.runes[k]=i;saveSoon();return true}
const skillOf=k=>{const a=ALT[k];return a&&P.alt&&P.alt[k]&&P.level>=SK[a].lvl?a:k};
function setAlt(k,on){const a=ALT[k];if(!a||(on&&P.level<SK[a].lvl))return false;P.alt[k]=on?1:0;if(!on)P.recast=null;saveSoon();return true}
// «Клинковый рывок»: 260 px through enemies in .24 s, untouchable; each enemy on the way takes one cut.
// «Отголосок» replays the path as a shadow .45 s later; «Тройной рывок» allows two more dashes within 2 s
function bladeDash(m){const t=nearestEnemy(320);let a=P.dir;if(hyp(inp.x,inp.y)>.3)a=Math.atan2(inp.y,inp.x);else if(t)a=Math.atan2(t.y-P.y,t.x-P.x);
 P.dir=a;const c=Math.cos(a);if(Math.abs(c)>.12)P.face=c>0?1:-1;const D=.24;
 P.bd={t:D,vx:Math.cos(a)*260/D,vy:Math.sin(a)*260/D,hit:[],m,x0:P.x,y0:P.y,a};P.atkT=P.spinT=P.dashT=0;P.vx=P.vy=0;P.iframes=Math.max(P.iframes,time+D+.12);
 burst(P.x,P.y,'white',10,160,true,2.6,20);sfx('dodge');sfx('draw')}
function dashCut(x,y,list,mul,a,col){let n=0;for(const e of enemies){if(e.dead||list.includes(e))continue;if(hyp(e.x-x,e.y-y)<46+e.r){list.push(e);hitEnemy(e,pDmg()*mul,150,a+(rnd()<.5?1.3:-1.3),true,'s1');burst(e.x,e.y,col,9,190,true,2.4,26);n++}}return n}
function updBlade(dt){
 if(P.bd){const b=P.bd;b.t-=dt;P.x+=b.vx*dt;P.y+=b.vy*dt;P.vx=P.vy=0;
  if(time-(ghosts.at||0)>.03){ghosts.at=time;ghosts.push({x:P.x,y:P.y,face:P.face,phase:P.phase,moving:true,flash:0,t:0})}
  if(dashCut(P.x,P.y,b.hit,1.6*b.m,b.a,'white')){hitstop=.03;sfx('hit')}if(rnd()<.8)part(P.x,P.y,-b.vx*.08+(rnd()-.5)*40,-b.vy*.08+(rnd()-.5)*40,.32,3,rnd()<.5?'white':'cool',true,22+rnd()*14);
  if(b.t<=0){P.bd=null;fx.push({k:'slash',x0:b.x0,y0:b.y0,x1:P.x,y1:P.y,t:0,life:.32,c:'#bfe6ff'});if(b.hit.length)shakeAdd(4);if(b.m===1&&runeOf('a1')===1)P.echo={at:time+.45,x0:b.x0,y0:b.y0,x1:P.x,y1:P.y,a:b.a,hit:[]}}}
 if(P.echo&&time>=P.echo.at){const q=P.echo,k=Math.min(1,(time-q.at)/.24),x=lerp(q.x0,q.x1,k),y=lerp(q.y0,q.y1,k);q.cx=x;q.cy=y;
  if(time-(q.g||0)>.03){q.g=time;ghosts.push({x,y,face:Math.cos(q.a)>0?1:-1,phase:0,moving:true,flash:0,t:0})}part(x,y,(rnd()-.5)*50,(rnd()-.5)*50,.4,3,'violet',true,24+rnd()*14);
  if(dashCut(x,y,q.hit,1.6*.6,q.a,'violet'))sfx('hit');if(k>=1){fx.push({k:'slash',x0:q.x0,y0:q.y0,x1:q.x1,y1:q.y1,t:0,life:.32,c:'#d6a8ff'});P.echo=null}}
 if(P.recast&&time>=P.recast.until)P.recast=null;
 if(P.shield&&(time>=P.shield.t||P.dead))aegisEnd(false)}
// «Звёздный шар»: a slow orb (200 px/s, 1.6 s) that passes through enemies and burns everything within 60 px four times a second.
// «Сверхновая» ends in a blast; «Притяжение» drags ordinary enemies in and slows everyone near
function starOrb(ru){const t=nearestEnemy(460),a=t?Math.atan2(t.y-P.y,t.x-P.x):P.dir;P.dir=a;
 shots.push({x:P.x+Math.cos(a)*24,y:P.y+Math.sin(a)*24,z:30,vx:Math.cos(a)*200,vy:Math.sin(a)*200,r:22,dmg:pDmg()*(ru===2?.6:.9),life:1.6,max:1.6,hostile:false,kind:'orb',hit:[],pierce:1e9,a,ru,pt:.05,spin:0,src:'s2'});
 burst(P.x+Math.cos(a)*24,P.y+Math.sin(a)*24,'gold',12,150,true,2.6,30);sfx('magic');sfx('spark')}
function orbStep(s,dt){s.life-=dt;s.spin+=dt*5;const nx=s.x+s.vx*dt,ny=s.y+s.vy*dt;if(DG&&dSolidAt(nx,ny)){s.vx=s.vy=0}else{s.x=nx;s.y=ny}
 if(rnd()<(Q.fin?.9:.4))part(s.x+(rnd()-.5)*18,s.y+(rnd()-.5)*18,-s.vx*.25+(rnd()-.5)*30,-s.vy*.25+(rnd()-.5)*30,.5,3,rnd()<.6?'gold':'white',true,s.z+(rnd()-.5)*14);
 if(s.ru===2){for(const e of enemies){if(e.dead)continue;const dx=s.x-e.x,dy=s.y-e.y,d=hyp(dx,dy);if(d<180+e.r){e.slowT=time+.6;if(!e.boss&&d>16){const m=Math.min(d-14,230*dt);e.x+=dx/d*m;e.y+=dy/d*m}}}
  if(Q.fin&&rnd()<.8){const an=rnd()*TAU,r=110+rnd()*60;part(s.x+Math.cos(an)*r,s.y+Math.sin(an)*r,-Math.cos(an)*r*1.6-Math.sin(an)*90,-Math.sin(an)*r*1.6+Math.cos(an)*90,.55,2.6,'violet',true,s.z)}}
 if((s.pt-=dt)<=0){s.pt=.25;let n=0;for(const e of enemies){if(e.dead)continue;if(hyp(e.x-s.x,e.y-s.y)<60+e.r){hitEnemy(e,s.dmg,40,Math.atan2(e.y-s.y,e.x-s.x),false,'s2');n++}}fx.push({k:'ring',x:s.x,y:s.y,R:60,t:0,life:.22,c:'gold'});if(n)sfx('hit')}
 if(s.life>0)return false;
 if(s.ru===1){const R=120;for(const e of enemies){if(e.dead)continue;const dx=e.x-s.x,dy=e.y-s.y;if(hyp(dx,dy)<R+e.r)hitEnemy(e,pDmg()*2.4,280,Math.atan2(dy,dx),true,'s2')}
  shockwave(s.x,s.y,R);fx.push({k:'ring',x:s.x,y:s.y,R,t:0,life:.45,c:'gold'},{k:'ring',x:s.x,y:s.y,R:R*.6,t:0,life:.3,c:'white'});burst(s.x,s.y,'gold',34,280,true,3.6,s.z);burst(s.x,s.y,'white',14,180,true,2.6,s.z);hitstop=.06;shakeAdd(7);sfx('slam')}
 else burst(s.x,s.y,'gold',14,130,true,2.6,s.z);
 return true}
// «Щит Этерна»: absorbs up to 35% max hp for 5 s, then a knockback flash. «Отражение» returns half of what it took
// to the attacker and ends in eight shards; «Воодушевление» gives +25% damage and quicker swings while it holds
function aegis(ru){const mx=Math.round(maxHp()*.35);P.shield={hp:mx,max:mx,t:time+5,ru,hit:-9,t0:time};fx.push({k:'ring',x:P.x,y:P.y,R:70,t:0,life:.35,c:ru===2?'gold':'cool'});burst(P.x,P.y,ru===2?'gold':'cool',24,180,true,3,30);sfx('magic')}
function aegisEnd(broke){const S=P.shield;if(!S)return;P.shield=null;if(P.dead)return;const R=150,col=S.ru===2?'gold':'cool';
 for(const e of enemies){if(e.dead)continue;const dx=e.x-P.x,dy=e.y-P.y;if(hyp(dx,dy)<R+e.r)hitEnemy(e,pDmg()*1.2,340,Math.atan2(dy,dx),true,'s3')}
 if(S.ru===1)for(let i=0;i<8;i++){const a=i/8*TAU;shots.push({x:P.x+Math.cos(a)*24,y:P.y+Math.sin(a)*24,z:26,vx:Math.cos(a)*620,vy:Math.sin(a)*620,r:10,dmg:pDmg()*.8,life:.55,hostile:false,kind:'frost',hit:[],pierce:2,a,src:'s3'})}
 shockwave(P.x,P.y,R);fx.push({k:'ring',x:P.x,y:P.y,R,t:0,life:.4,c:col});burst(P.x,P.y,col,28,240,true,3,30);burst(P.x,P.y,'white',10,160,true,2.4,40);shakeAdd(broke?7:4);sfx(broke?'slam':'magic')}
function shieldTake(amt,src){const S=P.shield,a=Math.min(S.hp,amt);S.hp-=a;S.hit=time;addText(P.x,P.y-64,'−'+a,S.ru===2?'#ffd98a':'#9fd8ff',14);burst(P.x+(rnd()-.5)*40,P.y+(rnd()-.5)*20,S.ru===2?'gold':'cool',6,140,true,2.2,36);
 if(S.ru===1&&src&&src.d&&!src.dead)hitEnemy(src,a*.5,80,Math.atan2(src.y-P.y,src.x-P.x),false,'s3');
 if(S.hp<=0)aegisEnd(true);return amt-a}
function drawAegis(){const S=P.shield,k=S.hp/S.max,x=P.x,y=P.y*ISO-30,gold=S.ru===2,c=gold?'gold':'cool',hit=Math.max(0,1-(time-S.hit)/.2),end=S.t-time,blink=end<1?.6+.4*Math.sin(time*30):1,inA=Math.min(1,(time-S.t0)/.2),R=46*(.8+.2*inA);
 glow(x,y,R*1.9,c,(.28+.3*hit)*blink);ctx.save();ctx.translate(x,y);ctx.globalAlpha=(.55+.35*hit)*blink;const col=gold?'255,214,120':'150,215,255';
 const g=ctx.createRadialGradient(0,-8,R*.2,0,0,R);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.75,`rgba(${col},.08)`);g.addColorStop(1,`rgba(${col},.35)`);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,R,R*1.08,0,0,TAU);ctx.fill();
 ctx.strokeStyle=`rgba(${col},.75)`;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(0,0,R,R*1.08,0,0,TAU);ctx.stroke();
 ctx.lineWidth=1;for(let i=0;i<14;i++){const an=time*.8+i/14*TAU,lat=(i%3-1)*.55,cz=Math.cos(an),px=Math.sin(an)*R*.78*Math.cos(lat),py=Math.sin(lat)*R*.8;if(cz<0)continue;const hs=5.5*(.5+.5*cz);ctx.globalAlpha=(.25+.45*cz)*blink;ctx.beginPath();for(let j=0;j<6;j++){const b=j/6*TAU;ctx.lineTo(px+Math.cos(b)*hs,py+Math.sin(b)*hs)}ctx.closePath();ctx.stroke()}
 if(k<.66){ctx.globalAlpha=.8*blink;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.3;const n=k<.33?4:2;for(let i=0;i<n;i++){const an=i*1.7+.6;ctx.beginPath();ctx.moveTo(Math.cos(an)*R*.95,Math.sin(an)*R*.95);ctx.lineTo(Math.cos(an+.12)*R*.6,Math.sin(an+.12)*R*.6);ctx.lineTo(Math.cos(an-.08)*R*.38,Math.sin(an-.08)*R*.38);ctx.stroke()}}
 ctx.restore()}
function drawOrb(s){const x=s.x,y=s.y*ISO-s.z,k=Math.max(0,s.life/s.max),nova=s.ru===1?1+(1-k)*.7:1,pl=s.ru===2;
 glow(s.x,s.y*ISO,70,'gold',.18);glow(x,y,48*nova,pl?'violet':'gold',.6);glow(x,y,20,'white',1);
 ctx.save();ctx.translate(x,y);ctx.rotate(s.spin);ctx.globalAlpha=.85;ctx.strokeStyle=s.ru===1&&k<.35&&Math.sin(time*40)>0?'rgba(255,255,255,.95)':'rgba(255,230,160,.85)';ctx.lineWidth=2;ctx.beginPath();
 for(let i=0;i<8;i++){const a=i/8*TAU,r1=i%2?9:13,r2=(i%2?20:32)*nova;ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2)}ctx.stroke();
 if(pl){ctx.strokeStyle='rgba(200,150,255,.6)';ctx.lineWidth=2.5;for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(0,0,30+j*12,-s.spin*2+j*2,-s.spin*2+j*2+1.6);ctx.stroke()}}ctx.restore();
 ctx.save();ctx.translate(s.x,s.y*ISO);ctx.scale(1,ISO);ctx.globalAlpha=.3+.2*Math.sin(time*16);ctx.strokeStyle='rgba(255,210,120,.9)';ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(0,0,60,s.spin,s.spin+TAU);ctx.stroke();ctx.restore()}
// a burning enemy takes a tick every half second; slowed ones walk at 55%
function ignite(e,dps){if(e.dead)return;e.burnT=time+3;e.burnD=Math.max(e.burnD&&e.burnT>time?e.burnD:0,dps*.5)}
function quake(x,y,R,mul,c){let n=0;for(const e of enemies){if(e.dead)continue;const dx=e.x-x,dy=e.y-y;if(hyp(dx,dy)<R+e.r){hitEnemy(e,pDmg()*mul,200,Math.atan2(dy,dx),true,'s3');if(!e.boss&&!e.dead){e.st='stun';e.t=.8;e.atk=null;e.spk=null}n++}}
 shockwave(x,y,R);fx.push({k:'ring',x,y,R,t:0,life:.45,c});shakeAdd(6);sfx('slam');if(n)sfx('hit');burst(x,y,c,14,200,true,3,6)}
// «Небесный удар»: a jump onto the nearest enemy (or forward), invulnerable in the air; the landing hits
// everything around, stuns ordinary enemies for 1.2 s and knocks them back
function leap(){const t=nearestEnemy(300);let tx,ty;
 if(t){const a=Math.atan2(t.y-P.y,t.x-P.x),d=Math.max(0,hyp(t.x-P.x,t.y-P.y)-t.r-10);tx=P.x+Math.cos(a)*d;ty=P.y+Math.sin(a)*d;P.dir=a}else{tx=P.x+Math.cos(P.dir)*170;ty=P.y+Math.sin(P.dir)*170}
 const c=Math.cos(P.dir);if(Math.abs(c)>.12)P.face=c>0?1:-1;
 P.leapT=P.leapDur=.42;P.lx0=P.x;P.ly0=P.y;P.lx1=tx;P.ly1=ty;P.atkT=P.spinT=P.dashT=0;P.iframes=time+.55;P.vx=P.vy=0;sfx('dodge');sfx('draw');if(runeOf('s3')===1)fx.push({k:'meteor',x:tx,y:ty,t:0,life:.42})}
function leapLand(){P.lz=0;const ru=runeOf('s3'),R=ru===1?175:135,col=ru===1?'fire':ru===2?'cool':'gold';let n=0;
 for(const e of enemies){if(e.dead)continue;const dx=e.x-P.x,dy=e.y-P.y;if(hyp(dx,dy)<R+e.r){hitEnemy(e,pDmg()*(ru===1?2.6:2.2),330,Math.atan2(dy,dx),true,'s3');if(ru===1)ignite(e,pDmg()*.5);if(!e.boss&&!e.dead){e.st='stun';e.t=1.2;e.atk=null;e.spk=null}n++}}
 if(ru===1){scorch.push({x:P.x,y:P.y,R:R*.6,t:0,sd:rnd()*999|0});if(scorch.length>6)scorch.shift();burst(P.x,P.y,'fire',36,260,true,3.4,8);for(let k=0;k<10;k++){const a=k/10*TAU;part(P.x+Math.cos(a)*R*.7,P.y+Math.sin(a)*R*.7,0,0,.9,5,'fire',true,4,40)}}
 if(ru===2){fx.push({k:'strike',x:P.x,y:P.y,t:0,life:.28,sd:rnd()*999|0});P.after.push({t:time+.32,x:P.x,y:P.y,R:185,m:1,c:'cool'},{t:time+.64,x:P.x,y:P.y,R:240,m:.8,c:'white'})}
 shockwave(P.x,P.y,R);fx.push({k:'ring',x:P.x,y:P.y,R,t:0,life:.4,c:col});hitstop=.09;shakeAdd(9);sfx('slam');if(n)sfx('hit');burst(P.x,P.y,'gold',18,220,true,3,6)}
function spinTick(){const ru=P.spin|0,R=ru===2?112:125;let n=0;for(const e of enemies){if(e.dead)continue;const dx=e.x-P.x,dy=e.y-P.y,d=hyp(dx,dy);if(d<R+e.r){const a=Math.atan2(dy,dx);hitEnemy(e,pDmg()*(ru===2?.55:.95),ru===2?(d>60?-170:40):250,a,true,'s1');if(ru===1)ignite(e,pDmg()*.45);else if(ru===2&&d>40)for(let k=0;k<3;k++)part(e.x,e.y,-dx*2.4+(rnd()-.5)*40,-dy*2.4+(rnd()-.5)*40,.32,2.6,'white',true,18+rnd()*20);n++}}
 if(n){hitstop=ru===2?.02:.05;shakeAdd(ru===2?1.5:3);sfx('hit')}fx.push({k:'ring',x:P.x,y:P.y,R,t:0,life:.3,c:ru===1?'fire':'white'});if(ru===1){burst(P.x,P.y,'fire',10,200,true,3,10);fx.push({k:'flame',x:P.x,y:P.y,R,t:0,life:.5,a:time*26});for(let k=0;k<8;k++){const a=time*26+k/8*TAU,c=Math.cos(a),s=Math.sin(a);part(P.x+c*R*.8,P.y+s*R*.8,-s*220,c*220,.5,3.2,k%2?'fire':'gold',true,10+rnd()*16,30)}}else if(ru===2)P.bladeF=time}
function portalOpen(){const st=qcur();return st&&st.k==='portal'}
function interactTarget(){let best=null,bd=1e9;const c=(o,r,type,label)=>{const d=hyp(P.x-o.x,P.y-o.y);if(d<r&&d<bd){bd=d;best={o,type,label}}};
 c(Z.npc,100,'npc','Говорить');if(portalOpen())c(Z.portal,120,'portal','Войти в портал');if(DG)dgInteract(c);else if(gate)c(gate,120,'gate','Спуститься в подземелье');for(const n of nodes)if(n.alive)c(n,78,'node',NODE[n.type].label);
 for(const m of MODS)if(m.interact&&live(m,'interact'))try{m.interact((o,r,label,act,pri=0)=>{const d=hyp(P.x-o.x,P.y-o.y);if(d<r&&d-pri<bd){bd=d-pri;best={o,type:'mod',label,act}}})}catch(e){modFail(m,'interact',e)}
 return best}
function interact(){if(paused||transitioning||P.dead)return;const t=interactTarget();if(!t)return;
 if(t.type==='npc')openDialog();
 else if(t.type==='portal')travel();
 else if(t.type==='gate')dgPrompt();
 else if(t.type==='dg')dgUse(t.o);
 else if(t.type==='mod')t.act(t.o);
 else{const n=t.o;n.alive=false;n.resp=time+50+rnd()*20;const k=1+(rnd()<.35);for(let i=0;i<k;i++)drop(n.type,1,n.x,n.y);burst(n.x,n.y,n.type==='herb'?'green':n.type==='ore'?'cool':'warm',12,110,true,2.4,14);sfx('pick')}
 uiTick()}
function questEvent(k,arg,n=1){const st=qcur();if(!st||st.k!==k)return;if(k==='collect'&&st.r!==arg)return;if(k==='kill'&&st.e!==arg)return;
 if(st.n){qs[zoneId].c+=n;if(qs[zoneId].c<st.n){updateObj(true);saveSoon();return}}advance()}
function advance(){const q=qs[zoneId];q.s++;q.c=0;gainXP((25+Z.i*25)*(1+cycle*.5));P.gold+=10+Z.i*10;sfx('quest');
 const st=qcur();if(st){toast(st.k==='portal'?'Портал открыт':'Новая цель');if(st.k==='boss')spawnBoss()}updateObj(true);hook('advance',zoneId,q.s);saveSoon()}
function openDialog(){const q=qs[zoneId],line=Z.talk[Math.min(q.s,Z.talk.length-1)];showDialog(Z.npc.name,line,gather('npcChoices',zoneId));if(qcur()&&qcur().k==='talk')questEvent('talk')}
let dlgChoices=[];
function showDialog(name,text,choices=[],okLabel){$('dlgName').textContent=name;$('dlgText').textContent=text;dlgChoices=choices||[];const box=$('dlgChoices');box.innerHTML='';
 dlgChoices.forEach((c,i)=>{const b=document.createElement('button');b.className='choice'+(c.disabled?' off':'');b.textContent=c.label;b.dataset.i=i;if(c.disabled)b.disabled=true;box.appendChild(b)});
 $('dlgOk').textContent=okLabel||(dlgChoices.length?'Уйти':'В путь');ui.dialog.classList.remove('hidden');paused=true;held.attack=false;resetJoy()}
function closeDialog(){ui.dialog.classList.add('hidden');paused=false;dlgChoices=[];resetJoy()}
$('dlgChoices').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=dlgChoices[+b.dataset.i];if(!c||c.disabled)return;if(!c.keep)closeDialog();try{c.act&&c.act()}catch(err){console.error(err)}});
function travel(){if(transitioning)return;transitioning=true;sfx('portal');ui.fade.classList.add('on');
 setTimeout(()=>{if(Z.next==='mistwood'){cycle++;for(const k in qs)qs[k]={s:0,c:0}}else qs[zoneId]={s:4,c:0};zoneId=Z.next;enterZone();save();ui.fade.classList.remove('on');showTitle();transitioning=false},520)}
function enterZone(){const t0=performance.now();Z=ZONES[zoneId];sprites.clear();chunks.clear();genZone();buildMinimapBg();P.x=Z.camp.x+70;P.y=Z.camp.y+60;P.vx=P.vy=0;cam.x=P.x;cam.y=P.y;initAtmo();updateObj();uic.boss=null;A.amb0={};hook('zone',zoneId);pf.zoneMs=performance.now()-t0}
function showTitle(){const t=$('title');$('titleBig').textContent=Z.name;$('titleSmall').textContent=(cycle?`Круг ${ROMAN[Math.min(cycle,9)]} · `:'')+Z.quest.title;t.classList.add('hidden');void t.offsetWidth;t.classList.remove('hidden');clearTimeout(showTitle._t);showTitle._t=setTimeout(()=>t.classList.add('hidden'),3100)}

/* ---------- dungeons (4.6) ---------- */
// One dungeon under every zone: three floors of rooms and corridors on a 64 px tile grid, a new layout each visit.
// The overworld is kept in a snapshot while the player is below and comes back as it was.
const DT=64,DMW=Math.floor(WW/DT),DMH=Math.floor(WH/DT),DFL=3,WHT=[84,14,46];// wall heights: tall, short (a floor tile north of it), mid (floor two tiles north)
const DGN={
 mistwood:{n:'Склеп под корнями',lvl:3,pool:['skel','skel','skelarch','wolf','raider'],guard:'lich',torch:'warm',amb:'#3c3a4c',
  pal:{base:'#0b0c0a',floor:'#57564a',floor2:'#4b4b40',grout:'#2d2c25',wall:'#3a3b31',wall2:'#2b2b24',top:'#67685a',moss:'#56703f',dec:'#cfc6ac'}},
 stonevale:{n:'Крипта стражей',lvl:6,pool:['skel','skelarch','golem','archer','skel'],guard:'warden',torch:'warm',amb:'#3a3a4e',
  pal:{base:'#0a0a0e',floor:'#5d5f69',floor2:'#52545e',grout:'#2e2f36',wall:'#3d3f4a',wall2:'#30313b',top:'#727584',moss:'#5c6a4a',dec:'#d6d2c4'}},
 ashfield:{n:'Огненные копи',lvl:9,pool:['imp','brute','skel','imp','skelarch'],guard:'exec',torch:'fire',amb:'#4a302c',lava:1,
  pal:{base:'#0d0807',floor:'#4e3d36',floor2:'#43342e',grout:'#1f1714',wall:'#332825',wall2:'#251d1b',top:'#624d45',moss:'#ff6a2a',dec:'#bfb2a0'}},
 frostpass:{n:'Ледяная гробница',lvl:12,pool:['skel','wraith','icewolf','skelarch','troll'],guard:'ilich',torch:'cool',amb:'#33405c',ice:1,
  pal:{base:'#080b10',floor:'#74869c',floor2:'#68798f',grout:'#3b4859',wall:'#405066',wall2:'#334157',top:'#a8bdd1',moss:'#cfeefa',dec:'#e6eef4'}},
 heart:{n:'Недра Сердца',lvl:15,pool:['voidwolf','starknight','starcaster','skel','skelarch'],guard:'voidlich',torch:'violet',amb:'#2e2640',
  pal:{base:'#07050b',floor:'#3e3650',floor2:'#363046',grout:'#1e1a28',wall:'#2e2840',wall2:'#241f33',top:'#5a5274',moss:'#b48cff',dec:'#e0d0ff'}}};
let DG=null,DSNAP=null,gate=null;
// the Rift (5.1): past the guardian the stairs keep going. Every floor rolls affixes, every fifth one has a guardian from any dungeon
const RAF={swift:{n:'Стремительные',d:'враги быстрее'},stone:{n:'Каменная кожа',d:'у врагов больше здоровья'},fury:{n:'Ярость',d:'враги бьют сильнее'},horde:{n:'Орда',d:'врагов больше'},traps:{n:'Шипы',d:'вдвое больше ловушек'},greed:{n:'Щедрость',d:'больше золота и опыта'}};
const riftCp=d=>d>=6?Math.floor((d-1)/5)*5+1:0;
const dgs={};// per zone: {best: deepest floor reached, clears}
const dI=(tx,ty)=>ty*DMW+tx;
function dSolid(tx,ty){if(tx<0||ty<0||tx>=DMW||ty>=DMH)return true;const i=dI(tx,ty);return DG.walk[i]===0||(DG.sealed!==null&&DG.door[i]===DG.sealed+1)}
const dSolidAt=(x,y)=>dSolid(Math.floor(x/DT),Math.floor(y/DT));
function dLos(x0,y0,x1,y1){const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/22);for(let k=1;k<n;k++){const t=k/n;if(dSolidAt(x0+(x1-x0)*t,y0+(y1-y0)*t))return false}return true}
// circle against solid tiles; a body that still ends up inside rock (a leap, a shove) goes back to its last good spot
function dgCollide(o){const r=o.r||14,tx0=Math.floor((o.x-r)/DT),tx1=Math.floor((o.x+r)/DT),ty0=Math.floor((o.y-r)/DT),ty1=Math.floor((o.y+r)/DT);
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(!dSolid(tx,ty))continue;const nx=clamp(o.x,tx*DT,tx*DT+DT),ny=clamp(o.y,ty*DT,ty*DT+DT),dx=o.x-nx,dy=o.y-ny,d=hyp(dx,dy);if(d<r&&d>.01){o.x=nx+dx/d*r;o.y=ny+dy/d*r}}
 if(!dSolidAt(o.x,o.y)){o._lx=o.x;o._ly=o.y}else if(o._lx!==undefined){o.x=o._lx;o.y=o._ly}}

function dgDef(){return DGN[zoneId]}
function dgRec(){return dgs[zoneId]||(dgs[zoneId]={best:0,clears:0,deep:0})}
function genDungeon(floor){
 const def=dgDef(),R=rng(DG.seed+floor*7919),walk=new Uint8Array(DMW*DMH),door=new Uint8Array(DMW*DMH),rift=floor>DFL,fp=Math.min(floor,5);
 const aff=[];if(rift){const ks=Object.keys(RAF);for(let n=floor>=10?2:1;aff.length<n;){const k=ks[R()*ks.length|0];if(!aff.includes(k))aff.push(k)}}
 const gpool=Object.values(DGN).map(d=>d.guard),gtype=rift&&floor%5===0?gpool[R()*gpool.length|0]:def.guard;
 props=[];nodes=[];enemies=[];pickups=[];shots=[];texts=[];respawns=[];parts.length=0;fx.length=0;scorch.length=0;pools.length=0;waves.length=0;bossCard=null;P.bd=P.echo=P.recast=null;spikes.length=0;boss=null;cracks=[];
 gw=Math.ceil((WW+GO*2)/CELL);gh=Math.ceil((WH+GO*2)/CELL);grid=Array.from({length:gw*gh},()=>[]);
 const rooms=[];const want=Math.min(5+floor,10);
 for(let t=0;t<900&&rooms.length<want;t++){const w=5+(R()*5|0),h=4+(R()*4|0),x=2+(R()*(DMW-w-4)|0),y=2+(R()*(DMH-h-4)|0);
  if(rooms.some(r=>x<r.x+r.w+3&&x+w+3>r.x&&y<r.y+r.h+3&&y+h+3>r.y))continue;rooms.push({x,y,w,h})}
 rooms.sort((a,b)=>a.x-b.x);rooms.forEach((r,i)=>{r.id=i;r.cx=(r.x+r.w/2)*DT;r.cy=(r.y+r.h/2)*DT;for(let j=r.y;j<r.y+r.h;j++)for(let i2=r.x;i2<r.x+r.w;i2++)walk[dI(i2,j)]=1});
 // corridors: a spanning tree over room centres plus one loop, each an L of 2-tile-wide floor
 const inT=[0],edges=[];while(inT.length<rooms.length){let best=null,bd=1e9;for(const a of inT)for(const b of rooms){if(inT.includes(b.id))continue;const d=hyp(rooms[a].cx-b.cx,rooms[a].cy-b.cy);if(d<bd){bd=d;best=[a,b.id]}}inT.push(best[1]);edges.push(best)}
 {let ex=null,bd=1e9;for(const a of rooms)for(const b of rooms){if(a.id>=b.id||edges.some(e=>(e[0]===a.id&&e[1]===b.id)||(e[0]===b.id&&e[1]===a.id)))continue;const d=hyp(a.cx-b.cx,a.cy-b.cy);if(d<bd){bd=d;ex=[a.id,b.id]}}if(ex&&rooms.length>4)edges.push(ex)}
 const carve=(x,y)=>{for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const X=x+a,Y=y+b;if(X>0&&Y>0&&X<DMW-1&&Y<DMH-1)walk[dI(X,Y)]=1}};
 for(const[a,b]of edges){const A2=rooms[a],B2=rooms[b];let x=Math.floor(A2.cx/DT)-1,y=Math.floor(A2.cy/DT)-1;const x2=Math.floor(B2.cx/DT)-1,y2=Math.floor(B2.cy/DT)-1;
  if(R()<.5){while(x!==x2){carve(x,y);x+=Math.sign(x2-x)}while(y!==y2){carve(x,y);y+=Math.sign(y2-y)}}else{while(y!==y2){carve(x,y);y+=Math.sign(y2-y)}while(x!==x2){carve(x,y);x+=Math.sign(x2-x)}}carve(x,y)}
 // the end room is the one farthest from the start along the corridors
 const adj=rooms.map(()=>[]);for(const[a,b]of edges){adj[a].push(b);adj[b].push(a)}
 const dist=rooms.map(()=>-1);dist[0]=0;const q=[0];while(q.length){const a=q.shift();for(const b of adj[a])if(dist[b]<0){dist[b]=dist[a]+1;q.push(b)}}
 let end=1;for(const r of rooms)if(dist[r.id]>dist[end]||(dist[r.id]===dist[end]&&hyp(r.cx-rooms[0].cx,r.cy-rooms[0].cy)>hyp(rooms[end].cx-rooms[0].cx,rooms[end].cy-rooms[0].cy)))end=r.id;
 const mid=rooms.filter(r=>r.id!==0&&r.id!==end).sort(()=>R()-.5);
 rooms[0].role='start';rooms[end].role='end';
 const roles=['arena','treasure',floor>=2?'shrine':'fight'];mid.forEach((r,i)=>r.role=roles[i]||'fight');
 // 5.9 secrets: a blood altar and a rune puzzle take spare fight rooms from floor 2
 {const spare=mid.filter(r=>r.role==='fight');if(floor>=2&&spare.length&&R()<(rift?.6:.5))spare.shift().role='altar';if(floor>=2&&spare.length&&R()<(rift?.5:.4))spare.shift().role='runes'}
 // doors of the arena: corridor tiles touching the room from outside
 for(const r of rooms)if(r.role==='arena')for(let j=r.y-1;j<=r.y+r.h;j++)for(let i2=r.x-1;i2<=r.x+r.w;i2++){const inside=i2>=r.x&&i2<r.x+r.w&&j>=r.y&&j<r.y+r.h;if(!inside&&walk[dI(i2,j)]===1)door[dI(i2,j)]=r.id+1}
 // a vault: a 3x3 room behind one cracked wall tile of a quiet room, hidden from the map until the wall breaks
 const crk=[],hid=new Uint8Array(DMW*DMH);if(R()<(rift?.45:.6)){const cand=rooms.filter(r=>r.role==='fight'||r.role==='treasure'||r.role==='shrine');
  for(let t=0;t<40&&cand.length&&!crk.length;t++){const r=cand[R()*cand.length|0],side=R()<.55?3:R()*3|0;let cx,cy,vx,vy;
   if(side===0){cx=r.x+r.w;cy=r.y+(r.h>>1);vx=cx+1;vy=cy-1}else if(side===1){cx=r.x-1;cy=r.y+(r.h>>1);vx=cx-3;vy=cy-1}else if(side===2){cx=r.x+(r.w>>1);cy=r.y+r.h;vx=cx-1;vy=cy+1}else{cx=r.x+(r.w>>1);cy=r.y-1;vx=cx-1;vy=cy-3}
   if(vx<2||vy<3||vx+3>DMW-2||vy+3>DMH-2||walk[dI(cx,cy)])continue;let ok=true;for(let y=vy-2;y<=vy+3&&ok;y++)for(let x=vx-1;x<=vx+3;x++)if(walk[dI(x,y)]){ok=false;break}
   if(!ok)continue;for(let y=vy;y<vy+3;y++)for(let x=vx;x<vx+3;x++){walk[dI(x,y)]=1;hid[dI(x,y)]=1}
   const v={x:vx,y:vy,w:3,h:3,id:rooms.length,role:'vault',cx:(vx+1.5)*DT,cy:(vy+1.5)*DT};rooms.push(v);crk.push({tx:cx,ty:cy,room:v.id,open:false,x:(cx+.5)*DT,y:(cy+.5)*DT,hint:false})}}
 Object.assign(DG,{cracks:crk,hid,puz:null,floor,rift,aff,gtype,rooms,walk,door,sealed:null,wave:0,objs:[],traps:[],torches:[],urns:[],start:rooms[0],end:rooms[end],seen:new Uint8Array(DMW*DMH),seenN:0,flow:new Int16Array(DMW*DMH),ftile:-1,guard:null,done:false});
 // walls: rock touching floor. Height: short with floor right north of it, mid with floor two tiles north
 const wt=new Int8Array(DMW*DMH).fill(-1);DG.wt=wt;DG.wo=new Array(DMW*DMH).fill(null);
 const fl=(x,y)=>x>=0&&y>=0&&x<DMW&&y<DMH&&walk[dI(x,y)]===1&&!hid[dI(x,y)];// a hidden vault stays solid rock until its wall breaks
 for(let y=0;y<DMH;y++)for(let x=0;x<DMW;x++){if(walk[dI(x,y)]&&!hid[dI(x,y)])continue;let n=false;for(let b=-1;b<=1&&!n;b++)for(let a=-1;a<=1;a++)if(fl(x+a,y+b)){n=true;break}if(!n)continue;
  const k=fl(x,y-1)?1:fl(x,y-2)?2:0;wt[dI(x,y)]=k}
 const isW=(x,y)=>x>=0&&y>=0&&x<DMW&&y<DMH&&wt[dI(x,y)]>=0;
 for(let y=0;y<DMH;y++)for(let x=0;x<DMW;x++){const i=dI(x,y);if(wt[i]<0)continue;const m=(isW(x,y-1)?0:1)|(isW(x+1,y)?0:2)|(isW(x,y+1)?0:4)|(isW(x-1,y)?0:8);
  const torch=wt[i]===0&&fl(x,y+1)&&(x+y*3)%4===0&&R()<.75;DG.wo[i]={dk:'dgw',x:(x+.5)*DT,y:(y+1)*DT-1,tx:x,ty:y,k:wt[i],m,v:R()*4|0,torch};if(torch)DG.torches.push({x:(x+.5)*DT,y:(y+1)*DT,h:WHT[0]*.58,ph:R()*TAU})}
 for(const c of DG.cracks){const w=DG.wo[dI(c.tx,c.ty)];if(w){w.cr=c;if(w.torch){w.torch=false;DG.torches=DG.torches.filter(t=>Math.floor(t.x/DT)!==c.tx||Math.round(t.y/DT)-1!==c.ty)}}}
 const P2=(r,fx2,fy2)=>({x:(r.x+fx2*r.w)*DT,y:(r.y+fy2*r.h)*DT});
 const inRoom=r=>({x:(r.x+.8+R()*(r.w-1.6))*DT,y:(r.y+.8+R()*(r.h-1.6))*DT});
 const addObj=o=>{DG.objs.push(o);if(o.cr)grid[cellOf(o.x,o.y)].push({x:o.x,y:o.y,cr:o.cr,dk:'hidden'});return o};
 const fm=1+.22*(floor-1)+Math.min(.6,.12*dgRec().clears);DG.fm=fm;
 const pack=(r,n,id)=>{n+=aff.includes('horde')?1:0;for(let k=0;k<n;k++){const p=inRoom(r);spawnD(def.pool[R()*def.pool.length|0],p.x,p.y,id)}};
 for(const r of rooms){
  if(r.w>=7&&r.h>=6&&r.role!=='start')for(const[a,b]of[[.28,.3],[.72,.3],[.28,.75],[.72,.75]])addObj({dk:'dgo',t:'pillar',...P2(r,a,b),cr:20});
  const urnN=r.role==='start'?1:1+(R()*3|0);for(let k=0;k<urnN;k++){const c=R()<.5;const x=(c?r.x+.6:r.x+r.w-.6)*DT,y=(r.y+.6+R()*(r.h-1.2))*DT;DG.urns.push(addObj({dk:'dgo',t:'urn',x,y,hp:1,v:R()*3|0}))}
  if(r.role==='start')addObj({dk:'dgo',t:'up',...P2(r,.5,.35),use:'Подняться наверх',act:()=>dgLeave()});
  else if(r.role==='end'){if(floor<DFL||(rift&&floor%5)){addObj({dk:'dgo',t:'down',...P2(r,.5,.5),use:rift?`Глубже: этаж ${floor+1}`:`Спуститься на этаж ${floor+1}`,act:()=>dgDescend()});pack(r,2+fp,'dg'+r.id)}else DG.guardAt=P2(r,.5,.45)}
  else if(r.role==='fight')pack(r,2+fp+(R()<.5),'dg'+r.id);
  else if(r.role==='treasure'){addObj({dk:'dgo',t:'chest',...P2(r,.5,.45),tier:0,use:'Открыть сундук'});pack(r,1+fp,'dg'+r.id);
   for(let k=0;k<(4+fp)*(aff.includes('traps')?2:1);k++){const p=inRoom(r);if(hyp(p.x-r.cx,p.y-r.cy)>70)DG.traps.push({x:p.x,y:p.y,ph:R()*3,up:false})}}
  else if(r.role==='shrine')addObj({dk:'dgo',t:'shrine',...P2(r,.5,.45),cr:26,use:'Испить из источника'});
  else if(r.role==='vault'){addObj({dk:'dgo',t:'chest',...P2(r,.5,.5),tier:1,vault:true,use:'Открыть тайник'})}
  else if(r.role==='altar'){const o=addObj({dk:'dgo',t:'altar',...P2(r,.5,.45),cr:24,st:'idle',room:r.id,wave:0,use:'Принести клятву'});o.act=()=>altarStart(o)}
  else if(r.role==='runes'){const L=Math.min(5,3+(floor>=4?2:floor>=3?1:0)+(rift?1:0)),seq=[];while(seq.length<L){const k=R()*4|0;if(k!==seq[seq.length-1])seq.push(k)}
   DG.puz={room:r.id,pl:[[.27,.32],[.73,.32],[.27,.74],[.73,.74]].map(([a,b])=>({...P2(r,a,b),inP:false,fl:-9})),seq,step:0,s0:0,started:false,solved:false,fails:0,showing:false,bad:-9};
   addObj({dk:'dgo',t:'casket',...P2(r,.5,.5),tier:1,casket:true,locked:true,cr:16})}}
 // a blessing shrine on every floor (two in the Rift), in a quiet corner of a mid room
 {const hold=rooms.filter(r=>r.role==='fight'||r.role==='treasure'||r.role==='shrine').sort(()=>R()-.5),ks=['fury','wind','stone'];for(let i=0;i<(rift?2:1)&&i<hold.length;i++){const r=hold[i];addObj({dk:'dgo',t:'bless',k:ks[R()*3|0],...P2(r,R()<.5?.2:.8,.28),cr:18,use:'Принять благословение'})}}
 // a few spike plates in corridors too
 for(let k=0,t=0;k<(3+fp*2)*(aff.includes('traps')?2:1)&&t<400;t++){const x=1+(R()*(DMW-2)|0),y=1+(R()*(DMH-2)|0);if(!walk[dI(x,y)]||rooms.some(r=>x>=r.x-1&&x<=r.x+r.w&&y>=r.y-1&&y<=r.y+r.h))continue;DG.traps.push({x:(x+.5+R()*.5)*DT,y:(y+.5+R()*.5)*DT,ph:R()*3,up:false});k++}
 P.x=rooms[0].cx;P.y=rooms[0].cy+DT*.6;P._lx=P.x;P._ly=P.y;P.vx=P.vy=0;cam.x=P.x;cam.y=P.y;dgReveal(true)}
function spawnD(type,x,y,pk){const e=spawnEnemy(type,x,y,pk),a=DG.aff||[];e.hp=e.max*=DG.fm*(a.includes('stone')?1.35:1);e.dmg*=(1+(DG.fm-1)*.6)*(a.includes('fury')?1.25:1);e.rew*=DG.fm*1.25*(a.includes('greed')?1.5:1);if(a.includes('swift'))e.sm=1.22;e.dg=1;return e}

function enterDungeon(f=1){if(DG||transitioning||!dgDef())return;transitioning=true;sfx('portal');ui.fade.classList.add('on');
 setTimeout(()=>{const def=dgDef();
  DSNAP={Z,props,grid,gw,gh,nodes,enemies,pickups,respawns,cracks,camp,boss,roadSegs,mmBg};
  DG={seed:(rnd()*1e9)|0,floor:1};
  Z=Object.assign({},DSNAP.Z,{name:def.n,dg:1,pal:Object.assign({},DSNAP.Z.pal,{base:def.pal.base,ground:def.pal.floor}),ponds:[],roads:[],ambient:def.amb,atmo:'cave',
   camp:{x:-9e3,y:-9e3},npc:Object.assign({},DSNAP.Z.npc,{x:-9e3,y:-9e3}),portal:{x:-9e3,y:-9e3},bossAt:{x:-9e3,y:-9e3}});
  camp={tent:{dk:'tent',x:-9e3,y:-9e3},fire:{dk:'fire',x:-9e3,y:-9e3}};roadSegs=[];A.amb0={};
  chunks.clear();genDungeon(f);dgFloorIn();ui.fade.classList.remove('on');transitioning=false},520)}
function dgFloorIn(){const r=dgRec();r.best=Math.max(r.best,Math.min(DG.floor,DFL));if(DG.rift){if(DG.floor>(r.deep||0)){r.deep=DG.floor;if(DG.floor>DFL+1){const f=DG.floor;setTimeout(()=>toast(`Новый рекорд Разлома · этаж ${f}`),1600)}}}initAtmo();hook('zone',zoneId);hook('delve','floor',DG.floor);updateObj(true);dgTitle();save()}
function dgTitle(){const t=$('title');$('titleBig').textContent=DG.rift?'Разлом':dgDef().n;$('titleSmall').textContent=DG.rift?`Этаж ${DG.floor} · ${DG.aff.map(k=>RAF[k].n).join(', ')}`:`Этаж ${DG.floor} из ${DFL}`+(dgRec().clears?` · сложность +${Math.round((DG.fm-1)*100)}%`:'');t.classList.add('hidden');void t.offsetWidth;t.classList.remove('hidden');clearTimeout(showTitle._t);showTitle._t=setTimeout(()=>t.classList.add('hidden'),3100)}
function dgDescend(){if(transitioning)return;transitioning=true;sfx('portal');ui.fade.classList.add('on');
 setTimeout(()=>{const nf=DG.floor+1;if(nf>DFL)gainXP(Math.round((60+Z.i*90)*(1+cycle*.5)*(1+.06*(nf-DFL))));chunks.clear();genDungeon(nf);dgFloorIn();ui.fade.classList.remove('on');transitioning=false},520)}
// back to the overworld exactly as it was left; dead=true skips the fade (death has its own)
function exitDungeon(){if(!DG)return;const s=DSNAP;Z=s.Z;props=s.props;grid=s.grid;gw=s.gw;gh=s.gh;nodes=s.nodes;enemies=s.enemies;pickups=s.pickups;respawns=s.respawns;cracks=s.cracks;camp=s.camp;boss=s.boss;roadSegs=s.roadSegs;mmBg=s.mmBg;
 DG=null;DSNAP=null;shots=[];texts=[];parts.length=0;fx.length=0;scorch.length=0;pools.length=0;waves.length=0;bossCard=null;P.bd=P.echo=P.recast=null;spikes.length=0;A.amb0={};chunks.clear();
 for(const e of enemies)if(!e.dead&&e.st!=='idle')e.st='return';
 if(gate){P.x=gate.x;P.y=gate.y+70}P._lx=undefined;P.vx=P.vy=0;cam.x=P.x;cam.y=P.y;initAtmo();updateObj();hook('delve','exit',zoneId)}
function dgLeave(){if(transitioning)return;transitioning=true;sfx('portal');ui.fade.classList.add('on');setTimeout(()=>{exitDungeon();save();ui.fade.classList.remove('on');showTitle();transitioning=false},520)}
function dgPrompt(){const def=dgDef(),r=dgRec(),g=ET[def.guard];
 showDialog(def.n,`${DFL} этажа комнат и коридоров, в конце — ${g.n}. Рекомендуемый уровень: ${def.lvl+cycle*6}. Двери некоторых комнат захлопываются, пока все враги не повержены. Выход — по лестнице на первом этаже.`+(r.clears?` Пройдено: ${r.clears}. С каждым разом врагов сильнее, а добыча богаче.`:r.best?` Глубже всего: этаж ${r.best}.`:'')+(r.deep?` Рекорд Разлома: этаж ${r.deep}.`:r.clears?' За стражем открывается Разлом — бесконечные этажи вниз.':''),
  [{label:'Спуститься',act:()=>enterDungeon()}].concat(riftCp(r.deep|0)?[{label:`Разлом · этаж ${riftCp(r.deep|0)}`,act:()=>enterDungeon(riftCp(r.deep|0))}]:[]),'Не сейчас')}

/* rooms come alive: reveal for the minimap, arena doors, waves, traps, urns, the guardian */
function dgReveal(all){const px=Math.floor(P.x/DT),py=Math.floor(P.y/DT),s=DG.seen;let n=0;const mark=(x,y)=>{if(x<0||y<0||x>=DMW||y>=DMH)return;const i=dI(x,y);if(!s[i]&&!(DG.hid&&DG.hid[i])&&(DG.walk[i]||DG.wt[i]>=0)){s[i]=1;n++}};
 for(let y=py-3;y<=py+3;y++)for(let x=px-3;x<=px+3;x++)mark(x,y);
 const r=dgRoomAt(P.x,P.y);if(r)for(let y=r.y-1;y<=r.y+r.h;y++)for(let x=r.x-1;x<=r.x+r.w;x++)mark(x,y);
 if(n||all){DG.seenN+=n;dgMinimap()}}
function dgRoomAt(x,y){const tx=x/DT,ty=y/DT;for(const r of DG.rooms)if(tx>=r.x&&tx<r.x+r.w&&ty>=r.y&&ty<r.y+r.h)return r;return null}
function dgFlow(){const pt=dI(Math.floor(P.x/DT),Math.floor(P.y/DT));if(pt===DG.ftile)return;DG.ftile=pt;const f=DG.flow;f.fill(-1);if(DG.walk[pt]!==1)return;f[pt]=0;const q=[pt];let h=0;
 while(h<q.length){const i=q[h++],x=i%DMW,y=(i/DMW)|0,d=f[i]+1;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(dSolid(X,Y))continue;const j=dI(X,Y);if(f[j]<0){f[j]=d;q.push(j)}}}}
// out of sight of the player an enemy walks down the distance field instead of into the wall
function dgSteer(e,mx,my){if(!e.los){const x=Math.floor(e.x/DT),y=Math.floor(e.y/DT),f=DG.flow,c=f[dI(x,y)];if(c<0)return[mx,my];let bx=0,by=0,bd=c;
  for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=DMW||Y>=DMH)continue;const v=f[dI(X,Y)];if(v>=0&&v<bd){bd=v;bx=a;by=b}}
  if(bx||by){const tx=(x+bx+.5)*DT-e.x,ty=(y+by+.5)*DT-e.y,d=hyp(tx,ty)||1;return[tx/d,ty/d]}}return[mx,my]}
function dgUpdate(dt){
 dgFlow();if(Math.floor(time*6)!==Math.floor((time-dt)*6))dgReveal();
 for(const e of enemies){if(e.dead)continue;if((e.lt=(e.lt||0)-dt)<=0){e.lt=.18+rnd()*.08;e.los=hyp(e.x-P.x,e.y-P.y)<900&&dLos(e.x,e.y-6,P.x,P.y-6)}}
 const r=dgRoomAt(P.x,P.y);
 // arena: entering seals the doors, two waves, then the doors open and a chest appears
 if(r&&r.role==='arena'&&!r.done&&DG.sealed===null&&!P.dead){const tx=P.x/DT,ty=P.y/DT;if(tx>r.x+.7&&tx<r.x+r.w-.7&&ty>r.y+.7&&ty<r.y+r.h-.7){DG.sealed=r.id;DG.wave=0;dgWave(r);toast('Двери захлопнулись!');sfx('boss');shakeAdd(6)}}
 if(DG.sealed!==null){const ar=DG.rooms[DG.sealed];if(!enemies.some(e=>!e.dead&&e.dgRoom===ar.id)){if(DG.wave<2)dgWave(ar);else{DG.sealed=null;ar.done=true;DG.objs.push({dk:'dgo',t:'chest',x:ar.cx,y:ar.cy,tier:1,use:'Открыть сундук'});burst(ar.cx,ar.cy,'gold',30,200,true,3,10);toast('Двери открылись · в комнате сундук');sfx('quest');DG.ftile=-1}}}
 // the guardian waits in the last room of the last floor
 if((DG.floor===DFL||DG.rift&&DG.floor%5===0)&&!DG.guard&&!DG.done&&r===DG.end){const p=DG.guardAt;const g=spawnD(DG.gtype,p.x,p.y,'dgboss');g.dgGuard=1;g.hp=g.max*=1+Z.i*.4;g.dmg*=1+Z.i*.35;g.rew*=1+Z.i*.5;DG.guard=g;boss=g;aggro(g);toast(`${g.d.n} пробудился`)}
 // spike plates: rest, glow as a warning, then strike everything standing on them
 for(const t of DG.traps){const p=(time+t.ph)%3,up=p>=2.7||p<.3;t.warn=p>=2.1&&p<2.7;if(up&&!t.up){if(hyp(P.x-t.x,P.y-t.y)<28+P.r*.5&&!P.dead)hurtPlayer(Math.round(10+Z.i*7+DG.floor*4),t,true);for(const e of enemies)if(!e.dead&&!e.boss&&hyp(e.x-t.x,e.y-t.y)<28+e.r*.5)hitEnemy(e,30+P.level*3,0,0,false,'trap');if(hyp(P.x-t.x,P.y-t.y)<520)sfx('metal')}t.up=up}
 for(const o of DG.objs)if(o.t==='urn'&&o.hp>0&&hyp(o.x-P.x,o.y-P.y)<44&&P.dashT>0)dgBreak(o);
 dgSecrets(dt,r);
 setTxt(ui.objText,'obj',dgText())}
/* 5.9 secrets: vaults behind cracked walls, blood altars, rune puzzles and blessing shrines */
const BLESS={fury:{n:'Ярость',d:'+30% урона',c:'red',hex:'#ff6a5a'},wind:{n:'Ветер',d:'+25% скорости, рывок вдвое чаще',c:'cool',hex:'#7fe6e0'},stone:{n:'Твердь',d:'−30% урона по вам, ответный удар',c:'gold',hex:'#ffc96a'}};
const blessOn=k=>P.bless&&P.bless.k===k&&time<P.bless.t;
const ROMR=['I','II','III','IV'];
function blessTake(o){if(o.used)return;o.used=true;const B=BLESS[o.k];P.bless={k:o.k,t:time+60};burst(P.x,P.y,B.c,30,200,true,3,30);fx.push({k:'ring',x:P.x,y:P.y,R:90,t:0,life:.45,c:B.c});sfx('magic');sfx('potion');toast(`Благословение «${B.n}» · ${B.d} · 60 с`)}
function dgSecrets(dt,r){
 // cracked walls: a hint when near, broken by any attack close to them
 for(const c of DG.cracks){if(c.open)continue;const d=hyp(P.x-c.x,P.y-c.y);
  if(d<150&&!c.hint){c.hint=true;toast('Стена здесь звучит пусто…')}
  if(d<130&&rnd()<dt*2.5)part(c.x+(rnd()-.5)*30,c.y+DT*.45,(rnd()-.5)*10,0,.9,2.2,dgDef().pal.dec,false,30+rnd()*40,-30,0);
  if(d<92&&((P.atkT>0&&P.atkHit)||P.spinT>0||P.bd||P.dashT>0||P.lz>0))crackOpen(c)}
 // altars: the oath runs out on time, on leaving the room or on death
 for(const o of DG.objs){if(o.t!=='altar'||o.st!=='on')continue;const room=DG.rooms[o.room];
  if(P.dead||r!==room||time>o.t1){o.st='fail';toast(time>o.t1?'Время вышло · клятва нарушена':'Клятва нарушена');sfx('deny');burst(o.x,o.y,'red',20,140,true,3,30);continue}
  if(!enemies.some(e=>!e.dead&&e.oathA===o)){if(o.wave<3)altarWave(o);else{o.st='done';DG.objs.push({dk:'dgo',t:'chest',x:o.x,y:o.y+70,tier:2,oath:true,use:'Открыть сундук клятвы'});burst(o.x,o.y,'gold',40,240,true,3.4,30);shockwave(o.x,o.y,160);toast('Клятва исполнена!');sfx('quest');dgRec().oath=(dgRec().oath|0)+1;hook('delve','oath',zoneId);saveSoon()}}}
 // rune puzzle: show the order once the heroine walks in, then read her steps
 const Z2=DG.puz;if(Z2&&!Z2.solved){const room=DG.rooms[Z2.room],L=Z2.seq.length;
  if(!Z2.started&&r===room){Z2.started=true;Z2.showing=true;Z2.s0=time+.5;toast('Руны вспыхивают… запомните порядок')}
  if(Z2.showing&&time>Z2.s0+L*.75)Z2.showing=false;
  for(let i=0;i<4;i++){const q=Z2.pl[i],inP=hyp(P.x-q.x,P.y-q.y)<38;if(inP&&!q.inP&&Z2.started&&!Z2.showing){
   if(i===Z2.seq[Z2.step]){Z2.step++;q.fl=time;sfx('click');burst(q.x,q.y,'violet',10,120,true,2.6,6);
    if(Z2.step>=L){Z2.solved=true;const ck=DG.objs.find(o=>o.t==='casket');if(ck){ck.locked=false;ck.use='Открыть ларец';burst(ck.x,ck.y,'gold',30,200,true,3,20)}toast('Руны сложились · ларец открыт');sfx('quest');dgRec().runes=(dgRec().runes|0)+1;hook('delve','runes',zoneId);saveSoon()}}
   else{Z2.fails++;Z2.step=0;Z2.bad=time;q.fl=-9;hurtPlayer(Math.round(6+DG.floor*3),null,false);fx.push({k:'bolt',x:q.x,y:q.y-140,x2:q.x,y2:q.y,t:0,life:.25,sd:rnd()*99|0});burst(q.x,q.y,'red',14,160,true,3,8);toast('Неверно · смотрите ещё раз');Z2.showing=true;Z2.s0=time+.9}}
   q.inP=inP}}}
function puzLit(){const Z2=DG.puz;if(!Z2||!Z2.showing||time<Z2.s0)return -1;const k=(time-Z2.s0)/.75,i=Math.floor(k);return i<Z2.seq.length&&k-i<.6?Z2.seq[i]:-1}
function crackOpen(c){c.open=true;const i=dI(c.tx,c.ty),pal=dgDef().pal;DG.walk[i]=1;const v=DG.rooms[c.room];for(let y=v.y;y<v.y+v.h;y++)for(let x=v.x;x<v.x+v.w;x++)DG.hid[dI(x,y)]=0;
 dgRewall(c.tx,c.ty);dgRewall(v.x+1,v.y+1);DG.ftile=-1;{const th=DT*ISO,X0=(v.x-2)*DT,X1=(v.x+v.w+2)*DT,Y0=(v.y-2)*th,Y1=(v.y+v.h+3)*th;for(const k of [...chunks.keys()]){const[ix,iy]=k.split(',').map(Number);if(ix*CH<X1&&ix*CH+CH>X0&&iy*CH<Y1&&iy*CH+CH>Y0)chunks.delete(k)}}dgReveal(true);
 for(let k=0;k<26;k++)part(c.x+(rnd()-.5)*DT,c.y+(rnd()-.5)*DT*.6,(rnd()-.5)*260,(rnd()-.5)*160,.9+rnd()*.5,3+rnd()*4,k%3?pal.wall:pal.top,false,20+rnd()*50,120+rnd()*120,420);
 burst(c.x,c.y,'warm',16,180,true,3,30);shockwave(c.x,c.y,90);shakeAdd(8);hitstop=.06;sfx('slam');sfx('metal');toast('Тайник!');dgRec().sec=(dgRec().sec|0)+1;hook('delve','secret',zoneId);saveSoon()}
const dgFl=(x,y)=>x>=0&&y>=0&&x<DMW&&y<DMH&&DG.walk[dI(x,y)]===1&&!DG.hid[dI(x,y)];
function dgWtAt(x,y){if(dgFl(x,y))return -1;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(dgFl(x+a,y+b))return dgFl(x,y-1)?1:dgFl(x,y-2)?2:0;return -1}
// rebuild walls around a tile that turned to floor (same rules as genDungeon; keeps each wall's look)
function dgRewall(cx,cy){const wt=DG.wt;for(let y=cy-2;y<=cy+3;y++)for(let x=cx-2;x<=cx+2;x++)if(x>=0&&y>=0&&x<DMW&&y<DMH)wt[dI(x,y)]=dgWtAt(x,y);
 const isW=(x,y)=>x>=0&&y>=0&&x<DMW&&y<DMH&&wt[dI(x,y)]>=0;
 for(let y=cy-3;y<=cy+4;y++)for(let x=cx-3;x<=cx+3;x++){if(x<0||y<0||x>=DMW||y>=DMH)continue;const i=dI(x,y),old=DG.wo[i];if(wt[i]<0){DG.wo[i]=null;continue}
  const m=(isW(x,y-1)?0:1)|(isW(x+1,y)?0:2)|(isW(x,y+1)?0:4)|(isW(x-1,y)?0:8);DG.wo[i]={dk:'dgw',x:(x+.5)*DT,y:(y+1)*DT-1,tx:x,ty:y,k:wt[i],m,v:old?old.v:(x*7+y*3)%4,torch:!!(old&&old.torch&&wt[i]===0&&dgFl(x,y+1)),cr:old&&old.cr&&!old.cr.open?old.cr:null}}
 DG.torches=DG.torches.filter(t=>{const w=DG.wo[dI(Math.floor(t.x/DT),Math.round(t.y/DT)-1)];return w&&w.torch})}
function altarStart(o){if(o.st!=='idle'||DG.sealed!==null)return;o.st='on';o.t1=time+30;o.wave=0;altarWave(o);toast('Клятва дана · 30 секунд на три волны');sfx('boss');shakeAdd(6);burst(o.x,o.y,'red',30,200,true,3,30)}
function altarWave(o){o.wave++;const def=dgDef(),n=2+Math.min(3,Math.floor(DG.floor/3));for(let k=0;k<n;k++){const a=k/n*TAU+o.wave,x=o.x+Math.cos(a)*150,y=o.y+Math.sin(a)*110;
 const e=spawnD(def.pool[rnd()*def.pool.length|0],x,y,'dgo'+o.room);e.hp=e.max*=1.7;e.dmg*=1.2;e.rew*=2;e.oathA=o;e.summoned=true;e.elite=true;e.st='chase';e.cd=.6+rnd()*.5;burst(x,y,'red',16,160,true,3,20)}
 fx.push({k:'ring',x:o.x,y:o.y,R:170,t:0,life:.5,c:'red'});sfx('magic')}
function dgWave(r){DG.wave++;const def=dgDef(),n=2+DG.floor+(DG.wave>1?1:0);for(let k=0;k<n;k++){const a=k/n*TAU,x=r.cx+Math.cos(a)*r.w*DT*.32,y=r.cy+Math.sin(a)*r.h*DT*.3;const e=spawnD(def.pool[rnd()*def.pool.length|0],x,y,'dga'+r.id);e.dgRoom=r.id;e.summoned=true;e.st='chase';e.cd=.8+rnd()*.6;burst(x,y,'violet',14,140,true,3,20)}if(DG.wave>1)toast('Вторая волна!')}
// a swing or a dash breaks urns: coins, sometimes a potion or a material
function dgSwing(R){for(const o of DG.objs){if(o.t!=='urn'||o.hp<=0)continue;const dx=o.x-P.x,dy=o.y-P.y,d=hyp(dx,dy);if(d<R&&(d<40||Math.abs(angDiff(Math.atan2(dy,dx),P.dir))<1.3))dgBreak(o)}}
function dgBreak(o){o.hp=0;burst(o.x,o.y,dgDef().pal.dec,14,160,false,3.4,14);burst(o.x,o.y,'warm',8,120,true,2.4,12);sfx('metal');
 if(rnd()<.75)drop('gold',Math.round((2+Z.i*2+DG.floor)*(1+cycle*.5)),o.x,o.y);if(rnd()<.08)drop('pot',1,o.x,o.y);else if(rnd()<.2)drop(Z.nodes[rnd()*Z.nodes.length|0][0],1,o.x,o.y)}
function dgOpen(o){if(o.open)return;o.open=true;const k=(o.tier===2?4:o.tier===1?2.2:1.4)*(o.vault?1.8:o.casket?1.5:o.oath?1.3:1),g=Math.round((14+Z.i*12+DG.floor*8)*(1+cycle*.5)*k);
 for(let i=0;i<5+o.tier*3;i++)drop('gold',Math.max(1,Math.round(g/(5+o.tier*3))),o.x,o.y+10);if(rnd()<.35+o.tier*.3)drop('pot',1,o.x,o.y+10);
 for(let i=0;i<1+o.tier;i++)drop(Z.nodes[rnd()*Z.nodes.length|0][0],1,o.x,o.y+10);
 burst(o.x,o.y,'gold',24+o.tier*10,180,true,3,16);sfx('coin');sfx('quest');hook('chest',o);saveSoon()}
function dgUse(o){if(o.t==='chest'||(o.t==='casket'&&!o.locked))dgOpen(o);else if(o.t==='bless')blessTake(o);else if(o.t==='shrine'){if(o.used)return;o.used=true;P.hp=maxHp();P.st=100;burst(o.x,o.y,'cool',30,160,true,3,30);sfx('potion');toast('Источник исцелил вас')}else if(o.act)o.act()}
function dgGuardDown(e){DG.done=true;const r=DG.end,rec=dgRec(),rift=DG.rift;if(!rift){rec.clears++;rec.best=DFL}
 DG.objs.push({dk:'dgo',t:'chest',x:r.cx-60,y:r.cy+20,tier:2,use:'Открыть сундук'});DG.objs.push({dk:'dgo',t:'exit',x:r.cx+60,y:r.cy,use:'Выйти наружу',act:()=>dgLeave()});
 DG.objs.push({dk:'dgo',t:'down',x:r.cx,y:r.cy-80,use:rift?`Глубже: этаж ${DG.floor+1}`:'Войти в Разлом',act:()=>dgDescend()});
 gainXP(Math.round((200+Z.i*450)*(1+cycle*.5)*(rift?1+.03*DG.floor:1)));
 const gf=DG.floor;setTimeout(()=>toast(rift?`Страж ${gf}-го этажа повержен · дальше открыт спуск`:`${dgDef().n} пройдено · ${rec.clears}-й раз · за сундуком — вход в Разлом`),900);hook('delve',rift?'rguard':'clear',zoneId);updateObj(true);save()}
function dgText(){{const al=DG.objs.find(o=>o.t==='altar'&&o.st==='on');if(al)return`Клятва · волна ${al.wave}/3 · ${Math.max(0,Math.ceil(al.t1-time))} с`;const Z2=DG.puz;if(Z2&&Z2.started&&!Z2.solved&&dgRoomAt(P.x,P.y)===DG.rooms[Z2.room])return Z2.showing?'Запоминайте порядок рун…':Z2.fails?`Порядок: ${Z2.seq.map(i=>ROMR[i]).join(' → ')} · шаг ${Z2.step+1}/${Z2.seq.length}`:`Повторите порядок рун · шаг ${Z2.step+1}/${Z2.seq.length}`}
 if(DG.done)return DG.rift?`Разлом ${DG.floor} · страж повержен`:'Подземелье пройдено · выход открыт';if(DG.sealed!==null){const n=enemies.filter(e=>!e.dead&&e.dgRoom===DG.sealed).length;return`Комната заперта · волна ${DG.wave}/2 · врагов: ${n}`}
 if(DG.rift)return DG.guard?`Разлом ${DG.floor} · победите: ${DG.guard.d.n}`:`Разлом · этаж ${DG.floor} · `+(DG.floor%5?'найдите спуск':'найдите стража');
 return DG.floor<DFL?`Этаж ${DG.floor}/${DFL} · найдите спуск`:DG.guard?`Победите: ${DG.guard.d.n}`:`Этаж ${DG.floor}/${DFL} · найдите логово стража`}
function dgTarget(){const e=DG.end,i=dI(Math.floor(e.cx/DT),Math.floor(e.cy/DT));if(!DG.seen[i])return null;if(DG.guard&&!DG.guard.dead)return DG.guard;const o=DG.objs.find(o=>o.t==='down'||o.t==='exit');return o||null}
function dgInteract(c){for(const o of DG.objs){if(!o.use||((o.t==='chest'||o.t==='casket')&&o.open)||((o.t==='shrine'||o.t==='bless')&&o.used)||(o.t==='altar'&&o.st!=='idle'))continue;c(o,o.t==='chest'||o.t==='shrine'||o.t==='casket'||o.t==='bless'?70:90,'dg',o.use)}}

/* ---------- dungeon drawing ---------- */
function paintDungeon(g,x0,y0){const p=dgDef().pal,th=DT*ISO,sd=DG.seed+DG.floor,def=dgDef();
 g.fillStyle=p.base;g.fillRect(x0,y0,CH,CH);
 const tx0=Math.max(0,Math.floor(x0/DT)-1),tx1=Math.min(DMW-1,Math.floor((x0+CH)/DT)+1),ty0=Math.max(0,Math.floor(y0/th)-1),ty1=Math.min(DMH-1,Math.floor((y0+CH)/th)+1);
 const tex=TEX.stone,pat=tex?g.createPattern(tex,'repeat'):null;
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const i=dI(tx,ty),X=tx*DT,Y=ty*th;if(!DG.walk[i]||DG.hid[i]){if(DG.wt[i]>=0){g.fillStyle=p.wall2;g.fillRect(X,Y,DT,th)}continue}
  // four flagstones a tile, each its own shade
  for(let b=0;b<2;b++)for(let a=0;a<2;a++){const h=h2(tx*2+a,ty*2+b,sd);g.fillStyle=h<.5?p.floor:p.floor2;g.fillRect(X+a*DT/2,Y+b*th/2,DT/2,th/2);if(h>.82){g.fillStyle='rgba(255,255,255,.04)';g.fillRect(X+a*DT/2,Y+b*th/2,DT/2,th/2)}else if(h<.12){g.fillStyle='rgba(0,0,0,.08)';g.fillRect(X+a*DT/2,Y+b*th/2,DT/2,th/2)}}
  if(pat){g.globalAlpha=.16;g.fillStyle=pat;g.fillRect(X,Y,DT,th);g.globalAlpha=1}
  g.strokeStyle=p.grout;g.lineWidth=1.6;g.beginPath();const jo=(h2(tx,ty,sd+5)-.5)*6;g.moveTo(X,Y+.8);g.lineTo(X+DT,Y+.8);g.moveTo(X,Y+th/2+jo*.4);g.lineTo(X+DT,Y+th/2+jo*.4);g.moveTo(X+.8,Y);g.lineTo(X+.8,Y+th);g.moveTo(X+DT/2+jo,Y);g.lineTo(X+DT/2+jo,Y+th/2);g.moveTo(X+DT/2-jo,Y+th/2);g.lineTo(X+DT/2-jo,Y+th);g.stroke();
  const k=h2(tx,ty,sd+9);
  if(k<.1){g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.2;g.beginPath();let x=X+10+k*300,y=Y+8;g.moveTo(x,y);for(let s=0;s<4;s++){x+=(h2(tx,s,sd)-.5)*22;y+=8+h2(ty,s,sd)*6;g.lineTo(x,y)}g.stroke()}
  else if(k<.17){g.fillStyle=rgba(p.dec,.85);for(let s=0;s<3;s++){const bx=X+14+h2(tx,s,sd+3)*36,by=Y+10+h2(ty,s,sd+4)*30;g.save();g.translate(bx,by);g.rotate(h2(s,tx,ty)*3);g.fillRect(-7,-1.2,14,2.4);g.beginPath();g.arc(-7,0,2,0,TAU);g.arc(7,0,2,0,TAU);g.fill();g.restore()}}
  else if(k<.24){g.fillStyle=rgba(p.moss,def.lava?.35:.4);for(let s=0;s<5;s++){g.beginPath();g.ellipse(X+h2(tx,s,sd+6)*DT,Y+h2(ty,s,sd+7)*th,3+h2(s,tx,1)*6,2+h2(s,ty,2)*3,0,0,TAU);g.fill()}}
  else if(k<.28&&def.lava){g.strokeStyle='rgba(255,110,40,.75)';g.lineWidth=1.6;g.beginPath();g.moveTo(X+6,Y+th*.6);g.lineTo(X+24,Y+th*.45);g.lineTo(X+40,Y+th*.7);g.lineTo(X+58,Y+th*.5);g.stroke()}
  else if(k<.32&&def.ice){g.fillStyle='rgba(230,248,255,.28)';g.beginPath();g.ellipse(X+DT/2,Y+th/2,24,12,.3,0,TAU);g.fill()}
  // contact shadow under the walls
  if(DG.wt[dI(tx,ty-1)]>=0||ty===0){const gr=g.createLinearGradient(0,Y,0,Y+th*.7);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X,Y,DT,th*.7)}
  if(tx>0&&DG.wt[dI(tx-1,ty)]>=0){const gr=g.createLinearGradient(X,0,X+22,0);gr.addColorStop(0,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X,Y,22,th)}
  if(tx<DMW-1&&DG.wt[dI(tx+1,ty)]>=0){const gr=g.createLinearGradient(X+DT,0,X+DT-22,0);gr.addColorStop(0,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X+DT-22,Y,22,th)}}
 // rugs in the start room and the end room
 for(const r of[DG.start,DG.end]){const x=(r.x+1.2)*DT,y=(r.y+1.2)*th,w=(r.w-2.4)*DT,h=(r.h-2.4)*th;if(x>x0+CH||x+w<x0||y>y0+CH||y+h<y0)continue;g.fillStyle=r===DG.end?'rgba(110,30,34,.55)':'rgba(40,52,90,.45)';g.fillRect(x,y,w,h);g.strokeStyle='rgba(220,180,110,.35)';g.lineWidth=2;g.strokeRect(x+5,y+4,w-10,h-8)}}
function wallSprite(o){const p=dgDef().pal,key=`dg:${zoneId}:${o.k}:${o.m}:${o.v}:${o.torch?1:0}`,H=WHT[o.k],th=DT*ISO;
 return sprite(key,{w:DT,h:th+H+2,ax:0,ay:th+H+2},g=>{g.translate(0,-2);const R=rng(o.v*97+o.m*13+o.k*5+1);
  g.fillStyle=p.wall;g.fillRect(0,-H,DT,H+2);
  const bh=o.k===1?7:12;for(let r=0;r*bh<H;r++){const y=-H+r*bh,off=((r%2)*16+o.v*5)%32;for(let x=off-32;x<DT;x+=32){g.fillStyle=R()<.4?'rgba(255,255,255,.05)':`rgba(0,0,0,${.05+R()*.12})`;g.fillRect(x+1.5,y+1.5,29,bh-3)}g.fillStyle=p.wall2;g.fillRect(0,y,DT,1.4);for(let x=off;x<DT;x+=32)g.fillRect(x,y,1.4,bh)}
  let gr=g.createLinearGradient(0,-H,0,2);gr.addColorStop(0,'rgba(255,236,200,.1)');gr.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=gr;g.fillRect(0,-H,DT,H+2);
  g.fillStyle=p.top;g.fillRect(0,-H-th,DT,th);
  for(let i=0;i<12;i++){g.fillStyle=R()<.5?'rgba(0,0,0,.13)':'rgba(255,255,255,.07)';g.fillRect(R()*DT,-H-th+R()*th,2+R()*6,1.5+R()*3)}
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,-H-th+th*.5,DT,1);g.fillRect(DT*.5,-H-th,1,th*.5);
  g.fillStyle='rgba(255,246,222,.28)';g.fillRect(0,-H-1.5,DT,2);
  g.fillStyle='rgba(0,0,0,.45)';if(o.m&1)g.fillRect(0,-H-th,DT,3);if(o.m&2)g.fillRect(DT-3,-H-th,3,th+H);if(o.m&8)g.fillRect(0,-H-th,3,th+H);
  if(o.k===0&&R()<.4){g.fillStyle=rgba(p.moss,.35);for(let i=0;i<4;i++){g.beginPath();g.ellipse(R()*DT,-R()*H*.5,4+R()*6,2+R()*3,0,0,TAU);g.fill()}}
  if(o.torch){const y=-H*.58;g.fillStyle='#1e1a18';g.fillRect(DT/2-2.5,y,5,16);g.fillStyle='#5a4634';g.beginPath();g.moveTo(DT/2-8,y);g.lineTo(DT/2+8,y);g.lineTo(DT/2+5,y+6);g.lineTo(DT/2-5,y+6);g.closePath();g.fill();g.fillStyle='#2a1c12';g.fillRect(DT/2-3,y-6,6,6)}})}
function drawDgObj(o){const x=o.x,y=o.y*ISO,p=dgDef().pal;ctx.save();ctx.translate(x,y);
 switch(o.t){
  case'pillar':{shadowC(22,8,.35);const s=sprite(`dg:${zoneId}:pillar`,{w:52,h:150,ax:26,ay:140},g=>{g.fillStyle=p.wall2;g.fillRect(-20,-10,40,12);g.fillStyle=p.wall;g.fillRect(-15,-118,30,110);const gr=g.createLinearGradient(-15,0,15,0);gr.addColorStop(0,'rgba(255,240,210,.14)');gr.addColorStop(.5,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=gr;g.fillRect(-15,-118,30,110);g.fillStyle=p.wall2;for(let k=0;k<5;k++)g.fillRect(-15,-106+k*22,30,1.6);g.fillStyle=p.top;g.fillRect(-20,-130,40,14);g.fillStyle=p.wall2;g.fillRect(-20,-117,40,3)},2);blit(s,0,0);break}
  case'urn':{if(o.hp<=0){ctx.fillStyle=rgba(p.dec,.5);for(let k=0;k<5;k++)ctx.fillRect(-12+k*5,-2+(k%2)*3,4,3);break}shadowC(11,4,.35);const s=sprite(`dg:urn:${o.v}`,{w:30,h:40,ax:15,ay:36},g=>{const c=['#8a5a3a','#6a6a72','#7a4a5a'][o.v];g.fillStyle=c;g.beginPath();g.moveTo(-7,-28);g.quadraticCurveTo(-14,-16,-9,-2);g.lineTo(9,-2);g.quadraticCurveTo(14,-16,7,-28);g.closePath();g.fill();g.fillStyle=shade(c,-.3);g.fillRect(-6,-31,12,4);g.fillStyle='rgba(255,240,210,.2)';g.fillRect(-7,-22,3,14);g.strokeStyle=shade(c,.25);g.lineWidth=1.4;g.beginPath();g.moveTo(-10,-15);g.lineTo(10,-15);g.stroke()},2);blit(s,0,0);break}
  case'chest':{shadowC(22,7,.4);const big=o.tier===2,s=sprite(`dg:chest:${o.tier}:${o.open?1:0}`,{w:64,h:58,ax:32,ay:48},g=>{const w=big?24:19,c=big?'#6a3a7a':o.tier===1?'#7a4a2a':'#6a4628';g.fillStyle=c;g.fillRect(-w,-22,w*2,22);g.fillStyle=shade(c,-.3);g.fillRect(-w,-4,w*2,4);g.fillStyle=big?'#d9b45a':'#9a9aa4';g.fillRect(-w,-22,w*2,3);g.fillRect(-w+6,-22,3,22);g.fillRect(w-9,-22,3,22);
    if(o.open){g.fillStyle=shade(c,-.45);g.fillRect(-w,-34,w*2,12);g.fillStyle='#ffd36a';g.fillRect(-w+3,-24,w*2-6,3)}else{g.fillStyle=shade(c,.12);g.beginPath();g.moveTo(-w,-22);g.quadraticCurveTo(0,-36,w,-22);g.closePath();g.fill();g.fillStyle=big?'#d9b45a':'#c9c9d4';g.fillRect(-3,-25,6,7)}},2);blit(s,0,0);break}
  case'shrine':{shadowC(30,10,.35);const s=sprite(`dg:${zoneId}:shrine`,{w:80,h:70,ax:40,ay:56},g=>{g.fillStyle=p.wall;g.beginPath();g.ellipse(0,-8,30,12,0,0,TAU);g.fill();g.fillRect(-30,-20,60,12);g.fillStyle=p.top;g.beginPath();g.ellipse(0,-20,30,12,0,0,TAU);g.fill();g.fillStyle=o.used?'#3a4048':'#4fb8d8';g.beginPath();g.ellipse(0,-20,23,8.5,0,0,TAU);g.fill();g.fillStyle=p.wall2;g.fillRect(-5,-46,10,26);g.fillStyle=p.top;g.fillRect(-9,-50,18,6)},2);blit(s,0,0);break}
  case'altar':{shadowC(30,10,.4);const s=sprite(`dg:${zoneId}:altar`,{w:84,h:96,ax:42,ay:80},g=>{g.fillStyle=shade(p.wall,-.2);g.fillRect(-34,-12,68,14);g.fillStyle=p.wall2||p.wall;g.fillRect(-28,-26,56,14);g.fillStyle=p.wall;g.fillRect(-18,-58,36,32);
    const gr=g.createLinearGradient(-18,0,18,0);gr.addColorStop(0,'rgba(255,255,255,.12)');gr.addColorStop(.6,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gr;g.fillRect(-18,-58,36,32);g.fillStyle=p.top;g.fillRect(-24,-64,48,8);
    g.fillStyle='#2a1012';g.beginPath();g.ellipse(0,-66,15,5,0,0,TAU);g.fill();g.fillStyle='#7a1a22';g.beginPath();g.ellipse(0,-66,12,3.6,0,0,TAU);g.fill();g.strokeStyle='rgba(200,40,50,.8)';g.lineWidth=1.6;for(let k=0;k<3;k++){g.beginPath();g.moveTo(-10+k*10,-52);g.lineTo(-6+k*10,-44);g.lineTo(-10+k*10,-36);g.stroke()}},2);blit(s,0,0);
    if(o.st==='idle'||o.st==='on'){const f=o.st==='on'?1.5:1,h=(12+Math.sin(time*10)*3)*f;ctx.fillStyle='rgba(255,70,50,.9)';ctx.beginPath();ctx.moveTo(-8,-66);ctx.quadraticCurveTo(-7,-66-h*.6,Math.sin(time*8)*2,-66-h);ctx.quadraticCurveTo(7,-66-h*.6,8,-66);ctx.fill();ctx.fillStyle='rgba(255,200,140,.9)';ctx.beginPath();ctx.moveTo(-3.5,-66);ctx.quadraticCurveTo(-3,-66-h*.4,0,-66-h*.6);ctx.quadraticCurveTo(3,-66-h*.4,3.5,-66);ctx.fill()}break}
  case'casket':{shadowC(18,6,.4);const s=sprite(`dg:casket:${o.open?1:0}`,{w:56,h:50,ax:28,ay:42},g=>{const c='#3a2a52';g.fillStyle=c;g.fillRect(-16,-18,32,18);g.fillStyle=shade(c,-.35);g.fillRect(-16,-4,32,4);g.fillStyle='#c9a0ff';g.fillRect(-16,-18,3,18);g.fillRect(13,-18,3,18);
    if(o.open){g.fillStyle=shade(c,-.5);g.fillRect(-16,-28,32,10);g.fillStyle='#ffd36a';g.fillRect(-13,-20,26,3)}else{g.fillStyle=shade(c,.15);g.fillRect(-17,-26,34,9);g.fillStyle='#c9a0ff';g.beginPath();g.arc(0,-12,4,0,TAU);g.fill();g.fillStyle='#1a1028';g.fillRect(-1,-12,2,4)}},2);blit(s,0,0);
    if(o.locked){ctx.strokeStyle=`rgba(201,160,255,${.5+.3*Math.sin(time*4)})`;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(0,-12,24,16,0,0,TAU);ctx.stroke()}break}
  case'bless':{const B=BLESS[o.k];shadowC(16,6,.4);const s=sprite(`dg:${zoneId}:bless:${o.k}:${o.used?1:0}`,{w:48,h:110,ax:24,ay:100},g=>{g.fillStyle=shade(p.wall,-.25);g.fillRect(-16,-10,32,10);g.fillStyle=p.wall;g.beginPath();g.moveTo(-11,-10);g.lineTo(-8,-78);g.lineTo(0,-90);g.lineTo(8,-78);g.lineTo(11,-10);g.closePath();g.fill();
    const gr=g.createLinearGradient(-11,0,11,0);gr.addColorStop(0,'rgba(255,255,255,.14)');gr.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=gr;g.fill();g.strokeStyle=o.used?'#4a4a52':B.hex;g.lineWidth=2.4;g.beginPath();
    if(o.k==='fury'){g.moveTo(-5,-40);g.lineTo(0,-60);g.lineTo(5,-40);g.moveTo(-6,-48);g.lineTo(6,-48)}else if(o.k==='wind'){g.arc(0,-52,7,Math.PI*.2,Math.PI*1.7);g.moveTo(-7,-40);g.lineTo(5,-40)}else{g.rect(-6,-58,12,14);g.moveTo(0,-58);g.lineTo(0,-44)}g.stroke()},2);blit(s,0,0);break}
  case'bars':{ctx.strokeStyle='#2a2a30';ctx.lineWidth=4;for(let k=0;k<5;k++){const bx=-DT/2+6+k*13;ctx.beginPath();ctx.moveTo(bx,0);ctx.lineTo(bx,-70);ctx.stroke()}ctx.strokeStyle='#7a7a86';ctx.lineWidth=1.4;for(let k=0;k<5;k++){const bx=-DT/2+5+k*13;ctx.beginPath();ctx.moveTo(bx,0);ctx.lineTo(bx,-70);ctx.stroke()}ctx.fillStyle='#3a3a44';ctx.fillRect(-DT/2,-72,DT,6);ctx.fillRect(-DT/2,-36,DT,4);break}}
 ctx.restore()}
// flat things: stairs, spike plates, the exit circle
function dgGround(vis){const p=dgDef().pal,th=DT*ISO;
 for(const o of DG.objs){if(o.t!=='altar'||!vis(o.x,o.y))continue;ctx.save();ctx.translate(o.x,o.y*ISO);ctx.scale(1,ISO);const a=o.st==='on'?.85:o.st==='idle'?.45+.15*Math.sin(time*2):.18;ctx.strokeStyle=`rgba(200,40,50,${a})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,92,0,TAU);ctx.stroke();ctx.lineWidth=2;
  for(let k=0;k<8;k++){const an=k/8*TAU+time*(o.st==='on'?.6:.1);ctx.save();ctx.rotate(an);ctx.beginPath();ctx.moveTo(78,-6);ctx.lineTo(70,0);ctx.lineTo(78,6);ctx.moveTo(84,-5);ctx.lineTo(84,5);ctx.stroke();ctx.restore()}
  if(o.st==='on'){const f=Math.max(0,(o.t1-time)/30);ctx.strokeStyle='rgba(255,90,70,.95)';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,104,-Math.PI/2,-Math.PI/2+TAU*f);ctx.stroke()}ctx.restore()}
 const Z2=DG.puz;if(Z2){const lit=puzLit();for(let i=0;i<4;i++){const q=Z2.pl[i];if(!vis(q.x,q.y))continue;const on=lit===i||time-q.fl<.5,ok=Z2.solved,bad=time-Z2.bad<.5;ctx.save();ctx.translate(q.x,q.y*ISO);ctx.scale(1,ISO);
  ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.arc(0,0,38,0,TAU);ctx.fill();ctx.fillStyle=shade(p.floor,-.15);ctx.beginPath();ctx.arc(0,0,33,0,TAU);ctx.fill();
  ctx.strokeStyle=ok?'rgba(150,240,160,.9)':bad?'rgba(255,90,70,.9)':on?'rgba(230,200,255,1)':'rgba(170,130,230,.55)';ctx.lineWidth=on?4:2.5;ctx.beginPath();ctx.arc(0,0,30,0,TAU);ctx.stroke();ctx.lineWidth=2.6;ctx.beginPath();
  if(i===0){ctx.moveTo(-10,-14);ctx.lineTo(0,14);ctx.lineTo(10,-14)}else if(i===1){ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.moveTo(0,-14);ctx.lineTo(0,14);ctx.moveTo(-8,-10);ctx.lineTo(8,10)}else if(i===2){ctx.arc(0,0,11,0,TAU);ctx.moveTo(0,-11);ctx.lineTo(0,11)}else{ctx.moveTo(-12,-12);ctx.lineTo(12,-12);ctx.lineTo(-12,12);ctx.lineTo(12,12)}ctx.stroke();ctx.restore();
  ctx.fillStyle=on?'#f4e8ff':'rgba(220,200,255,.75)';ctx.font='700 13px system-ui';ctx.textAlign='center';ctx.fillText(ROMR[i],q.x,q.y*ISO+34*ISO+14)}}
 for(const o of DG.objs){if(!vis(o.x,o.y))continue;const x=o.x,y=o.y*ISO;
  if(o.t==='down'){ctx.fillStyle='#050505';ctx.fillRect(x-44,y-26,88,52);for(let k=0;k<5;k++){ctx.fillStyle=`rgba(${120-k*22},${118-k*22},${110-k*22},1)`;ctx.fillRect(x-40+k*4,y-24+k*9,80-k*8,6)}ctx.strokeStyle=p.top;ctx.lineWidth=4;ctx.strokeRect(x-46,y-28,92,56)}
  else if(o.t==='up'){for(let k=0;k<5;k++){ctx.fillStyle=shade(p.top,-.1*k);ctx.fillRect(x-40,y-30+k*10,80,9);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(x-40,y-22+k*10,80,2)}}
  else if(o.t==='exit'){ctx.strokeStyle=rgba(GLOW[Z.portalCol]||'#a8ecff',.8);ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,46,46*ISO,0,0,TAU);ctx.stroke();ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x,y,42,42*ISO,0,0,TAU);ctx.fill()}}
 for(const t of DG.traps){if(!vis(t.x,t.y))continue;const x=t.x,y=t.y*ISO;ctx.fillStyle=t.warn?'rgba(255,90,60,.55)':'rgba(0,0,0,.35)';ctx.fillRect(x-24,y-17,48,34);ctx.fillStyle=shade(p.floor,-.25);ctx.fillRect(x-21,y-15,42,30);ctx.fillStyle='#111';for(let a=0;a<3;a++)for(let b=0;b<3;b++){ctx.beginPath();ctx.arc(x-13+a*13,y-9+b*9,2,0,TAU);ctx.fill()}
  if(t.up){ctx.fillStyle='#c9ccd4';for(let a=0;a<3;a++)for(let b=0;b<3;b++){const sx=x-13+a*13,sy=y-9+b*9;ctx.beginPath();ctx.moveTo(sx-3,sy);ctx.lineTo(sx,sy-16);ctx.lineTo(sx+3,sy);ctx.closePath();ctx.fill()}}}}
function dgCollect(x0,x1,wy0,wy1,vis){const tx0=Math.max(0,Math.floor(x0/DT)-1),tx1=Math.min(DMW-1,Math.floor(x1/DT)+1),ty0=Math.max(0,Math.floor(wy0/DT)),ty1=Math.min(DMH-1,Math.floor(wy1/DT)+2);
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const o=DG.wo[dI(tx,ty)];if(o)dl.push(o)}
 for(const o of DG.objs)if(o.t!=='down'&&o.t!=='up'&&o.t!=='exit'&&vis(o.x,o.y))dl.push(o);
 if(DG.sealed!==null){const id=DG.sealed+1;for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++)if(DG.door[dI(tx,ty)]===id)dl.push({dk:'dgo',t:'bars',x:(tx+.5)*DT,y:(ty+.5)*DT})}}
const TFL={warm:[['#ff5a20',16,6],['#ffd27a',10,3.5]],cool:[['#6ac8ff',16,6],['#c8f0ff',10,3.5]],violet:[['#9a5cff',16,6],['#eedcff',10,3.5]]};
function dgEmissive(vis){const def=dgDef(),fl=Math.sin(time*13)*.5+Math.sin(time*7.3)*.5;
 for(const t of DG.torches){if(!vis(t.x,t.y))continue;const x=t.x,y=t.y*ISO-t.h;glow(x,y-6,34+fl*3,def.torch,.55);ctx.globalAlpha=.9;for(const[c,h,w]of(TFL[def.torch]||TFL.warm)){const hh=h+Math.sin(time*11+t.ph)*3;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-w,y);ctx.quadraticCurveTo(x-w,y-hh*.6,x+Math.sin(time*9+t.ph)*2,y-hh);ctx.quadraticCurveTo(x+w,y-hh*.6,x+w,y);ctx.fill()}}
 for(const o of DG.objs){if(!vis(o.x,o.y))continue;const y=o.y*ISO;
  if(o.t==='shrine'&&!o.used)glow(o.x,y-20,40+Math.sin(time*2)*4,'cool',.55);
  else if(o.t==='chest'&&!o.open)glow(o.x,y-14,o.tier===2?44:28,'gold',.18+Math.sin(time*3+o.x)*.06);
  else if(o.t==='down'){glow(o.x,y,60,'violet',.2+Math.sin(time*2)*.05)}
  else if(o.t==='up'){ctx.globalAlpha=.16;const gr=ctx.createLinearGradient(0,y-170,0,y);gr.addColorStop(0,'rgba(255,240,200,0)');gr.addColorStop(1,'rgba(255,240,200,1)');ctx.fillStyle=gr;ctx.fillRect(o.x-40,y-170,80,170);ctx.globalAlpha=1}
  else if(o.t==='exit'){glow(o.x,y-30,80,Z.portalCol,.55);ctx.save();ctx.translate(o.x,y-40);ctx.scale(1,1.4);for(let k=0;k<4;k++){ctx.strokeStyle=rgba(GLOW[Z.portalCol]||'#a8ecff',.6);ctx.lineWidth=3;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(0,0,8+k*6,time*(2+k*.7)+k,time*(2+k*.7)+k+2.2);ctx.stroke()}ctx.restore();ctx.globalAlpha=1}}
 for(const t of DG.traps)if(t.warn&&vis(t.x,t.y))glow(t.x,t.y*ISO,30,'red',.35);
 for(const o of DG.objs){if(!vis(o.x,o.y))continue;const y=o.y*ISO;
  if(o.t==='altar'){if(o.st==='idle')glow(o.x,y-72,34+Math.sin(time*6)*4,'red',.55);else if(o.st==='on'){glow(o.x,y-72,50,'red',.8);ctx.globalAlpha=.22;const gr=ctx.createLinearGradient(0,y-260,0,y);gr.addColorStop(0,'rgba(255,60,50,0)');gr.addColorStop(1,'rgba(255,60,50,1)');ctx.fillStyle=gr;ctx.fillRect(o.x-26,y-260,52,260);ctx.globalAlpha=1}else if(o.st==='done')glow(o.x,y-60,40,'gold',.3)}
  else if(o.t==='bless'&&!o.used){const B=BLESS[o.k];glow(o.x,y-52,30+Math.sin(time*3)*4,B.c,.6);glow(o.x,y-6,40,B.c,.25)}
  else if(o.t==='casket'&&!o.open)glow(o.x,y-14,o.locked?24:36,o.locked?'violet':'gold',.35+Math.sin(time*3)*.08)}
 for(const e of enemies)if(!e.dead&&e.oathA&&vis(e.x,e.y))glow(e.x,e.y*ISO,34*(e.d.s||1),'red',.4);
 const Z2=DG.puz;if(Z2){const lit=puzLit();for(let i=0;i<4;i++){const q=Z2.pl[i];if(!vis(q.x,q.y))continue;const on=lit===i||time-q.fl<.5;if(Z2.solved)glow(q.x,q.y*ISO,40,'green',.3);else if(on){glow(q.x,q.y*ISO,56,'violet',.8);ctx.globalAlpha=.3;const gr=ctx.createLinearGradient(0,q.y*ISO-200,0,q.y*ISO);gr.addColorStop(0,'rgba(200,150,255,0)');gr.addColorStop(1,'rgba(220,180,255,1)');ctx.fillStyle=gr;ctx.fillRect(q.x-22,q.y*ISO-200,44,200);ctx.globalAlpha=1}else glow(q.x,q.y*ISO,30,'violet',.15)}}
 for(const c of DG.cracks)if(!c.open&&vis(c.x,c.y)&&hyp(P.x-c.x,P.y-c.y)<180){const w=DG.wo[dI(c.tx,c.ty)],th=DT*ISO,k=w?w.k:0;glow(c.x,DG.wt[dI(c.tx,c.ty+1)]>=0?(c.ty+.5)*th-WHT[k]:(c.ty+1)*th-WHT[k]*.45,26,'warm',.12+.08*Math.sin(time*3))}}
function drawCrack(o){const th=DT*ISO,top=DG.wt[dI(o.tx,o.ty+1)]>=0,H=top?th:WHT[o.k],x0=o.tx*DT,yb=(o.ty+1)*th,cx=x0+DT/2,cy=top?yb-WHT[o.k]-th*.5:yb-H*.5,sd=o.tx*31+o.ty*17;// a wall below hides the face: crack the top instead
ctx.save();ctx.lineCap='round';
 ctx.strokeStyle='rgba(10,6,4,.85)';ctx.lineWidth=2.6;const lines=[[0,-.42],[.38,-.1],[-.4,.12],[.2,.4],[-.15,-.36]];for(let j=0;j<lines.length;j++){const[ax,ay]=lines[j];ctx.beginPath();ctx.moveTo(cx,cy);let x=cx,y=cy;for(let k=1;k<=3;k++){x=cx+ax*DT*.55*k/3+(h2(j,k,sd)-.5)*7;y=cy+ay*H*.9*k/3+(h2(k,j,sd)-.5)*6;ctx.lineTo(x,y)}ctx.stroke()}
 ctx.strokeStyle='rgba(255,220,170,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,5,0,TAU);ctx.stroke();ctx.fillStyle='rgba(0,0,0,.55)';ctx.beginPath();ctx.ellipse(cx,cy,6,4,0,0,TAU);ctx.fill();ctx.restore()}
function dgLights(){const def=dgDef();for(const t of DG.torches)addLight(t.x,t.y+20,280,def.torch,.75+Math.sin(time*9+t.ph)*.05);
 for(const o of DG.objs){if(DG.hid[dI(o.x/DT|0,o.y/DT|0)])continue;if(o.t==='bless'&&!o.used)addLight(o.x,o.y,170,BLESS[o.k].c,.5);else if(o.t==='altar'&&o.st!=='fail')addLight(o.x,o.y,o.st==='on'?300:180,'red',o.st==='on'?.8:.45);else if(o.t==='casket'&&!o.open)addLight(o.x,o.y,120,'violet',.4);else if(o.t==='exit')addLight(o.x,o.y,260,Z.portalCol,.8);else if(o.t==='up')addLight(o.x,o.y,220,'warm',.55);else if(o.t==='chest'&&!o.open)addLight(o.x,o.y,110,'gold',.3)}}
function dgMinimap(){const p=dgDef().pal;mmBg=document.createElement('canvas');mmBg.width=Math.ceil(WW*MMK);mmBg.height=Math.ceil(WH*MMK);const g=mmBg.getContext('2d');g.scale(MMK,MMK);g.fillStyle=p.base;g.fillRect(0,0,WW,WH);
 for(let ty=0;ty<DMH;ty++)for(let tx=0;tx<DMW;tx++){const i=dI(tx,ty);if(!DG.seen[i])continue;g.fillStyle=DG.walk[i]?p.floor:p.top;g.fillRect(tx*DT,ty*DT,DT+1,DT+1)}}
function dgMiniDots(dot){for(const o of DG.objs){const i=dI(Math.floor(o.x/DT),Math.floor(o.y/DT));if(!DG.seen[i])continue;
 if(o.t==='down'||o.t==='exit')dot(o.x,o.y,5,'#c9a0ff',true);else if(o.t==='altar'&&o.st==='idle')dot(o.x,o.y,4,'#ff6a5a',false);else if(o.t==='bless'&&!o.used)dot(o.x,o.y,3.5,BLESS[o.k].hex,false);else if(o.t==='casket'&&!o.open)dot(o.x,o.y,3.5,'#c9a0ff',false);else if(o.t==='up')dot(o.x,o.y,4,'#e8c27a',false);else if(o.t==='chest'&&!o.open)dot(o.x,o.y,3.5,'#ffd36a',false);else if(o.t==='shrine'&&!o.used)dot(o.x,o.y,3.5,'#6ad0ff',false)}
 if(DG.guard&&!DG.guard.dead)dot(DG.guard.x,DG.guard.y,6,'#d77ae0',true)}

/* overworld entrance: a stone arch over steps going down */
function drawGate(){const o=gate,p=Z.pal;ctx.save();ctx.translate(o.x,o.y*ISO);
 const s=sprite(`${zoneId}:gate`,{w:190,h:190,ax:95,ay:160},g=>{const st=p.rock[0],sl=p.rock[1],hi=p.rock[2];
  g.fillStyle='#07070a';g.beginPath();g.moveTo(-40,0);g.lineTo(-40,-78);g.quadraticCurveTo(0,-112,40,-78);g.lineTo(40,0);g.closePath();g.fill();
  for(let k=0;k<5;k++){g.fillStyle=`rgba(${110-k*20},${106-k*20},${100-k*20},1)`;g.fillRect(-36+k*3,-6-k*8,72-k*6,5)}
  for(const sx of[-1,1]){g.fillStyle=st;g.fillRect(sx*42-13,-104,26,106);g.fillStyle=sl;g.fillRect(sx*42-13,-104,sx>0?9:26,106);g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<5;k++)g.fillRect(sx*42-13,-90+k*20,26,2);g.fillStyle=hi;g.fillRect(sx*42-16,-112,32,9);g.fillStyle=st;g.fillRect(sx*42-17,-2,34,6)}
  g.fillStyle=sl;g.beginPath();g.moveTo(-58,-100);g.quadraticCurveTo(0,-150,58,-100);g.lineTo(58,-88);g.quadraticCurveTo(0,-136,-58,-88);g.closePath();g.fill();g.fillStyle=hi;g.beginPath();g.moveTo(-58,-100);g.quadraticCurveTo(0,-150,58,-100);g.lineTo(58,-97);g.quadraticCurveTo(0,-146,-58,-97);g.closePath();g.fill();
  g.fillStyle=st;g.fillRect(-9,-142,18,16);g.fillStyle=p.accent;g.fillRect(-4,-138,8,8)},1);
 blit(s,0,0);ctx.restore()}
function gateEmissive(){const o=gate,y=o.y*ISO;glow(o.x,y-134,20+Math.sin(time*2)*3,Z.portalCol,.55);glow(o.x,y-30,46,'violet',.16+Math.sin(time*1.4)*.05);for(const sx of[-1,1])glow(o.x+sx*42,y-118,16,'fire',.5+Math.sin(time*9+sx)*.08)}
function placeGate(clear,free){gate=null;if(!DGN[zoneId])return;const R=rng(Z.seed+77);
 for(let t=0;t<600;t++){const x=320+R()*(WW-640),y=300+R()*(WH-560),dc=hyp(x-Z.camp.x,y-Z.camp.y);if(dc<560||dc>1500||hyp(x-Z.portal.x,y-Z.portal.y)<380||hyp(x-Z.bossAt.x,y-Z.bossAt.y)<430||!free(x,y,70)||!free(x,y+90,40))continue;
  gate={dk:'gate',x,y};clear.push([x,y,150]);for(const sx of[-1,1])grid[cellOf(x+sx*42,y)].push({x:x+sx*42,y,cr:20,dk:'hidden'});grid[cellOf(x,y-20)].push({x,y:y-24,cr:24,dk:'hidden'});return}}

/* ---------- collisions ---------- */
function collide(o){
 const cx=Math.floor((o.x+GO)/CELL),cy=Math.floor((o.y+GO)/CELL);
 for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){if(i<0||j<0||i>=gw||j>=gh)continue;for(const p of grid[j*gw+i]){if(!p.cr)continue;const dx=o.x-p.x,dy=o.y-p.y,d=hyp(dx,dy),m=o.r+p.cr;if(d<m&&d>.01){o.x=p.x+dx/d*m;o.y=p.y+dy/d*m}}}
 for(const p of Z.ponds){const rx=p.rx+o.r*.8,ry=p.ry+o.r*.8,dx=(o.x-p.x)/rx,dy=(o.y-p.y)/ry,k=hyp(dx,dy);if(k<1&&k>.001){o.x=p.x+dx/k*rx;o.y=p.y+dy/k*ry}}
 if(DG){dgCollide(o);return}
 o.x=clamp(o.x,50,WW-50);o.y=clamp(o.y,50,WH-50)}

/* ---------- update ---------- */
const inp={x:0,y:0},keys=new Set(),held={attack:false};
function readInput(){let kx=(keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft')),ky=(keys.has('KeyS')||keys.has('ArrowDown'))-(keys.has('KeyW')||keys.has('ArrowUp'));
 if(capture){inp.x=inp.y=0}else if(joy.id!==null){inp.x=joy.x;inp.y=joy.y}else if(kx||ky){const l=hyp(kx,ky);inp.x=kx/l;inp.y=ky/l}else{inp.x=0;inp.y=0}}
function updPlayer(dt){
 P.flash=Math.max(0,P.flash-dt);P.lvlFx=Math.max(0,P.lvlFx-dt*.8);
 if(P.dead)return;
 const im=Math.min(1,hyp(inp.x,inp.y));P.moving=im>.12&&P.dashT<=0&&P.leapT<=0&&!P.bd;if(P.moving&&Q.fin&&rnd()<dt*9)part(P.x+(rnd()-.5)*10,P.y+1,-inp.x*22+(rnd()-.5)*14,-inp.y*12,.5,3.4,dustC(),false,2,14+rnd()*12,12);
 const mul=(P.atkT>0?.3:P.spinT>0?.65:1)*(time<P.slowT?.6:1),spd=210*filt('speed',1)*mul*(im>.12?im:0)*(blessOn('wind')?1.25:1);
 const tx=im>.12?inp.x/hyp(inp.x,inp.y)*spd:0,ty=im>.12?inp.y/hyp(inp.x,inp.y)*spd:0,k=1-Math.exp(-dt*13);
 P.vx=lerp(P.vx,tx,k);P.vy=lerp(P.vy,ty,k);
 if(P.dashT>0){P.dashT-=dt;const e=.35+P.dashT/.2;if(Q.fin&&time-(ghosts.at||0)>.035){ghosts.at=time;ghosts.push({x:P.x,y:P.y,face:P.face,phase:P.phase,moving:true,flash:0,t:0})}P.x+=P.dashX*dt*e;P.y+=P.dashY*dt*e;if(rnd()<.7)part(P.x,P.y,0,0,.3,3.5,'cool',true,20+rnd()*20)}
 updBlade(dt);
 if(P.leapT>0){P.leapT-=dt;const k=clamp(1-P.leapT/P.leapDur,0,1);P.x=lerp(P.lx0,P.lx1,k);P.y=lerp(P.ly0,P.ly1,k);P.lz=Math.sin(k*Math.PI)*70;P.vx=P.vy=0;if(P.leapT<=0)leapLand()}
 P.x+=P.vx*dt;P.y+=P.vy*dt;
 if(P.moving&&P.atkT<=0&&P.spinT<=0)P.dir=Math.atan2(inp.y,inp.x);
 P.phase+=hyp(P.vx,P.vy)*dt*.055;stepTick();for(let i=ghosts.length-1;i>=0;i--)if((ghosts[i].t+=dt)>.24)ghosts.splice(i,1);
 const c=Math.cos(P.dir);if(Math.abs(c)>.12)P.face=c>0?1:-1;
 collide(P);
 if(P.atkT>0){P.atkT-=dt;if(!P.atkHit&&P.atkT<=P.atkDur*.55){P.atkHit=true;swingHit()}if(P.atkT<=0){P.atkT=0;if(P.buffer>0){P.buffer=0;attack()}}}
 P.buffer=Math.max(0,P.buffer-dt);
 if(held.attack&&P.atkT<=0&&P.spinT<=0&&P.dashT<=0&&!P.bd)attack();
 if(P.spinT>0){P.spinT-=dt;if(P.spinT<=P.spinNext){P.spinNext-=P.spinStep;spinTick()}}
 for(let i=P.after.length-1;i>=0;i--){const q=P.after[i];if(time>=q.t){P.after.splice(i,1);if(!P.dead){fx.push({k:'strike',x:q.x,y:q.y,t:0,life:.3,sd:rnd()*999|0,R:q.R});quake(q.x,q.y,q.R,q.m,q.c)}}}
 P.stDelay-=dt;if(P.stDelay<=0)P.st=Math.min(100,P.st+32*filt('stRegen',1)*dt);
 const mh=maxHp(),nearCamp=hyp(P.x-Z.camp.x,P.y-Z.camp.y)<230;
 if(time-P.lastHurt>5||nearCamp)P.hp=Math.min(mh,P.hp+mh*(nearCamp?.08:filt('regen',.012))*dt);
}
function updEnemies(dt){
 for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];
  if(e.dead){e.dead+=dt;if(e.dead>.7)enemies.splice(i,1);continue}
  const dx=P.x-e.x,dy=P.y-e.y,d=hyp(dx,dy),D=e.d;
  if(d>1400&&(e.st==='idle'))continue;
  e.flash=Math.max(0,e.flash-dt);e.cd-=dt;e.showHp-=dt;
  if(e.burnT>time){if(rnd()<dt*14)part(e.x+(rnd()-.5)*e.r,e.y,0,0,.45,3,'fire',true,8+rnd()*30,40);if((e.bt=(e.bt||.5)-dt)<=0){e.bt=.5;hitEnemy(e,e.burnD,0,0,false,'burn');if(e.dead)continue}}
  if(e.slowT>time&&rnd()<dt*6)part(e.x+(rnd()-.5)*e.r,e.y,0,0,.5,2.6,'cool',true,10+rnd()*30,20);
  if(e.kx||e.ky){e.x+=e.kx*dt;e.y+=e.ky*dt;const f=Math.exp(-dt*9);e.kx*=f;e.ky*=f;if(Math.abs(e.kx)+Math.abs(e.ky)<4)e.kx=e.ky=0}
  let mx=0,my=0,spd=0;
  switch(e.st){
   case'idle':{if(time>e.wt){const a=rnd()*TAU,r=rnd()*110;e.wx=e.hx+Math.cos(a)*r;e.wy=e.hy+Math.sin(a)*r;e.wt=time+2+rnd()*3}const wx=e.wx-e.x,wy=e.wy-e.y,wd=hyp(wx,wy);if(wd>10){mx=wx/wd;my=wy/wd;spd=D.spd*.3}if(!P.dead&&d<D.aggro&&(!DG||e.los))aggro(e);break}
   case'chase':{if(P.dead||(!DG&&hyp(e.x-e.hx,e.y-e.hy)>(e.boss?950:720))){e.st='return';break}
    e.aim=Math.atan2(dy,dx);
    if(D.ranged){if(d>D.range*.9){mx=dx/d;my=dy/d;spd=D.spd}else if(d<D.range*.45){mx=-dx/d;my=-dy/d;spd=D.spd*.85}else{mx=-dy/d*e.strafe;my=dx/d*e.strafe;spd=D.spd*.4}if(e.cd<=0&&d<D.range&&(!DG||e.los))startWind(e,d)}
    else{const reach=D.range+e.r*.4+P.r;if(d>reach-6){mx=dx/d;my=dy/d;spd=D.spd*(e.enraged?1.2:1)}if(e.cd<=0&&d<reach+4&&(!DG||e.los))startWind(e,d);else if(e.cd<=0&&D.atk.includes('lunge')&&d<260&&d>90&&(!DG||e.los)&&rnd()<dt*2)startWind(e,d)}
    break}
   case'wind':e.t-=dt;if(e.atk==='shot'||e.atk==='fan')e.aim+=clamp(angDiff(Math.atan2(dy,dx),e.aim),-dt*1.5,dt*1.5);if(e.t<=0)strike(e);break;
   case'lunge':e.t-=dt;e.x+=Math.cos(e.aim)*e.ls*dt;e.y+=Math.sin(e.aim)*e.ls*dt;e.moving=true;if(!e.hitDone&&d<e.r+P.r+10){e.hitDone=true;hurtPlayer(e.dmg*1.15,e,e.boss)}if(e.t<=0){if(e.atk==='chain'&&e.chainN>0){e.st='wind';e.windT=e.t=.3;e.aim=Math.atan2(dy,dx)}else{e.st='rec';e.t=D.rec}}break;
   case'rec':e.t-=dt;if(e.t<=0){e.st='chase';e.cd=D.cd*(.7+rnd()*.6)}break;
   case'stun':e.t-=dt;if(e.t<=0){e.st='chase';e.cd=.3}break;
   case'roar':e.t-=dt;if(rnd()<dt*30)part(e.x+(rnd()-.5)*e.r*2,e.y,0,0,.6,3.4,'fire',true,e.d.h*(e.d.s||1)*rnd(),60);if(e.t<=0){e.st='chase';e.cd=.4}break;
   case'spiral':e.t-=dt;e.sk-=dt;e.sa+=dt*2.6;if(e.sk<=0){e.sk=.11;e.sn=(e.sn|0)+1;for(let k=0;k<2;k++)fire(e,e.sa+k*Math.PI,230,e.sn%4!==0)}if(e.t<=0){e.st='rec';e.t=D.rec}break;
   case'return':{const hx=e.hx-e.x,hy=e.hy-e.y,hd=hyp(hx,hy);e.hp=Math.min(e.max,e.hp+e.max*.3*dt);if(hd<24)e.st='idle';else{mx=hx/hd;my=hy/hd;spd=D.spd*1.15}if(!P.dead&&d<D.aggro*.55&&hd<450)aggro(e);break}
  }
  if(DG&&spd&&e.st==='chase'){const v=dgSteer(e,mx,my);mx=v[0];my=v[1]}
  if(spd){spd*=(e.sm||1)*(e.slowT>time?.55:1);e.x+=mx*spd*dt;e.y+=my*spd*dt;e.phase+=spd*dt*.06;e.moving=true;if(Math.abs(mx)>.15&&e.st!=='chase')e.face=mx>0?1:-1}else if(e.st!=='lunge')e.moving=false;
  if(e.st==='chase'||e.st==='wind'){const c=Math.cos(e.aim);if(Math.abs(c)>.15)e.face=c>0?1:-1}
  collide(e)}
 for(let i=0;i<enemies.length;i++){const a=enemies[i];if(a.dead)continue;for(let j=i+1;j<enemies.length;j++){const b=enemies[j];if(b.dead)continue;const dx=b.x-a.x,dy=b.y-a.y,m=a.r+b.r;if(Math.abs(dx)>m||Math.abs(dy)>m)continue;const d=hyp(dx,dy);if(d<m&&d>.01){const p=(m-d)*.5,nx=dx/d,ny=dy/d;a.x-=nx*p;a.y-=ny*p;b.x+=nx*p;b.y+=ny*p}}}
 for(let i=respawns.length-1;i>=0;i--){const r=respawns[i];if(time>=r.at&&hyp(r.x-P.x,r.y-P.y)>750){spawnEnemy(r.type,r.x,r.y,r.pack);respawns.splice(i,1)}}
 for(const n of nodes)if(!n.alive&&time>n.resp&&hyp(n.x-P.x,n.y-P.y)>320)n.alive=true}
function updShots(dt){
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];if(s.kind==='orb'){if(orbStep(s,dt))shots.splice(i,1);continue}s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;let kill=s.life<=0;
  if(s.kind==='fire'&&rnd()<.6)part(s.x,s.y,(rnd()-.5)*30,(rnd()-.5)*30,.35,3.5,'fire',true,s.z);
  if(s.kind==='spark'&&rnd()<.8)part(s.x,s.y,0,0,.25,3,'cool',true,s.z);
  if(s.kind==='frost'&&!s.hostile&&rnd()<.7)part(s.x,s.y,(rnd()-.5)*24,(rnd()-.5)*24,.45,2.4,rnd()<.5?'white':'cool',true,s.z,-8);
  if(s.kind==='soul'&&rnd()<.6)part(s.x,s.y,(rnd()-.5)*20,(rnd()-.5)*20,.4,3,'violet',true,s.z);
  if(s.hostile){if(!P.dead&&hyp(s.x-P.x,s.y-P.y)<s.r+P.r){if(time<P.iframes){if(time-P.lastDodge<.34&&P.perfectReady){P.perfectReady=false;perfect()}}else{hurtPlayer(s.dmg,s,false);if(s.kind==='frost')chill();kill=true}}}
  else for(const e of enemies){if(e.dead||s.hit.includes(e))continue;if(hyp(s.x-e.x,s.y-e.y)<s.r+e.r){s.hit.push(e);hitEnemy(e,s.dmg,90,s.a,false,s.src||'s2');if(s.slow){burst(e.x,e.y,'cool',5,140,true,2.2,24);if(!e.dead)e.slowT=time+2.5}if(s.chain)chainBolt(e,s);if(--s.pierce<=0){kill=true;break}}}
  if(!kill){const cx=Math.floor((s.x+GO)/CELL),cy=Math.floor((s.y+GO)/CELL),cell=grid[clamp(cy,0,gh-1)*gw+clamp(cx,0,gw-1)];for(const p of cell)if(p.cr>16&&hyp(s.x-p.x,s.y-p.y)<p.cr){kill=true;break}}
  if(!kill&&DG&&dSolidAt(s.x,s.y))kill=true;
  if(kill){if(s.kind!=='arrow')burst(s.x,s.y,s.kind==='fire'?'fire':s.kind==='soul'?'violet':'cool',6,90,true,2.5,s.z);shots.splice(i,1)}}}
/* 5.5 rune visuals: scorched craters and ice crust on the ground, flame rings, a falling meteor, lightning from the sky, ice shards */
function bossGround(vis){
 for(const q of pools){if(!vis(q.x,q.y))continue;const a=Math.min(1,q.t/.3,(q.life-q.t)/.6),col=GLOW[q.c]||q.c;ctx.save();ctx.translate(q.x,q.y*ISO);ctx.scale(1,ISO);
  const g=ctx.createRadialGradient(0,0,4,0,0,q.R);g.addColorStop(0,rgba(col,.55*a));g.addColorStop(.75,rgba(col,.3*a));g.addColorStop(1,rgba(col,0));ctx.globalAlpha=1;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,q.R,0,TAU);ctx.fill();
  ctx.strokeStyle=rgba(col,.7*a);ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.lineDashOffset=-time*30;ctx.beginPath();ctx.arc(0,0,q.R*.95,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.restore()}
 for(const w of waves){const r=w.R*w.t/w.life,a=1-w.t/w.life,col=GLOW[w.c]||w.c;ctx.save();ctx.translate(w.x,w.y*ISO);ctx.scale(1,ISO);ctx.globalAlpha=1;ctx.strokeStyle=rgba(col,.75*a);ctx.lineWidth=16;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();ctx.strokeStyle=`rgba(255,240,220,${.8*a})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();ctx.restore()}
 for(const e of enemies){if(!e.boss||e.dead||e.st!=='wind')continue;const k=1-e.t/e.windT;
  if(e.atk==='rain'&&e.rn)for(const q of e.rn){if(!vis(q.x,q.y))continue;const rr=Math.round(255),gg=Math.round(190-150*k);ctx.globalAlpha=1;ctx.strokeStyle=`rgba(${rr},${gg},60,${.45+.5*k})`;ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(q.x,q.y*ISO,56,56*ISO,0,0,TAU);ctx.stroke();ctx.fillStyle=`rgba(255,${gg},60,${.1+.25*k})`;ctx.beginPath();ctx.ellipse(q.x,q.y*ISO,56*k,56*k*ISO,0,0,TAU);ctx.fill();ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(q.x,q.y*ISO,56*(1.6-k*.6),56*(1.6-k*.6)*ISO,0,0,TAU);ctx.stroke()}
  if(e.atk==='pool'&&e.pl)for(const q of e.pl){ctx.globalAlpha=.3+.5*k;ctx.strokeStyle=rgba(GLOW[e.d.shot==='frost'?'cool':e.d.shot==='soul'?'violet':'fire'],1);ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.ellipse(q.x,q.y*ISO,62,62*ISO,0,0,TAU);ctx.stroke();ctx.setLineDash([])}
  if(e.atk==='blink'&&e.bk){const q=e.bk,R=e.r+10;ctx.globalAlpha=(.25+.35*k);ctx.fillStyle='#8a4fd0';ctx.beginPath();ctx.ellipse(q.x,q.y*ISO,R*k,R*k*ISO,0,0,TAU);ctx.fill();ctx.globalAlpha=(.55+.45*k)*(.6+.4*Math.sin(time*30));ctx.strokeStyle='#e2c4ff';ctx.lineWidth=3.5;ctx.beginPath();ctx.ellipse(q.x,q.y*ISO,R,R*ISO,0,0,TAU);ctx.stroke()}
  if(e.atk==='wave'){ctx.globalAlpha=.25+.5*k;ctx.strokeStyle='#ffb070';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.x,e.y*ISO,e.r+20+k*40,(e.r+20+k*40)*ISO,0,0,TAU);ctx.stroke()}
  if((e.atk==='chain'||e.atk==='lunge')&&e.windT>.2){ctx.globalAlpha=.25+.4*k;ctx.strokeStyle='#ff8a6a';ctx.lineWidth=e.r*.9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(e.x,e.y*ISO);ctx.lineTo(e.x+Math.cos(e.aim)*260,(e.y+Math.sin(e.aim)*260)*ISO);ctx.stroke()}}
 ctx.globalAlpha=1}
function groundFx(vis){bossGround(vis);for(const s of scorch){if(!vis(s.x,s.y))continue;const a=s.t<.3?s.t/.3:s.t>4.5?(6-s.t)/1.5:1,R=s.R;ctx.save();ctx.translate(s.x,s.y*ISO);ctx.scale(1,ISO);
  const g=ctx.createRadialGradient(0,0,R*.1,0,0,R);g.addColorStop(0,`rgba(14,7,4,${.88*a})`);g.addColorStop(.65,`rgba(34,18,10,${.62*a})`);g.addColorStop(1,'rgba(40,22,12,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill();
  ctx.strokeStyle=`rgba(8,4,2,${.6*a})`;ctx.lineWidth=2.8;for(let k=0;k<7;k++){const an=h2(k,s.sd,5)*TAU,l=R*(.55+h2(k,s.sd,6)*.5);ctx.beginPath();ctx.moveTo(Math.cos(an)*R*.25,Math.sin(an)*R*.25);ctx.lineTo(Math.cos(an+.15)*l*.6,Math.sin(an+.15)*l*.6);ctx.lineTo(Math.cos(an)*l,Math.sin(an)*l);ctx.stroke()}ctx.restore()}
 for(const e of enemies){if(e.dead||!(e.slowT>time)||!vis(e.x,e.y))continue;const a=Math.min(1,(e.slowT-time)/.5),r=e.r+8;ctx.globalAlpha=.55*a;ctx.fillStyle='rgba(170,220,255,.35)';ctx.beginPath();ctx.ellipse(e.x,e.y*ISO,r,r*.42,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#dff4ff';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(e.x,e.y*ISO,r,r*.42,0,0,TAU);ctx.stroke();ctx.fillStyle='#eefaff';for(let k=0;k<4;k++){const an=k/4*TAU+e.x*.01;ctx.fillRect(e.x+Math.cos(an)*r*.8-1,e.y*ISO+Math.sin(an)*r*.34-4,2,4)}}ctx.globalAlpha=1}
function drawShard(s){const y=s.y*ISO-s.z;ctx.save();ctx.translate(s.x,y);ctx.rotate(Math.atan2(Math.sin(s.a)*ISO,Math.cos(s.a)));ctx.globalAlpha=1;
 ctx.fillStyle='rgba(150,215,255,.9)';ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(0,-5);ctx.lineTo(-14,0);ctx.lineTo(0,5);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(240,252,255,.95)';ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(0,-5);ctx.lineTo(-2,0);ctx.closePath();ctx.fill();ctx.restore()}
function drawFx(r,t){
 if(r.k==='slash'){const a=1-t,y0=r.y0*ISO-24,y1=r.y1*ISO-24;ctx.save();ctx.lineCap='round';ctx.globalAlpha=a*.55;ctx.strokeStyle=r.c;ctx.lineWidth=14*a+2;ctx.beginPath();ctx.moveTo(lerp(r.x0,r.x1,t*.6),lerp(y0,y1,t*.6));ctx.lineTo(r.x1,y1);ctx.stroke();
  ctx.globalAlpha=a;ctx.strokeStyle='#ffffff';ctx.lineWidth=3*a+.6;ctx.beginPath();ctx.moveTo(lerp(r.x0,r.x1,t*.6),lerp(y0,y1,t*.6));ctx.lineTo(r.x1,y1);ctx.stroke();ctx.restore();glow(r.x1,y1,40*a,'white',.5*a);return}
 if(r.k==='flame'){ctx.save();ctx.translate(r.x,r.y*ISO-8);ctx.scale(1,ISO);const R=r.R*(.85+.25*t);ctx.globalAlpha=(1-t);for(const[c,w,o]of[['rgba(255,90,20,.6)',16,0],['rgba(255,170,60,.7)',7,.2],['rgba(255,240,180,.8)',2.4,.35]]){ctx.strokeStyle=c;ctx.lineWidth=w*(1-t*.6);ctx.beginPath();ctx.arc(0,0,R,r.a+o,r.a+o+3.4+t*2);ctx.stroke()}ctx.restore();for(let k=0;k<3;k++){const an=r.a+k*1.1+t*2;glow(r.x+Math.cos(an)*R,(r.y+Math.sin(an)*R)*ISO-8,22,'fire',.5*(1-t))}return}
 if(r.k==='meteor'){const k=easeOut(Math.min(1,t)),h=(1-k)*320,x=r.x-(1-k)*150,y=r.y*ISO-h;ctx.save();ctx.globalAlpha=.85;const g=ctx.createLinearGradient(x,y,x-90,y-200);g.addColorStop(0,'rgba(255,200,100,.9)');g.addColorStop(1,'rgba(255,80,20,0)');ctx.strokeStyle=g;ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-70,y-190);ctx.stroke();ctx.restore();
  glow(x,y,46,'fire',1);glow(x,y,18,'white',1);glow(r.x,r.y*ISO,60*k,'fire',.35*k);return}
 if(r.k==='strike'){const y=r.y*ISO,a=1-t;ctx.save();ctx.globalAlpha=a;ctx.strokeStyle='#e6f6ff';ctx.shadowColor='#7ac8ff';ctx.shadowBlur=14;ctx.lineWidth=4*a+1;ctx.beginPath();let x=r.x+(h2(1,r.sd,2)-.5)*60,yy=y-420;ctx.moveTo(x,yy);
  for(let k=1;k<=7;k++){const f=k/7;x=r.x+(1-f)*(h2(k,r.sd,3)-.5)*70;yy=y-420*(1-f);ctx.lineTo(x,yy)}ctx.stroke();ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(r.x+(h2(4,r.sd,3)-.5)*40,y-240);ctx.lineTo(r.x+(h2(9,r.sd,4)-.5)*120,y-150);ctx.lineTo(r.x+(h2(8,r.sd,5)-.5)*140,y-90);ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle='#9fe0ff';ctx.lineWidth=2;ctx.translate(r.x,y);ctx.scale(1,ISO);const R=(r.R||140)*(.4+.6*t);for(let k=0;k<8;k++){const an=k/8*TAU+r.sd;ctx.beginPath();ctx.moveTo(Math.cos(an)*R*.3,Math.sin(an)*R*.3);ctx.lineTo(Math.cos(an+.2)*R*.65,Math.sin(an+.2)*R*.65);ctx.lineTo(Math.cos(an)*R,Math.sin(an)*R);ctx.stroke()}ctx.restore();glow(r.x,y,90*a,'cool',.7*a);glow(r.x,y,30,'white',a)}}
function chainBolt(from,s){let cur=from;for(let j=0;j<s.chain;j++){let nb=null,bd=230;for(const e of enemies){if(e.dead||s.hit.includes(e))continue;const d=hyp(e.x-cur.x,e.y-cur.y);if(d<bd){bd=d;nb=e}}if(!nb)break;
  s.hit.push(nb);fx.push({k:'bolt',x:cur.x,y:cur.y-cur.d.h*.5,x2:nb.x,y2:nb.y-nb.d.h*.5,t:0,life:.25,c:'cool',R:0,sd:rnd()*99});hitEnemy(nb,s.dmg*.75,60,Math.atan2(nb.y-cur.y,nb.x-cur.x),false,'s2');burst(nb.x,nb.y,'cool',6,120,true,2.4,30);cur=nb}if(cur!==from)sfx('spark')}
function updMisc(dt){
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts[i]=parts[parts.length-1];parts.pop();continue}p.x+=p.vx*dt;p.y+=p.vy*dt;const f=Math.exp(-dt*3);p.vx*=f;p.vy*=f;if(p.grav){p.vz-=p.grav*dt;p.z=Math.max(0,p.z+p.vz*dt)}else p.z+=p.vz*dt}
 for(let i=texts.length-1;i>=0;i--){const t=texts[i];t.life-=dt;t.y-=34*dt;if(t.life<=0)texts.splice(i,1)}
 for(let i=fx.length-1;i>=0;i--){fx[i].t+=dt;if(fx[i].t>=fx[i].life)fx.splice(i,1)}
 for(let i=scorch.length-1;i>=0;i--){if((scorch[i].t+=dt)>=6)scorch.splice(i,1)}
 for(let i=pools.length-1;i>=0;i--){const q=pools[i];q.t+=dt;if(q.t>=q.life){pools.splice(i,1);continue}if(q.t>.3&&!P.dead&&hyp(P.x-q.x,(P.y-q.y))<q.R+P.r*.5){q.tk-=dt;if(q.tk<=0){q.tk=.5;hurtPlayer(q.dmg,q,false)}}else q.tk=Math.min(q.tk,.15)}
 for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;if(w.t>=w.life){waves.splice(i,1);continue}const r=w.R*w.t/w.life;if(!w.hit&&!P.dead&&Math.abs(hyp(P.x-w.x,P.y-w.y)-r)<20+P.r*.5&&!(P.lz>0)){w.hit=true;hurtPlayer(w.dmg,w,true)}}
 for(let i=spikes.length-1;i>=0;i--){spikes[i].t+=dt;if(spikes[i].t>=spikes[i].life)spikes.splice(i,1)}
 for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];k.t+=dt;if(k.z>0||k.vz>0){k.vz-=620*dt;k.z+=k.vz*dt;if(k.z<=0){k.z=0;k.vz=k.vz<-60?-k.vz*.35:0}k.x+=k.vx*dt;k.y+=k.vy*dt;if(DG&&dSolidAt(k.x,k.y)){k.x-=k.vx*dt;k.y-=k.vy*dt;k.vx*=-.4;k.vy*=-.4}const f=Math.exp(-dt*2.5);k.vx*=f;k.vy*=f}
  if(k.t>.5&&!P.dead){const dx=P.x-k.x,dy=P.y-k.y,d=hyp(dx,dy);if(d<26){collect(k);pickups.splice(i,1);continue}if(d<120){const s=(1-d/120)*560+160;k.x+=dx/d*s*dt;k.y+=dy/d*s*dt}}
  if(k.t>90)pickups.splice(i,1)}
 if(hyp(P.x-camp.fire.x,P.y-camp.fire.y)<900&&rnd()<dt*14)part(camp.fire.x+(rnd()-.5)*10,camp.fire.y,(rnd()-.5)*20,(rnd()-.5)*10,.9+rnd()*.6,2,'fire',true,22,40+rnd()*50)}
function update(dt){
 time+=dt;readInput();updPlayer(dt);updEnemies(dt);if(DG)dgUpdate(dt);updShots(dt);updMisc(dt);updMods(dt);
 if(saveT>0){saveT-=dt;if(saveT<=0)save()}}

/* ---------- camera & atmosphere ---------- */
function updCamera(dt){const k=1-Math.exp(-dt*7);cam.x=lerp(cam.x,P.x+P.vx*.12,k);cam.y=lerp(cam.y,P.y+P.vy*.12,k);shake=Math.max(0,shake-dt*30)}
function initAtmo(){atmo=[];const vw=W/Zm,vh=H/(Zm*ISO);for(let i=0;i<Q.atmo*(Z.atmo==='snow'?2:1);i++)atmo.push(newAtmo(cam.x+(rnd()-.5)*vw*1.3,cam.y+(rnd()-.5)*vh*1.3))}
function newAtmo(x,y){const a=Z.atmo,r=rnd();let k;
 if(a==='star')return{k:9,x,y,ph:rnd()*TAU,vx:(rnd()-.5)*10,vy:-(14+rnd()*26),s:.7+rnd()*.9,z:10+rnd()*100};
 if(a==='cave')return{k:8,x,y,ph:rnd()*TAU,vx:(rnd()-.5)*8,vy:(rnd()-.5)*6,s:.6+rnd()*.8,z:10+rnd()*90};
 if(a==='snow'){k=r<.8?6:7;return{k,x,y,ph:rnd()*TAU,vx:14+rnd()*18,vy:24+rnd()*30,s:k===6?.8+rnd()*.7:1.4+rnd()*.8,z:10+rnd()*110}}
if(a==='mist')k=r<.28?0:1;else if(a==='dust')k=r<.75?2:3;else k=r<.7?4:5;
 return{k,x,y,ph:rnd()*TAU,vx:k===0?8+rnd()*14:k===3?20+rnd()*20:(rnd()-.5)*16,vy:k===4?-(30+rnd()*50):k===5||k===3?20+rnd()*20:(rnd()-.5)*10,s:k===0?.8+rnd()*.8:1+rnd(),z:k===0?0:20+rnd()*90}}
function updAtmo(dt){const vw=W/Zm*.68,vh=H/(Zm*ISO)*.68;for(const a of atmo){a.x+=(a.vx+Math.sin(time*.7+a.ph)*(a.k===1?14:4))*dt;a.y+=(a.vy+Math.cos(time*.9+a.ph)*(a.k===1?10:2))*dt;
 if(a.x<cam.x-vw)a.x+=vw*2;else if(a.x>cam.x+vw)a.x-=vw*2;if(a.y<cam.y-vh)a.y+=vh*2;else if(a.y>cam.y+vh)a.y-=vh*2}}

/* ---------- rendering ---------- */
const col=(o,c)=>o.flash>0?'#ffffff':c;
let shO=null;
function shadowC(rx,ry,a=.32){let ox=0,oy=0,m=1;if(shO&&Q.fin&&camp&&camp.fire){const f=camp.fire,dx=shO.x-f.x,dy=shO.y-f.y,d=hyp(dx,dy)||1,t=clamp(1-d/520,0,1);ox=dx/d*t*10;oy=dy/d*t*3.5;m=1+t*.3}ctx.fillStyle=`rgba(0,0,0,${a})`;ctx.beginPath();ctx.ellipse(ox,oy,rx*m,ry*(1+(m-1)*.5),0,0,TAU);ctx.fill()}
function deathFade(o){if(o.dead){const t=Math.min(1,o.dead/.6);ctx.globalAlpha=1-t;ctx.scale(1,1-t*.5)}}
function weapon(o,k,wa){
 ctx.save();ctx.translate(6,-25);ctx.rotate(wa);
 if(k.w==='sword'){const B=k.blade,L=B&&B.len||35,wd=B&&B.wide?3:2.4;ctx.fillStyle='#4a3020';ctx.fillRect(-7,-1.7,8,3.4);ctx.fillStyle=B&&B.guard||'#d6a94a';ctx.fillRect(1,-5.5,3,11);if(B&&B.guard){ctx.fillRect(-1,-6.5,2,13);ctx.beginPath();ctx.arc(-8,0,2.4,0,TAU);ctx.fill()}
  if(B&&B.glow&&!(o.flash>0)){ctx.globalCompositeOperation='lighter';ctx.strokeStyle=rgba(B.glow,.35+.15*Math.sin(time*5));ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(L+5,0);ctx.stroke();ctx.globalCompositeOperation='source-over'}
  ctx.fillStyle=col(o,B&&B.c||BLADE[P.sword]);ctx.beginPath();ctx.moveTo(4,-wd);ctx.lineTo(L,-wd*.7);ctx.lineTo(L+7,0);ctx.lineTo(L,wd*.7);ctx.lineTo(4,wd);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(5,-1.7,L-6,1);if(B&&B.rune){ctx.fillStyle=B.rune;for(let x=10;x<L-4;x+=7)ctx.fillRect(x,.2,3,1.2)}}
 else if(k.w==='axe'){ctx.strokeStyle=col(o,'#5a3d28');ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(30,0);ctx.stroke();ctx.fillStyle=col(o,'#a3a8ad');ctx.beginPath();ctx.moveTo(24,-2);ctx.quadraticCurveTo(30,-14,38,-12);ctx.quadraticCurveTo(34,-2,38,8);ctx.quadraticCurveTo(30,8,24,2);ctx.closePath();ctx.fill()}
 else if(k.w==='bow'){ctx.strokeStyle=col(o,'#6b4a2c');ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(-8,0,16,-1.15,1.15);ctx.stroke();const pull=o.st==='wind'?9*(1-o.t/o.windT):0,ex=-8+16*Math.cos(1.15),ey=16*Math.sin(1.15);ctx.strokeStyle='rgba(235,230,215,.75)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ex,-ey);ctx.lineTo(ex-pull,0);ctx.lineTo(ex,ey);ctx.stroke();if(pull){ctx.strokeStyle='#d8cdb6';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(ex-pull,0);ctx.lineTo(ex-pull+30,0);ctx.stroke()}}
 else if(k.w==='club'){ctx.fillStyle=col(o,'#5a3a26');ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(34,-7);ctx.quadraticCurveTo(42,0,34,7);ctx.lineTo(-4,2);ctx.closePath();ctx.fill();ctx.fillStyle='#b8b0a0';for(const x of[20,28,34]){ctx.beginPath();ctx.arc(x,-4,1.6,0,TAU);ctx.arc(x,4,1.6,0,TAU);ctx.fill()}}
 else if(k.w==='staff'){ctx.rotate(-wa);ctx.strokeStyle=col(o,'#5a4030');ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(0,-34);ctx.stroke();ctx.fillStyle=k.orb||'#fff';ctx.beginPath();ctx.arc(0,-37,4.2,0,TAU);ctx.fill()}
 ctx.restore()}
// worn gear (set by the hero mod on LOOK.player): a breastplate with pauldrons, and four kinds of helmet
function armorPiece(o,A,OL){const c=col(o,A.c),t=col(o,A.t);
 ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-8,-36);ctx.quadraticCurveTo(-9.5,-27,-7.5,-21);ctx.lineTo(7.5,-21);ctx.quadraticCurveTo(9.5,-27,8,-36);ctx.quadraticCurveTo(0,-38.5,-8,-36);ctx.closePath();ctx.fill();if(OL)ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.16)';ctx.beginPath();ctx.moveTo(-8,-36);ctx.quadraticCurveTo(-9.5,-27,-7.5,-21);ctx.lineTo(-2,-21);ctx.quadraticCurveTo(-3,-29,-1,-37);ctx.closePath();ctx.fill();
 ctx.strokeStyle=t;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(0,-37);ctx.lineTo(0,-22);ctx.moveTo(-7.5,-21.6);ctx.lineTo(7.5,-21.6);ctx.stroke();
 if(A.pl){for(const x of[-9,7.5]){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,-36,5.2,3.6,x<0?-.35:.35,0,TAU);ctx.fill();if(OL){ctx.strokeStyle='rgba(14,9,14,.5)';ctx.lineWidth=1.2;ctx.stroke()}ctx.fillStyle=t;ctx.fillRect(x-3.5,-35,7,1.2)}}
 if(A.core&&!(o.flash>0)){const p=.7+.3*Math.sin(time*4);ctx.fillStyle=A.core;ctx.globalAlpha*=p;ctx.beginPath();ctx.moveTo(0,-33);ctx.lineTo(3,-29.5);ctx.lineTo(0,-26);ctx.lineTo(-3,-29.5);ctx.closePath();ctx.fill();ctx.globalAlpha/=p}
 if(OL){ctx.strokeStyle='rgba(14,9,14,.5)';ctx.lineWidth=1.2}}
function helmPiece(o,H,OL){const c=col(o,H.c),t=col(o,H.t);
 if(H.k===1){ctx.fillStyle=c;ctx.beginPath();ctx.arc(1,-47,8.4,Math.PI,Math.PI*2);ctx.lineTo(10.5,-47.6);ctx.lineTo(-7.4,-47);ctx.closePath();ctx.fill();if(OL)ctx.stroke();ctx.fillStyle=t;ctx.fillRect(-7.6,-49,18.4,1.8)}
 else if(H.k===2||H.k===3){ctx.fillStyle=c;ctx.beginPath();ctx.arc(1,-47,9,Math.PI,Math.PI*2);ctx.lineTo(10,-47.4);ctx.lineTo(2.6,-47.4);ctx.quadraticCurveTo(-2,-45,-3.5,-38.5);ctx.lineTo(-8.4,-39.5);ctx.closePath();ctx.fill();if(OL)ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.ellipse(-2,-52,4,2.2,-.4,0,TAU);ctx.fill();ctx.fillStyle=t;ctx.fillRect(-8,-49,18,1.8);ctx.fillRect(7.2,-49,1.7,5.6);
  if(H.k===3){ctx.strokeStyle=t;ctx.lineWidth=3.2;ctx.lineCap='round';const w=Math.sin(time*3+o.x*.01)*1.2;ctx.beginPath();ctx.moveTo(2,-55.5);ctx.quadraticCurveTo(-6,-62+w,-14,-55+w);ctx.stroke();ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-12,-56+w);ctx.lineTo(-16,-50+w);ctx.stroke()}
  if(OL){ctx.strokeStyle='rgba(14,9,14,.5)';ctx.lineWidth=1.2}}
 else if(H.k===4){if(o.hood!==false){ctx.fillStyle=col(o,LOOK.player.hood);ctx.beginPath();ctx.arc(0,-46,9.6,Math.PI*.8,Math.PI*1.95);ctx.lineTo(4,-50);ctx.quadraticCurveTo(-2,-46,-3,-40);ctx.lineTo(-11,-33);ctx.closePath();ctx.fill();if(OL)ctx.stroke()}
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-8.5,-49);ctx.lineTo(-7,-56);ctx.lineTo(-3.5,-51.5);ctx.lineTo(1,-59);ctx.lineTo(5,-51.5);ctx.lineTo(8.5,-56);ctx.lineTo(10,-49);ctx.closePath();ctx.fill();if(OL)ctx.stroke();
  if(!(o.flash>0)){const p=.75+.25*Math.sin(time*6);ctx.fillStyle=H.t;ctx.globalAlpha*=p;ctx.beginPath();ctx.arc(1,-51.5,1.8,0,TAU);ctx.fill();ctx.globalAlpha/=p}}}
function tunicGr(k){let g=k._tg;if(!g){const c=k.tunic;g=k._tg=ctx.createLinearGradient(-9,0,9,0);g.addColorStop(0,shade(c,.2));g.addColorStop(.55,c);g.addColorStop(1,shade(c,-.3))}return g}
function humanoid(o,k,wa){
 const s=k.s||1;ctx.save();ctx.translate(o.x,o.y*ISO);shadowC(15*s,5.5*s);deathFade(o);if(o===P&&time<P.iframes&&P.dashT>0)ctx.globalAlpha=.55;ctx.scale(o.face*s,s);
 const OL=Q.fin&&!(o.flash>0);if(OL){ctx.strokeStyle='rgba(14,9,14,.5)';ctx.lineWidth=1.2}
 const mv=o.moving?1:0,sw=Math.sin(o.phase)*mv,bob=mv?-Math.abs(Math.cos(o.phase))*2.2:Math.sin(time*2.1+o.x*.01)*.7;
 ctx.fillStyle=col(o,k.leg||'#2a2730');ctx.fillRect(-6+sw*3.5,-13,5,13);ctx.fillRect(1-sw*3.5,-13,5,13);if(OL){ctx.strokeRect(-6+sw*3.5,-13,5,13);ctx.strokeRect(1-sw*3.5,-13,5,13)}
 if(k.boots){const B=k.boots;for(const x of[-6.6+sw*3.5,.4-sw*3.5]){ctx.fillStyle=col(o,B.c);ctx.fillRect(x,-7,6.2,7);ctx.fillRect(x+1.5,-1.5,6,1.5);ctx.fillStyle=col(o,B.t);ctx.fillRect(x-.3,-8.2,6.8,2)}}
 ctx.translate(0,bob);
 ctx.fillStyle=col(o,k.cloak2);ctx.beginPath();ctx.moveTo(-10,-35);ctx.quadraticCurveTo(-17-sw*1.5-(mv?0:Math.sin(time*1.7+o.x*.01)*.9),-19,-14-sw*2.5,-8);ctx.lineTo(3,-10);ctx.lineTo(6,-35);ctx.closePath();ctx.fill();if(OL)ctx.stroke();
 ctx.fillStyle=o.flash>0?'#fff':tunicGr(k);ctx.beginPath();ctx.moveTo(-9,-37);ctx.quadraticCurveTo(-11,-22,-9,-11);ctx.lineTo(9,-11);ctx.quadraticCurveTo(11,-22,9,-37);ctx.closePath();ctx.fill();if(OL)ctx.stroke();
 ctx.fillStyle=col(o,k.cloak);ctx.beginPath();ctx.moveTo(-10.5,-38);ctx.quadraticCurveTo(0,-42.5,10,-38);ctx.lineTo(7,-28);ctx.quadraticCurveTo(-2,-31,-11.5,-26);ctx.closePath();ctx.fill();if(OL)ctx.stroke();
 ctx.fillStyle=col(o,k.belt||'#6a4a2c');ctx.fillRect(-9.5,-20,19,3);
 if(k.armor)armorPiece(o,k.armor,OL);
 ctx.fillStyle=col(o,k.skin||'#e2c29c');ctx.beginPath();ctx.arc(1,-45,7.5,0,TAU);ctx.fill();if(OL){ctx.stroke();ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();ctx.ellipse(-1.8,-47.5,3.2,2.2,-.5,0,TAU);ctx.fill()}
 if(k.helm)helmPiece(o,k.helm,OL);else if(k.hood){ctx.fillStyle=col(o,k.hood);ctx.beginPath();ctx.arc(0,-46,9.6,Math.PI*.8,Math.PI*1.95);ctx.lineTo(4,-50);ctx.quadraticCurveTo(-2,-46,-3,-40);ctx.lineTo(-11,-33);ctx.closePath();ctx.fill();if(OL)ctx.stroke()}
 if(k.horns){ctx.fillStyle=col(o,'#2a1e18');ctx.beginPath();ctx.moveTo(-5,-50);ctx.quadraticCurveTo(-12,-56,-9,-63);ctx.quadraticCurveTo(-8,-55,-1,-52);ctx.closePath();ctx.moveTo(4,-51);ctx.quadraticCurveTo(10,-58,7,-64);ctx.quadraticCurveTo(12,-56,8,-49);ctx.closePath();ctx.fill()}
 if(k.ribs&&!(o.flash>0)){ctx.strokeStyle='rgba(60,50,40,.55)';ctx.lineWidth=1.3;ctx.beginPath();for(let r=0;r<4;r++){ctx.moveTo(-7,-33+r*5);ctx.quadraticCurveTo(0,-31+r*5,7,-33+r*5)}ctx.moveTo(0,-36);ctx.lineTo(0,-16);ctx.stroke()}
 if(k.crown){ctx.fillStyle=col(o,k.crown);ctx.beginPath();ctx.moveTo(-8,-52);ctx.lineTo(-8,-58);ctx.lineTo(-4,-55);ctx.lineTo(0,-61);ctx.lineTo(4,-55);ctx.lineTo(8,-58);ctx.lineTo(8,-52);ctx.closePath();ctx.fill()}
 ctx.fillStyle=k.eye||'#16110f';ctx.fillRect(4,-46.5,2,2.2);if(k.eye){ctx.fillRect(0,-46.5,2,2.2)}
 if(k.w)weapon(o,k,wa);
 ctx.restore()}
function localAngle(o,a){return Math.atan2(Math.sin(a)*ISO,Math.cos(a)*o.face)}
const LOOK={raider:{cloak:'#5e2b25',cloak2:'#43201c',tunic:'#6e4632',hood:'#3b1d1a',w:'axe'},archer:{cloak:'#33502f',cloak2:'#253b22',tunic:'#5a5a3a',hood:'#28401f',w:'bow'},brute:{cloak:'#3a2a26',cloak2:'#2a1d1a',tunic:'#5a4038',skin:'#8a5a4a',horns:1,w:'club',s:1.4,leg:'#2a201c'},troll:{cloak:'#d4dde6',cloak2:'#a9b6c4',tunic:'#8796a6',skin:'#9db2c3',horns:1,w:'club',s:1.5,leg:'#4a5664'},skel:{cloak:'#4a4238',cloak2:'#38322b',tunic:'#cfc6ac',skin:'#e6dec6',leg:'#cfc6ac',belt:'#5a4a3a',w:'axe',ribs:1,eye:'#ff6a4a'},skelarch:{cloak:'#3e4436',cloak2:'#2e3328',tunic:'#cfc6ac',skin:'#e6dec6',leg:'#cfc6ac',belt:'#4a3a2a',w:'bow',ribs:1,eye:'#ff6a4a'},lich:{cloak:'#3a2a4e',cloak2:'#2a1e3a',tunic:'#4a3a5e',hood:'#2a1e3a',skin:'#e6dec6',leg:'#2a2030',w:'staff',orb:'#c9a0ff',eye:'#c9a0ff',s:1.6,crown:'#d9b45a',ribs:1},ilich:{cloak:'#a9c0d6',cloak2:'#7f97ad',tunic:'#5a6e84',hood:'#c6d4e2',skin:'#e6eef4',w:'staff',orb:'#a8ecff',eye:'#8fe8ff',s:1.6,crown:'#bfe6ff',ribs:1},exec:{cloak:'#3a1414',cloak2:'#2a0e0e',tunic:'#4a2a22',hood:'#1a0a0a',skin:'#8a5a4a',w:'club',s:2,leg:'#2a1a16',eye:'#ff5030'},starknight:{cloak:'#2a2238',cloak2:'#1c1628',tunic:'#3a3450',leg:'#1c1828',skin:'#cfc6e0',w:'sword',eye:'#e0b0ff',helm:{k:2,c:'#4a4260',t:'#c9a0ff'},armor:{c:'#5a5274',t:'#c9a0ff',pl:1,core:'#e0b0ff'},boots:{c:'#2a2438',t:'#8a7ab8'},blade:{c:'#e6dcff',glow:'#c07cff',len:38,guard:'#8a6ad8'}},starcaster:{cloak:'#3a2a5e',cloak2:'#2a1e46',tunic:'#4a3a6e',hood:'#2a1e46',skin:'#d8cce8',w:'staff',orb:'#e0b0ff',eye:'#e0b0ff'},kair:{cloak:'#1f5c66',cloak2:'#153f46',tunic:'#3a3a54',hood:'#22656f',skin:'#cfc0dc',belt:'#c89a48',w:'sword',s:1.6,eye:'#e0b0ff',armor:{c:'#3a3450',t:'#c9a0ff',pl:1,core:'#e0b0ff'},boots:{c:'#2a2438',t:'#8a7ab8'},blade:{c:'#efe2ff',glow:'#c07cff',len:40,guard:'#8a6ad8',rune:'#e0b0ff'}},voidlich:{cloak:'#1a1430',cloak2:'#120e22',tunic:'#2a2244',hood:'#120e22',skin:'#cfc6e0',leg:'#1a1428',w:'staff',orb:'#e0b0ff',eye:'#e0b0ff',s:1.6,crown:'#8a6ad8',ribs:1},player:{cloak:'#1f5c66',cloak2:'#153f46',tunic:'#2c4a64',hood:'#22656f',skin:'#ecccA6',belt:'#c89a48',w:'sword'}};
function enemyWA(e){if(e.d.ranged)return localAngle(e,e.aim);if(e.st==='wind'){const p=1-e.t/e.windT;return lerp(.9,-2.1,easeOut(p))}if(e.st==='rec'&&e.d.rec-e.t<.16)return lerp(-2.1,1.5,(e.d.rec-e.t)/.16);if(e.d.ranged&&(e.st==='chase'))return localAngle(e,e.aim);return .9}
function drawWolf(e){const s=e.d.s||1,bossy=e.boss;ctx.save();ctx.translate(e.x,e.y*ISO);shadowC(22*s,7*s);deathFade(e);ctx.scale(e.face*s,s);
 const mv=e.moving?1:0,ph=e.phase*1.4,crouch=e.st==='wind'?easeOut(1-e.t/e.windT)*5:0,fur=e.d.fur||(bossy?'#3b3f4a':'#6b7280'),dark=e.d.dark||(bossy?'#24272e':'#474c56');
 ctx.translate(0,crouch);ctx.strokeStyle=col(e,dark);ctx.lineWidth=3.4;ctx.lineCap='round';
 for(const[x,o]of[[-12,0],[-7,2],[9,1],[14,3]]){const sw=Math.sin(ph+o)*5*mv;ctx.beginPath();ctx.moveTo(x,-10-crouch*.5);ctx.lineTo(x+sw,-crouch);ctx.stroke()}
 ctx.strokeStyle=col(e,fur);ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(-16,-15);ctx.quadraticCurveTo(-26,-16,-29,-24+Math.sin(time*6+e.x)*2);ctx.stroke();
 ctx.fillStyle=col(e,fur);ctx.beginPath();ctx.ellipse(0,-15,18,8.5,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(0,-11,15,4.5,0,0,TAU);ctx.fill();
 if(bossy){ctx.fillStyle=col(e,'#d8dde6');ctx.beginPath();ctx.ellipse(9,-19,9,10,.3,0,TAU);ctx.fill()}
 ctx.fillStyle=col(e,fur);ctx.beginPath();ctx.ellipse(16,-21,8,7,0,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(23,-19,6.5,3.8,0,0,TAU);ctx.fill();
 ctx.beginPath();ctx.moveTo(11,-26);ctx.lineTo(13,-34);ctx.lineTo(17,-27);ctx.moveTo(16,-27);ctx.lineTo(19.5,-33.5);ctx.lineTo(21,-25.5);ctx.fill();
 ctx.fillStyle='#14110f';ctx.beginPath();ctx.arc(29,-19.5,1.7,0,TAU);ctx.fill();
 ctx.fillStyle=e.d.eye||(e.st==='idle'?'#ffd36a':'#ff4a3a');ctx.beginPath();ctx.arc(18.5,-23,1.6,0,TAU);ctx.fill();ctx.restore()}
function drawGolem(e){const s=e.d.s||1,big=e.boss;ctx.save();ctx.translate(e.x,e.y*ISO);shadowC(24*s,8*s,.36);deathFade(e);ctx.scale(e.face*s,s);
 const b=e.d.gb||(big?'#77705f':'#7d786c'),l=e.d.gl||(big?'#b7ad8f':'#a8a292'),dk=e.d.gb?shade(e.d.gb,-.35):'#4a463e',mv=e.moving?1:0,sw=Math.sin(e.phase)*mv,raise=e.st==='wind'?easeOut(1-e.t/e.windT)*16:e.st==='rec'&&e.d.rec-e.t<.12?-4:0;
 ctx.fillStyle=col(e,dk);ctx.fillRect(-13+sw*3,-15,10,15);ctx.fillRect(3-sw*3,-15,10,15);
 ctx.translate(0,mv?-Math.abs(Math.cos(e.phase))*1.5:0);
 ctx.fillStyle=col(e,shade(b,-.3));ctx.fillRect(-26,-45-raise,10,27);
 ctx.fillStyle=col(e,b);ctx.beginPath();ctx.moveTo(-17,-14);ctx.lineTo(-20,-40);ctx.lineTo(-9,-50);ctx.lineTo(11,-50);ctx.lineTo(20,-40);ctx.lineTo(17,-14);ctx.closePath();ctx.fill();
 ctx.fillStyle=col(e,l);ctx.globalAlpha*=.6;ctx.beginPath();ctx.moveTo(-17,-14);ctx.lineTo(-20,-40);ctx.lineTo(-9,-50);ctx.lineTo(-2,-50);ctx.lineTo(-4,-14);ctx.closePath();ctx.fill();ctx.globalAlpha/=.6;
 ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();ctx.moveTo(8,-50);ctx.lineTo(11,-50);ctx.lineTo(20,-40);ctx.lineTo(17,-14);ctx.lineTo(8,-14);ctx.closePath();ctx.fill();
 ctx.fillStyle=col(e,b);ctx.fillRect(-8,-64,17,15);ctx.fillStyle=col(e,l);ctx.fillRect(-8,-64,17,3);
 const rc=e.d.gr||(big?'#ffd36a':'#8fe8ff');ctx.fillStyle=rc;ctx.fillRect(2,-58.5,6,3);
 ctx.strokeStyle=rc;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(4.5,-32);ctx.lineTo(0,-25);ctx.lineTo(-4.5,-32);ctx.closePath();ctx.stroke();
 ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-44);ctx.lineTo(-7,-36);ctx.lineTo(-10,-28);ctx.stroke();
 ctx.fillStyle=col(e,b);ctx.fillRect(16,-47-raise,11,28);ctx.fillStyle=col(e,l);ctx.fillRect(16,-21-raise,11,8);
 ctx.restore()}
function drawImp(e){ctx.save();ctx.translate(e.x,e.y*ISO);shadowC(12,4,.28);deathFade(e);ctx.translate(0,-20+Math.sin(time*5+e.x)*3);ctx.scale(e.face,1);
 const f=Math.sin(time*22+e.x)*5;ctx.fillStyle=col(e,'#3a1a1e');ctx.beginPath();ctx.moveTo(-4,-14);ctx.lineTo(-22,-26-f);ctx.lineTo(-17,-16+f*.3);ctx.lineTo(-14,-9);ctx.closePath();ctx.fill();
 ctx.strokeStyle=col(e,'#2a1a14');ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-5);ctx.quadraticCurveTo(-16,2,-19,-7);ctx.stroke();
 ctx.fillStyle=col(e,'#b8402a');ctx.beginPath();ctx.arc(0,-12,10,0,TAU);ctx.fill();ctx.fillStyle=col(e,'#ef7a3a');ctx.beginPath();ctx.arc(2.5,-9,5.5,0,TAU);ctx.fill();
 ctx.fillStyle=col(e,'#2a1a14');ctx.beginPath();ctx.moveTo(-5,-19);ctx.lineTo(-8,-30);ctx.lineTo(-1,-21);ctx.moveTo(3,-21);ctx.lineTo(6,-31);ctx.lineTo(7.5,-18);ctx.fill();
 ctx.fillStyle='#ffe27a';ctx.fillRect(3,-15,2.6,2.6);ctx.fillRect(7.4,-15,2,2.6);
 ctx.fillStyle=col(e,'#3a1a1e');ctx.beginPath();ctx.moveTo(2,-13);ctx.lineTo(14,-24+f);ctx.lineTo(10,-11);ctx.closePath();ctx.fill();ctx.restore()}
function drawEmber(e){const s=e.d.s;ctx.save();ctx.translate(e.x,e.y*ISO);shadowC(22*s,7*s,.35);deathFade(e);ctx.translate(0,-10+Math.sin(time*2.4)*4);ctx.scale(e.face*s,s);
 ctx.fillStyle=col(e,'#2a171c');ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(-12,-40);ctx.lineTo(-8,-48);ctx.lineTo(8,-48);ctx.lineTo(12,-40);ctx.lineTo(16,0);const w=Math.sin(time*5)*2;ctx.quadraticCurveTo(8,4+w,0,-1);ctx.quadraticCurveTo(-8,4-w,-16,0);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.06)';ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(-12,-40);ctx.lineTo(-8,-48);ctx.lineTo(-2,-48);ctx.lineTo(-4,0);ctx.fill();
 ctx.strokeStyle='#ff7a2a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(1,-46);ctx.lineTo(1,-2);ctx.moveTo(-15,-2);ctx.lineTo(15,-2);ctx.stroke();
 ctx.fillStyle=col(e,'#3a2228');ctx.beginPath();ctx.moveTo(-13,-44);ctx.lineTo(-19,-52);ctx.lineTo(-8,-48);ctx.moveTo(12,-44);ctx.lineTo(18,-52);ctx.lineTo(8,-48);ctx.fill();
 ctx.fillStyle=col(e,'#170c10');ctx.beginPath();ctx.arc(1,-56,9,0,TAU);ctx.fill();ctx.fillStyle='#ffd27a';ctx.fillRect(2,-58,2.6,2);ctx.fillRect(6.2,-58,2.2,2);ctx.restore()}
// frost wraith (and, scaled up with an ice crown, the Frost Pass boss): a hovering hooded robe that fades out at the hem
function drawWraith(e){const s=e.d.s||1,bossy=e.boss;ctx.save();ctx.translate(e.x,e.y*ISO);shadowC(14*s,5*s,.25);deathFade(e);ctx.translate(0,-12*s+Math.sin(time*3+e.x*.01)*4);ctx.scale(e.face*s,s);
 const w=Math.sin(time*6+e.x)*2.5,body=col(e,bossy?'#5d7fa8':'#8fb2d4'),dk=col(e,bossy?'#2c4566':'#4f739a'),gr=ctx.createLinearGradient(0,-44,0,10);gr.addColorStop(0,body);gr.addColorStop(.7,rgba(body,.75));gr.addColorStop(1,rgba(body,0));
 ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(-11,-40);ctx.quadraticCurveTo(-17,-14,-13+w,8);ctx.lineTo(-6,1);ctx.lineTo(-2+w*.5,10);ctx.lineTo(3,1);ctx.lineTo(9-w,9);ctx.quadraticCurveTo(15,-16,10,-40);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.moveTo(-11,-40);ctx.quadraticCurveTo(-17,-14,-13+w,8);ctx.lineTo(-6,1);ctx.quadraticCurveTo(-6,-20,-3,-40);ctx.closePath();ctx.fill();
 const ra=e.st==='wind'?-1.1+Math.sin(time*20)*.1:.35;ctx.strokeStyle=dk;ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(7,-33);ctx.lineTo(7+Math.cos(ra)*15,-33+Math.sin(ra)*15);ctx.stroke();
 ctx.fillStyle=dk;ctx.beginPath();ctx.arc(0,-45,10.5,Math.PI*.8,Math.PI*2.2);ctx.quadraticCurveTo(7,-31,0,-33);ctx.quadraticCurveTo(-7,-31,-10,-39);ctx.closePath();ctx.fill();
 ctx.fillStyle='#0b1220';ctx.beginPath();ctx.ellipse(2.5,-43,6.2,7,0,0,TAU);ctx.fill();ctx.fillStyle='#c8f6ff';ctx.fillRect(1.4,-45,2.4,2);ctx.fillRect(5.4,-45,2.2,2);
 if(bossy){ctx.fillStyle=col(e,'#e2f6ff');for(const[x,h]of[[-9,9],[-4,14],[1,18],[6,13],[10,8]]){ctx.beginPath();ctx.moveTo(x-3,-53);ctx.lineTo(x,-53-h);ctx.lineTo(x+3,-53);ctx.closePath();ctx.fill()}}
 ctx.restore()}
function drawEnemy(e){const t=e.d.draw;
 if(t==='wolf')drawWolf(e);else if(t==='golem')drawGolem(e);else if(t==='imp')drawImp(e);else if(t==='ember')drawEmber(e);else if(t==='wraith')drawWraith(e);else humanoid(e,LOOK[t],enemyWA(e));
 if(!e.boss&&!e.dead&&e.showHp>0){const s=e.d.s||1,y=e.y*ISO-e.d.h*s-12,w=30;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(e.x-w/2-1,y-1,w+2,5);ctx.fillStyle='#e0605e';ctx.fillRect(e.x-w/2,y,w*clamp(e.hp/e.max,0,1),3)}}
function drawPlayer(){let wa;
 if(P.spinT>0)wa=time*26;else if(P.atkT>0){const pr=1-P.atkT/P.atkDur,span=P.combo===3?2.8:2.1,a0=P.dir-P.swingSide*span/2;wa=localAngle(P,a0+P.swingSide*span*easeOut(pr))}else wa=P.moving?.75:.95;
 if(P.dead){ctx.save();ctx.translate(P.x,P.y*ISO);shadowC(18,6);ctx.globalAlpha=.6;ctx.rotate(P.face*1.3);ctx.translate(0,8);humanoidAt();ctx.restore();return}
 for(const g of ghosts){ctx.save();ctx.globalAlpha=.42*(1-g.t/.24);humanoid(g,LOOK.player,.95);ctx.restore()}
 if(P.lz>0){ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(P.x,P.y*ISO,16,6,0,0,TAU);ctx.fill();ctx.save();ctx.translate(0,-P.lz);humanoid(P,LOOK.player,-1.9);ctx.restore();return}
 humanoid(P,LOOK.player,wa)}
// the heroine as she looks now, drawn into another canvas (the hero tab's portrait)
function portrait(c){const o=ctx,g=c.getContext('2d');ctx=g;try{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);const k=c.height/92;g.setTransform(k,0,0,k,c.width*.4,c.height*.84);
 humanoid({x:0,y:0,face:1,moving:false,phase:0,flash:0},LOOK.player,.95)}finally{ctx=o}}
function humanoidAt(){const o={x:0,y:0,face:P.face,moving:false,phase:0,flash:0};humanoid(o,LOOK.player,.9)}
function drawNpc(){const n=Z.npc,o=n._o||(n._o={x:n.x,y:n.y,face:-1,moving:false,phase:0,flash:0});o.face=P.x>n.x?1:-1;humanoid(o,n.look,.9)}
function drawFireBase(){const f=camp.fire;ctx.save();ctx.translate(f.x,f.y*ISO);ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,0,22,8,0,0,TAU);ctx.fill();ctx.fillStyle='#55504a';for(let i=0;i<8;i++){const a=i/8*TAU;ctx.beginPath();ctx.ellipse(Math.cos(a)*17,Math.sin(a)*6,4.5,3,0,0,TAU);ctx.fill()}ctx.strokeStyle='#4a3020';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-11,1);ctx.lineTo(10,-5);ctx.moveTo(-10,-5);ctx.lineTo(11,1);ctx.stroke();ctx.restore()}
function drawPortalBase(){const p=Z.portal,[b,l]=Z.pal.rock;ctx.save();ctx.translate(p.x,p.y*ISO);ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,2,66,20,0,0,TAU);ctx.fill();ctx.fillStyle=shade(b,-.2);ctx.beginPath();ctx.ellipse(0,0,56,16,0,0,TAU);ctx.fill();ctx.fillStyle=b;ctx.beginPath();ctx.ellipse(0,-4,50,13,0,0,TAU);ctx.fill();
 ctx.fillStyle=b;ctx.fillRect(-48,-96,17,94);ctx.fillRect(31,-96,17,94);ctx.fillStyle=l;ctx.globalAlpha=.55;ctx.fillRect(-48,-96,6,94);ctx.fillRect(31,-96,6,94);ctx.globalAlpha=1;
 ctx.fillStyle=shade(b,-.1);ctx.beginPath();ctx.moveTo(-54,-88);ctx.quadraticCurveTo(0,-128,54,-88);ctx.lineTo(54,-76);ctx.quadraticCurveTo(0,-112,-54,-76);ctx.closePath();ctx.fill();
 if(!portalOpen()){ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,-48,27,40,0,0,TAU);ctx.fill()}ctx.restore()}
function drawPick(k){const y=k.y*ISO,z=k.z+3+Math.sin(time*4+k.ph)*2*(k.z===0);ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(k.x,y,6,2.4,0,0,TAU);ctx.fill();ctx.save();ctx.translate(k.x,y-z-5);
 if(k.kind==='gold'){ctx.fillStyle='#b8862a';ctx.beginPath();ctx.ellipse(0,1,5.5,5,0,0,TAU);ctx.fill();ctx.fillStyle='#f2cc63';ctx.beginPath();ctx.ellipse(0,0,5.5,5,0,0,TAU);ctx.fill();ctx.fillStyle='#fff3c0';ctx.fillRect(-2,-2.5,2,2)}
 else if(k.kind==='herb'){ctx.fillStyle='#5aa048';ctx.beginPath();ctx.ellipse(-2,0,6,3,-.6,0,TAU);ctx.ellipse(3,-1,6,3,.6,0,TAU);ctx.fill();ctx.fillStyle='#f4f0ff';ctx.beginPath();ctx.arc(0,-3,2,0,TAU);ctx.fill()}
 else if(k.kind==='wood'){ctx.fillStyle='#7a5434';ctx.fillRect(-7,-3,14,6);ctx.fillStyle='#d1a46c';ctx.beginPath();ctx.ellipse(7,0,2,3,0,0,TAU);ctx.fill()}
 else if(k.kind==='ore'){ctx.fillStyle='#5aa8d8';ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(0,-8);ctx.lineTo(5,3);ctx.closePath();ctx.fill();ctx.fillStyle='#e0f6ff';ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(0,-8);ctx.lineTo(0,3);ctx.fill()}
 else if(ITEM[k.kind]){const it=ITEM[k.kind];if(it.drawPick)it.drawPick(ctx,k);else{ctx.fillStyle=shade(it.color||'#cccccc',-.35);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(6,0);ctx.lineTo(0,6);ctx.lineTo(-6,0);ctx.closePath();ctx.fill();ctx.fillStyle=it.color||'#cccccc';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(6,0);ctx.lineTo(0,1);ctx.lineTo(-6,0);ctx.closePath();ctx.fill()}}
 else{ctx.fillStyle='#e0607a';ctx.beginPath();ctx.arc(0,0,5,0,TAU);ctx.fill();ctx.fillStyle='#cfc6b0';ctx.fillRect(-1.6,-8,3.2,4)}
 ctx.restore()}
function drawNode(n){if(!n.alive)return;const s=sprite(`${zoneId}:${n.type}`,PD[n.type],g=>DRAW[n.type](g,rng(Z.seed+5),Z.pal),1);blit(s,n.x,n.y*ISO);
 if(useTarget&&useTarget.o===n){ctx.strokeStyle=rgba('#e8c27a',.55+Math.sin(time*6)*.25);ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(n.x,n.y*ISO,30,11,0,0,TAU);ctx.stroke()}}
function drawObj(o){shO=o;switch(o.dk){
 case'prop':blit(propSprite(o.type,o.v),o.x,o.y*ISO,o.s);break;
 case'enemy':drawEnemy(o);break;
 case'player':drawPlayer();break;
 case'npc':drawNpc();break;
 case'node':drawNode(o);break;
 case'pick':drawPick(o);break;
 case'tent':blit(sprite(`${zoneId}:tent`,PD.tent,g=>DRAW.tent(g),1),o.x,o.y*ISO);break;
 case'fire':drawFireBase();break;
 case'portal':drawPortalBase();break;
 case'dgw':blit(wallSprite(o),o.tx*DT,(o.ty+1)*DT*ISO);if(o.cr&&!o.cr.open)drawCrack(o);break;
 case'dgo':drawDgObj(o);break;
 case'gate':drawGate();break;
 case'mod':{const m=o._m;if(m&&m.off)break;const t=performance.now();ctx.save();try{o.draw(ctx,o);m&&modOk(m,'odraw')}catch(e){m?modFail(m,'odraw',e):console.error(e)}ctx.restore();if(m)m._ms+=performance.now()-t}ctx.globalAlpha=1;break}}
function drawTele(e){const D=e.d,s=D.s||1,p=1-e.t/e.windT;ctx.save();ctx.translate(e.x,e.y*ISO);ctx.scale(1,ISO);
 const fillA=.1+.18*p,c='255,70,55';
 if(e.atk==='melee'){const R=D.range+e.r*.4+P.r;ctx.fillStyle=`rgba(${c},${fillA})`;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,e.aim-1.05,e.aim+1.05);ctx.closePath();ctx.fill();ctx.fillStyle=`rgba(${c},.28)`;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R*p,e.aim-1.05,e.aim+1.05);ctx.closePath();ctx.fill()}
 else if(e.atk==='lunge'){ctx.rotate(e.aim);const L=e.lunge+e.r;ctx.fillStyle=`rgba(${c},${fillA})`;ctx.fillRect(0,-e.r,L,e.r*2);ctx.fillStyle=`rgba(${c},.3)`;ctx.fillRect(0,-e.r,L*p,e.r*2)}
 else if(e.atk==='slam'){const R=110*s+20;ctx.fillStyle=`rgba(${c},${fillA*.8})`;ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill();ctx.strokeStyle=`rgba(${c},.55)`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,R*p,0,TAU);ctx.stroke()}
 else if(e.atk==='spikes'){for(const q of e.spk||[]){const x=q.x-e.x,y=q.y-e.y;ctx.fillStyle=`rgba(${c},${fillA})`;ctx.beginPath();ctx.arc(x,y,SPK_R,0,TAU);ctx.fill();ctx.strokeStyle=e.d.spk==='star'?`rgba(214,170,255,${.4+.5*p})`:`rgba(160,225,255,${.4+.5*p})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,SPK_R*p,0,TAU);ctx.stroke()}}
 else if(e.atk==='nova'){ctx.strokeStyle=`rgba(${c},${.25+.4*p})`;ctx.lineWidth=3;for(let k=0;k<14;k++){const a=k/14*TAU;ctx.beginPath();ctx.moveTo(Math.cos(a)*30,Math.sin(a)*30);ctx.lineTo(Math.cos(a)*(30+120*p),Math.sin(a)*(30+120*p));ctx.stroke()}}
 else{const n=e.atk==='fan'?5:1;ctx.strokeStyle=`rgba(${c},${.2+.45*p})`;ctx.lineWidth=2;for(let k=0;k<n;k++){const a=e.aim+(n>1?(k-2)*.21:0);ctx.beginPath();ctx.moveTo(Math.cos(a)*20,Math.sin(a)*20);ctx.lineTo(Math.cos(a)*(D.range+40),Math.sin(a)*(D.range+40));ctx.stroke()}}
 ctx.restore()}
function portalColor(){return GLOW[Z.portalCol]}
function emissive(vis){
 ctx.globalCompositeOperation='lighter';
 const f=camp.fire,fl=Math.sin(time*13)*.5+Math.sin(time*7.3)*.5;
 if(vis(f.x,f.y)){glow(f.x,f.y*ISO-14,70+fl*6,'fire',.55);ctx.globalAlpha=1;for(const[c,h,w,o]of[['#ff5a20',30,13,0],['#ffa040',24,10,1.7],['#ffe8a0',15,6,3.1]]){const hh=h+Math.sin(time*11+o)*4;ctx.fillStyle=c;ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(f.x-w,f.y*ISO-3);ctx.quadraticCurveTo(f.x-w*.9,f.y*ISO-hh*.6,f.x+Math.sin(time*9+o)*3,f.y*ISO-hh);ctx.quadraticCurveTo(f.x+w*.9,f.y*ISO-hh*.6,f.x+w,f.y*ISO-3);ctx.fill()}}
 const po=Z.portal;if(vis(po.x,po.y)){const open=portalOpen(),c=portalColor(),y=po.y*ISO-48;
  if(open){glow(po.x,y,90,Z.portalCol,.55);ctx.save();ctx.translate(po.x,y);ctx.scale(1,1.45);for(let k=0;k<4;k++){ctx.strokeStyle=rgba(c,.5);ctx.lineWidth=3;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(0,0,8+k*5.5,time*(2+k*.7)+k,time*(2+k*.7)+k+2.2);ctx.stroke()}ctx.restore();if(rnd()<.5)part(po.x+(rnd()-.5)*50,po.y,(rnd()-.5)*10,0,.9,2.4,Z.portalCol,true,10,40)}
  else glow(po.x,y,40,Z.portalCol,.15+Math.sin(time*2)*.05)}
 for(const n of nodes)if(n.alive&&vis(n.x,n.y)){if(n.type==='ore')glow(n.x,n.y*ISO-26,30+Math.sin(time*3+n.ph)*4,'cool',.45);else if(n.type==='herb'){const t=(time+n.ph)%3;if(t<.5)glow(n.x+6,n.y*ISO-20,10*Math.sin(t/.5*Math.PI),'white',.8)}else if(zoneId==='ashfield')glow(n.x+16,n.y*ISO-12,14,'fire',.5)}
 for(const e of enemies){if(e.dead||!vis(e.x,e.y))continue;const s=e.d.s||1,t=e.d.draw;
  if(t==='imp')glow(e.x,e.y*ISO-32,26,'fire',.45);else if(t==='ember'){glow(e.x,e.y*ISO-60*s,70,'fire',.55);ctx.globalAlpha=.9;for(let k=0;k<3;k++){const x=e.x+(k-1)*7*s*e.face,h=12+Math.sin(time*10+k)*4,yb=e.y*ISO-(76+Math.sin(time*2.4)*4)*s;ctx.fillStyle=k===1?'#ffe08a':'#ff7a2a';ctx.beginPath();ctx.moveTo(x-4,yb);ctx.quadraticCurveTo(x,yb-h*1.4,x+4,yb);ctx.fill()}}
  else if(t==='golem')glow(e.x+5*s*e.face,e.y*ISO-57*s,14*s,e.boss?'gold':'cool',.6);
  else if(t==='wraith')glow(e.x+3*s*e.face,e.y*ISO-(45+12)*s,(e.boss?30:18)*s,'cool',.35+Math.sin(time*4+e.x)*.08);
  if(e.st==='wind'&&(e.atk==='shot'||e.atk==='fan'||e.atk==='nova')){const p=1-e.t/e.windT;glow(e.x+12*e.face,e.y*ISO-e.d.h*s*.55,10+p*22,(e.d.arrow||e.type==='archer')?'white':e.d.shot==='frost'?'cool':e.d.shot==='soul'?'violet':'fire',.3+p*.5)}
  if(e.st==='wind'&&e.atk==='spikes'&&e.spk){const p=1-e.t/e.windT;for(const q of e.spk)glow(q.x,q.y*ISO,SPK_R*(.6+.6*p),'cool',.15+.3*p)}}
 for(const s of shots){if(!vis(s.x,s.y))continue;if(s.kind==='fire'){glow(s.x,s.y*ISO-s.z,22,'fire',.9);glow(s.x,s.y*ISO-s.z,8,'white',.8)}else if(s.kind==='spark'){glow(s.x,s.y*ISO-s.z,20,'cool',.9);glow(s.x,s.y*ISO-s.z,7,'white',1)}else if(s.kind==='frost'){glow(s.x,s.y*ISO-s.z,24,'cool',.95);glow(s.x,s.y*ISO-s.z,9,'white',.9);if(!s.hostile)drawShard(s)}else if(s.kind==='soul'){glow(s.x,s.y*ISO-s.z,24,'violet',.95);glow(s.x,s.y*ISO-s.z,8,'white',.85)}else if(s.kind==='orb')drawOrb(s)}
 if(DG)dgEmissive(vis);else if(gate&&vis(gate.x,gate.y))gateEmissive();
 // elites (quest targets, champions): a red aura and a ring
 for(const e of enemies){if(!e.elite||e.dead||!vis(e.x,e.y))continue;const sc=e.d.s||1,h=e.d.h*sc,p=.5+Math.sin(time*4+e.x*.01)*.5;
  glow(e.x,e.y*ISO-h*.45,30+h*.55+p*8,'#ff4a5a',.26+p*.1);ctx.globalAlpha=.35+p*.3;ctx.strokeStyle='#ff6a5a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,e.y*ISO,(e.r+10)*(1+p*.1),(e.r+10)*.42*(1+p*.1),0,0,TAU);ctx.stroke();
  ctx.globalAlpha=1;if(rnd()<.25)part(e.x+(rnd()-.5)*e.r*2,e.y,0,0,.6,2.4,'#ff6a5a',true,h*rnd(),30)}
 for(const q of spikes){const t=q.t/q.life;glow(q.x,q.y*ISO-20,70*(1-t*.5),q.v?'violet':'cool',.5*(1-t))}
 for(const q of pools)if(vis(q.x,q.y))glow(q.x,q.y*ISO,q.R*1.3,q.c,.35*Math.min(1,(q.life-q.t)/.6));
 for(const e of enemies)if(e.boss&&!e.dead&&(e.st==='spiral'||e.st==='roar'||e.invT>time)&&vis(e.x,e.y))glow(e.x,e.y*ISO-e.d.h*(e.d.s||1)*.5,90+Math.sin(time*14)*10,e.st==='spiral'?(e.d.shot==='frost'?'cool':e.d.shot==='soul'?'violet':'fire'):'fire',.55);
 for(const s of scorch){if(!vis(s.x,s.y))continue;const a=Math.max(0,1-s.t/6);glow(s.x,s.y*ISO,s.R*1.2,'fire',.22*a);for(let k=0;k<5;k++){const an=h2(k,s.sd,8)*TAU,d=h2(k,s.sd,9)*s.R*.7,fl=.5+.5*Math.sin(time*6+k*2);glow(s.x+Math.cos(an)*d,(s.y+Math.sin(an)*d)*ISO,8+fl*4,'fire',.6*a*fl)}}
 if(time<P.slowT&&!P.dead)glow(P.x,P.y*ISO-30-P.lz,34,'cool',.35+Math.sin(time*8)*.08);
 for(const p of parts)if(p.add){const a=p.life/p.max;glow(p.x,p.y*ISO-p.z,p.size*2.4,p.color,a)}
 for(const k of pickups)if(k.kind==='gold'&&(time*3+k.ph)%4<.4)glow(k.x,k.y*ISO-k.z-8,9,'gold',.8);
 for(const o of dl)if(o.dk==='prop'){if(o.type==='monolith')glow(o.x,o.y*ISO-70*o.s,40,'cool',.35+Math.sin(time*1.5+o.x)*.1);else if(o.type==='crystal')glow(o.x,o.y*ISO-30*o.s,30*o.s,'cool',.14+Math.sin(time*1.2+o.x)*.05)}
 if(P.atkT>0&&!P.dead){const pr=1-P.atkT/P.atkDur,span=P.combo===3?2.8:2.1,sd=P.swingSide,a0=P.dir-sd*span/2,cur=a0+sd*span*easeOut(pr),tail=cur-sd*Math.min(span*easeOut(pr),1.3),R=P.combo===3?100:86;
  ctx.save();ctx.translate(P.x,P.y*ISO-18);ctx.scale(1,ISO);ctx.globalAlpha=1;const sg=LOOK.player.blade&&LOOK.player.blade.glow;{const sc=sg?(a=>rgba(sg,a)):(a=>`rgba(190,225,255,${a})`),tg=ctx.createRadialGradient(0,0,R*.4,0,0,R);tg.addColorStop(0,sc(0));tg.addColorStop(.72,sc(.34*(1-pr)));tg.addColorStop(1,`rgba(255,255,255,${.6*(1-pr)})`);ctx.fillStyle=tg}ctx.beginPath();ctx.arc(0,0,R,tail,cur,sd<0);ctx.arc(0,0,R*.45,cur,tail,sd>0);ctx.closePath();ctx.fill();ctx.strokeStyle=sg?rgba(sg,.9*(1-pr)):`rgba(255,255,255,${.8*(1-pr)})`;ctx.lineWidth=sg?3.2:2.5;ctx.beginPath();ctx.arc(0,0,R,tail,cur,sd<0);ctx.stroke();ctx.restore()}
 if(P.spinT>0){const sp=P.spin|0;ctx.save();ctx.translate(P.x,P.y*ISO-14);ctx.scale(1,ISO);ctx.globalAlpha=1;const a=time*26;
  if(sp===1){ctx.strokeStyle='rgba(255,120,40,.55)';ctx.lineWidth=14;ctx.beginPath();ctx.arc(0,0,98,a,a+2.6);ctx.stroke();ctx.strokeStyle='rgba(255,210,120,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,112,a+.3,a+2.3);ctx.stroke()}
  else{ctx.strokeStyle='rgba(200,235,255,.5)';ctx.lineWidth=10;ctx.beginPath();ctx.arc(0,0,96,a,a+2.4);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,112,a+.3,a+2.2);ctx.stroke()}
  if(sp===2){const fl=Math.max(0,1-(time-(P.bladeF||0))/.18),b=time*14;for(let k=0;k<3;k++){const ang=b+k/3*TAU,r=78;ctx.save();ctx.rotate(ang);ctx.translate(r,0);ctx.rotate(Math.PI/2);
    ctx.globalAlpha=.55+fl*.45;ctx.fillStyle=`rgba(190,230,255,${.25+fl*.35})`;ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(5,-4);ctx.lineTo(3,10);ctx.lineTo(-3,10);ctx.lineTo(-5,-4);ctx.closePath();ctx.fill();
    ctx.strokeStyle=`rgba(235,250,255,${.7+fl*.3})`;ctx.lineWidth=1.4;ctx.stroke();ctx.fillStyle='rgba(160,200,240,.7)';ctx.fillRect(-8,10,16,2.5);ctx.restore()}}
  ctx.restore()}
 if(P.shield&&!P.dead)drawAegis();
 if(P.echo&&P.echo.cx!==undefined){glow(P.echo.cx,P.echo.cy*ISO-30,46,'violet',.65);glow(P.echo.cx,P.echo.cy*ISO-30,14,'white',.7)}
 if(time<P.empower&&!P.dead)glow(P.x+10*P.face,P.y*ISO-32,26+Math.sin(time*12)*4,'cool',.5);
 if(P.lvlFx>0){ctx.globalAlpha=P.lvlFx*.6;const g=glowSpr('gold');ctx.drawImage(g,P.x-40,P.y*ISO-150,80,170)}
 for(const r of fx){const t=r.t/r.life;if(r.k==='flame'||r.k==='meteor'||r.k==='strike'||r.k==='slash'){drawFx(r,t);continue}if(r.k==='bolt'){ctx.save();ctx.globalAlpha=1-t;ctx.strokeStyle='#dff6ff';ctx.lineWidth=2.6;ctx.shadowColor='#6ac8ff';ctx.shadowBlur=10;ctx.beginPath();const y1=r.y*ISO,y2=r.y2*ISO;ctx.moveTo(r.x,y1);for(let k=1;k<6;k++){const f=k/6;ctx.lineTo(r.x+(r.x2-r.x)*f+(h2(k,r.sd|0,7)-.5)*22,y1+(y2-y1)*f+(h2(r.sd|0,k,3)-.5)*22)}ctx.lineTo(r.x2,y2);ctx.stroke();ctx.lineWidth=1.1;ctx.globalAlpha=(1-t)*.7;ctx.beginPath();ctx.moveTo(r.x,y1);for(let k=1;k<6;k++){const f=k/6;ctx.lineTo(r.x+(r.x2-r.x)*f+(h2(k,r.sd|0,11)-.5)*30,y1+(y2-y1)*f+(h2(r.sd|0,k,13)-.5)*30)}ctx.lineTo(r.x2,y2);ctx.stroke();ctx.restore();glow(r.x2,y2,26*(1-t),'white',.9*(1-t));continue}ctx.save();ctx.translate(r.x,r.y*ISO);ctx.scale(1,ISO);ctx.globalAlpha=1-t;ctx.strokeStyle=rgba(GLOW[r.c],.8);ctx.lineWidth=6*(1-t)+1;ctx.beginPath();ctx.arc(0,0,r.R*(.3+.7*easeOut(t)),0,TAU);ctx.stroke();ctx.restore()}
 for(const q of spikes){const t=q.t/q.life,h=(t<.15?t/.15:t>.7?(1-t)/.3:1);ctx.save();ctx.translate(q.x,q.y*ISO);ctx.globalAlpha=1;
  ctx.fillStyle='rgba(20,40,60,.25)';ctx.beginPath();ctx.ellipse(0,0,SPK_R,SPK_R*ISO,0,0,TAU);ctx.fill();
  for(let k=0;k<7;k++){const a=h2(k,q.x|0,3)*TAU,d=k?18+h2(k,q.y|0,4)*30:0,x=Math.cos(a)*d,y=Math.sin(a)*d*ISO,hh=(k?26+h2(k,5,q.x|0)*22:52)*h,w=k?6:9;
   ctx.fillStyle=q.v?'#7a4cc8':'#6fa8cf';ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+(h2(k,6,1)-.5)*6,y-hh);ctx.lineTo(x+w,y);ctx.closePath();ctx.fill();ctx.fillStyle=q.v?'#f0e2ff':'#e6f7ff';ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+(h2(k,6,1)-.5)*6,y-hh);ctx.lineTo(x,y);ctx.closePath();ctx.fill()}
  ctx.restore()}
 if(qcur()&&qcur().k==='talk'){const n=Z.npc,y=n.y*ISO-74+Math.sin(time*3)*4;glow(n.x,y,18,'gold',.7);ctx.globalAlpha=1;ctx.fillStyle='#ffe2a0';ctx.beginPath();ctx.moveTo(n.x,y-8);ctx.lineTo(n.x+6,y);ctx.lineTo(n.x,y+8);ctx.lineTo(n.x-6,y);ctx.closePath();ctx.fill()}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
const lc=document.createElement('canvas'),lg=lc.getContext('2d'),LR=.25;
function addLight(x,y,r,c,a){lights.push(x,y,r,c,a)}
function renderLights(ox,oy){
 lights.length=0;const f=camp.fire;
 addLight(P.x,P.y,DG?420:330,'warm',DG?.78:.6);addLight(f.x,f.y,380+Math.sin(time*13)*14,'fire',.95);if(DG)dgLights();else if(gate)addLight(gate.x,gate.y-20,210,Z.portalCol,.45);
 addLight(Z.portal.x,Z.portal.y-50,portalOpen()?320:160,Z.portalCol,portalOpen()?.85:.3);
 for(const p of Z.ponds)if(p.lava){addLight(p.x,p.y,Math.max(p.rx,p.ry)*2,Z.pal.lavaGlow||'lava',.8+Math.sin(time*1.7+p.x)*.08)}
 for(const n of nodes)if(n.alive&&n.type==='ore')addLight(n.x,n.y,120,'cool',.45);
 for(const s of shots)if(s.kind!=='arrow')addLight(s.x,s.y,s.kind==='orb'?200:130,s.kind==='fire'?'fire':s.kind==='soul'?'violet':s.kind==='orb'?'gold':'cool',.7);if(P.shield)addLight(P.x,P.y,170,P.shield.ru===2?'gold':'cool',.5);
 for(const e of enemies)if(!e.dead){if(e.d.draw==='imp')addLight(e.x,e.y,130,'fire',.45);else if(e.type==='ember')addLight(e.x,e.y,300,'fire',.8);else if(e.d.draw==='golem')addLight(e.x,e.y,90,e.boss?'gold':'cool',.35)}
 for(const o of dl)if(o.dk==='prop'&&o.type==='monolith')addLight(o.x,o.y,170,'cool',.45);
 if(P.lvlFx>0)addLight(P.x,P.y,400,'gold',P.lvlFx);hook('lights',addLight);
 const lw=Math.ceil(W*LR),lh=Math.ceil(H*LR);if(lc.width!==lw||lc.height!==lh){lc.width=lw;lc.height=lh}
 lg.setTransform(1,0,0,1,0,0);lg.globalCompositeOperation='source-over';lg.globalAlpha=1;lg.fillStyle=DG?Z.ambient:filt('ambient',Z.ambient);lg.fillRect(0,0,lw,lh);
 lg.globalCompositeOperation='lighter';lg.setTransform(LR*Zm,0,0,LR*Zm,LR*ox,LR*oy);
 for(let i=0;i<lights.length;i+=5){const x=lights[i],y=lights[i+1],r=lights[i+2];lg.globalAlpha=lights[i+4];lg.drawImage(glowSpr(lights[i+3]),x-r,y*ISO-r*ISO,r*2,r*2*ISO)}
 if(Q.fin)lightFinish(lw,lh);
 ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='multiply';ctx.drawImage(lc,0,0,W,H);ctx.globalCompositeOperation='source-over'}
let fogSpr=null;
function drawAtmo(){
 if(!fogSpr){fogSpr=document.createElement('canvas');fogSpr.width=256;fogSpr.height=96;const g=fogSpr.getContext('2d'),gr=g.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(215,230,240,1)');gr.addColorStop(1,'rgba(215,230,240,0)');g.setTransform(1,0,0,.375,0,0);g.fillStyle=gr;g.fillRect(0,0,256,256)}
 for(const a of atmo){const y=a.y*ISO-a.z;
  if(a.k===0){ctx.globalAlpha=.07+Math.sin(time*.4+a.ph)*.025;ctx.drawImage(fogSpr,a.x-230*a.s,y-80*a.s,460*a.s,160*a.s)}
  else if(a.k===1){ctx.globalCompositeOperation='lighter';glow(a.x,y,7,'green',.45+Math.sin(time*3+a.ph)*.4);ctx.globalCompositeOperation='source-over'}
  else if(a.k===2){ctx.globalCompositeOperation='lighter';glow(a.x,y,4*a.s,'warm',.3);ctx.globalCompositeOperation='source-over'}
  else if(a.k===3){ctx.globalAlpha=.85;ctx.fillStyle='#c8873a';ctx.save();ctx.translate(a.x,y);ctx.rotate(time*2+a.ph);ctx.fillRect(-3,-1.5,6,3);ctx.restore()}
  else if(a.k===4){ctx.globalCompositeOperation='lighter';glow(a.x,y,5*a.s,'fire',.5+Math.sin(time*9+a.ph)*.35);ctx.globalCompositeOperation='source-over'}
  else if(a.k===9){ctx.globalCompositeOperation='lighter';glow(a.x,y,6*a.s,'violet',.45+Math.sin(time*5+a.ph)*.3);ctx.globalCompositeOperation='source-over'}
  else if(a.k===8){ctx.globalAlpha=.25+Math.sin(time*1.3+a.ph)*.15;ctx.fillStyle='#e8dcc4';ctx.fillRect(a.x,y,1.6*a.s,1.6*a.s)}
  else if(a.k>=6){ctx.globalAlpha=a.k===6?.8:.45;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(a.x,y,1.3*a.s,0,TAU);ctx.fill()}
  else{ctx.globalAlpha=.5;ctx.fillStyle='#9a9290';ctx.fillRect(a.x,y,2.2,2.2)}}
 ctx.globalAlpha=1}
const VIG={mistwood:'105,135,118',stonevale:'112,118,140',ashfield:'150,98,88',frostpass:'110,138,175',heart:'120,96,170'};let vigC=null,vigK='';
function vigMap(lw,lh){const k=lw+'x'+lh+zoneId+(DG?'d':'');if(vigK!==k){vigK=k;if(!vigC)vigC=document.createElement('canvas');vigC.width=lw;vigC.height=lh;const g=vigC.getContext('2d'),r=Math.hypot(lw,lh)/2,rgb=DG?'34,30,44':VIG[zoneId]||'120,120,130';g.fillStyle='#fff';g.fillRect(0,0,lw,lh);const gr=g.createRadialGradient(lw/2,lh/2,r*.5,lw/2,lh/2,r);gr.addColorStop(0,`rgba(${rgb},0)`);gr.addColorStop(1,`rgba(${rgb},.6)`);g.fillStyle=gr;g.fillRect(0,0,lw,lh)}return vigC}
// the vignette lives in the quarter-res light map, so it costs nothing extra at full resolution
function lightFinish(lw,lh){lg.setTransform(1,0,0,1,0,0);
 lg.globalCompositeOperation='multiply';lg.globalAlpha=1;lg.drawImage(vigMap(lw,lh),0,0)}
function drawTexts(){ctx.textAlign='center';for(const t of texts){const a=Math.min(1,t.life/t.max*2);ctx.globalAlpha=a;ctx.font=`800 ${t.s}px system-ui,-apple-system,sans-serif`;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(t.t,t.x+1,t.y*ISO+1);ctx.fillStyle=t.c;ctx.fillText(t.t,t.x,t.y*ISO)}ctx.globalAlpha=1}
function objTarget(){if(DG)return dgTarget();const st=qcur();if(!st)return null;
 if(st.k==='talk')return Z.npc;if(st.k==='portal')return Z.portal;if(st.k==='boss')return boss&&!boss.dead?boss:Z.bossAt;
 let b=null,bd=1e9;if(st.k==='collect'){for(const n of nodes)if(n.alive&&n.type===st.r){const d=hyp(n.x-P.x,n.y-P.y);if(d<bd){bd=d;b=n}}}else for(const e of enemies)if(!e.dead&&e.type===st.e){const d=hyp(e.x-P.x,e.y-P.y);if(d<bd){bd=d;b=e}}return b}
function drawEliteTags(){ctx.textAlign='center';ctx.textBaseline='alphabetic';
 for(const e of enemies){if(!e.elite||e.dead||!e.qname)continue;const x=(e.x-cam.x)*Zm+W/2,y=(e.y-cam.y)*ISO*Zm+H/2-(e.d.h*(e.d.s||1)+16)*Zm;if(x<-60||x>W+60||y<-20||y>H+40)continue;
  ctx.font='700 12.5px system-ui,-apple-system,sans-serif';ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillText(e.qname,x+1,y+1);ctx.fillStyle='#ffb48a';ctx.fillText(e.qname,x,y);
  const w=46;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(x-w/2-1,y+4,w+2,5);ctx.fillStyle='#e0605e';ctx.fillRect(x-w/2,y+5,w*clamp(e.hp/e.max,0,1),3)}}
function drawPointer(){if(P.dead||!objT)return;const t=objT,sx=(t.x-cam.x)*Zm+W/2,fy=(t.y-cam.y)*ISO*Zm+H/2,sy=fy-60*Zm,mL=46,mR=W-46,mT=78,mB=H-80;
 if(sx>20&&sx<W-20&&fy>30&&fy<H-10){if(t===Z.npc&&qcur().k==='talk')return;const y=sy-10+Math.sin(time*3)*4;ctx.fillStyle='rgba(232,194,122,.9)';ctx.beginPath();ctx.moveTo(sx-7,y-6);ctx.lineTo(sx+7,y-6);ctx.lineTo(sx,y+4);ctx.closePath();ctx.fill();return}
 const dx=sx-W/2,dy=sy-H/2,a=Math.atan2(dy,dx);let k=Infinity;if(dx)k=Math.min(k,(dx>0?mR-W/2:mL-W/2)/dx);if(dy)k=Math.min(k,(dy>0?mB-H/2:mT-H/2)/dy);const px=W/2+dx*k,py=H/2+dy*k,pulse=1+Math.sin(time*4)*.12;
 ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.scale(pulse,pulse);ctx.fillStyle='rgba(10,12,14,.5)';ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill();ctx.fillStyle='#e8c27a';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-7);ctx.lineTo(-2,0);ctx.lineTo(-5,7);ctx.closePath();ctx.fill();ctx.restore()}
function render(){
 ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle=Z.pal.base;ctx.fillRect(0,0,W,H);
 let sx=0,sy=0;if(shake>.2&&settings.shake){sx=(rnd()-.5)*shake;sy=(rnd()-.5)*shake}
 const cx=cam.x+sx/Zm,cy=cam.y+sy/Zm,ox=W/2-cx*Zm,oy=H/2-cy*ISO*Zm;
 ctx.setTransform(DPR*Zm,0,0,DPR*Zm,DPR*ox,DPR*oy);
 const hw=W/2/Zm,hh=H/2/Zm,x0=cx-hw,x1=cx+hw,iy0=cy*ISO-hh,iy1=cy*ISO+hh;
 for(let iy=Math.floor(iy0/CH);iy<=Math.floor(iy1/CH);iy++)for(let ix=Math.floor(x0/CH);ix<=Math.floor(x1/CH);ix++)ctx.drawImage(chunk(ix,iy),ix*CH,iy*CH,CH+.6,CH+.6);
 // water shimmer
 for(const p of Z.ponds){if(p.x+p.rx<x0||p.x-p.rx>x1)continue;ctx.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const t=(time*.3+k*.37)%1,a=h2(k,p.x|0,1)*TAU,d=h2(k,p.y|0,2)*.7,x=p.x+Math.cos(a)*p.rx*d,y=(p.y+Math.sin(a)*p.ry*d)*ISO;ctx.globalAlpha=Math.sin(t*Math.PI)*(p.lava?.35:.25);ctx.fillStyle=p.lava?Z.pal.lavaHi||'#ffd27a':'#cfefff';ctx.fillRect(x-8-t*6,y,16+t*12,1.6)}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
 const hid=DG&&DG.hid,vis=(x,y)=>x>x0-160&&x<x1+160&&y*ISO>iy0-60&&y*ISO<iy1+220&&!(hid&&x>0&&y>0&&hid[dI(x/DT|0,y/DT|0)]);
 if(DG)dgGround(vis);
 groundFx(vis);hook('ground',ctx,vis);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 dl.length=0;const wy0=iy0/ISO-40,wy1=iy1/ISO+240;
 const c0=clamp(Math.floor((x0-90+GO)/CELL),0,gw-1),c1=clamp(Math.floor((x1+90+GO)/CELL),0,gw-1),r0=clamp(Math.floor((wy0+GO)/CELL),0,gh-1),r1=clamp(Math.floor((wy1+GO)/CELL),0,gh-1);
 for(let j=r0;j<=r1;j++)for(let i=c0;i<=c1;i++)for(const o of grid[j*gw+i])if(o.dk==='prop'&&o.x>x0-90&&o.x<x1+90&&o.y>wy0&&o.y<wy1)dl.push(o);
 for(const n of nodes)if(n.alive&&vis(n.x,n.y))dl.push(n);for(const k of pickups)if(vis(k.x,k.y))dl.push(k);for(const e of enemies)if(vis(e.x,e.y))dl.push(e);
 if(vis(Z.npc.x,Z.npc.y)){Z.npc.dk='npc';dl.push(Z.npc)}if(vis(Z.portal.x,Z.portal.y)){Z.portal.dk='portal';dl.push(Z.portal)}
 if(DG)dgCollect(x0,x1,wy0,wy1,vis);else if(gate&&vis(gate.x,gate.y))dl.push(gate);
 if(vis(camp.tent.x,camp.tent.y))dl.push(camp.tent);if(vis(camp.fire.x,camp.fire.y))dl.push(camp.fire);
 for(const m of MODS)if(m.draw&&live(m,'draw')){const t=performance.now();try{m.draw(o=>{o.dk='mod';o._m=m;dl.push(o)},vis);modOk(m,'draw')}catch(e){modFail(m,'draw',e)}m._ms+=performance.now()-t}
 P.dk='player';dl.push(P);
 dl.sort((a,b)=>a.y-b.y);
 for(const o of dl)drawObj(o);
 for(const s of shots)if(s.kind==='arrow'&&vis(s.x,s.y)){ctx.strokeStyle='#d8cdb6';ctx.lineWidth=1.8;ctx.beginPath();const y=s.y*ISO-s.z;ctx.moveTo(s.x-Math.cos(s.a)*16,y-Math.sin(s.a)*16*ISO);ctx.lineTo(s.x,y);ctx.stroke()}
 for(const p of parts)if(!p.add){ctx.globalAlpha=Math.min(1,p.life/p.max*1.5);ctx.fillStyle=p.color;ctx.fillRect(p.x-p.size/2,p.y*ISO-p.z-p.size/2,p.size,p.size)}ctx.globalAlpha=1;
 if(Q.light)renderLights(ox,oy);
 ctx.setTransform(DPR*Zm,0,0,DPR*Zm,DPR*ox,DPR*oy);
 for(const e of enemies)if(!e.dead&&e.st==='wind'&&vis(e.x,e.y))drawTele(e);
 emissive(vis);ctx.globalCompositeOperation='lighter';hook('emissive',ctx,vis);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;drawAtmo();drawTexts();
 ctx.setTransform(DPR,0,0,DPR,0,0);drawPointer();drawEliteTags();hook('overlay',ctx,W,H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 // warm one ring of chunks around the view
 if(!warmed){const ix=Math.floor((Math.cos(time*3)>0?x1+CH*.5:x0-CH*.5)/CH),iy=Math.floor(cy*ISO/CH);if(!chunks.has(ix+','+iy)){chunk(ix,iy);warmed=true}}warmed=false}
let warmed=false;

/* ---------- minimap ---------- */
let mmBg=null;const MMK=.12;
function buildMinimapBg(){const p=Z.pal;mmBg=document.createElement('canvas');mmBg.width=Math.ceil(WW*MMK);mmBg.height=Math.ceil(WH*MMK);const g=mmBg.getContext('2d');g.scale(MMK,MMK);g.fillStyle=p.ground;g.fillRect(0,0,WW,WH);g.lineCap='round';g.lineJoin='round';
 for(const r of Z.roads){g.beginPath();g.moveTo(r[0][0],r[0][1]);for(const q of r)g.lineTo(q[0],q[1]);g.strokeStyle=p.path;g.lineWidth=60;g.stroke()}
 for(const w of Z.ponds){g.fillStyle=w.lava?p.lava:p.water;g.beginPath();g.ellipse(w.x,w.y,w.rx,w.ry,0,0,TAU);g.fill()}
 g.fillStyle='rgba(0,0,0,.35)';for(const o of props){if(o.x<0||o.y<0||o.x>WW||o.y>WH)continue;g.beginPath();g.arc(o.x,o.y,o.cr?22:14,0,TAU);g.fill()}
 g.fillStyle=rgba('#e8c27a',.7);g.beginPath();g.arc(Z.camp.x,Z.camp.y,40,0,TAU);g.fill()}
function drawMinimap(){const c=mctx,R=96;c.setTransform(1,0,0,1,0,0);c.fillStyle=Z.pal.base;c.fillRect(0,0,192,192);c.save();c.beginPath();c.arc(R,R,R,0,TAU);c.clip();c.drawImage(mmBg,R-P.x*MMK,R-P.y*MMK);
 const dot=(x,y,r,fill,edge)=>{let px=R+(x-P.x)*MMK,py=R+(y-P.y)*MMK;const d=hyp(px-R,py-R);if(d>R-r-2){if(!edge)return;px=R+(px-R)/d*(R-r-3);py=R+(py-R)/d*(R-r-3)}c.fillStyle=fill;c.beginPath();c.arc(px,py,r,0,TAU);c.fill()};
 for(const e of enemies)if(!e.dead&&!e.boss&&(!DG||DG.seen[dI(Math.floor(e.x/DT),Math.floor(e.y/DT))]))dot(e.x,e.y,2.6,e.st==='idle'?'rgba(230,100,90,.75)':'#ff5a4a');
 if(DG)dgMiniDots(dot);else{
 if(gate)dot(gate.x,gate.y,4,'#c9a0ff',false);
 dot(Z.portal.x,Z.portal.y,5,portalOpen()?portalColor():'rgba(255,255,255,.35)',portalOpen());
 if(qcur()&&qcur().k==='boss'){const b=boss&&!boss.dead?boss:Z.bossAt;dot(b.x,b.y,6,'#d77ae0',true)}
 dot(Z.npc.x,Z.npc.y,4,'#e8c27a',qcur()&&qcur().k==='talk');
 if(objT&&objT!==Z.npc&&objT!==Z.portal&&!(qcur()&&qcur().k==='boss')){const pl=.5+Math.sin(time*5)*.5;dot(objT.x,objT.y,3.5+pl*1.5,'rgba(232,194,122,.95)',true)}}
 hook('minimap',dot);
 c.translate(R,R);c.rotate(P.dir);c.fillStyle='#fff';c.beginPath();c.moveTo(8,0);c.lineTo(-5,-5.5);c.lineTo(-2.5,0);c.lineTo(-5,5.5);c.closePath();c.fill();c.restore()}

/* ---------- sheet (bag + settings) ---------- */
let tab='bag',resetArm=false;
const cost=(need,have,cls,label)=>`<span class="${have>=need?'':'no'}"><i class="dot ${cls}"></i>${need} ${label}</span>`;
function bagHTML(){const t=P.sword,a=P.armor,i=P.inv;
 const sw=t<5?{w:2+t*2,o:1+t*2,g:20+t*40}:null,ar=a<5?{w:1+a*2,o:2+a*2,g:30+a*40}:null;
 const row=(id,title,sub,c,ok,btn)=>`<div class="row"><div><b>${title}</b><small>${sub}</small></div><button data-c="${id}" ${ok?'':'disabled'}>${btn}</button><div class="cost">${c}</div></div>`;
 return`<div class="inv"><span><i class="dot d-herb"></i>Трава<b>${i.herb}</b></span><span><i class="dot d-wood"></i>Древесина<b>${i.wood}</b></span><span><i class="dot d-ore"></i>Руда<b>${i.ore}</b></span><span><i class="dot d-gold"></i>Золото<b>${P.gold}</b></span><span><i class="dot d-pot"></i>Зелья<b>${P.pot}/5</b></span>${Object.keys(P.inv).filter(k=>!NODE[k]&&P.inv[k]>0).map(k=>{const it=ITEM[k]||{name:k};return`<span><i class="dot" style="background:${it.color||'#ccc'}"></i>${it.name}<b>${P.inv[k]}</b></span>`}).join('')}</div>
 <div class="stats">Уровень <b>${P.level}</b> · Урон <b>${pDmg()}</b> · Здоровье <b>${maxHp()}</b> · Защита <b>${Math.round(armorRed()*100)}%</b></div>
 ${row('sword',SWORDS[t],sw?`Дальше: ${SWORDS[t+1]} · урон +7`:'Максимальная закалка',sw?cost(sw.w,i.wood,'d-wood','дерева')+cost(sw.o,i.ore,'d-ore','руды')+cost(sw.g,P.gold,'d-gold','золота'):'',sw&&i.wood>=sw.w&&i.ore>=sw.o&&P.gold>=sw.g,'Выковать')}
 ${row('armor',ARMORS[a],ar?`Дальше: ${ARMORS[a+1]} · +28 здоровья, +6% защиты`:'Лучшая броня',ar?cost(ar.w,i.wood,'d-wood','дерева')+cost(ar.o,i.ore,'d-ore','руды')+cost(ar.g,P.gold,'d-gold','золота'):'',ar&&i.wood>=ar.w&&i.ore>=ar.o&&P.gold>=ar.g,'Улучшить')}
 ${row('pot','Зелье жизни','Восстанавливает 45% здоровья',cost(2,i.herb,'d-herb','травы'),i.herb>=2&&P.pot<5,P.pot<5?'Сварить':'Полно')}`}
function setHTML(){const seg=(k,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button data-s="${k}" data-v="${v}" class="${String(settings[k])===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
 return`<div class="set"><span>Качество графики${settings.quality==='auto'?` · сейчас ${({low:'низкое',mid:'среднее',high:'высокое'})[autoTier]}`:''}</span>${seg('quality',[['auto','Авто'],['low','Низкое'],['mid','Среднее'],['high','Высокое']])}</div>
 <div class="set"><span>Частота кадров</span>${seg('fps',[[30,'30'],[60,'60'],[120,'Макс']])}</div>
 <div class="set"><span>Музыка</span>${seg('music',[[0,'Выкл'],[1,'Тихо'],[2,'Громко']])}</div>
 <div class="set"><span>Звуки</span>${seg('sfx',[[0,'Выкл'],[1,'Тихо'],[2,'Громко']])}</div>
 <div class="set"><span>Тряска экрана</span>${seg('shake',[[true,'Вкл'],[false,'Выкл']])}</div>
 <div class="set"><span>Счётчик FPS</span>${seg('perf',[[true,'Вкл'],[false,'Выкл']])}</div>
 ${a2hsNeeded()?`<div class="warnline">Safari может стереть прогресс, если не заходить в игру 7 дней. Добавьте её на экран «Домой»: «Поделиться» → «На экран Домой».</div>`:''}
 ${MODS.length?`<div class="set"><span>Моды</span>${MODS.map(m=>{const r=MODERR[m.id];return`<div class="modrow"><b>${esc(modName(m))}</b><em class="${r&&r.off?'bad':r&&r.n?'warn':'ok'}">${r&&r.off?'отключён до перезапуска':r&&r.n?`ошибок: ${r.n}`:'работает'}${m.half?' · экономит кадры':''}</em>${r&&r.last?`<small>${esc(r.last).slice(0,140)}</small>`:''}</div>`}).join('')}</div>`:''}
 <div class="set"><span>Сохранение</span><button class="wide" id="expBtn">Скопировать код сейва</button><button class="wide" id="impBtn">Вставить код сейва</button></div>
 <div class="set"><button class="wide ${resetArm?'warn':''}" id="resetBtn">${resetArm?'Точно стереть прогресс?':'Начать заново'}</button></div>
 <div class="foot">Aethernfall ${VERSION} · прогресс сохраняется сам${cycle?` · круг ${ROMAN[Math.min(cycle,9)]}`:''}</div>`}
/* ---------- save export / import, home-screen hint ---------- */
const b64e=str=>{const b=new TextEncoder().encode(str);let r='';for(let i=0;i<b.length;i+=0x8000)r+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(r)};
const b64d=str=>{const r=atob(str),b=new Uint8Array(r.length);for(let i=0;i<r.length;i++)b[i]=r.charCodeAt(i);return new TextDecoder().decode(b)};
function exportCode(){save();return'AEF1.'+b64e(saveStr())}
function decodeCode(t){t=String(t||'').replace(/\s+/g,'');if(!t.startsWith('AEF1.'))return null;try{const o=parse(b64d(t.slice(5)));return validSave(o)&&o.p.level>0?o:null}catch{return null}}
async function exportSave(){const code=exportCode();
 if(navigator.share&&(IOS||/Android/i.test(navigator.userAgent))){try{await navigator.share({title:'Aethernfall — сохранение',text:code});return}catch(e){if(e&&e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(code);toast('Код сейва скопирован');return}catch{}
 openPanel(codePanel(code));setTimeout(()=>{const t=$('expText');if(t){t.focus();t.select()}},60)}
function codePanel(code){return{title:'Код сейва',
 html:()=>`<div class="set"><span>Сохраните этот код в Заметках или отправьте себе. Им можно вернуть прогресс на любом устройстве.</span><textarea id="expText" readonly>${code}</textarea></div><button class="wide" data-x="sel">Выделить всё</button>`,
 click(b){if(b.dataset.x==='sel'){const t=$('expText');t.focus();t.select();t.setSelectionRange(0,t.value.length)}return false}}}
function importPanel(){return{title:'Загрузить сохранение',
 html:()=>`<div class="set"><span>Вставьте код сейва. Текущий прогресс не пропадёт — он уйдёт в резервную копию.</span><textarea id="impText" placeholder="AEF1.…" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea></div><button class="wide pri" data-x="imp">Загрузить</button>`,
 click(b){if(b.dataset.x!=='imp')return false;const o=decodeCode($('impText').value);if(!o){toast('Код не подходит');sfx('deny');return false}
  const cur=saveStr();if(validSave(parse(cur)))store.set(SAVE_PREV,cur);
  if(!store.set(SAVE,JSON.stringify(o))){toast('Не удалось записать сохранение');return false}
  noSave=true;location.reload();return false}}}
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function a2hsNeeded(){try{return IOS&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches&&window.top===window.self}catch{return false}}
// After 8 minutes of play (counted only while unpaused), at most once in 3 days.
let a2hsT=0;
function a2hsTick(el){if(a2hsT<0)return;a2hsT+=el;if(a2hsT<480)return;
 if(!a2hsNeeded()){a2hsT=-1;return}
 if(Date.now()-(+store.get('aef_a2hs')||0)<3*864e5){a2hsT=-1;return}
 if(capture||P.dead||transitioning||enemies.some(e=>!e.dead&&e.st!=='idle'&&e.st!=='return')){a2hsT=465;return}
 a2hsT=-1;store.set('aef_a2hs',String(Date.now()));
 showDialog('Совет','Safari может стереть прогресс, если не заходить в игру 7 дней. Нажмите «Поделиться» → «На экран Домой»: игра будет открываться как приложение, и сохранения останутся.',[{label:'Скопировать код сейва',act:exportSave}],'Понятно')}
/* ---------- new version banner ---------- */
// Compares the build tag of the running game.js with the one in the live index.html.
const BUILD_TAG=((document.querySelector('script[src*="game.js"]')||{}).src||'').match(/[?&]v=(\w+)/)?.[1];
let updShown=false;
async function checkUpdate(){if(updShown||!BUILD_TAG||navigator.onLine===false||!location.protocol.startsWith('http'))return false;
 try{const r=await fetch('index.html',{cache:'no-store'});if(!r.ok)return false;const t=(await r.text()).match(/game\.js\?v=(\w+)/);
  if(t&&t[1]!==BUILD_TAG){showUpdate();return true}}catch{}return false}
function showUpdate(){if(updShown)return;updShown=true;const el=document.createElement('button');el.id='upd';el.textContent='Доступна новая версия · Обновить';
 el.addEventListener('click',()=>{save();noSave=true;location.reload()});document.body.appendChild(el)}
setTimeout(checkUpdate,60e3);setInterval(checkUpdate,15*60e3);
addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('controllerchange',()=>checkUpdate())}catch{}
const navEl=document.querySelector('#sheet nav');
// keep the active tab visible when the tab row scrolls sideways (runs after the sheet is shown)
function navEdges(){const m=navEl.scrollWidth-navEl.clientWidth;navEl.classList.toggle('fl',navEl.scrollLeft>2);navEl.classList.toggle('fr',navEl.scrollLeft<m-2)}
function navFocus(){const on=navEl.querySelector('.on');if(!on)return navEdges();const n=navEl.getBoundingClientRect(),o=on.getBoundingClientRect();
 if(o.left<n.left)navEl.scrollLeft-=n.left-o.left+6;else if(o.right>n.right)navEl.scrollLeft+=o.right-n.right+6;navEdges()}
const liveTabs=()=>TABS.filter(t=>!(t.mod&&t.mod.off));
function curTab(){return liveTabs().find(t=>t.id===tab)}
const GEAR='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
function renderSheet(){
 if(panel){navEl.innerHTML=`<b class="ptitle">${panel.title||''}</b>`}
 else{if(!liveTabs().some(t=>t.id===tab))tab='bag';const bad=Object.values(MODERR).some(r=>r.n);navEl.innerHTML=liveTabs().map(t=>t.id==='set'?`<button data-tab="set" class="gear ${tab==='set'?'on':''}" aria-label="Настройки" title="Настройки">${GEAR}${bad?'<i class="dot"></i>':''}</button>`:`<button data-tab="${t.id}" class="${t.id===tab?'on':''}">${t.label}</button>`).join('');
  requestAnimationFrame(navFocus)}
 let html;try{html=panel?panel.html():tab==='bag'?bagHTML():tab==='set'?setHTML():(curTab()?curTab().html():bagHTML())}catch(e){const o=panel?null:curTab();o&&o.mod?modFail(o.mod,'tab',e):console.error(e);html='<div class="foot">Ошибка</div>'}
 ui.sheetBody.innerHTML=html}
function openSheet(t){if(transitioning||P.dead)return;panel=null;if(typeof t==='string'&&TABS.some(x=>x.id===t))tab=t;if(!TABS.some(x=>x.id===tab))tab='bag';resetArm=false;renderSheet();ui.sheet.classList.remove('hidden');paused=true;resetJoy();held.attack=false}
function openPanel(pn){if(transitioning||P.dead)return;panel=pn;resetArm=false;renderSheet();ui.sheet.classList.remove('hidden');ui.sheetBody.scrollTop=0;paused=true;resetJoy();held.attack=false}
function closeSheet(){const pn=panel;ui.sheet.classList.add('hidden');panel=null;paused=false;save();if(pn&&pn.close)try{pn.close()}catch(e){console.error(e)}}
function craft(id){const i=P.inv;
 if(id==='sword'&&P.sword<5){const t=P.sword,w=2+t*2,o=1+t*2,g=20+t*40;if(i.wood<w||i.ore<o||P.gold<g)return;i.wood-=w;i.ore-=o;P.gold-=g;P.sword++;toast(`${SWORDS[P.sword]} · урон ${pDmg()}`)}
 else if(id==='armor'&&P.armor<5){const a=P.armor,w=1+a*2,o=2+a*2,g=30+a*40;if(i.wood<w||i.ore<o||P.gold<g)return;i.wood-=w;i.ore-=o;P.gold-=g;P.armor++;P.hp+=28;toast(`${ARMORS[P.armor]} · здоровье ${maxHp()}`)}
 else if(id==='pot'&&i.herb>=2&&P.pot<5){i.herb-=2;P.pot++;toast('Зелье готово')}else return;
 sfx('quest');save();renderSheet()}
ui.sheetBody.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 const ct=panel||(tab!=='bag'&&tab!=='set'?curTab():null);if(ct){if(b.disabled)return;let keep;try{keep=ct.click&&ct.click(b,e)}catch(err){ct.mod?modFail(ct.mod,'tab',err):console.error(err)}if(keep!==false&&!ui.sheet.classList.contains('hidden'))renderSheet();return}
 if(b.dataset.c){craft(b.dataset.c);return}
 if(b.id==='resetBtn'){if(!resetArm){resetArm=true;renderSheet();return}noSave=true;store.del(SAVE);store.del(SAVE_PREV);location.reload();return}
 if(b.id==='expBtn'){exportSave();return}
 if(b.id==='impBtn'){openPanel(importPanel());return}
 const k=b.dataset.s;if(!k)return;let v=b.dataset.v;v=v==='true'?true:v==='false'?false:isNaN(+v)?v:+v;settings[k]=v;saveSettings();
 if(k==='quality')applyQuality();if(k==='sfx'||k==='music'){audioInit();audioLevels()}if(k==='perf'){ui.perf.classList.toggle('hidden',!v)}renderSheet()});
navEl.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(!b)return;tab=b.dataset.tab;resetArm=false;renderSheet();ui.sheetBody.scrollTop=0});
$('sheetClose').addEventListener('click',closeSheet);
navEl.addEventListener('scroll',navEdges,{passive:true});
ui.sheet.addEventListener('click',e=>{if(e.target===ui.sheet)closeSheet()});
$('menuBtn').addEventListener('click',()=>{audioInit();if(!capture)openSheet()});
$('dlgOk').addEventListener('click',closeDialog);

/* ---------- input ---------- */
const joy={id:null,ox:0,oy:0,x:0,y:0},JR=48;
function resetJoy(){joy.id=null;joy.x=joy.y=0;ui.knob.style.transform='';ui.joy.classList.remove('on');ui.joy.style.left=ui.joy.style.top=ui.joy.style.bottom='';}
function joyMove(e){let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const l=hyp(dx,dy);if(l>JR){dx=dx/l*JR;dy=dy/l*JR}joy.x=dx/JR;joy.y=dy/JR;if(hyp(joy.x,joy.y)<.1)joy.x=joy.y=0;ui.knob.style.transform=`translate(${dx}px,${dy}px)`}
cv.addEventListener('pointerdown',e=>{audioInit();if(capture&&!paused){e.preventDefault();capture('tap');return}if(paused||joy.id!==null)return;if(e.pointerType==='mouse'&&e.button!==0)return;if(e.clientX>W*.58)return;e.preventDefault();joy.id=e.pointerId;try{cv.setPointerCapture(e.pointerId)}catch{}
 joy.ox=clamp(e.clientX,72,W*.58);joy.oy=clamp(e.clientY,90,H-70);ui.joy.style.left=joy.ox-62+'px';ui.joy.style.top=joy.oy-62+'px';ui.joy.style.bottom='auto';ui.joy.classList.add('on');joyMove(e)},{passive:false});
cv.addEventListener('pointermove',e=>{if(e.pointerId===joy.id){e.preventDefault();joyMove(e)}},{passive:false});
const joyEnd=e=>{if(e.pointerId===joy.id)resetJoy()};
cv.addEventListener('pointerup',joyEnd);cv.addEventListener('pointercancel',joyEnd);cv.addEventListener('lostpointercapture',joyEnd);
for(const[a,b]of Object.entries(btns)){
 b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audioInit();if(paused)return;b.classList.add('press');if(capture){capture(a);return}if(a==='attack'){held.attack=true;attack()}else if(a==='dodge')dodge();else skill(a)},{passive:false});
 const up=()=>{b.classList.remove('press');if(a==='attack')held.attack=false};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)}
ui.use.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(capture){capture('use');return}interact()},{passive:false});
addEventListener('keydown',e=>{const tg=e.target;if(tg&&(tg.tagName==='TEXTAREA'||tg.tagName==='INPUT')&&e.code!=='Escape')return;if(e.repeat&&e.code!=='KeyJ')return;audioInit();const c=e.code;
 if(c==='Escape'&&capture&&ui.sheet.classList.contains('hidden')&&ui.dialog.classList.contains('hidden')){capture('cancel');return}
 if(c==='Escape'){if(!ui.dialog.classList.contains('hidden'))closeDialog();else if(ui.sheet.classList.contains('hidden'))openSheet();else closeSheet();return}
 if(c==='KeyI'||c==='Tab'){e.preventDefault();ui.sheet.classList.contains('hidden')?openSheet():closeSheet();return}
 if(!ui.dialog.classList.contains('hidden')&&(c==='KeyE'||c==='Enter'||c==='Space')){closeDialog();return}
 if(paused)return;if(capture){if(c==='KeyJ'||c==='Space'||c==='KeyE'||c==='Enter'||c==='KeyK'){e.preventDefault();capture(c==='KeyK'?'dodge':c==='KeyE'||c==='Enter'?'use':'attack')}return}keys.add(c);
 if(c==='KeyJ'||c==='Space'){e.preventDefault();held.attack=true;attack()}else if(c==='KeyK'||c==='ShiftLeft'||c==='ShiftRight')dodge();else if(c==='Digit1'||c==='KeyQ')skill('s1');else if(c==='Digit2'||c==='KeyR')skill('s2');else if(c==='Digit3'||c==='KeyF')skill('pot');else if(c==='Digit4'||c==='KeyT')skill('s3');else if(c==='KeyE')interact()});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyJ'||e.code==='Space')held.attack=false});
addEventListener('blur',()=>{keys.clear();held.attack=false;resetJoy()});
['gesturestart','gesturechange','dblclick'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- sizing & quality ---------- */
function resize(){W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);Q=QUAL[tierName()];DPR=Math.min(devicePixelRatio||1,Q.res);Zm=clamp(Math.sqrt(W*H)/640,.72,1.25);
 cv.width=Math.floor(W*DPR);cv.height=Math.floor(H*DPR);
 const nS=Math.round(DPR*Zm*4)/4,nCR=Math.min(Q.chunk,Math.round(DPR*Zm*4)/4);if(nS!==S){S=nS;sprites.clear()}if(nCR!==CR){CR=nCR;chunks.clear()}}
function applyQuality(){Q=QUAL[tierName()];chunks.clear();sprites.clear();CR=0;S=0;resize();initAtmo()}
addEventListener('resize',()=>{resize();if(paused)render()});
document.addEventListener('visibilitychange',()=>{audioHidden(document.hidden);if(document.hidden){save();keys.clear();held.attack=false;resetJoy()}last=0});
addEventListener('pagehide',save);

/* ---------- loop ---------- */
// perf counters: frame stats + ground chunk generation, zone build and boot time (see tests/perf.js)
const pf={n:0,work:0,t0:0,fps:60,ms:0,bad:0,chN:0,chSum:0,chMax:0,zoneMs:0,boot:0};
let last=0,raf=0,uiAcc=0,mapAcc=0;
function loop(now){
 raf=requestAnimationFrame(loop);
 if(!last){last=now;pf.t0=now;return}
 let el=now-last;const cap=settings.fps>=120?0:1000/settings.fps;
 if(el<cap-2)return;
 last=now;el=Math.min(el,100)/1000;
 const t0=performance.now();
 if(!paused){
  let dt=el;if(hitstop>0){hitstop-=el;dt=el*.06}if(slow>0){slow-=el;dt*=.35}
  const n=Math.ceil(dt/(1/60))||1;for(let i=0;i<n;i++)update(dt/n);
  updCamera(el);updAtmo(el);
  objCache-=el;if(objCache<=0){objCache=.25;objT=objTarget()}
  render();
  uiAcc+=el;if(uiAcc>.05){uiAcc=0;uiTick()}
  a2hsTick(el);
  mapAcc+=el;if(mapAcc>.1){mapAcc=0;drawMinimap()}
 }
 audioTick(el);
 pf.n++;pf.work+=performance.now()-t0;
 if(now-pf.t0>=1000){pf.fps=pf.n*1000/(now-pf.t0);pf.ms=pf.work/pf.n;modBudget(pf.n);pf.n=0;pf.work=0;pf.t0=now;
  if(settings.quality==='auto'&&!paused&&!document.hidden){const target=Math.min(settings.fps,60);if(pf.fps<target*.8&&pf.ms>9){if(++pf.bad>=3&&autoTier!=='low'){autoTier=TIERS[TIERS.indexOf(autoTier)-1];pf.bad=0;applyQuality()}}else pf.bad=0}}
}

/* ---------- boot ---------- */
async function boot(){
 load();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch{}resize();
 const fill=$('loadFill');fill.style.width='10%';
 await loadTextures(p=>fill.style.width=(10+p*80)+'%');
 enterZone();booted=true;hook('ready');pf.boot=performance.now();if(settings.perf)ui.perf.classList.remove('hidden');
 render();drawMinimap();uiTick();fill.style.width='100%';
 setTimeout(()=>{$('loading').classList.add('done');showTitle();if(TRY)setTimeout(()=>toast('Тестовый забег: прогресс отдельно от основного'),900);if(restoredFromPrev)setTimeout(()=>toast('Сейв повреждён — загружена резервная копия'),900);if(qcur()&&qcur().k==='talk'&&qs[zoneId].s===0&&!cycle&&P.level===1)setTimeout(()=>toast('Джойстик — левая часть экрана'),1800)},250);
 raf=requestAnimationFrame(loop);
}
/* ---------- public mod API ---------- */
const G={
 get P(){return P},get time(){return time},get zoneId(){return zoneId},get Z(){return Z},get cycle(){return cycle},get camp(){return camp},get enemies(){return enemies},get nodes(){return nodes},get props(){return props},get cam(){return cam},get paused(){return paused},get W(){return W},get H(){return H},get Zm(){return Zm},get useTarget(){return useTarget},get booted(){return booted},get questStep(){return qcur()},get qs(){return qs},
 ZONES,ET,NODE,SK,LOOK,ITEM,GLOW,ISO,TAU,WW,WH,
 clamp,lerp,hyp,rnd,rng,h2,rgba,shade,easeOut,angDiff,
 maxHp,RUNES,setRune,runeOf,ALT,skillOf,setAlt,ignite,pDmg,armorRed,
 register(m){if(!m||MODS.includes(m))return;MODS.push(m);Object.assign(m,{_ms:0,_acc:0,_over:0,_under:0,avg:0});
  initing=m;try{m.init&&m.init(G)}catch(e){modFail(m,'init',e)}initing=null;
  if(m.id&&m.load){let d=modRaw[m.id];const from=modvRaw[m.id]|0||1,to=m.version|0||1;
   if(d!=null&&from<to&&m.migrate)try{d=m.migrate(d,from);modRaw[m.id]=d}catch(e){modFail(m,'migrate',e)}
   else if(from>to)console.warn(`[mod ${m.id}] save is from a newer version (${from} > ${to})`);
   try{m.load(d)}catch(e){modFail(m,'load',e)}}
  if(booted){try{m.zone&&m.zone(zoneId);m.ready&&m.ready()}catch(e){modFail(m,'ready',e)}}},
 get modErrors(){return MODERR},
 emit(n,...a){if(typeof n==='string'&&/^on[A-Z]/.test(n))hook(n,...a)},
 registerItem(kind,def){ITEM[kind]=Object.assign({name:kind,color:'#cccccc'},def)},
 addTab(t){if(TABS.some(x=>x.id===t.id))return;t.mod=t.mod||initing;const i=TABS.findIndex(x=>x.id==='set');TABS.splice(i<0?TABS.length:i,0,t)},
 openSheet,closeSheet,openPanel,renderSheet,get sheetOpen(){return!ui.sheet.classList.contains('hidden')},
 dialog:showDialog,closeDialog,
 capture(fn){capture=fn||null;if(capture){held.attack=false;resetJoy();keys.clear()}},get captured(){return!!capture},
 toast,addText,sfx,sample:(k,vol,rate)=>!!(settings.sfx&&A.c&&samp(k,vol,rate)),amb,play(fn){if(!settings.sfx||!A.c)return;if(A.c.state==='suspended')A.c.resume();try{fn(tone,noise)}catch{}},
 burst,part,glow,glowSpr,addLight,shake:shakeAdd,
 humanoid,drawWolf,shadowC,sprite,blit,
 gainXP,save:saveSoon,saveNow:save,updateObj,
 has(k,n=1){return(k==='gold'?P.gold:k==='pot'?P.pot:P.inv[k]||0)>=n},
 count(k){return k==='gold'?P.gold:k==='pot'?P.pot:P.inv[k]||0},
 give(k,n=1,quiet){if(k==='gold')P.gold+=n;else if(k==='pot')P.pot=Math.min(5,P.pot+n);else P.inv[k]=(P.inv[k]||0)+n;if(!quiet){const it=k==='gold'?{name:'золото',color:'#ffd36a'}:k==='pot'?{name:'зелье',color:'#ff9aa8'}:ITEM[k]||NODE[k]||{name:k};addText(P.x,P.y-62,`+${n} ${it.name.toLowerCase()}`,it.color||'#e8e0c8',13)}saveSoon()},
 take(k,n=1){if(!G.has(k,n))return false;if(k==='gold')P.gold-=n;else if(k==='pot')P.pot-=n;else P.inv[k]-=n;saveSoon();return true},
 itemName(k){return k==='gold'?'Золото':k==='pot'?'Зелье жизни':(ITEM[k]||NODE[k]||{name:k}).name},
 heal(n){P.hp=Math.min(maxHp(),P.hp+n)},
 drop,spawnEnemy,hitEnemy,hurtPlayer,chill,shockwave,ring(x,y,R,c='warm',life=.4){fx.push({k:'ring',x,y,R,t:0,life,c})},get shots(){return shots},
 get dungeon(){return DG?{zone:zoneId,floor:DG.floor,floors:DFL,name:DGN[zoneId].n,done:DG.done,rift:!!DG.rift,aff:(DG.aff||[]).slice()}:null},get dgs(){return dgs},solidAt:(x,y)=>!!DG&&dSolidAt(x,y),portrait,
 addCollider(x,y,r){const o={x,y,cr:r,dk:'hidden'};grid[cellOf(x,y)].push(o);return o},
 freeSpot(x,y,pad=0){if(x<60||y<60||x>WW-60||y>WH-60||inPond(x,y,20+pad)||nearProp(x,y,40+pad))return false;return true},
 inPond,roadDist,
};
globalThis.AE=G;
globalThis.__AE={get mods(){return MODS},get pools(){return pools},get waves(){return waves},windAtk(e,a){startWind(e,hyp(P.x-e.x,P.y-e.y),a)},get scorch(){return scorch},get pickups(){return pickups},get fx(){return fx},musicSeam(){A.m.seamTest=1},// test servers can't seek (no Range), so the end-of-track check is forced
get audio(){return{on:!!A.c,state:A.c&&A.c.state,loaded:A.loaded,want:A.want,music:A.m.cur,src:A.m.el.map(e=>e.src.replace(/^.*\//,'')+(e.paused?':paused':':'+e.currentTime.toFixed(1))),amb:Object.keys(A.ambs)}},checkUpdate,exportCode,decodeCode,a2hsNeeded,a2hs(t){a2hsT=t},P,get zone(){return zoneId},get enemies(){return enemies},get nodes(){return nodes},qs,settings,pf,go(id){zoneId=id;enterZone()},tp(x,y){P.x=x;P.y=y;cam.x=x;cam.y=y},advance,travel,render,update,setStep(s){qs[zoneId]={s,c:0};if(qcur().k==='boss')spawnBoss();updateObj()},get boss(){return boss},
 get gate(){return gate},get dg(){return DG},dgGen(f){chunks.clear();genDungeon(f);dgFloorIn()},enterDungeon,exitDungeon,dgDescend,dgLeave,dgUse,collide};
try{if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&window.top===window.self)navigator.serviceWorker.register('./sw.js?v=4026').catch(()=>{})}catch{}
boot();
})();
