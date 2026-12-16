(()=>{'use strict';
/* life — living world: camp villagers, wildlife, day/night, weather, wild interactables. */
const G=globalThis.AE;if(!G)return;
const TAU=Math.PI*2,ISO=G.ISO,WW=G.WW,WH=G.WH,{clamp,lerp,hyp,rnd}=G;
const DAY=360,CHEST_CD=20*60*1000,SHRINE_CD=5*60*1000,BUFF_T=120;
const FONT='600 12.5px -apple-system,system-ui,"Segoe UI",Roboto,sans-serif';
const mc=document.createElement('canvas').getContext('2d');mc.font=FONT;
const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const pick=a=>a[rnd()*a.length|0];
const M={id:'life',name:'Жизнь мира',version:1};

/* ---------- persistent + runtime state ---------- */
let dayT=.12,NIGHT=0,WARM=0,lastDay=.12,zid='',visit=0,frame=0,litFrame=-1,discT=0,C=null,Z=null;
let zs=null;                       // persistent state of the current zone
let SAVE_Z={};                     // {zoneId:{d:[ids],c:{i:ts},s:{i:ts},l:[i]}}
const buffs={dmg:0,speed:0,regen:0,xp:0};
let V=[],A=[],O=[],STAT=[],OBST=[],SEATS=[],SP={},FF=[],NOTES=[],RIP=[];
const W8={k:null,t:0,dur:0,amt:0,next:90};
let lock=null,wellCd=0;
const TM=[1,1,1];

/* ---------- day curve: [t, night, warm] ---------- */
const KF=[[0,.45,1],[.06,0,.15],[.48,0,0],[.53,.3,1],[.6,1,.2],[.64,1,0],[.92,1,0],[.97,.75,.6],[1,.45,1]];
function dayCurve(t){for(let i=1;i<KF.length;i++){const b=KF[i];if(t<=b[0]){const a=KF[i-1],k=sm((t-a[0])/(b[0]-a[0]));NIGHT=lerp(a[1],b[1],k);WARM=lerp(a[2],b[2],k);return}}NIGHT=KF[0][1];WARM=KF[0][2]}
function tint(){const n=NIGHT,w=WARM*(1-n*.6);let r=lerp(1,.5,n),g=lerp(1,.6,n),b=lerp(1,.95,n);
 r*=lerp(1,1.05,w);g*=lerp(1,.88,w);b*=lerp(1,.7,w);
 const k=W8.amt;if(k){const t=W8.k;if(t==='rain'){r*=1-.14*k;g*=1-.1*k;b*=1-.04*k}else if(t==='dust'){g*=1-.05*k;b*=1-.16*k}else if(t==='ash'){r*=1-.12*k;g*=1-.13*k;b*=1-.12*k}else if(t==='snow'){r*=1-.06*k;g*=1-.03*k}else if(t==='blizzard'){r*=1-.12*k;g*=1-.08*k;b*=1-.02*k}else{g*=1-.1*k;b*=1-.18*k}}
 TM[0]=r;TM[1]=g;TM[2]=b}
const hex2=v=>(v<16?'0':'')+v.toString(16);
let ambIn='',ambKey=-1,ambOut='';
function ambientF(v){
 if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))return v;
 const key=(NIGHT*200|0)*1e6+(WARM*200|0)*1e3+(W8.amt*100|0)+(W8.k==='rain'?.1:W8.k==='dust'?.2:W8.k==='ash'?.3:W8.k==='snow'?.5:W8.k==='blizzard'?.6:W8.k?.4:0);
 if(v===ambIn&&key===ambKey)return ambOut;
 tint();const n=parseInt(v.slice(1),16),r0=n>>16,g0=n>>8&255,b0=n&255;
 let r=r0*TM[0],g=g0*TM[1],b=b0*TM[2]+14*NIGHT;
 const L0=.299*r0+.587*g0+.114*b0,L1=.299*r+.587*g+.114*b;
 if(L1<L0*.62&&L1>0){const k=L0*.62/L1;r*=k;g*=k;b*=k}
 ambIn=v;ambKey=key;ambOut='#'+hex2(clamp(Math.round(r),0,255))+hex2(clamp(Math.round(g),0,255))+hex2(clamp(Math.round(b),0,255));return ambOut}

/* ---------- content ---------- */
const NIGHT_B=['Ночь холодная…','Слышишь волков?','Огонь — лучший друг.','Пора бы спать.','Звёзд сегодня не видно.'];
const WET_B=['Ну и погодка!','Опять с неба сыплет…','Переждём у огня.'];
const VDEF={
 mistwood:[
  {name:'Дровосек Борг',look:{cloak:'#5a4632',cloak2:'#45351f',tunic:'#7a5c3c',belt:'#3a2a1a',skin:'#d9b08c'},tool:'axe',work:'wood',acts:['chop','chop','wander'],choice:'rumor',cost:10,
   lines:['Лес кормит нас, но и берёт своё. Без топора тут зиму не пережить.','Видишь сундуки в чаще? Старые охотники прятали там добычу. Запертые поддевай рудой — или ловкими руками.','Кролики шустрые, но выдыхаются быстро. Догони уставшего — и ужин твой.','Ночью волки смелеют. Держись ближе к огню, если ранена.'],
   barks:['Ещё пара брёвен…','Хороший дуб, крепкий.','Эх, спина…','Дрова сами себя не наколют.','Слышишь? Дятел.'],greet:['Здорово, Ари!','О, путница!','Береги себя в чаще.']},
  {name:'Травница Мира',look:{cloak:'#5f6e48',cloak2:'#46532f',tunic:'#8a7a58',hood:'#55643e',skin:'#e6c6a2'},acts:['sweep','wander','fire'],choice:'gift',gift:[['herb',2]],giftText:'Возьми травы в дорогу. Из двух выйдет зелье.',
   lines:['Белые цветы у воды лечат лучше любого зелья. Почти.','В лесу стоит святилище ветра. Помолишься — и ноги сами несут.','Родник в чаще чище слёз. Один глоток — и раны затягиваются.','Утки на пруду — к дождю. А дождь здесь — к тишине.'],
   barks:['Мята, чабрец, зверобой…','Пол сам себя не подметёт.','Пахнет дождём.','Тише, птиц спугнёшь.'],greet:['Здравствуй, милая.','Ари! Заходи к огню.']},
  {name:'Бард Лиор',look:{cloak:'#6a3f58',cloak2:'#4e2c40',tunic:'#8c6a48',belt:'#c89a48',skin:'#e8c8a4'},acts:['lute','lute','wander'],choice:'song',
   lyrics:['Где туман ложится в травы,','там следы уходят в тень,','но огонь у старой заставы','ждёт тебя из года в день.'],
   lines:['Я пою о тех, кто ушёл в туман и не вернулся. Песен пока хватает.','Говорят, камни с письменами помнят старые имена. Прочти — и запомни.','Ночью лес звучит иначе. Светлячки — души заблудших, так поют в деревнях.'],
   barks:['Ля-ля… нет, не так.','Новая баллада! Почти готова.','Кто подпоёт?','Струна опять ослабла.'],greet:['Слушатель! Наконец-то.','Ари! Хочешь песню?']}],
 stonevale:[
  {name:'Каменотёс Дран',look:{cloak:'#5e5a52',cloak2:'#46433d',tunic:'#7c7468',belt:'#4a3a28',skin:'#c9a483'},tool:'club',work:'stone',acts:['chop','chop','wander'],choice:'rumor',cost:12,
   lines:['Эти колонны клали ещё до войны. Камень помнит, а люди — нет.','В скалах прячут сундуки контрабандисты. Без руды или ловких рук замки не поддаются.','Святилище камня делает удар тяжелее. Проверено на собственной кирке.','Ящерицы юркие, но выдыхаются, как и все мы. Тут-то их и лови.'],
   barks:['Тук-тук… трещина пошла.','Хороший гранит.','Пыль в глаза — к ветру.','Ещё один блок.'],greet:['Здорово, Ари.','А, путница из тумана.']},
  {name:'Пастушка Ильва',look:{cloak:'#7a6a48',cloak2:'#5c4f33',tunic:'#9a8a68',hood:'#6a5a3a',skin:'#e8c8a0'},acts:['wander','wander','sweep'],choice:'gift',gift:[['pot',1]],giftText:'Держи зелье. Козье молоко с травами — бодрит лучше вина.',
   lines:['Мои козы бродят по скалам. Не пугай их — они и так нервные.','Старый колодец на равнине ещё даёт воду. Глоток — и снова в бой.','Если поднимется пыльная буря, держись ближе к камням.'],
   barks:['Где же Пеструшка?','Козы, домой!','Ветер с севера…','Сыр почти дозрел.'],greet:['Привет, Ари!','Осторожней с козами!']},
  {name:'Старик Хоб',look:{cloak:'#4a4640',cloak2:'#38352f',tunic:'#6a645a',hood:'#5a564e',skin:'#d8b898',w:'staff',orb:'#8a6a44'},acts:['fire','fire','wander'],choice:'legend',
   legends:['Когда-то долину звали Серебряной. Короли добывали здесь руду и строили машины, что не знали усталости. Голем помнит приказ, но забыл, кто его отдал.','Говорят, Страж руин — последний из королевской гвардии. Он не злой. Он просто всё ещё стоит на посту.','Колонны выстроены по звёздам. В ночь равноденствия тени от них сходятся у монолита — и камень поёт.','Ястребы кружат над долиной с тех пор, как ушли люди. Они высматривают не добычу, а хозяев.'],
   lines:['Садись, дитя. Старику есть что рассказать.','Ночью камни остывают и шепчут. Днём их не услышишь.','Я видел три войны и одну засуху. Засуха была страшнее.'],
   barks:['Кхе-кхе…','Ох, колени…','В мои годы…','Тепло… хорошо.'],greet:['А, это ты, дитя.','Подойди, не бойся.']}],
 ashfield:[
  {name:'Кузнец Тор',look:{cloak:'#3a2a26',cloak2:'#2a1d1a',tunic:'#5a4038',belt:'#6a4a2c',skin:'#c99a78',s:1.12},tool:'club',work:'anvil',acts:['chop','chop','fire'],choice:'rumor',cost:15,
   lines:['Пепел забивается всюду: в горло, в меха, в душу.','Сундуки в пепле — от тех, кто бежал. Замки спеклись, но руда их поддевает.','Святилище пламени даёт ярость. Только не горячись.','Саламандры у лавы — живое тепло. Поймаешь уставшую — будет мясо, хоть и с дымком.'],
   barks:['Дзынь! Ещё раз.','Горн остывает…','Хорошая сталь не терпит спешки.','Жарко, как у Повелителя в пасти.'],greet:['Ари! Живая!','Здорово, воительница.']},
  {name:'Пепельная сестра Ная',look:{cloak:'#4a2424',cloak2:'#361a1a',tunic:'#5a3a34',hood:'#3e1c1c',skin:'#e0bc9c'},acts:['sweep','sweep','fire'],choice:'gift',gift:[['ore',1],['wood',1]],giftText:'Возьми руду и полено. В пепле ничего не пропадает зря.',
   lines:['Я мету пепел каждое утро. К вечеру его снова по колено.','Горячий ключ за полем исцеляет. Вода пахнет серой, зато раны закрываются.','Вороны на мёртвых деревьях всё видят. Если взлетели — кто-то идёт.'],
   barks:['Пепел, пепел…','Метла уже седая.','Снова сыплет.','Тише, вороны слушают.'],greet:['Мир тебе, Ари.','Пусть пепел обойдёт тебя.']},
  {name:'Беглец Сиф',look:{cloak:'#4a4a5a',cloak2:'#383846',tunic:'#6a5a4a',belt:'#8a6a3a',skin:'#dcb894'},acts:['lute','lute','wander'],choice:'song',
   lyrics:['Пепел падает, как снег,','и не тает никогда,','но пока горит очаг —','не сгорит моя звезда.'],
   lines:['Я сбежал из Каменной долины, а попал в пекло. Зато здесь никто не просит повторить.','Ночью угли светятся ярче звёзд. Красиво, если не думать.','На камнях с письменами — истории тех, кто сгорел. Прочти хоть одну.'],
   barks:['Струны плавятся…','Эту песню я писал в бегах.','Ля минор, как всегда.','Кто бросил монетку? Никто.'],greet:['О, зритель!','Ари! Присядь, послушай.']}],
 frostpass:[
  {name:'Охотник Бран',look:{cloak:'#d8d4ca',cloak2:'#aaa49a',tunic:'#6a5442',belt:'#4a3424',hood:'#c8c2b6',skin:'#e0b896',s:1.06},tool:'axe',work:'wood',acts:['chop','chop','fire'],choice:'rumor',cost:15,
   lines:['Без дров на перевале не выжить. Колю с утра до ночи, а куча всё не растёт.','Морозные духи боятся огня. Только огонь боится ветра — вот и думай.','Белые кролики у ёлок — лёгкая добыча, если не шуметь. Снег всё выдаёт.','Лёд на озёрах держит. Почти везде.'],
   barks:['Хрясь! Ещё полено.','Руки мёрзнут…','Ветер крепчает.','Топор тупится о мёрзлое.'],greet:['Ари! Грейся.','Живая, значит.']},
  {name:'Знахарка Вета',look:{cloak:'#4a5a78',cloak2:'#36425a',tunic:'#8a8a9a',hood:'#3e4c66',skin:'#ecd0b4'},acts:['sweep','sweep','fire'],choice:'gift',gift:[['pot',1],['herb',1]],giftText:'Возьми зелье и траву. Под снегом травы слаще — им тоже холодно.',
   lines:['Обморожение лечится теплом и терпением. Терпения у людей меньше.','Тёплый источник под скалой не замерзает даже в буран. Пей, пока дают.','Если дух задел тебя холодом — не стой. Двигайся, и кровь оттает.'],
   barks:['Снег, снег, снег…','Где моя варежка?','Чай остывает за минуту.','Только бы не буран.'],greet:['Здравствуй, Ари.','Скорее к огню, детка.']},
  {name:'Певец Ярн',look:{cloak:'#7a3a3a',cloak2:'#5a2a2a',tunic:'#a89a80',belt:'#c89a48',hood:'#6a2e2e',skin:'#e8c8a4'},acts:['lute','lute','wander'],choice:'song',
   lyrics:['Белым саваном укрыта','вся дорога до небес,','но пока звенит струна —','отступает зимний лес.'],
   lines:['Караваны больше не приходят. Я пою пустой дороге — она хотя бы не перебивает.','Ночью небо здесь зелёное. Старики говорят, это души путников греют руки.','Камни с письменами помнят, как перевал был тёплым. Странно, правда?'],
   barks:['Пальцы не гнутся…','Мороз фальшивит.','Эту я сочинил в метель.','Подпевай, если не замёрзла.'],greet:['О, слушатель!','Ари! Песню для согрева?']}],
 heart:[
  {name:'Рудознатец Дорн',look:{cloak:'#3a3448',cloak2:'#2a2436',tunic:'#5a5070',belt:'#8a6ad8',skin:'#d0b090',s:1.08},tool:'club',work:'anvil',acts:['chop','chop','fire'],choice:'rumor',cost:20,
   lines:['Звёздный камень поёт, когда по нему бьёшь. Не каждый слышит. Я слышу — и сплю плохо.','Чёрный снег не тает. Я держал его в ладони час. Холодно — и ничего.','Озёра светятся снизу. Не пей из них, Ари. Я видел, кто пил.','Рыцари у Сердца когда-то были людьми. Один был моим братом. Я узнал его по походке.'],
   barks:['Дзынь! Поёт…','Камень тёплый. Хороший.','Тише, тише…','Руки светятся. Опять.'],greet:['Ари! Дошла.','Живая. Хорошо.']},
  {name:'Звездочётка Ниа',look:{cloak:'#4a3a6e',cloak2:'#36294f',tunic:'#8a7aa8',hood:'#3e3060',skin:'#ecd4c0'},acts:['sweep','sweep','fire'],choice:'gift',gift:[['pot',1],['ore',1]],giftText:'Возьми зелье и звёздный камень. Учитель Вейл сказал бы: «Пригодится». Он всегда так говорит.',
   lines:['Я ученица Вейла. Тридцать лет он смотрел на небо, а я — на него. Теперь мы оба смотрим вниз.','Здесь звёзды видно днём. Они не мерцают, а смотрят.','Сердце бьётся раз в сорок вдохов. Я считала. Это… успокаивает? Нет. Не успокаивает.'],
   barks:['Сорок… сорок один…','Опять мерцает.','Где мои записи?','Небо снизу — красиво. И страшно.'],greet:['Здравствуй, Ари.','Учитель ждал тебя.']},
  {name:'Странник Ольд',look:{cloak:'#5a4a3a',cloak2:'#46382a',tunic:'#7a6a58',belt:'#c89a48',hood:'#4a3c2e',skin:'#e0c0a0'},acts:['lute','lute','wander'],choice:'song',
   lyrics:['Там, где звёзды спят в снегу,','где желанья — словно лёд,','я тебя не сберегу —','но дорога доведёт.'],
   lines:['Я пришёл за звездой двадцать лет назад. Желание забыл. Звезда, кажется, нет.','Твой отец пел эту песню у костра. Плохо пел. Я лучше.','Если загадаешь — загадай маленькое. Маленькие звезда не ломает.'],
   barks:['Ля-ля… забыл слова.','Струна звенит сама.','Эту пел твой отец.','Подпевай, Ари.'],greet:['О, дочь Кайра!','Ари! Садись к огню.']}]
};
const LORE={
 mistwood:[['Камень Первой тропы','Здесь прошли первые следопыты. Они шли за светом в тумане, и туман пропустил их. Тех, кто шёл за золотом, лес оставил себе.'],['Камень Волчьей клятвы','Вожак и человек поклялись делить лес поровну. Люди забыли клятву первыми. Волки помнят до сих пор.']],
 stonevale:[['Камень Серебряного короля','Король Ольгрим велел вырезать долину из скал. Его машины работали сто лет, а сам он прожил сорок. Машины до сих пор ждут нового приказа.'],['Камень Последней битвы','На этом поле лучники держали строй три дня. На четвёртый пришла пыль и укрыла всех — и живых, и павших.']],
 ashfield:[['Камень Пепельного рассвета','Огонь пришёл с востока и не ушёл. Повелитель пепла когда-то был хранителем очага. Он просто не смог остановиться.'],['Камень Беглецов','Мы оставили сундуки и ушли налегке. Кто найдёт — пусть возьмёт. Огню они всё равно не нужны.']],
 heart:[['Камень Первого шага','Здесь Кайр поставил свою метку: «Дальше иду один». Ниже, другим почерком: «Нет, не один». Подписи нет.'],['Камень Сорока ночей','Звезда падала сорок ночей. На сорок первую люди перестали загадывать желания. Звезда — нет.']],
 frostpass:[['Камень Последнего каравана','Сорок саней ушли в буран и не вернулись. Весной нашли только колокольчики — они звенели сами по себе.'],['Камень Тёплого перевала','Когда-то здесь цвели яблони. Хозяин бурана был садовником, который захотел, чтобы сад никогда не увядал. Лёд исполнил его желание.']]
};
const BUFF={speed:{c:'#a8ecff',g:'cool',t:'скорость +15%'},dmg:{c:'#ffb07a',g:'fire',t:'урон +20%'},regen:{c:'#c4ffa8',g:'green',t:'восстановление здоровья'},xp:{c:'#ffd36a',g:'gold',t:'опыт +10%'}};
const SHRINES={mistwood:[['Святилище ветра','speed'],['Святилище росы','regen']],stonevale:[['Святилище камня','dmg'],['Святилище мха','regen']],ashfield:[['Святилище пламени','dmg'],['Святилище ветра','speed']],frostpass:[['Святилище инея','xp'],['Святилище очага','regen']],heart:[['Святилище звезды','xp'],['Святилище надежды','dmg']]};
const WELL={mistwood:'Лесной родник',stonevale:'Старый колодец',ashfield:'Горячий ключ',frostpass:'Тёплый источник',heart:'Чистый родник'};
const EXTRA={mistwood:['pelt','feather','cloth'],stonevale:['shard','horn','salt'],ashfield:['core','shard','spice'],frostpass:['pelt','salt','shard'],heart:['core','shard','silk']};
const W8K={mistwood:['rain'],stonevale:['dust'],ashfield:['ash','embers'],frostpass:['snow','blizzard'],heart:['ash']};
const W8T={rain:'Начинается дождь',dust:'Поднимается пыльная буря',ash:'С неба сыплется пепел',embers:'Налетает огненная буря',snow:'Идёт снег',blizzard:'Поднимается буран'};

/* ---------- small utils ---------- */
function say(o,t,dur){o.bubTx=t;mc.font=FONT;o.bubW=Math.ceil(mc.measureText(t).width);o.bubT=dur||3.4;o.bubM=o.bubT}
function vol(x,y,r=420){const P=G.P;return clamp(1-hyp(P.x-x,P.y-y)/r,0,1)}
function snd(x,y,fn,r){const v=vol(x,y,r);if(v>.04)G.play((t,n)=>fn(t,n,v))}
function hl(c,o,rx){const u=G.useTarget;if(!u||u.o!==o)return;c.strokeStyle=G.rgba('#e8c27a',.55+Math.sin(G.time*6)*.25);c.lineWidth=2;c.beginPath();c.ellipse(o.x,o.y*ISO,rx,rx*.38,0,0,TAU);c.stroke()}
function zState(id){let s=SAVE_Z[id];if(!s||typeof s!=='object')s=SAVE_Z[id]={};if(!Array.isArray(s.d))s.d=[];if(!s.c||typeof s.c!=='object')s.c={};if(!s.s||typeof s.s!=='object')s.s={};if(!Array.isArray(s.l))s.l=[];return s}
const disc=o=>zs.d.includes(o.id);
function discover(o,quiet){if(disc(o))return false;zs.d.push(o.id);if(!quiet&&o.k!=='chest')G.toast('Найдено: '+o.name);G.save();return true}

/* ---------- sprites (static art) ---------- */
const SD={
 chest:{w:46,h:44,ax:23,ay:32},shrine:{w:70,h:104,ax:35,ay:84},lore:{w:54,h:80,ax:27,ay:66},well:{w:92,h:104,ax:46,ay:72},
 lantern:{w:30,h:76,ax:15,ay:66},seat:{w:50,h:30,ax:25,ay:14},block:{w:66,h:48,ax:30,ay:32},stump:{w:34,h:30,ax:17,ay:20}};
function shadowE(g,rx,ry,a=.3){g.fillStyle=`rgba(0,0,0,${a})`;g.beginPath();g.ellipse(rx*.12,0,rx,ry,0,0,TAU);g.fill()}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()}
const ART={
 chest(g,st){shadowE(g,20,6,.32);const wood=zid==='ashfield'?'#4a3226':'#6a4a2c',dk=G.shade(wood,-.3),band=zid==='ashfield'?'#7a6a5a':'#a89060';
  g.fillStyle=dk;g.fillRect(-16,-17,32,17);g.fillStyle=wood;g.fillRect(-16,-17,23,17);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-16,-4,32,4);
  if(st==='open'){g.fillStyle='#21160e';g.beginPath();g.moveTo(-16,-17);g.lineTo(16,-17);g.lineTo(13,-21);g.lineTo(-13,-21);g.closePath();g.fill();
   g.fillStyle=G.shade(wood,.1);g.beginPath();g.moveTo(-16,-17);g.lineTo(16,-17);g.lineTo(14,-36);g.lineTo(-14,-36);g.closePath();g.fill();g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-14,-36,28,3);
   g.fillStyle=band;g.fillRect(-10,-36,4,19);g.fillRect(6,-36,4,19)}
  else{g.fillStyle=G.shade(wood,.12);rrect(g,-17,-27,34,11,5);g.fill();g.fillStyle='rgba(255,255,255,.08)';g.fillRect(-14,-26,28,2);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(-17,-18,34,2);
   g.fillStyle=band;g.fillRect(-10,-27,4,27);g.fillRect(6,-27,4,27);
   if(st==='locked'){g.strokeStyle='#8a8e92';g.lineWidth=2.2;g.beginPath();g.arc(0,-17,4,Math.PI,0);g.stroke();g.fillStyle='#7a7e84';g.fillRect(-5,-17,10,8);g.fillStyle='#2a2a2e';g.fillRect(-1,-15,2,4)}
   else{g.fillStyle='#d6a94a';g.fillRect(-3,-20,6,6);g.fillStyle='#3a2a16';g.fillRect(-1,-18,2,3)}}},
 shrine(g,type){const[b,l]=Z.pal.rock,c=BUFF[type].c;shadowE(g,32,10,.3);
  g.fillStyle=G.shade(b,-.25);g.beginPath();g.ellipse(0,-2,30,10,0,0,TAU);g.fill();g.fillStyle=b;g.beginPath();g.ellipse(0,-6,26,8,0,0,TAU);g.fill();g.fillStyle=l;g.globalAlpha=.5;g.beginPath();g.ellipse(-5,-8,17,4.5,0,0,TAU);g.fill();g.globalAlpha=1;
  g.fillStyle=G.shade(b,-.1);g.beginPath();g.moveTo(-11,-8);g.lineTo(-8,-50);g.lineTo(8,-50);g.lineTo(11,-8);g.closePath();g.fill();g.fillStyle=l;g.globalAlpha=.45;g.beginPath();g.moveTo(-11,-8);g.lineTo(-8,-50);g.lineTo(-2,-50);g.lineTo(-3,-8);g.closePath();g.fill();g.globalAlpha=1;
  g.fillStyle=G.shade(b,-.3);g.fillRect(-13,-54,26,6);g.fillStyle=l;g.fillRect(-13,-54,26,2);
  g.strokeStyle=G.rgba(c,.7);g.lineWidth=1.6;g.lineCap='round';g.beginPath();g.moveTo(0,-42);g.lineTo(0,-20);g.moveTo(-4,-36);g.lineTo(0,-30);g.lineTo(4,-36);g.moveTo(-4,-24);g.lineTo(4,-24);g.stroke();
  g.fillStyle=G.shade(c,-.45);g.beginPath();g.moveTo(0,-76);g.lineTo(7,-62);g.lineTo(0,-54);g.lineTo(-7,-62);g.closePath();g.fill();g.fillStyle=G.shade(c,-.15);g.beginPath();g.moveTo(0,-76);g.lineTo(-7,-62);g.lineTo(0,-54);g.closePath();g.fill()},
 lore(g){const[b,l,m]=Z.pal.rock;shadowE(g,22,7,.3);g.fillStyle=b;g.beginPath();g.moveTo(-15,0);g.quadraticCurveTo(-19,-30,-11,-52);g.quadraticCurveTo(0,-62,11,-53);g.quadraticCurveTo(19,-30,15,0);g.quadraticCurveTo(0,5,-15,0);g.fill();
  g.fillStyle=l;g.globalAlpha=.45;g.beginPath();g.moveTo(-15,0);g.quadraticCurveTo(-19,-30,-11,-52);g.quadraticCurveTo(-5,-57,-2,-57);g.lineTo(-3,0);g.closePath();g.fill();g.globalAlpha=1;
  g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.moveTo(6,-55);g.quadraticCurveTo(19,-30,15,0);g.lineTo(7,2);g.closePath();g.fill();
  if(m){g.fillStyle=G.rgba(m,.75);g.beginPath();g.ellipse(-8,-6,8,4,0,0,TAU);g.fill()}
  g.strokeStyle='rgba(20,16,14,.55)';g.lineWidth=1.4;g.lineCap='round';for(let i=0;i<4;i++){const y=-44+i*9;g.beginPath();g.moveTo(-7,y);g.lineTo(-2,y-3);g.lineTo(3,y);g.lineTo(7,y-2);g.stroke()}},
 well(g){const[b,l]=Z.pal.rock,ash=zid==='ashfield',water=ash?'#3f6f74':Z.pal.water||'#264f5a';shadowE(g,40,12,.3);
  if(!ash){g.fillStyle='#4a3527';g.fillRect(-30,-70,5,64);g.fillRect(25,-70,5,64);g.fillStyle='#5e412c';g.beginPath();g.moveTo(-38,-66);g.lineTo(0,-86);g.lineTo(38,-66);g.lineTo(34,-62);g.lineTo(0,-80);g.lineTo(-34,-62);g.closePath();g.fill();g.fillStyle='#3a281d';g.fillRect(-27,-58,54,3);g.strokeStyle='#6a5a48';g.lineWidth=1;g.beginPath();g.moveTo(4,-56);g.lineTo(4,-36);g.stroke();g.fillStyle='#6a4a2c';g.fillRect(0,-38,8,7)}
  g.fillStyle=G.shade(b,-.2);g.beginPath();g.ellipse(0,-6,34,12,0,0,TAU);g.fill();g.fillRect(-34,-18,68,12);g.fillStyle=b;g.beginPath();g.ellipse(0,-18,34,12,0,0,TAU);g.fill();
  g.fillStyle=water;g.beginPath();g.ellipse(0,-18,26,8,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(-7,-20,9,2.2,0,0,TAU);g.fill();
  g.strokeStyle=G.rgba(l,.55);g.lineWidth=1.2;for(let i=0;i<7;i++){const a=Math.PI*(.05+i*.15);g.beginPath();g.moveTo(Math.cos(a)*34,-6+Math.sin(a)*12);g.lineTo(Math.cos(a)*34,-18+Math.sin(a)*12);g.stroke()}
  if(ash){g.fillStyle='rgba(255,140,60,.35)';g.beginPath();g.ellipse(0,-18,30,10,0,0,TAU);g.lineWidth=2;g.strokeStyle='rgba(255,150,70,.4)';g.stroke()}},
 lantern(g){shadowE(g,9,3,.28);g.fillStyle='#3a281d';g.fillRect(-2.5,-60,5,60);g.fillRect(-2.5,-60,16,3);g.fillStyle='#2a1d14';g.fillRect(10,-58,1.5,6);
  g.fillStyle='#2a221c';g.fillRect(5,-52,12,3);g.fillRect(5,-38,12,2);g.fillStyle='#6a5a3a';g.fillRect(6,-49,10,11);g.strokeStyle='#2a221c';g.lineWidth=1.2;g.strokeRect(6,-49,10,11);g.beginPath();g.moveTo(11,-49);g.lineTo(11,-38);g.stroke()},
 seat(g){shadowE(g,20,5,.25);const w='#5e4330';g.fillStyle=w;rrect(g,-19,-4,38,13,6);g.fill();g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-17,4,34,4);g.fillStyle='#a07a52';g.beginPath();g.ellipse(17,2.5,3.5,6,0,0,TAU);g.fill();g.strokeStyle='#6a4a30';g.lineWidth=1;g.beginPath();g.ellipse(17,2.5,1.6,3,0,0,TAU);g.stroke();g.strokeStyle='rgba(255,230,190,.12)';g.lineWidth=1.4;g.beginPath();g.moveTo(-14,-1);g.lineTo(10,-1);g.stroke()},
 stump(g){shadowE(g,14,5,.28);g.fillStyle='#4a3527';g.beginPath();g.moveTo(-11,0);g.lineTo(-10,-12);g.lineTo(10,-12);g.lineTo(11,0);g.quadraticCurveTo(0,4,-11,0);g.fill();g.fillStyle='rgba(0,0,0,.25)';g.fillRect(3,-12,8,12);g.fillStyle='#8a6a48';g.beginPath();g.ellipse(0,-12,10,4,0,0,TAU);g.fill()},
 block(g,work){shadowE(g,26,7,.3);
  if(work==='stone'){const[b,l]=Z.pal.rock;g.fillStyle=G.shade(b,-.15);g.fillRect(-13,-20,26,20);g.fillStyle=l;g.fillRect(-13,-24,26,5);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(4,-20,9,20);for(const[x,y]of[[18,-4],[24,-2],[-20,-3]]){g.fillStyle=b;g.beginPath();g.ellipse(x,y,5,3,.3,0,TAU);g.fill()}}
  else{g.fillStyle='#4a3527';g.fillRect(-11,-14,22,14);g.fillStyle='#8a6a48';g.beginPath();g.ellipse(0,-14,11,4.5,0,0,TAU);g.fill();
   if(work==='anvil'){g.fillStyle='#2a2628';g.fillRect(-9,-24,18,7);g.beginPath();g.moveTo(9,-24);g.lineTo(18,-22);g.lineTo(9,-19);g.fill();g.fillStyle='#4a4648';g.fillRect(-9,-24,18,2);g.fillStyle='#3a3032';g.fillRect(-4,-17,8,4)}
   else{for(const[x,y]of[[22,-3],[26,-9],[30,-3]]){g.fillStyle='#6a4a30';rrect(g,x-12,y-4,22,8,4);g.fill();g.fillStyle='#c99c66';g.beginPath();g.ellipse(x+10,y,2.6,4,0,0,TAU);g.fill()}g.fillStyle='#c99c66';g.fillRect(-16,-2,6,3);g.fillRect(12,2,5,2)}}}
};
const sprOf=o=>G.sprite(o.key,SD[o.art],g=>ART[o.art](g,o.arg),2);

/* ---------- static objects ---------- */
function drawStatic(c,o){G.blit(sprOf(o),o.x,o.y*ISO)}
function drawChest(c,o){const st=chestOpen(o)?'open':o.locked?'locked':'closed';if(o.arg!==st){o.arg=st;o.key=`life:${zid}:chest:${st}`}G.blit(sprOf(o),o.x,o.y*ISO);hl(c,o,26)}
function drawObj(c,o){G.blit(sprOf(o),o.x,o.y*ISO);hl(c,o,o.k==='well'?40:26)}
const chestOpen=o=>{const t=zs.c[o.i];return!!t&&Date.now()-t<CHEST_CD};
const shrineCd=o=>{const t=zs.s[o.i];return t?Math.max(0,SHRINE_CD-(Date.now()-t)):0};

/* ---------- placement ---------- */
let RES=[];
function campOK(x,y,pad){if(x<80||y<80||x>WW-80||y>WH-80||G.inPond(x,y,40))return false;for(const r of RES)if(hyp(x-r[0],y-r[1])<pad)return false;return G.freeSpot(x,y,0)}
function homes(){const h=[];for(const e of G.enemies)if(!e.boss&&!h.some(q=>hyp(q[0]-e.hx,q[1]-e.hy)<60))h.push([e.hx,e.hy]);return h}
function wildOK(x,y,H,pad=0){if(x<130||y<130||x>WW-130||y>WH-130)return false;if(hyp(x-C.x,y-C.y)<520+pad||hyp(x-Z.portal.x,y-Z.portal.y)<260||hyp(x-Z.bossAt.x,y-Z.bossAt.y)<420)return false;for(const h of H)if(hyp(x-h[0],y-h[1])<300)return false;return true}

/* ---------- villagers ---------- */
function mkVillager(def,i){const look=Object.assign({},def.look),tool=Object.assign({},def.look);if(def.tool)tool.w=def.tool;
 const v={def,look,tool,i,x:0,y:0,face:1,moving:false,phase:rnd()*6,flash:0,st:'walk',act:'wander',tx:0,ty:0,t:0,walkT:0,sitting:false,hold:0,greetCd:0,barkT:4+rnd()*10,talkN:0,gift:-1,song:-1,lyr:null,lyrI:0,lyrT:0,wave:0,swing:0,strike:false,noteT:0,melI:0,bubTx:'',bubT:0,bubW:0,bubM:1,hb:70*(def.look.s||1),
  so:{x:0,y:0,face:1,moving:false,phase:0,flash:0},seat:SEATS[i%SEATS.length],draw:drawVillager};
 const w=SP.wander.length?pick(SP.wander):{x:C.x+120,y:C.y+160};v.x=w.x;v.y=w.y;
 nextAct(v,true);return v}
function spotFor(v,act){
 if(act==='fire'&&v.seat)return{x:v.seat.x,y:v.seat.y};
 if(act==='lute'&&SP.lute)return{x:SP.lute.x,y:SP.lute.y};
 if(act==='chop'&&SP.chop)return{x:SP.chop.x-26,y:SP.chop.y-2};
 if(act==='sweep'&&SP.sweep)return{x:SP.sweep.x,y:SP.sweep.y};
 if(SP.wander.length)return pick(SP.wander);return null}
function nextAct(v,snap){
 let act;if(NIGHT>.55&&v.seat&&(v.def.acts.includes('lute')?rnd()<.5:true))act=v.def.acts.includes('lute')&&rnd()<.5?'lute':'fire';
 else{act=pick(v.def.acts);if(act===v.act&&act==='wander'&&rnd()<.5)act=pick(v.def.acts)}
 if(act==='fire'&&!v.seat)act='wander';
 const s=spotFor(v,act);if(!s){act='wander';v.act=act;v.st='do';v.t=3;return}
 v.act=act;v.sitting=false;v.tx=s.x;v.ty=s.y;v.walkT=0;
 if(snap){v.x=s.x;v.y=s.y;arrive(v)}else v.st='walk'}
function arrive(v){v.st='do';v.moving=false;const a=v.act;
 v.t=a==='chop'?11+rnd()*6:a==='sweep'?9+rnd()*5:a==='lute'?14+rnd()*8:a==='fire'?14+rnd()*10:3+rnd()*4;
 if(a==='fire'||a==='lute'){v.sitting=true;const s=a==='fire'?v.seat:SP.lute;v.x=s.x;v.y=s.y-3;v.face=a==='fire'?(G.camp.fire.x>=s.x-4?1:-1):(C.x>s.x?1:-1)}
 if(a==='chop')v.face=1;if(a==='sweep'){v.sx=v.x;v.sdir=1}}
function steer(v,tx,ty,spd,dt){
 let dx=tx-v.x,dy=ty-v.y;const d=hyp(dx,dy);if(d<4)return true;dx/=d;dy/=d;let ax=dx,ay=dy;
 for(const o of OBST){const ox=v.x-o.x,oy=v.y-o.y,R=o.r+22;if(Math.abs(ox)>R||Math.abs(oy)>R)continue;const od=hyp(ox,oy);if(od>=R||od<.01)continue;const p=(R-od)/22;
  const side=(dx*oy-dy*ox)>0?1:-1;ax+=ox/od*p*1.3+(-oy/od)*side*p;ay+=oy/od*p*1.3+(ox/od)*side*p}
 const l=hyp(ax,ay)||1;const s=Math.min(spd*dt,d);v.x+=ax/l*s;v.y+=ay/l*s;v.moving=true;v.phase+=spd*dt*.055;if(Math.abs(ax)>.15)v.face=ax>0?1:-1;return false}
function updVillager(v,dt){
 const P=G.P,d=hyp(P.x-v.x,P.y-v.y);
 v.bubT-=dt;v.greetCd-=dt;v.wave=Math.max(0,v.wave-dt);
 if(v.lyr){v.lyrT-=dt;if(v.lyrT<=0){if(v.lyrI<v.lyr.length){say(v,v.lyr[v.lyrI++],2.6);v.lyrT=2.5}else v.lyr=null}}
 if(d<170&&v.greetCd<=0&&!P.dead){v.greetCd=40;say(v,pick(v.def.greet));if(!v.sitting&&v.act!=='chop'&&v.act!=='sweep'){v.wave=1.8;v.hold=Math.max(v.hold,1.8)}}
 v.barkT-=dt;if(v.barkT<=0){v.barkT=13+rnd()*16;if(d<560&&v.bubT<=0&&!v.lyr)say(v,W8.amt>.5&&rnd()<.5?pick(WET_B):NIGHT>.6&&rnd()<.55?pick(NIGHT_B):pick(v.def.barks))}
 if(v.hold>0){v.hold-=dt;v.moving=false;if(!v.sitting&&v.act!=='chop')v.face=P.x>v.x?1:-1;return}
 if(v.st==='walk'){v.walkT+=dt;if(steer(v,v.tx,v.ty,48,dt)||v.walkT>16){v.x=v.walkT>16?v.x:v.tx;v.y=v.walkT>16?v.y:v.ty;arrive(v)}return}
 v.t-=dt;v.moving=false;
 if(v.act==='chop'){const p=(v.t%1.25)/1.25,ph=1-p;v.swing=ph<.5?lerp(.9,-2.2,G.easeOut(ph/.5)):ph<.6?lerp(-2.2,1.25,(ph-.5)/.1):lerp(1.25,.9,(ph-.6)/.4);
  const hit=ph>=.6&&ph<.75;if(hit&&!v.strike){v.strike=true;impact(v)}else if(!hit)v.strike=false}
 else if(v.act==='sweep'){const s=SP.sweep;v.x+=v.sdir*16*dt;v.phase+=16*dt*.055;v.moving=true;v.face=v.sdir;if(Math.abs(v.x-s.x)>26){v.sdir=-v.sdir;v.x=s.x+Math.sign(v.x-s.x)*26}
  if(rnd()<dt*3&&d<700)G.part(v.x+v.face*14,v.y,v.face*30+(rnd()-.5)*20,(rnd()-.5)*12,.6,2.4,Z.pal.path,false,2,20+rnd()*20,60)}
 else if(v.act==='lute'||v.lyr){v.noteT-=dt;if(v.noteT<=0){v.noteT=.45+rnd()*.25;if(d<900)note(v);const m=[392,440,523,587,659,784,659,523];const f=m[v.melI++%m.length];snd(v.x,v.y,(t,n,k)=>t(f,0,.5,'triangle',.022*k),300)}}
 if(v.t<=0){if(v.act==='fire'&&NIGHT>.55&&rnd()<.7){v.t=10+rnd()*8;return}v.sitting=false;if(v.act==='fire'||v.act==='lute'){v.y+=8}nextAct(v,false)}}
function impact(v){const s=SP.chop,bx=s.x,by=s.y,w=v.def.work;
 if(w==='anvil'){G.burst(bx,by,'fire',6,130,true,2,22);snd(bx,by,(t,n,k)=>{t(1500,1300,.16,'triangle',.035*k);n(.05,3200,2,.05*k)})}
 else{const col=w==='stone'?Z.pal.rock[1]:'#c9a06a';for(let i=0;i<4;i++)G.part(bx+(rnd()-.5)*8,by,(rnd()-.5)*90,(rnd()-.5)*40,.55,2.4,col,false,14,70+rnd()*70,300);
  snd(bx,by,(t,n,k)=>{if(w==='stone')t(2300,1800,.06,'square',.014*k);n(.08,w==='stone'?2600:1400,1.3,.07*k)})}}
function note(v){let n=null;for(const q of NOTES)if(q.t<=0){n=q;break}if(!n){if(NOTES.length>=10)return;n={};NOTES.push(n)}
 n.x=v.x+v.face*8;n.y=v.y;n.z=40+(v.sitting?-6:0);n.t=n.m=1.6;n.vx=(rnd()-.5)*14+v.face*6;n.c=rnd()<.5}
function drawVillager(c,v){
 let o=v,wa=.9;const look=v.act==='chop'&&v.st==='do'&&v.hold<=0?v.tool:v.look;if(look===v.tool)wa=v.swing;
 if(v.sitting){const s=v.so;s.x=v.x;s.y=v.y+9/ISO;s.face=v.face;s.phase=v.phase;s.flash=0;s.moving=false;o=s}
 G.humanoid(o,look,wa);
 const sc=v.look.s||1;c.save();c.translate(o.x,o.y*ISO);c.scale(o.face*sc,sc);
 if(v.wave>0){const a=Math.sin(G.time*14)*.35;c.strokeStyle=v.look.tunic;c.lineWidth=3.6;c.lineCap='round';c.beginPath();c.moveTo(2,-35);c.lineTo(8+a*6,-50);c.stroke();c.fillStyle=v.look.skin||'#e2c29c';c.beginPath();c.arc(9+a*7,-52,2.8,0,TAU);c.fill()}
 else if(v.st==='do'&&v.act==='sweep'&&v.hold<=0){const sw=Math.sin(G.time*5)*5;c.strokeStyle='#6a4a2c';c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(4,-30);c.lineTo(16+sw,-1);c.stroke();c.fillStyle='#b09a60';c.beginPath();c.moveTo(13+sw,-5);c.lineTo(22+sw,2);c.lineTo(10+sw,2);c.closePath();c.fill();c.fillStyle=v.look.skin||'#e2c29c';c.beginPath();c.arc(8+sw*.3,-22,2.4,0,TAU);c.fill()}
 else if(v.act==='lute'&&v.st==='do'||v.lyr){const k=Math.sin(G.time*9)*1.2;c.save();c.translate(5,-23);c.rotate(-.55);c.fillStyle='#8a5a2a';c.beginPath();c.ellipse(0,0,6.5,4.8,0,0,TAU);c.fill();c.fillStyle='#2a1a0e';c.beginPath();c.arc(1,0,1.6,0,TAU);c.fill();c.strokeStyle='#4a2e18';c.lineWidth=2;c.beginPath();c.moveTo(5,0);c.lineTo(19,0);c.stroke();c.restore();c.fillStyle=v.look.skin||'#e2c29c';c.beginPath();c.arc(4,-21+k,2.3,0,TAU);c.fill()}
 else if(v.sitting&&v.act==='fire'){c.strokeStyle=v.look.tunic;c.lineWidth=3.2;c.lineCap='round';c.beginPath();c.moveTo(3,-31);c.lineTo(12,-28);c.stroke();c.fillStyle=v.look.skin||'#e2c29c';c.beginPath();c.arc(13.5,-28,2.4,0,TAU);c.fill()}
 c.restore();hl(c,v,22)}
function talk(v){const d=v.def,P=G.P;v.hold=4;v.face=P.x>v.x?1:-1;const text=d.lines[v.talkN++%d.lines.length];const ch=[];
 if(d.choice==='rumor'){const left=O.filter(o=>!disc(o)).length;ch.push(left?{label:`Купить слух · ${d.cost} золота`,disabled:!G.has('gold',d.cost),act:()=>{if(!G.take('gold',d.cost))return;for(const o of O)discover(o,true);G.sfx('coin');G.dialog(d.name,'Слушай внимательно. Я отметил тайники, святилища и родники на твоей карте. Только никому ни слова.');G.save()}}:{label:'Слухов больше нет',disabled:true})}
 else if(d.choice==='gift'){const given=v.gift===visit;ch.push({label:given?'Подарок уже получен':'Принять подарок',disabled:given,act:()=>{v.gift=visit;for(const[k,n]of d.gift){if(k==='pot'&&G.P.pot>=5)G.give('gold',12);else G.give(k,n)}G.sfx('pick');G.dialog(d.name,d.giftText)}})}
 else if(d.choice==='song'){const done=v.song===visit;ch.push({label:done?'Песня уже спета':'Попросить песню',disabled:done,act:()=>{v.song=visit;v.lyr=d.lyrics;v.lyrI=0;v.lyrT=.3;v.hold=0;playSong();buffs.xp=BUFF_T;G.toast('Вдохновение: опыт +10% на 2 минуты');G.save()}})}
 else if(d.choice==='legend'){const tell=()=>G.dialog(d.name,d.legends[v.lg=((v.lg|0)+1)%d.legends.length],[{label:'Ещё одну',act:tell}]);ch.push({label:'Послушать легенду',act:tell})}
 G.dialog(d.name,text,ch)}
function playSong(){G.play((t)=>{const m=[523,587,659,784,659,587,523,440,392,440,523,523];m.forEach((f,i)=>{t(f,0,.42,'triangle',.05,i*.32);if(i%4===0)t(f/2,0,.9,'sine',.04,i*.32)})})}

/* ---------- wildlife ---------- */
function mkA(k,x,y,extra){const a=Object.assign({k,x,y,z:0,hx:x,hy:y,tx:x,ty:y,dx:1,dy:0,face:rnd()<.5?1:-1,ph:rnd()*TAU,st:'idle',t:rnd()*3,turn:rnd()<.5?1:-1,jt:0,jit:0,vx:0,vy:0,vz:0,bubTx:'',bubT:0,bubW:0,bubM:1,hb:30,tired:0},extra);a.draw=DRAWA[k];if(a.fly)a.pr={x:0,y:0,a,draw:drawProxy};A.push(a);return a}
function drawProxy(c,o){o.a.draw(c,o.a)}
function wildSpot(H,test,tries=300){for(let t=0;t<tries;t++){const x=130+rnd()*(WW-260),y=130+rnd()*(WH-260);if(!wildOK(x,y,H)||!G.freeSpot(x,y,0)||G.inPond(x,y,40))continue;if(test&&!test(x,y))continue;return{x,y}}return null}
function groundOK(x,y){return x>70&&y>70&&x<WW-70&&y<WH-70&&!G.inPond(x,y,10)}
function stepG(a,dx,dy,spd,dt){let nx=a.x+dx*spd*dt,ny=a.y+dy*spd*dt;
 if(!groundOK(nx,ny)){for(let k=1;k<=3;k++){const an=a.turn*k*.9,c=Math.cos(an),s=Math.sin(an),rx=dx*c-dy*s,ry=dx*s+dy*c;nx=a.x+rx*spd*dt;ny=a.y+ry*spd*dt;if(groundOK(nx,ny)){a.dx=rx;a.dy=ry;dx=rx;break}}if(!groundOK(nx,ny)){a.turn=-a.turn;return false}}
 a.x=nx;a.y=ny;if(Math.abs(dx)>.1)a.face=dx>0?1:-1;return true}
function fleeDir(a,dt){const P=G.P,d=hyp(a.x-P.x,a.y-P.y)||1;a.jt-=dt;if(a.jt<=0){a.jt=.35+rnd()*.3;a.jit=(rnd()-.5)*1.1}const bx=(a.x-P.x)/d,by=(a.y-P.y)/d,c=Math.cos(a.jit),s=Math.sin(a.jit);a.dx=bx*c-by*s;a.dy=bx*s+by*c}
const CATCH={rabbit:{r:170,fs:250,ft:1.7,ts:62,tt:3,hop:1},lizard:{r:135,fs:235,ft:1.2,ts:48,tt:2.7},sala:{r:125,fs:225,ft:1.2,ts:52,tt:2.7}};
function updCatchable(a,dt,d){const S=CATCH[a.k];
 switch(a.st){
  case'idle':a.t-=dt;a.z=0;if(a.t<=0){const an=rnd()*TAU,r=rnd()*(a.k==='rabbit'?60:45);a.tx=a.hx+Math.cos(an)*r;a.ty=a.hy+Math.sin(an)*r;a.st='move';a.t=2}if(d<S.r)startFlee(a);break;
  case'move':{a.t-=dt;const dx=a.tx-a.x,dy=a.ty-a.y,l=hyp(dx,dy);const sp=a.k==='rabbit'?75:150;if(l<4||a.t<=0||!stepG(a,dx/l,dy/l,sp,dt)){a.st='idle';a.t=a.k==='rabbit'?1.4+rnd()*3:1+rnd()*3;a.z=0}else{a.ph+=dt*12;a.z=S.hop?Math.abs(Math.sin(a.ph))*5:0}if(d<S.r)startFlee(a);break}
  case'flee':a.t-=dt;fleeDir(a,dt);stepG(a,a.dx,a.dy,S.fs,dt);a.ph+=dt*(S.hop?16:30);a.z=S.hop?Math.abs(Math.sin(a.ph))*7:0;if(a.t<=0){a.st='tired';a.t=S.tt;G.addText(a.x,a.y-22,'Выдохся','#d8e0d4',12)}break;
  case'tired':a.t-=dt;if(d<220){fleeDir(a,dt);stepG(a,a.dx,a.dy,S.ts,dt);a.ph+=dt*(S.hop?7:14);a.z=S.hop?Math.abs(Math.sin(a.ph))*2.5:0}else a.z=0;if(a.t<=0){a.st='idle';a.t=.9;a.hx=a.x;a.hy=a.y;a.z=0}break;
  case'gone':respawnTick(a,dt);break}}
function startFlee(a){a.st='flee';a.t=CATCH[a.k].ft+rnd()*.5;a.jt=0}
function respawnTick(a,dt){a.t-=dt;if(a.t>0)return;const P=G.P;
 for(let k=0;k<12;k++){const an=rnd()*TAU,r=rnd()*260,x=a.ox+Math.cos(an)*r,y=a.oy+Math.sin(an)*r;if(!groundOK(x,y)||hyp(x-P.x,y-P.y)<520||!G.freeSpot(x,y,0))continue;
  if(a.k==='sala'&&!nearLava(x,y))continue;a.x=a.hx=x;a.y=a.hy=y;a.z=0;a.st='idle';a.t=1+rnd()*2;return}a.t=4}
function nearLava(x,y){for(const p of Z.ponds)if(p.lava&&G.inPond(x,y,130)&&!G.inPond(x,y,24))return true;return false}
function catchA(a){if(a.st!=='tired')return;a.st='gone';a.t=45+rnd()*30;G.give('meat',1);G.gainXP(4);G.burst(a.x,a.y,'warm',10,110,true,2.4,10);G.sfx('pick');
 const n={rabbit:'кролика',lizard:'ящерицу',sala:'саламандру'}[a.k];G.toast(`Вы поймали ${n}`);G.save()}
function updDeer(a,dt,d){
 if(a.st==='idle'||a.st==='graze'){a.t-=dt;if(a.t<=0){if(a.st==='graze'){const an=rnd()*TAU,r=rnd()*110;a.tx=a.hx+Math.cos(an)*r;a.ty=a.hy+Math.sin(an)*r;a.st='walk';a.t=6}else{a.st='graze';a.t=3+rnd()*5}}if(d<230){a.st='flee';a.jt=0}}
 else if(a.st==='walk'){const dx=a.tx-a.x,dy=a.ty-a.y,l=hyp(dx,dy);a.t-=dt;if(l<6||a.t<=0||!stepG(a,dx/l,dy/l,34,dt)){a.st='graze';a.t=3+rnd()*5}else a.ph+=dt*5;if(d<230){a.st='flee';a.jt=0}}
 else if(a.st==='flee'){fleeDir(a,dt);stepG(a,a.dx,a.dy,290,dt);a.ph+=dt*13;a.z=Math.abs(Math.sin(a.ph))*9;if(d>560){a.st='idle';a.t=1;a.z=0;a.hx=a.x;a.hy=a.y}}}
function updDuck(a,dt,d){const p=a.pond;a.t-=dt;a.z=Math.sin(G.time*2+a.ph)*.7;
 if(d<170){const P=G.P,dx=p.x-P.x,dy=p.y-P.y,l=hyp(dx,dy)||1;a.tx=p.x+dx/l*p.rx*.6;a.ty=p.y+dy/l*p.ry*.55;a.sp=55;a.t=3}
 else if(a.t<=0){const an=rnd()*TAU,r=Math.sqrt(rnd())*.65;a.tx=p.x+Math.cos(an)*p.rx*r;a.ty=p.y+Math.sin(an)*p.ry*r;a.sp=14+rnd()*8;a.t=5+rnd()*6;if(rnd()<.25&&d<500){say(a,'Кря!',1.4);snd(a.x,a.y,(t,n,k)=>t(620,420,.13,'square',.012*k),380)}}
 const dx=a.tx-a.x,dy=a.ty-a.y,l=hyp(dx,dy);a.moving=l>3;if(l>3){const s=Math.min(a.sp*dt,l);a.x+=dx/l*s;a.y+=dy/l*s;if(Math.abs(dx)>1)a.face=dx>0?1:-1}a.dip=!a.moving&&Math.sin(G.time*.7+a.ph)>.85}
function updFlyer(a,dt,d){
 if(a.st==='idle'){a.t-=dt;if(a.t<=0){a.t=.4+rnd()*1.6;a.peck=.35;if(!a.perch&&rnd()<.5){a.x+=(rnd()-.5)*10;a.y+=(rnd()-.5)*6;a.face=rnd()<.5?1:-1}if(a.k==='crow'&&rnd()<.06&&d<520){say(a,'Кар!',1.3);snd(a.x,a.y,(t,n,k)=>{t(720,520,.16,'sawtooth',.012*k);t(700,500,.16,'sawtooth',.012*k,.22)},420)}}a.peck=Math.max(0,(a.peck||0)-dt);
  if(d<(a.k==='crow'?175:140)){const P=G.P,l=d||1;a.st='fly';a.vx=(a.x-P.x)/l*(110+rnd()*60)+(rnd()-.5)*60;a.vy=(a.y-P.y)/l*(80+rnd()*40)+(rnd()-.5)*40;a.vz=60+rnd()*40;a.face=a.vx>0?1:-1;snd(a.x,a.y,(t,n,k)=>n(.3,2800,.6,.05*k),400)}}
 else if(a.st==='fly'){a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vz+=36*dt;a.ph+=dt*22;if(a.z>360){a.st='gone';a.t=22+rnd()*20}}
 else if(a.st==='gone'){a.t-=dt;if(a.t>0)return;const P=G.P;
  if(a.k==='crow'){const tr=pick(TREES);if(tr&&hyp(tr.x-P.x,tr.y-P.y)>520&&!A.some(b=>b!==a&&b.perch===tr&&b.st!=='gone')){perchOn(a,tr);return}a.t=4;return}
  for(let k=0;k<10;k++){const x=a.ox+(rnd()-.5)*300,y=a.oy+(rnd()-.5)*220;if(groundOK(x,y)&&hyp(x-P.x,y-P.y)>520&&G.freeSpot(x,y,0)){a.x=x;a.y=y;a.z=0;a.st='idle';return}}a.t=4}}
function perchOn(a,tr){a.perch=tr;a.x=tr.x+(rnd()-.5)*4;a.y=tr.y+1;a.z=46*tr.s;a.st='idle';a.face=rnd()<.5?1:-1}
function updGoat(a,dt,d){
 if(a.st==='jump'){a.t+=dt/.55;const k=Math.min(1,a.t);a.x=lerp(a.jx,a.tx,k);a.y=lerp(a.jy,a.ty,k);a.z=lerp(a.jz,a.tz,k)+Math.sin(k*Math.PI)*22;if(k>=1){a.z=a.tz;a.st=a.tz>0?'idle':'walk';a.t=a.tz>0?3:1.2;a.hx=a.x;a.hy=a.y}return}
 if(a.st==='walk'){a.t-=dt;const dx=a.tx-a.x,dy=a.ty-a.y,l=hyp(dx,dy);if(l<4||a.t<=0||!stepG(a,dx/l,dy/l,a.fast?95:30,dt)){a.st='idle';a.t=2+rnd()*4;a.fast=false}else a.ph+=dt*(a.fast?14:6)}
 else{a.t-=dt;if(a.t<=0){a.t=3+rnd()*5;if(a.z>0){}else if(a.rock&&!a.onRock&&d>420&&rnd()<.35){jumpTo(a,a.rock.x+3,a.rock.y+2,a.rock.h);a.onRock=true}else{const an=rnd()*TAU,r=rnd()*70;a.tx=a.hx+Math.cos(an)*r;a.ty=a.hy+Math.sin(an)*r;a.st='walk';a.t=5}
   if(rnd()<.2&&d<560){say(a,'Ме-е!',1.5);snd(a.x,a.y,(t,n,k)=>{t(540,420,.38,'sawtooth',.012*k);t(560,430,.3,'triangle',.01*k,.05)},420)}}}
 if(d<150&&a.st!=='jump'){const P=G.P,l=d||1;let tx=a.x+(a.x-P.x)/l*95,ty=a.y+(a.y-P.y)/l*95;if(!groundOK(tx,ty)){tx=a.x-(a.y-P.y)/l*95;ty=a.y+(a.x-P.x)/l*95}if(groundOK(tx,ty)){a.onRock=false;jumpTo(a,tx,ty,0);a.fast=true;a.tx2=tx}}}
function jumpTo(a,x,y,z){a.st='jump';a.t=0;a.jx=a.x;a.jy=a.y;a.jz=a.z;a.tx=x;a.ty=y;a.tz=z;if(Math.abs(x-a.x)>2)a.face=x>a.x?1:-1}
function updHawk(a,dt){a.ang+=a.w*dt;a.x=a.cx+Math.cos(a.ang)*a.R;a.y=a.cy+Math.sin(a.ang)*a.R*.75;a.hd=a.ang+Math.PI/2*Math.sign(a.w);a.ph+=dt}
let TREES=[];

/* ---------- animal art ---------- */
const DRAWA={
 rabbit(c,a){c.translate(a.x,a.y*ISO);G.shadowC(7,2.6,.26);c.translate(0,-a.z);c.scale(a.face,1);const tired=a.st==='tired';
  c.fillStyle=a.col;c.beginPath();c.ellipse(0,-6,7.5,5.2,0,0,TAU);c.fill();c.beginPath();c.arc(6.5,-10,3.8,0,TAU);c.fill();
  c.save();c.translate(5,-13);c.rotate(tired?1.1:-.25);c.beginPath();c.ellipse(0,-4.5,1.6,4.8,0,0,TAU);c.fill();c.restore();c.save();c.translate(7.5,-13);c.rotate(tired?1.35:.12);c.beginPath();c.ellipse(0,-4.5,1.6,4.8,0,0,TAU);c.fill();c.restore();
  c.fillStyle=a.col2;c.beginPath();c.ellipse(1,-3.6,4.8,2.2,0,0,TAU);c.fill();c.fillStyle='#ece6da';c.beginPath();c.arc(-7.5,-7,2.2,0,TAU);c.fill();c.fillStyle='#1a1410';c.fillRect(8,-11,1.4,1.4);hl(c,a,0)},
 lizard(c,a){c.translate(a.x,a.y*ISO);G.shadowC(8,2.2,.22);c.scale(a.face,1);const sw=Math.sin(a.ph)*(a.st==='idle'?.2:1);
  c.strokeStyle=a.col;c.lineCap='round';c.lineWidth=2.6;c.beginPath();c.moveTo(-5,-2);c.quadraticCurveTo(-12,-1+sw*3,-17,-3-sw*2);c.stroke();
  c.lineWidth=1.6;c.beginPath();c.moveTo(-3,-2);c.lineTo(-5+sw*2,1.5);c.moveTo(3,-2);c.lineTo(5-sw*2,1.5);c.moveTo(-3,-2.5);c.lineTo(-5-sw*2,-5.5);c.moveTo(3,-2.5);c.lineTo(5+sw*2,-5.5);c.stroke();
  c.fillStyle=a.col;c.beginPath();c.ellipse(0,-2.2,6.5,2.6,0,0,TAU);c.fill();c.beginPath();c.ellipse(7.5,-2.6,3.2,2.1,0,0,TAU);c.fill();c.fillStyle=a.col2;for(const x of[-3,0,3])c.fillRect(x-.7,-3.4,1.4,1.4);c.fillStyle='#14100c';c.fillRect(8.4,-3.6,1.1,1.1)},
 deer(c,a){c.translate(a.x,a.y*ISO);G.shadowC(15,4.5,.28);c.translate(0,-a.z);c.scale(a.face,1);const mv=a.st==='walk'||a.st==='flee',run=a.st==='flee',sw=mv?Math.sin(a.ph):0,graze=a.st==='graze'?1:0;
  c.strokeStyle=a.col2;c.lineWidth=2.2;c.lineCap='round';for(const[x,o]of[[-9,0],[-6,1.6],[7,.8],[10,2.4]]){const s=Math.sin(a.ph+o)*(run?7:3)*(mv?1:0);c.beginPath();c.moveTo(x,-17);c.lineTo(x+s,run?-2:0);c.stroke()}
  c.fillStyle=a.col;c.beginPath();c.ellipse(0,-20,13,6.5,0,0,TAU);c.fill();c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(0,-16.5,11,3,0,0,TAU);c.fill();c.fillStyle='#efe6d6';c.beginPath();c.ellipse(-13,-22,2.4,2,0,0,TAU);c.fill();
  c.fillStyle=a.col;const hx=graze?16:16,hy=graze?-8:-35;c.beginPath();c.moveTo(8,-24);c.lineTo(hx-2,hy+2);c.lineTo(hx+3,hy+3);c.lineTo(13,-20);c.closePath();c.fill();c.beginPath();c.ellipse(hx+2,hy,5,3.4,graze?.9:.35,0,TAU);c.fill();
  c.beginPath();c.ellipse(hx-2,hy-3.5,1.4,3,-.5,0,TAU);c.fill();c.fillStyle='#1a1410';c.fillRect(hx+3,hy-1.5,1.4,1.4);
  if(a.buck){c.strokeStyle='#cbb894';c.lineWidth=1.4;c.beginPath();c.moveTo(hx,hy-3);c.lineTo(hx-3,hy-12);c.lineTo(hx-6,hy-15);c.moveTo(hx-2,hy-9);c.lineTo(hx+2,hy-13);c.moveTo(hx+1,hy-3);c.lineTo(hx+3,hy-11);c.stroke()}},
 duck(c,a){const y=a.y*ISO;c.translate(a.x,y);c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(0,1,8,2.4,0,0,TAU);c.fill();c.translate(0,-a.z);c.scale(a.face,1);
  c.fillStyle=a.col2;c.beginPath();c.ellipse(0,-3,7.5,4,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.15)';c.beginPath();c.ellipse(-1,-4.5,5,1.6,0,0,TAU);c.fill();
  if(a.dip){c.fillStyle=a.col;c.beginPath();c.arc(6,-1,2.6,0,TAU);c.fill()}else{c.fillStyle=a.col;c.beginPath();c.arc(5.5,-8.5,3,0,TAU);c.fill();c.fillStyle='#d89a3a';c.beginPath();c.moveTo(8,-9);c.lineTo(11.5,-8);c.lineTo(8,-7);c.fill();c.fillStyle='#14100c';c.fillRect(6,-9.6,1.2,1.2)}
  c.fillStyle=G.shade(a.col2,-.3);c.beginPath();c.moveTo(-7,-4);c.lineTo(-10,-6);c.lineTo(-7,-2);c.fill()},
 bird(c,a){drawBirdish(c,a,1)},crow(c,a){drawBirdish(c,a,1.5)},
 goat(c,a){c.translate(a.x,a.y*ISO);G.shadowC(11,3.6,a.z>0?.14:.26);c.translate(0,-a.z);c.scale(a.face,1);const mv=a.st==='walk'||a.st==='jump',sw=mv?Math.sin(a.ph)*3:0,gr=a.st==='idle'&&Math.sin(G.time*.8+a.ph)>.3;
  c.strokeStyle=a.col2;c.lineWidth=2.2;c.lineCap='round';for(const[x,o]of[[-7,0],[-4,1],[5,.5],[8,1.5]]){c.beginPath();c.moveTo(x,-11);c.lineTo(x+(a.st==='jump'?3:Math.sin(a.ph+o)*sw),0);c.stroke()}
  c.fillStyle=a.col;c.beginPath();c.ellipse(0,-14,10,5.5,0,0,TAU);c.fill();c.fillStyle='rgba(0,0,0,.15)';c.beginPath();c.ellipse(0,-11,9,2.5,0,0,TAU);c.fill();
  c.strokeStyle=a.col;c.lineWidth=2.4;c.beginPath();c.moveTo(-9,-16);c.lineTo(-12,-19);c.stroke();
  const hx=gr?12:11,hy=gr?-6:-22;c.fillStyle=a.col;c.beginPath();c.moveTo(6,-17);c.lineTo(hx-1,hy);c.lineTo(hx+3,hy+2);c.lineTo(9,-13);c.closePath();c.fill();c.beginPath();c.ellipse(hx+2,hy+1,4.4,3,gr?1:.4,0,TAU);c.fill();
  c.strokeStyle='#5a4a3a';c.lineWidth=1.6;c.beginPath();c.moveTo(hx,hy-2);c.quadraticCurveTo(hx-5,hy-9,hx-8,hy-4);c.stroke();c.fillStyle='#14100c';c.fillRect(hx+2,hy-.5,1.3,1.3);c.fillStyle=a.col2;c.beginPath();c.moveTo(hx+3,hy+3);c.lineTo(hx+4,hy+7);c.lineTo(hx+1.5,hy+4);c.fill()},
 hawk(c,a){const y=a.y*ISO-a.z;c.translate(a.x,y);c.rotate(Math.atan2(Math.sin(a.hd)*ISO,Math.cos(a.hd)));const f=Math.sin(a.ph*(a.flap?9:2))*(a.flap?5:1.5);
  c.fillStyle='#3a3028';c.beginPath();c.moveTo(9,0);c.quadraticCurveTo(2,-3,-2,-4);c.lineTo(-4,-20-f);c.lineTo(-8,-18-f);c.lineTo(-9,-3);c.lineTo(-14,-2);c.lineTo(-16,0);c.lineTo(-14,2);c.lineTo(-9,3);c.lineTo(-8,18+f);c.lineTo(-4,20+f);c.lineTo(-2,4);c.quadraticCurveTo(2,3,9,0);c.fill();
  c.fillStyle='#8a7258';c.beginPath();c.ellipse(1,0,5,1.8,0,0,TAU);c.fill()},
 sala(c,a){DRAWA.lizard(c,a);hl(c,a,0)}
};
function drawBirdish(c,a,s){const P=G.P;c.translate(a.x,a.y*ISO);if(a.z<3||a.perch)G.shadowC(4*s,1.5*s,.22);c.translate(0,-a.z);c.scale(a.face*s,s);
 if(a.st==='fly'){const f=Math.sin(a.ph)*7;c.fillStyle=a.col;c.beginPath();c.ellipse(0,-3,4.5,2.5,0,0,TAU);c.fill();c.beginPath();c.arc(4,-4.5,2,0,TAU);c.fill();c.beginPath();c.moveTo(-2,-4);c.lineTo(-5,-4-f);c.lineTo(2,-4);c.fill();c.fillStyle=G.shade(a.col,-.25);c.beginPath();c.moveTo(-1,-3);c.lineTo(-3,-3+f*.7);c.lineTo(3,-3);c.fill();return}
 const pk=a.peck>0?Math.sin(a.peck/.35*Math.PI)*2.4:0;
 c.fillStyle=a.col;c.beginPath();c.ellipse(0,-3.5,4,2.8,-.15,0,TAU);c.fill();c.beginPath();c.moveTo(-3,-4);c.lineTo(-7,-5.5);c.lineTo(-3,-2.5);c.fill();c.beginPath();c.arc(3.5,-6+pk,2.1,0,TAU);c.fill();
 c.fillStyle=a.k==='crow'?'#3a3436':'#d8a24a';c.beginPath();c.moveTo(5.4,-6.4+pk);c.lineTo(7.6,-5.8+pk);c.lineTo(5.4,-5.2+pk);c.fill();c.fillStyle=a.k==='crow'?'#b8b0a0':'#14100c';c.fillRect(4,-7+pk,1,1);
 c.strokeStyle=G.shade(a.col,-.3);c.lineWidth=.8;c.beginPath();c.moveTo(-.5,-1);c.lineTo(-.5,0);c.moveTo(1,-1);c.lineTo(1,0);c.stroke()}

/* ---------- zone build ---------- */
M.zone=function(id){
 zid=id;Z=G.Z;C=Z.camp;visit++;zs=zState(id);if(lock)endLock(0);
 V=[];A=[];O=[];STAT=[];OBST=[];SEATS=[];SP={wander:[]};FF=[];NOTES.length=0;RIP=[];TREES=[];
 W8.k=null;W8.amt=0;W8.next=60+rnd()*60;wellCd=0;
 const s=Math.sign(Z.npc.x-C.x)||1,F=G.camp.fire;
 RES=[[C.x-40,C.y-40,52],[F.x,F.y,26],[Z.npc.x,Z.npc.y,20],[C.x+70,C.y+60,0],[C.x-s*175,C.y+55,42],[C.x+s*20,C.y-150,26],[C.x+s*125,C.y+145,24]];
 for(const r of RES)if(r[2])OBST.push({x:r[0],y:r[1],r:r[2]});
 const R=G.rng(Z.seed*977+31),mine=[];
 const far=(x,y,m)=>mine.every(q=>hyp(q[0]-x,q[1]-y)>=m);
 const ring=(r0,r1,pad,sp)=>{for(let t=0;t<500;t++){const a=R()*TAU,r=r0+R()*(r1-r0),x=C.x+Math.cos(a)*r,y=C.y+Math.sin(a)*r;if(campOK(x,y,pad)&&far(x,y,sp)){mine.push([x,y]);return{x,y}}}return null};
 // camp: fire seats, work spots, lanterns
 for(const[dx,dy]of[[38,-34],[78,-11],[-2,35]]){const o={x:C.x+dx,y:C.y+dy};SEATS.push(o);STAT.push({x:o.x,y:o.y,art:'seat',key:`life:${id}:seat`,draw:drawStatic})}
 SP.chop=ring(165,235,78,60);SP.lute=ring(155,230,74,60);SP.sweep=ring(170,250,80,70);
 if(SP.chop){STAT.push({x:SP.chop.x,y:SP.chop.y,art:'block',arg:VDEF[id][0].work,key:`life:${id}:block`,draw:drawStatic});OBST.push({x:SP.chop.x+6,y:SP.chop.y,r:20});G.addCollider(SP.chop.x,SP.chop.y,14)}
 if(SP.lute){STAT.push({x:SP.lute.x,y:SP.lute.y+1,art:'stump',key:`life:${id}:stump`,draw:drawStatic})}
 const LAN_=[];for(let i=0;i<3;i++){const p=ring(135,205,62,105);if(!p)continue;LAN_.push(p);STAT.push({x:p.x,y:p.y,art:'lantern',key:`life:${id}:lantern`,draw:drawStatic,lan:1});OBST.push({x:p.x,y:p.y,r:10});G.addCollider(p.x,p.y,7)}
 M._lan=LAN_;
 for(let i=0;i<6;i++){const p=ring(170,360,72,70);if(p)SP.wander.push(p)}
 for(const o of G.props)if(o.cr>0&&Math.abs(o.x-C.x)<560&&Math.abs(o.y-C.y)<560)OBST.push({x:o.x,y:o.y,r:o.cr*.8+6});
 VDEF[id].forEach((d,i)=>V.push(mkVillager(d,i)));
 // wild interactables (deterministic)
 const H=homes(),objs=[];const wild=pad=>{for(let t=0;t<900;t++){const x=130+R()*(WW-260),y=130+R()*(WH-260);if(!wildOK(x,y,H,pad)||!G.freeSpot(x,y,25)||G.roadDist(x,y)<64||G.inPond(x,y,110))continue;if(objs.some(o=>hyp(o.x-x,o.y-y)<280))continue;return{x,y}}return null};
 const add=(o,r)=>{objs.push(o);O.push(o);G.addCollider(o.x,o.y,r)};
 for(let i=0;i<4;i++){const p=wild(0);if(!p)continue;add({k:'chest',id:'c'+i,i,x:p.x,y:p.y,locked:i%2===1,name:i%2?'Запертый сундук':'Сундук',art:'chest',arg:'',key:'',draw:drawChest,lockT:0},15)}
 SHRINES[id].forEach(([name,type],i)=>{const p=wild(60);if(p)add({k:'shrine',id:'s'+i,i,x:p.x,y:p.y,name,type,art:'shrine',arg:type,key:`life:${id}:shrine:${type}`,draw:drawObj},20)});
 LORE[id].forEach(([name,text],i)=>{const p=wild(0);if(p)add({k:'lore',id:'l'+i,i,x:p.x,y:p.y,name,text,art:'lore',key:`life:${id}:lore`,draw:drawObj},15)});
 {const p=wild(-120);if(p)add({k:'well',id:'w0',i:0,x:p.x,y:p.y,name:WELL[id],art:'well',key:`life:${id}:well`,draw:drawObj},30)}
 // wildlife (random each visit)
 const spotNear=(x,y,r,test)=>{for(let t=0;t<40;t++){const a=rnd()*TAU,d=rnd()*r,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(groundOK(px,py)&&G.freeSpot(px,py,0)&&(!test||test(px,py)))return{x:px,y:py}}return null};
 const group=(n,per,r,fn,test)=>{for(let g=0;g<n;g++){const c=wildSpot(H,test);if(!c)continue;for(let k=0;k<per;k++){const p=k?spotNear(c.x,c.y,r,test):c;if(p)fn(p.x,p.y,k)}}};
 const ponds=Z.ponds.filter(p=>!p.lava);
 if(id==='mistwood'){
  group(2,2,70,(x,y,k)=>mkA('deer',x,y,{col:'#8a6a4a',col2:'#5a4330',buck:k===0,hb:44,st:'graze'}));
  group(3,2,60,(x,y)=>mkA('rabbit',x,y,{col:'#8b7b68',col2:'#b8a890',hb:24}));
  ponds.forEach((p,i)=>{for(let k=0;k<(i===2?1:2);k++){const an=rnd()*TAU,r=rnd()*.5;mkA('duck',p.x+Math.cos(an)*p.rx*r,p.y+Math.sin(an)*p.ry*r,{pond:p,col:k?'#6a5038':'#2e5a3a',col2:k?'#7a6048':'#6a5a48',hb:20,sp:15})}});
  group(2,4,46,(x,y)=>{const b=mkA('bird',x,y,{col:'#6a5646',fly:1,hb:18});b.ox=x;b.oy=y})}
 else if(id==='stonevale'){
  const rocks=G.props.filter(o=>o.type==='rock'&&o.x>150&&o.y>150&&o.x<WW-150&&o.y<WH-150&&wildOK(o.x,o.y,H));
  for(let g=0;g<2&&rocks.length;g++){const rk=rocks.splice(rnd()*rocks.length|0,1)[0],rock={x:rk.x,y:rk.y,h:24*rk.s};for(let k=0;k<3;k++){const p=k?spotNear(rk.x,rk.y,90):{x:rk.x+3,y:rk.y+2};if(!p)continue;const gt=mkA('goat',p.x,p.y,{col:k===1?'#8a7a68':'#d4ccba',col2:'#6a5e50',hb:34,rock});if(!k){gt.z=rock.h;gt.onRock=true}}}
  group(3,2,80,(x,y)=>mkA('lizard',x,y,{col:'#7f8f50',col2:'#c8b86a',hb:16}));
  for(let k=0;k<3;k++){const c=wildSpot(H);if(c)mkA('hawk',c.x,c.y,{cx:c.x,cy:c.y,R:110+rnd()*90,ang:rnd()*TAU,w:(rnd()<.5?-1:1)*(.45+rnd()*.25),z:230+rnd()*40,fly:1,hd:0,flap:0})}
  group(1,4,46,(x,y)=>{const b=mkA('bird',x,y,{col:'#7a6a52',fly:1,hb:18});b.ox=x;b.oy=y})}
 else if(id==='frostpass'){
  group(3,2,60,(x,y)=>mkA('rabbit',x,y,{col:'#e8edf2',col2:'#ffffff',hb:24}));
  group(2,4,46,(x,y)=>{const b=mkA('bird',x,y,{col:'#8a6a5a',fly:1,hb:18});b.ox=x;b.oy=y});
  for(let k=0;k<2;k++){const c=wildSpot(H);if(c)mkA('hawk',c.x,c.y,{cx:c.x,cy:c.y,R:120+rnd()*90,ang:rnd()*TAU,w:(rnd()<.5?-1:1)*(.45+rnd()*.25),z:230+rnd()*40,fly:1,hd:0,flap:0})}
  TREES=G.props.filter(o=>o.type==='dead'&&o.x>120&&o.y>120&&o.x<WW-120&&o.y<WH-120&&wildOK(o.x,o.y,H));
  const pool=TREES.slice();for(let k=0;k<4&&pool.length;k++){const tr=pool.splice(rnd()*pool.length|0,1)[0];const c=mkA('crow',tr.x,tr.y,{col:'#1e1a1c',fly:1,hb:20});c.ox=tr.x;c.oy=tr.y;perchOn(c,tr)}}
 else if(id==='heart'){
  TREES=G.props.filter(o=>o.type==='dead'&&o.x>120&&o.y>120&&o.x<WW-120&&o.y<WH-120&&wildOK(o.x,o.y,H));
  const pool=TREES.slice();for(let k=0;k<6&&pool.length;k++){const tr=pool.splice(rnd()*pool.length|0,1)[0];const c=mkA('crow',tr.x,tr.y,{col:'#2a2238',fly:1,hb:20});c.ox=tr.x;c.oy=tr.y;perchOn(c,tr)}}
 else{
  TREES=G.props.filter(o=>o.type==='dead'&&o.x>120&&o.y>120&&o.x<WW-120&&o.y<WH-120&&wildOK(o.x,o.y,H));
  const pool=TREES.slice();for(let k=0;k<8&&pool.length;k++){const tr=pool.splice(rnd()*pool.length|0,1)[0];const c=mkA('crow',tr.x,tr.y,{col:'#1e1a1c',fly:1,hb:20});c.ox=tr.x;c.oy=tr.y;perchOn(c,tr)}
  const lava=Z.ponds.filter(p=>p.lava);for(let k=0;k<7&&lava.length;k++){const p=lava[k%lava.length];for(let t=0;t<40;t++){const an=rnd()*TAU,x=p.x+Math.cos(an)*(p.rx+40+rnd()*80),y=p.y+Math.sin(an)*(p.ry+34+rnd()*60);if(groundOK(x,y)&&!G.inPond(x,y,24)&&wildOK(x,y,H,-200)){const a=mkA('sala',x,y,{col:'#d8542a',col2:'#2a1410',hb:16});a.ox=x;a.oy=y;break}}}}
 for(const a of A)if(a.ox===undefined){a.ox=a.x;a.oy=a.y}
 // night motes around the camera
 const nf=id==='mistwood'?26:id==='stonevale'||id==='frostpass'?14:22;for(let i=0;i<nf;i++)FF.push({x:0,y:0,z:10+rnd()*60,ph:rnd()*TAU,v:.5+rnd(),init:0});
 for(let i=0;i<22;i++)RIP.push({p:null,x:0,y:0,t:rnd(),l:1});
 for(const o of O)if(hyp(o.x-G.P.x,o.y-G.P.y)<300)discover(o,true);
};

/* ---------- weather ---------- */
const DROPS=[];for(let i=0;i<90;i++)DROPS.push({x:rnd(),y:rnd(),l:10+rnd()*12,s:.8+rnd()*.5});
let cloudC=null,skyC=null,warmC=null;
function mkGrad(col,a0){const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,G.rgba(col,a0));gr.addColorStop(1,G.rgba(col,0));g.fillStyle=gr;g.fillRect(0,0,4,128);return c}
function updWeather(dt){
 if(W8.k){W8.t+=dt;W8.amt=Math.min(1,W8.t/6,(W8.dur-W8.t)/6);if(W8.t>=W8.dur){W8.k=null;W8.amt=0;W8.next=100+rnd()*110}}
 else{W8.next-=dt;if(W8.next<=0)startWeather(pick(W8K[zid]||['rain']),45+rnd()*30)}
 if(G.amb)G.amb('rain',W8.k==='rain'?W8.amt*.8:0);
 if(!W8.k)return;const Wd=G.W,Hd=G.H;
 for(const d of DROPS){if(W8.k==='rain'){d.y+=dt*(700*d.s)/Hd;d.x+=dt*(120*d.s)/Wd}else if(W8.k==='dust'){d.x+=dt*(520+300*d.s)/Wd;d.y+=dt*(Math.sin(G.time*2+d.l)*30)/Hd}else if(W8.k==='ash'){d.y+=dt*(32+26*d.s)/Hd;d.x+=dt*(Math.sin(G.time*.8+d.l)*20+10)/Wd}else if(W8.k==='snow'){d.y+=dt*(55+45*d.s)/Hd;d.x+=dt*(Math.sin(G.time*.7+d.l)*26+14)/Wd}else if(W8.k==='blizzard'){d.x+=dt*(460+300*d.s)/Wd;d.y+=dt*(110+70*d.s+Math.sin(G.time*3+d.l)*40)/Hd}else{d.x+=dt*(90+90*d.s)/Wd;d.y-=dt*(70+80*d.s)/Hd}
  if(d.y>1.05){d.y-=1.1;d.x=rnd()*1.2-.1}else if(d.y<-.05){d.y+=1.1;d.x=rnd()*1.2-.2}if(d.x>1.05){d.x-=1.15;d.y=rnd()}}
 if(W8.k==='rain'){const cx=G.cam.x,cy=G.cam.y;for(const r of RIP){r.t+=dt/r.l;if(r.t>=1){r.t=0;r.l=.8+rnd()*.6;r.p=null;for(let k=0;k<3;k++){const p=Z.ponds[rnd()*Z.ponds.length|0];if(p.lava||Math.abs(p.x-cx)>700||Math.abs(p.y-cy)>600)continue;const an=rnd()*TAU,q=Math.sqrt(rnd())*.85;r.p=p;r.x=p.x+Math.cos(an)*p.rx*q;r.y=p.y+Math.sin(an)*p.ry*q;break}}}}}
function startWeather(k,dur){W8.k=k;W8.t=0;W8.dur=dur;W8.amt=0;if(!G.paused)G.toast(W8T[k])}
function drawWeather(c,Wd,Hd){const k=W8.amt;if(!k||!W8.k)return;const t=W8.k;
 if(t==='rain'){c.fillStyle=`rgba(30,40,55,${.12*k})`;c.fillRect(0,0,Wd,Hd);c.strokeStyle=`rgba(190,210,235,${.32*k})`;c.lineWidth=1;c.beginPath();const n=Math.round(DROPS.length*k);for(let i=0;i<n;i++){const d=DROPS[i],x=d.x*Wd,y=d.y*Hd;c.moveTo(x,y);c.lineTo(x-d.l*.2,y-d.l*1.4)}c.stroke()}
 else if(t==='dust'){const g=k*(.55+.45*Math.sin(G.time*.9)**2);c.fillStyle=`rgba(170,140,100,${.13*g})`;c.fillRect(0,0,Wd,Hd);
  if(!cloudC){cloudC=document.createElement('canvas');cloudC.width=256;cloudC.height=128;const q=cloudC.getContext('2d'),gr=q.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(200,170,125,1)');gr.addColorStop(1,'rgba(200,170,125,0)');q.setTransform(1,0,0,.5,0,0);q.fillStyle=gr;q.fillRect(0,0,256,256)}
  for(let i=0;i<5;i++){const x=((G.time*(90+i*25)+i*370)%(Wd+700))-350,y=Hd*(.15+i*.18)+Math.sin(G.time*.5+i)*20;c.globalAlpha=.22*g;c.drawImage(cloudC,x-260,y-80,520,160)}c.globalAlpha=1;
  c.strokeStyle=`rgba(215,190,150,${.4*g})`;c.lineWidth=1.2;c.beginPath();for(let i=0;i<50;i++){const d=DROPS[i],x=d.x*Wd,y=d.y*Hd;c.moveTo(x,y);c.lineTo(x-12-d.l,y)}c.stroke()}
 else if(t==='ash'){c.fillStyle=`rgba(40,34,32,${.14*k})`;c.fillRect(0,0,Wd,Hd);c.fillStyle=`rgba(205,198,192,${.6*k})`;const n=Math.round(70*k);for(let i=0;i<n;i++){const d=DROPS[i],s=1.4+d.s*1.6;c.fillRect(d.x*Wd,d.y*Hd,s,s)}}
 else if(t==='snow'){c.fillStyle=`rgba(200,214,235,${.07*k})`;c.fillRect(0,0,Wd,Hd);c.fillStyle=`rgba(250,252,255,${.8*k})`;const n=Math.round(DROPS.length*k);for(let i=0;i<n;i++){const d=DROPS[i],s=1.5+d.s*2.2;c.fillRect(d.x*Wd,d.y*Hd,s,s)}}
 else if(t==='blizzard'){const g=k*(.6+.4*Math.sin(G.time*.8)**2);c.fillStyle=`rgba(222,232,245,${.2*g})`;c.fillRect(0,0,Wd,Hd);
  c.strokeStyle=`rgba(245,249,255,${.55*k})`;c.lineWidth=1.4;c.beginPath();for(let i=0;i<DROPS.length;i++){const d=DROPS[i],x=d.x*Wd,y=d.y*Hd;c.moveTo(x,y);c.lineTo(x-8-d.l*.9,y-2-d.l*.2)}c.stroke();
  c.fillStyle=`rgba(255,255,255,${.75*k})`;for(let i=0;i<45;i++){const d=DROPS[i],s=2+d.s*2;c.fillRect(d.x*Wd+((i*37)%50)-25,d.y*Hd+((i*53)%40)-20,s,s)}}
 else{c.fillStyle=`rgba(120,30,10,${.1*k})`;c.fillRect(0,0,Wd,Hd);c.globalCompositeOperation='lighter';const gs=G.glowSpr('fire'),n=Math.round(60*k);for(let i=0;i<n;i++){const d=DROPS[i],r=3+d.s*4;c.globalAlpha=k*(.5+.5*Math.sin(G.time*8+i));c.drawImage(gs,d.x*Wd-r,d.y*Hd-r,r*2,r*2)}c.globalAlpha=1;c.globalCompositeOperation='source-over'}}

/* ---------- lock-picking minigame ---------- */
function startLock(o){lock={o,ang:-Math.PI/2,spd:3,dir:1,a0:0,w:.8,hits:0,miss:0,fl:0,fc:'#e8c27a'};newArc();G.capture(lockInput);G.sfx('spark')}
function newArc(){for(let k=0;k<20;k++){const a=rnd()*TAU;if(Math.abs(G.angDiff(a,lock.ang))>1.4){lock.a0=a;break}}}
function lockInput(kind){if(!lock)return;if(kind==='cancel'||kind==='dodge'){endLock(0);G.toast('Взлом прерван');return}
 const d=Math.abs(G.angDiff(lock.ang,lock.a0+lock.w/2));
 if(d<=lock.w/2+.05){lock.hits++;lock.fl=.3;lock.fc='#e8c27a';G.sfx('spark');if(lock.hits>=3){const o=lock.o;endLock(1);openChest(o);return}lock.spd*=1.25;lock.dir=-lock.dir;lock.w*=.9;newArc()}
 else{lock.miss++;lock.fl=.3;lock.fc='#e0605e';G.sfx('deny');if(lock.miss>=3){const o=lock.o;endLock(0);o.lockT=G.time+10;G.toast('Отмычка сломалась');}}}
function endLock(){G.capture(null);lock=null}
function drawLock(c,Wd,Hd){const L=lock,cx=Wd/2,cy=Hd*.56,R=Math.min(56,Hd*.15);
 c.fillStyle='rgba(4,6,8,.5)';c.fillRect(0,0,Wd,Hd);
 c.fillStyle='rgba(9,13,15,.82)';rrect(c,cx-R-44,cy-R-48,(R+44)*2,(R+48)*2+26,18);c.fill();c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1;c.stroke();
 c.textAlign='center';c.fillStyle='#e8c27a';c.font='700 15px -apple-system,system-ui,sans-serif';c.fillText('Взлом замка',cx,cy-R-24);
 c.lineCap='round';c.lineWidth=10;c.strokeStyle='rgba(255,255,255,.12)';c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();
 c.strokeStyle='#e8c27a';c.beginPath();c.arc(cx,cy,R,L.a0,L.a0+L.w);c.stroke();
 if(L.fl>0){c.strokeStyle=G.rgba(L.fc,L.fl*2);c.lineWidth=4;c.beginPath();c.arc(cx,cy,R+11,0,TAU);c.stroke()}
 c.strokeStyle='#f4efe4';c.lineWidth=3;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(L.ang)*(R+6),cy+Math.sin(L.ang)*(R+6));c.stroke();c.fillStyle='#7a7e84';c.beginPath();c.arc(cx,cy,7,0,TAU);c.fill();
 for(let i=0;i<3;i++){c.fillStyle=i<L.hits?'#e8c27a':'rgba(255,255,255,.18)';c.beginPath();c.arc(cx-16+i*16,cy+R+20,5,0,TAU);c.fill()}
 c.fillStyle='#9fb0aa';c.font='600 11.5px -apple-system,system-ui,sans-serif';c.fillText(`Касание — когда стрелка в золоте · уклон — отмена · промахов ${L.miss}/3`,cx,cy+R+44)}

/* ---------- interactables ---------- */
function openChest(o){zs.c[o.i]=Date.now();discover(o,true);const zi=Z.i,cy=G.cycle,mul=(1+zi*.6)*(1+cy*.4)*(o.locked?1.6:1);
 const gold=Math.round((9+rnd()*10)*mul);for(let k=0;k<3;k++)G.drop('gold',Math.max(1,Math.round(gold/3)),o.x,o.y+6);
 const base=Z.nodes.map(n=>n[0]);G.drop(base[0],1+(rnd()<.5),o.x,o.y+6);if(rnd()<.5)G.drop(base[1]||base[0],1,o.x,o.y+6);
 const ex=(EXTRA[zid]||[]).filter(k=>G.ITEM[k]);if(ex.length&&rnd()<(o.locked?.8:.45))G.drop(pick(ex),1,o.x,o.y+6);
 if(rnd()<(o.locked?.8:.4))G.drop('pot',1,o.x,o.y+6);
 G.gainXP(8+zi*4);G.burst(o.x,o.y,'gold',18,150,true,2.6,20);G.sfx('coin');G.toast(o.locked?'Замок поддался!':'Сундук открыт');G.save()}
function useChest(o){if(!o.locked){openChest(o);return}
 const wait=o.lockT>G.time;
 G.dialog('Запертый сундук','Замок проржавел, но держится. Можно поддеть крышку куском руды или попробовать взломать замок.',[
  {label:'Поддеть рудой · 1 руда',disabled:!G.has('ore',1),act:()=>{if(G.take('ore',1)){G.sfx('slam');openChest(o)}}},
  {label:wait?'Отмычка остывает…':'Взломать замок',disabled:wait,act:()=>startLock(o)}])}
function useShrine(o){const cd=shrineCd(o);if(cd>0){G.toast(`Святилище молчит · ещё ${Math.ceil(cd/60000)} мин`);return}
 zs.s[o.i]=Date.now();discover(o,true);buffs[o.type]=BUFF_T;const b=BUFF[o.type];G.toast(`${o.name}: ${b.t} на 2 минуты`);G.sfx('quest');G.burst(G.P.x,G.P.y,b.g,22,140,true,3,30);G.save()}
function useLore(o){discover(o,true);const first=!zs.l.includes(o.i);if(first){zs.l.push(o.i);G.gainXP(12);G.save()}G.dialog(o.name,o.text)}
function useWell(o){discover(o,true);const P=G.P,mh=G.maxHp();if(P.hp>=mh-.5){G.toast('Вода холодна и чиста. Вы полны сил.');return}if(wellCd>G.time){G.toast('Вода ещё мутная — подождите немного');return}
 G.heal(mh);wellCd=G.time+60;G.sfx('potion');G.burst(P.x,P.y,'green',22,120,true,3,30);G.addText(P.x,P.y-60,'Силы восстановлены','#9fe6a0',14)}

/* ---------- hooks ---------- */
M.init=()=>{G.registerItem('meat',{name:'Мясо',color:'#c8645a',price:4,desc:'Свежая дичь. Ценится у торговца и у костра.',drawPick(c){c.fillStyle='#e8dcc8';c.fillRect(2,-2,6,2.4);c.beginPath();c.arc(8.5,-2.6,1.6,0,TAU);c.arc(8.5,.4,1.6,0,TAU);c.fill();c.fillStyle='#a8483e';c.beginPath();c.ellipse(-1,-1,6,4.4,-.3,0,TAU);c.fill();c.fillStyle='#d8786a';c.beginPath();c.ellipse(-2,-2.2,3.2,1.8,-.3,0,TAU);c.fill()}});
 globalThis.__AE&&(globalThis.__AE.life=M)};
M.load=d=>{if(!d||typeof d!=='object')return;if(typeof d.day==='number'&&d.day>=0&&d.day<1)dayT=lastDay=d.day;
 if(d.b&&typeof d.b==='object')for(const k in buffs)buffs[k]=clamp(+d.b[k]||0,0,BUFF_T);
 if(d.z&&typeof d.z==='object')for(const k in d.z)if(G.ZONES[k])SAVE_Z[k]=d.z[k];
 dayCurve(dayT)};
M.save=()=>{const b={};for(const k in buffs)if(buffs[k]>0)b[k]=Math.round(buffs[k]);return{v:1,day:Math.round(dayT*1e4)/1e4,b,z:SAVE_Z}};
M.die=()=>{if(lock)endLock()};
M.update=dt=>{
 lastDay=dayT;dayT+=dt/DAY;if(dayT>=1)dayT-=1;dayCurve(dayT);
 if(lastDay<.56&&dayT>=.56)G.toast('Наступает ночь');else if(lastDay<.965&&dayT>=.965)G.toast('Рассвет');
 for(const k in buffs)if(buffs[k]>0){buffs[k]-=dt;if(buffs[k]<=0){buffs[k]=0;if(k!=='xp')G.toast('Благословение угасло')}}
 if(buffs.regen>0&&!G.P.dead)G.heal(G.maxHp()*.012*dt);
 if(lock){lock.ang+=lock.spd*lock.dir*dt;lock.fl=Math.max(0,lock.fl-dt)}
 if(!Z)return;
 updWeather(dt);
 const P=G.P;
 for(const v of V)updVillager(v,dt);
 for(const a of A){const d=hyp(a.x-P.x,a.y-P.y);if(a.k==='hawk'){updHawk(a,dt);continue}if(d>1300&&a.st!=='gone')continue;a.bubT-=dt;
  switch(a.k){case'rabbit':case'lizard':case'sala':updCatchable(a,dt,d);break;case'deer':updDeer(a,dt,d);break;case'duck':updDuck(a,dt,d);break;case'bird':case'crow':updFlyer(a,dt,d);break;case'goat':updGoat(a,dt,d);break}}
 for(const n of NOTES)if(n.t>0){n.t-=dt;n.z+=18*dt;n.x+=n.vx*dt}
 discT-=dt;if(discT<=0){discT=.3;for(const o of O)if(!disc(o)&&hyp(o.x-P.x,o.y-P.y)<280)discover(o)}
 if(NIGHT>.05){const cx=G.cam.x,cy=G.cam.y,hw=G.W/vz()/2+60,hh=G.H/vz()/ISO/2+60;for(const f of FF){if(!f.init||f.x<cx-hw||f.x>cx+hw||f.y<cy-hh||f.y>cy+hh){f.init=1;f.x=cx+(rnd()*2-1)*hw;f.y=cy+(rnd()*2-1)*hh;if(zid==='ashfield')f.z=rnd()*20}
  if(zid==='ashfield'){f.z+=dt*(20+30*f.v);f.x+=dt*10*Math.sin(G.time+f.ph);if(f.z>140){f.z=0;f.x=cx+(rnd()*2-1)*hw;f.y=cy+(rnd()*2-1)*hh}}else{f.x+=Math.sin(G.time*.6*f.v+f.ph)*12*dt;f.y+=Math.cos(G.time*.5*f.v+f.ph)*8*dt}}}};
const vz=()=>G.Zm||clamp(Math.sqrt(G.W*G.H)/640,.72,1.25);
M.draw=(push,vis)=>{frame++;
 for(const o of STAT)if(vis(o.x,o.y))push(o);
 for(const o of O)if(vis(o.x,o.y))push(o);
 for(const v of V)if(vis(v.x,v.y))push(v);
 for(const a of A){if(a.st==='gone'||!vis(a.x,a.y))continue;if(a.pr){a.pr.x=a.x;a.pr.y=a.k==='hawk'?a.y+4000:a.y+a.z*1.6;push(a.pr)}else push(a)}};
M.ground=(c,vis)=>{
 for(const a of A){if(a.st==='gone')continue;
  if(a.k==='duck'&&a.moving&&vis(a.x,a.y)){c.strokeStyle='rgba(220,240,255,.28)';c.lineWidth=1;c.beginPath();const y=a.y*ISO,b=-a.face;c.moveTo(a.x+b*4,y-1);c.lineTo(a.x+b*16,y-4);c.moveTo(a.x+b*4,y+1);c.lineTo(a.x+b*16,y+4);c.stroke()}
  else if((a.k==='hawk'||(a.st==='fly'&&a.z>3))&&vis(a.x,a.y)){const s=a.k==='hawk'?1:.5;c.fillStyle='rgba(0,0,0,.13)';c.beginPath();c.ellipse(a.x+a.z*.1,a.y*ISO,14*s,4.5*s,0,0,TAU);c.fill()}}
 if(W8.k==='rain'&&W8.amt>0){c.lineWidth=1;for(const r of RIP){if(!r.p||!vis(r.x,r.y))continue;const k=r.t;c.strokeStyle=`rgba(210,235,255,${(1-k)*.5*W8.amt})`;c.beginPath();c.ellipse(r.x,r.y*ISO,2+k*11,(2+k*11)*.4,0,0,TAU);c.stroke()}}};
M.lights=add=>{litFrame=frame;const L=clamp((NIGHT-.12)/.5,0,1);
 if(L>0)for(const o of STAT)if(o.lan)add(o.x+11,o.y,230,'warm',.8*L+Math.sin(G.time*9+o.x)*.03);
 for(const o of O)if(o.k==='shrine'&&!shrineCd(o))add(o.x,o.y,130,BUFF[o.type].g,.35+.25*NIGHT);
 for(const a of A)if(a.k==='sala'&&a.st!=='gone')add(a.x,a.y,70,'lava',.35);
 if(buffActive())add(G.P.x,G.P.y,140,BUFF[firstBuff()].g,.3)};
const buffActive=()=>buffs.dmg>0||buffs.speed>0||buffs.regen>0;
const firstBuff=()=>buffs.dmg>0?'dmg':buffs.speed>0?'speed':'regen';
M.emissive=(c,vis)=>{const t=G.time;
 if(litFrame!==frame&&(NIGHT>.02||WARM>.02||W8.amt>0)){tint();const l=.299*TM[0]+.587*TM[1]+.114*TM[2],k=l<.62?.62/l:1;c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.globalAlpha=1;c.fillStyle=`rgb(${Math.min(255,TM[0]*k*255)|0},${Math.min(255,TM[1]*k*255)|0},${Math.min(255,(TM[2]*k+NIGHT*.05)*255)|0})`;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore();c.globalCompositeOperation='lighter'}
 const L=clamp((NIGHT-.12)/.5,0,1);
 if(L>0)for(const o of STAT)if(o.lan&&vis(o.x,o.y)){const f=.85+Math.sin(t*9+o.x)*.08;G.glow(o.x+11,o.y*ISO-44,30*f,'warm',.7*L);G.glow(o.x+11,o.y*ISO-44,8,'gold',.9*L)}
 for(const o of O){if(!vis(o.x,o.y))continue;
  if(o.k==='shrine'){const cd=shrineCd(o)>0,g=BUFF[o.type].g;G.glow(o.x,o.y*ISO-64,cd?14:26+Math.sin(t*2.4+o.x)*4,g,cd?.15:.75);if(!cd)G.glow(o.x,o.y*ISO-8,40,g,.18)}
  else if(o.k==='lore')G.glow(o.x,o.y*ISO-30,22,'cool',.12+.06*Math.sin(t*1.3+o.x)+(zs.l.includes(o.i)?0:.1));
  else if(o.k==='chest'&&!chestOpen(o)&&(t*.7+o.i*.37)%3<.35){const p=((t*.7+o.i*.37)%3)/.35;G.glow(o.x+8,o.y*ISO-26,12*Math.sin(p*Math.PI),'white',.9)}
  else if(o.k==='well'&&zid==='ashfield'&&rnd()<.15)G.part(o.x+(rnd()-.5)*30,o.y,(rnd()-.5)*8,0,1.6,4,'#9a9290',false,18,26)}
 for(const a of A)if(a.k==='sala'&&a.st!=='gone'&&vis(a.x,a.y))G.glow(a.x,a.y*ISO-3,14,'lava',.45);
 if(NIGHT>.05){const g=zid==='mistwood'?'green':zid==='ashfield'?'fire':'cool',r=zid==='ashfield'?4:6;for(const f of FF){if(!f.init)continue;const a=NIGHT*(zid==='ashfield'?.7*(1-f.z/140):.25+.35*Math.max(0,Math.sin(t*2.6*f.v+f.ph)));if(a>.02)G.glow(f.x,f.y*ISO-f.z,r,g,a)}}
 if(buffActive()&&!G.P.dead){const P=G.P;let i=0;for(const k of['dmg','speed','regen'])if(buffs[k]>0){const an=t*3+i*2.1,fade=buffs[k]<10?.4+.4*Math.sin(t*10):1;G.glow(P.x+Math.cos(an)*17,P.y*ISO-12+Math.sin(an)*6,6,BUFF[k].g,.85*fade);G.glow(P.x,P.y*ISO-4,24,BUFF[k].g,.12*fade);i++}}
 // speech bubbles and notes: normal blending, drawn after the light map so they stay readable at night
 c.save();c.globalCompositeOperation='source-over';c.font=FONT;c.textAlign='center';c.textBaseline='middle';
 for(const n of NOTES){if(n.t<=0||!vis(n.x,n.y))continue;const x=n.x,y=n.y*ISO-n.z;c.globalAlpha=Math.min(1,n.t/n.m*2)*.85;c.fillStyle='#f0e6c8';c.beginPath();c.ellipse(x,y,2.6,1.9,-.4,0,TAU);c.fill();c.fillRect(x+1.6,y-8,1.1,8);if(n.c)c.fillRect(x+1.6,y-8,4,1.4)}
 const bub=o=>{if(o.bubT<=0||!vis(o.x,o.y))return;const a=Math.min(1,o.bubT*3,(o.bubM-o.bubT)*6);const w=o.bubW+14,h=19,x=o.x,y=(o.sitting?o.y+9/ISO:o.y)*ISO-o.hb-(o.z||0)-(o.sitting?0:0)-14;c.globalAlpha=a;c.fillStyle='rgba(14,17,19,.8)';rrect(c,x-w/2,y-h/2,w,h,7);c.fill();c.beginPath();c.moveTo(x-4,y+h/2-.5);c.lineTo(x,y+h/2+4.5);c.lineTo(x+4,y+h/2-.5);c.fill();c.fillStyle='#efe6cf';c.fillText(o.bubTx,x,y+.5)};
 for(const v of V)bub(v);for(const a of A)if(a.st!=='gone')bub(a);
 c.restore()};
M.overlay=(c,Wd,Hd)=>{
 if(NIGHT>.02||WARM>.05){if(!skyC){skyC=mkGrad('#081430',1);warmC=mkGrad('#ff8a3a',1)}if(NIGHT>.02){c.globalAlpha=NIGHT*.42;c.drawImage(skyC,0,0,Wd,Hd*.5)}const w=WARM*(1-NIGHT*.5);if(w>.05){c.globalAlpha=w*.1;c.drawImage(warmC,0,0,Wd,Hd*.6)}c.globalAlpha=1}
 drawWeather(c,Wd,Hd);if(lock)drawLock(c,Wd,Hd);c.globalAlpha=1};
M.interact=cand=>{
 if(lock)return;
 for(const v of V)cand(v,72,'Говорить',talk,4);
 for(const o of O){if(o.k==='chest'){if(!chestOpen(o))cand(o,74,o.locked?'Взломать':'Открыть',useChest,2)}else if(o.k==='shrine'){if(!shrineCd(o))cand(o,84,'Молиться',useShrine,2)}else if(o.k==='lore')cand(o,74,'Читать',useLore,1);else if(o.k==='well')cand(o,90,'Испить',useWell,1)}
 for(const a of A)if(a.st==='tired')cand(a,66,'Поймать',catchA,30)};
M.minimap=dot=>{for(const o of O){if(!disc(o))continue;let col;if(o.k==='chest')col=chestOpen(o)?'rgba(232,194,122,.35)':'#e8c27a';else if(o.k==='shrine')col=shrineCd(o)?'rgba(200,200,220,.35)':BUFF[o.type].c;else if(o.k==='lore')col=zs.l.includes(o.i)?'rgba(184,200,216,.45)':'#b8c8d8';else col='#6fc3e0';dot(o.x,o.y,2.6,col,false)}};
M.filters={
 dmg:v=>buffs.dmg>0?v*1.2:v,
 speed:v=>buffs.speed>0?v*1.15:v,
 xp:v=>buffs.xp>0?v*1.1:v,
 ambient:v=>ambientF(v)};
M.dbg={
 setDay(t){dayT=lastDay=((t%1)+1)%1;dayCurve(dayT)},get day(){return dayT},get night(){return NIGHT},
 weather(k,d=60){startWeather(k,d);W8.t=6;W8.amt=1},stopWeather(){W8.k=null;W8.amt=0},get W8(){return W8},
 get villagers(){return V},get animals(){return A},get objects(){return O},get statics(){return STAT},get buffs(){return buffs},get lock(){return lock},spots:()=>SP,ambient:ambientF};
G.register(M);
})();
