/* Aethernfall mod: quests — quest board contracts, side stories, journal. */
(()=>{'use strict';
const G=globalThis.AE;if(!G)return;
const TAU=Math.PI*2,ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const ZN=z=>(G.ZONES[z]||{}).name||z;
const pick=a=>a[Math.random()*a.length|0];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

/* ---------- data ---------- */
const TN={kill:'Охота',gather:'Сбор',elite:'Элита',deliver:'Доставка',search:'Поиск'};
const TC={kill:'#d8705e',gather:'#8fcf6a',elite:'#d77ae0',deliver:'#e0a85a',search:'#7fc8e0'};
const NPL={wolf:'Волки',raider:'Налётчики',archer:'Лучники',golem:'Големы',imp:'Бесы',brute:'Громилы',icewolf:'Снежные волки',troll:'Тролли',wraith:'Морозные духи',voidwolf:'Пустотные волки',starknight:'Звёздные рыцари',starcaster:'Звездочёты',shardgolem:'Осколочные големы'};
const DAT={mistwood:'Тавину',stonevale:'Орму',ashfield:'Вейлу',frostpass:'Соле',heart:'Вейлу'};
const TPL={
 mistwood:[
  {t:'kill',k:'wolf',n:6,title:'Волчья пошлина',desc:'Стая режет овец у тропы. Пастухи платят за каждый хвост.'},
  {t:'kill',k:'raider',n:5,title:'Налёт на налётчиков',desc:'Банда с дороги грабит обозы. Верни им должок.'},
  {t:'gather',k:'herb',n:5,title:'Травы для лазарета',desc:'Знахарке нужны белые цветы с озёрных берегов. Свежие, не жёваные.'},
  {t:'gather',k:'wood',n:4,title:'Дрова до заморозков',desc:'Лагерю нужен запас сухих дров. Ограду Тавина не трогать.'},
  {t:'elite',k:'wolf',name:'Серогрив',title:'Серогрив',desc:'Старый волк с седой гривой. Умён, зол и очень, очень голоден.'},
  {t:'elite',k:'raider',name:'Гарт Клеймёный',title:'Голова Гарта',desc:'Главарь налётчиков. Говорят, клеймо он поставил себе сам. Дважды.'},
  {t:'deliver',k:'wood',n:4,title:'Частокол для Тавина',desc:'Тавин чинит ограду лагеря. Отнеси ему древесину.'},
  {t:'deliver',k:'herb',n:4,title:'Припарки',desc:'У Тавина ноет колено. Он это отрицает. Отнеси ему травы.'},
  {t:'search',item:'Кошель мельника',title:'Кошель мельника',desc:'Мельник обронил кошель, удирая от волков. Ищи блеск в траве.'},
  {t:'search',item:'Дневник травницы',title:'Пропавший дневник',desc:'Травница потеряла дневник. Записи бесценны, почерк ужасен.'}],
 stonevale:[
  {t:'kill',k:'archer',n:5,title:'Тишина на тропе',desc:'Лучники стреляют по путникам. Сделай так, чтобы перестали.'},
  {t:'kill',k:'golem',n:3,title:'Ржавые часовые',desc:'Старые големы бродят без приказа. Пора им на покой.'},
  {t:'kill',k:'raider',n:4,title:'Дорожный сбор',desc:'Налётчики берут плату за проход. Отмени этот налог.'},
  {t:'gather',k:'ore',n:5,title:'Серебро для кузни',desc:'Кузнецу нужна серебряная руда. Ищи голубой блеск в скалах.'},
  {t:'gather',k:'herb',n:4,title:'Горькая полынь',desc:'Горные травы лечат кашель. На вкус — как кашель.'},
  {t:'elite',k:'golem',name:'Ржавый Колосс',title:'Ржавый Колосс',desc:'Голем выше остальных на голову. И ещё на одну голову.'},
  {t:'elite',k:'archer',name:'Ирма Соколиный Глаз',title:'Соколиный Глаз',desc:'Лучница, что попадает в монету за сто шагов. Монет ей не жалко.'},
  {t:'deliver',k:'ore',n:4,title:'Руда для Орма',desc:'Орм мастерит что-то странное. Не спрашивай. Просто принеси руду.'},
  {t:'deliver',k:'herb',n:3,title:'Чай отшельника',desc:'Орм пьёт отвар из горных трав. Говорит, так лучше слышно камни.'},
  {t:'search',item:'Рунная печать',title:'Печать стража',desc:'Где-то в долине лежит печать древнего стража. Светится, если повезёт.'},
  {t:'search',item:'Фляга разведчика',title:'Фляга разведчика',desc:'Разведчик потерял флягу. Говорит, там была вода. Пахло не водой.'}],
 ashfield:[
  {t:'kill',k:'imp',n:6,title:'Бесогонка',desc:'Бесы снова вьются над полем. Развей их, пока не расплодились.'},
  {t:'kill',k:'brute',n:3,title:'Рога долой',desc:'Громилы топчут последние уцелевшие тропы.'},
  {t:'gather',k:'wood',n:5,title:'Тлеющие брёвна',desc:'Для сигнальных огней нужна обугленная древесина.'},
  {t:'gather',k:'ore',n:3,title:'Пепельная руда',desc:'Руда из пепла крепче обычной. И горячее. Бери в перчатках.'},
  {t:'elite',k:'brute',name:'Пепельный Мясник',title:'Пепельный Мясник',desc:'Громила в обгорелой маске. Оружие ему не нужно, но оно у него есть.'},
  {t:'elite',k:'imp',name:'Шипящая Искра',title:'Шипящая Искра',desc:'Бес, который поджигает собственную тень. Быстрый и очень злой.'},
  {t:'deliver',k:'wood',n:5,title:'Топливо для маяка',desc:'Вейлу нужна древесина для сигнального огня.'},
  {t:'deliver',k:'ore',n:3,title:'Оковы для пламени',desc:'Вейл куёт печати против бесов. Нужна руда.'},
  {t:'search',item:'Обгорелое письмо',title:'Письмо из пепла',desc:'Гонец сгорел, а письмо — нет. Почти. Найди его среди пепла.'},
  {t:'search',item:'Медальон смотрителя',title:'Медальон смотрителя',desc:'Прежний смотритель потерял медальон. Вейл хочет вернуть его семье.'}],
 frostpass:[
  {t:'kill',k:'icewolf',n:6,title:'Белая стая',desc:'Снежные волки воют у самого лагеря. Сола не спит третью ночь.'},
  {t:'kill',k:'troll',n:3,title:'Тролли на тропе',desc:'Тролли завалили перевал камнями и берут плату костями. Твоими, если повезёт.'},
  {t:'kill',k:'wraith',n:5,title:'Развеять холод',desc:'Морозные духи вытягивают тепло из костров. Развей их, пока огонь жив.'},
  {t:'gather',k:'wood',n:6,title:'Дрова на зиму',desc:'Зима здесь не кончается. Дрова — тоже не должны.'},
  {t:'gather',k:'ore',n:4,title:'Подковы для саней',desc:'Без железа сани не пройдут по льду. Руда — в серых скалах.'},
  {t:'elite',k:'troll',name:'Горбун Ледоруб',title:'Горбун Ледоруб',desc:'Огромный тролль с ледяной дубиной. Говорят, он сам себе вырубил пещеру. Головой.'},
  {t:'elite',k:'icewolf',name:'Белая Смерть',title:'Белая Смерть',desc:'Волчица, белая как буран. Её видно, только когда уже поздно.'},
  {t:'elite',k:'wraith',name:'Плачущая Вьюга',title:'Плачущая Вьюга',desc:'Дух, что плачет голосом пропавшей невесты. Не слушай. Просто бей.'},
  {t:'deliver',k:'wood',n:5,title:'Тепло для Солы',desc:'Проводнице нужны дрова для сигнального костра. Без него караваны не найдут дорогу.'},
  {t:'deliver',k:'herb',n:3,title:'Горячий отвар',desc:'Сола простыла, но не признаётся. Отнеси ей трав — пусть сделает вид, что сама собрала.'},
  {t:'search',item:'Колокольчик каравана',title:'Колокольчик каравана',desc:'Под снегом звенит колокольчик пропавших саней. Найди его — Сола узнает, чьи они были.'},
  {t:'search',item:'Карта перевала',title:'Старая карта',desc:'Картограф потерял карту в буране. Без неё следующую экспедицию лучше не отправлять.'}],
 heart:[
  {t:'kill',k:'voidwolf',n:6,title:'Тени без хозяина',desc:'Пустотные волки кружат у лагеря и воют без звука. Ниа не может считать удары Сердца.'},
  {t:'kill',k:'starcaster',n:4,title:'Чужие звёзды',desc:'Звездочёты чертят на снегу знаки и зовут рыцарей. Сотри их чертежи вместе с ними.'},
  {t:'kill',k:'shardgolem',n:3,title:'Ходячие осколки',desc:'Големы из звёздного камня давят тропу. Дорн хочет их камень — и тишину.'},
  {t:'gather',k:'ore',n:6,title:'Песня камня',desc:'Дорну нужен звёздный камень для оберегов. Каждому в лагере — по одному.'},
  {t:'deliver',k:'herb',n:4,title:'Травы для Вейла',desc:'Вейл кашляет от звёздной пыли. Звездоцвет растёт даже здесь — принеси ему.'},
  {t:'elite',k:'shardgolem',name:'Неспящий',title:'Неспящий',desc:'Голем, который ни разу не остановился за двадцать лет. Остановить придётся тебе.'},
  {t:'elite',k:'voidwolf',name:'Тень Вожака',title:'Тень Вожака',desc:'Волк без тени, зато сам — тень. Говорят, Вожак стаи пришёл сюда умирать, и звезда не дала.'},
  {t:'search',item:'Дневник Кайра',title:'Дневник следопыта',desc:'Ниа видела в снегу кожаную книжку с метками следопыта. Вейл просит найти её до того, как снег станет чернее.'},
  {t:'search',item:'Компас без севера',title:'Компас без севера',desc:'Стрелка этого компаса показывает на Сердце. Странник Ольд потерял его и теперь ходит кругами.'}]};
const ELOOK={raider:{cloak:'#2a1414',cloak2:'#1d0e0e',tunic:'#5a2a22',hood:'#1a0c0c',belt:'#8a6a3a',w:'axe'},archer:{cloak:'#20323a',cloak2:'#16242a',tunic:'#4a4a5a',hood:'#1a2a30',belt:'#b8a070',w:'bow'},brute:{cloak:'#1a1210',cloak2:'#120c0a',tunic:'#3a2018',skin:'#6a3a2e',horns:1,w:'club',leg:'#1a1412'}};
const DELIV={mistwood:'Тавин принимает груз и довольно хмыкает. — Вот это помощь. Ограда простоит до весны. Или до следующего волка. Награду возьми у доски.',
 stonevale:'Орм долго взвешивает груз в руках. — Хорошо. Камни сказали, что ты придёшь. Камни редко ошибаются. Награда — у доски.',
 frostpass:'Сола греет руки над грузом и улыбается впервые за неделю. — Теперь продержимся. Награда у доски, и спасибо тебе.',
 heart:'Вейл принимает груз и долго молчит. — Двадцать лет я ждал, что кто-то дойдёт. Спасибо, Ари. Награда у доски.',
 ashfield:'Вейл кивает, не отводя глаз от горизонта. — Вовремя. Огонь держится, пока держимся мы. Награду заберёшь у доски.'};

/* ---------- state ---------- */
const fresh=()=>({v:1,uid:1,daily:null,act:[],boards:{},story:{mistwood:{s:0},stonevale:{s:0},ashfield:{s:0}},gift:{},stats:{done:0,elite:0,found:0,gold:0}});
let S=fresh();
// runtime (not saved)
const R={board:null,npc:null,obj:[],spots:[],note:'',armed:0,flash:null,topEl:null,topY:0,topT:-9};
const mult=z=>(1+((G.ZONES[z]||{}).i||0)*.8)*(1+G.cycle*.6);

/* ---------- helpers ---------- */
function dirWord(from,to){const a=Math.atan2(to.y-from.y,to.x-from.x),k=((Math.round(a/(Math.PI/4))%8)+8)%8;
 return['к востоку','к юго-востоку','к югу','к юго-западу','к западу','к северо-западу','к северу','к северо-востоку'][k]}
function nudge(px,py,road){for(let r=0;r<=360;r+=18)for(let i=0;i<(r?12:1);i++){const a=i/12*TAU+r*.07,x=px+Math.cos(a)*r,y=py+Math.sin(a)*r;
 if(G.freeSpot(x,y,14)&&!G.inPond(x,y,40)&&(!road||G.roadDist(x,y)>58))return{x,y}}return{x:px,y:py}}
function randSpot(minCamp){const Z=G.Z;for(let t=0;t<400;t++){const x=220+Math.random()*(G.WW-440),y=200+Math.random()*(G.WH-400),p={x,y};
 if(dist(p,Z.camp)<minCamp||dist(p,Z.portal)<260||dist(p,Z.bossAt)<420||G.inPond(x,y,70)||!G.freeSpot(x,y,26))continue;
 if(R.npc&&dist(p,R.npc)<220)continue;if(S.act.some(c=>c.z===G.zoneId&&c.x!=null&&Math.hypot(c.x-x,c.y-y)<300))continue;return p}
 return nudge(Z.camp.x+(Z.camp.x<G.WW/2?900:-900),Z.camp.y)}
const plural=(n,f)=>{const a=n%10,b=n%100;return f[a===1&&b!==11?0:a>=2&&a<=4&&(b<12||b>14)?1:2]};
const rwList=rw=>{const o=[`<span><b>+${rw.gold}</b> золота</span>`,`<span><b>+${rw.xp}</b> опыта</span>`];if(rw.pot)o.push(`<span><b>+${rw.pot}</b> ${plural(rw.pot,['зелье','зелья','зелий'])}</span>`);
 for(const[k,n]of rw.items||[])if(okItem(k))o.push(`<span>${G.itemName(k)} <b>×${n}</b></span>`);return o.join('')};
const okItem=k=>k==='herb'||k==='wood'||k==='ore'||!!G.ITEM[k];
function flash(a,b){R.flash={a,b,t0:G.time,until:G.time+3}}
const prog=c=>c.t==='deliver'?Math.min(c.n,G.count(c.k)):c.c;

/* ---------- daily tasks (5.4): three a day, picked from the local date, the same all day ---------- */
const DTK={
 kill:{l:'Охота',n:[30,45],g:()=>`Сразить врагов`},
 champ:{l:'Сильный враг',n:[2,3],g:()=>`Победить чемпионов или элиту`},
 gather:{l:'Сбор',n:[8,14],g:()=>`Собрать травы, дерево или руду`},
 perfect:{l:'Ловкость',n:[4,7],g:()=>`Идеальных уклонов`},
 skill:{l:'Мастерство',n:[25,40],g:()=>`Применить навыки`},
 floor:{l:'Глубины',n:[3,5],lv:6,g:()=>`Спуститься на этажи подземелий`},
 chest:{l:'Клады',n:[2,3],lv:6,g:()=>`Открыть сундуки подземелий`},
 event:{l:'Странник',n:[1,2],lv:4,g:()=>`Завершить события в мире`},
 contract:{l:'Наёмник',n:[1,2],g:()=>`Сдать контракты с доски`}};
const dayKey=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
function dayHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function dRw(i){const lv=G.P.level,m=1+G.cycle*.5;return{gold:Math.round((45+lv*14)*m*(1+i*.15)),xp:Math.round((75+lv*lv*2.8)*m*(1+i*.15))}}
function daily(){const key=dayKey();if(S.daily&&S.daily.d===key)return S.daily;
 const r=G.rng(dayHash(key)),lv=G.P.level,pool=Object.keys(DTK).filter(k=>!DTK[k].lv||lv>=DTK[k].lv),t=[];
 for(let i=0;i<3&&pool.length;i++){const k=pool.splice(r()*pool.length|0,1)[0],[a,b]=DTK[k].n;t.push({k,n:a+Math.round(r()*(b-a)),c:0,done:0,cl:0,rw:dRw(i)})}
 S.daily={d:key,t,b:0};return S.daily}
function dTick(k,n=1){const D=daily();for(const q of D.t){if(q.k!==k||q.done)continue;q.c=Math.min(q.n,q.c+n);
  if(q.c>=q.n){q.done=1;G.toast(`Поручение дня выполнено: ${DTK[k].l} · награда в журнале`);G.sfx('quest');flash('Поручение дня',`${DTK[k].l} · выполнено`)}
  else if(q.n<=8||q.c%5===0)flash('Поручение дня',`${DTK[k].l} ${q.c}/${q.n}`);G.save()}}
function dClaim(i){const D=daily(),q=D.t[i];if(!q||!q.done||q.cl)return;q.cl=1;G.give('gold',q.rw.gold,true);G.gainXP(q.rw.xp);S.stats.gold+=q.rw.gold;
 G.addText(G.P.x,G.P.y-64,`+${q.rw.gold} золота`,'#ffd36a',15);G.sfx('coin');R.dnote=`${DTK[q.k].l}: +${q.rw.gold} золота · +${q.rw.xp} опыта`;G.save()}
function dBonus(){const D=daily();if(D.b||!D.t.length||!D.t.every(q=>q.cl))return;D.b=1;const parts=[];
 if(G.ITEM.essence){G.give('essence',8,true);parts.push('эссенция ×8')}
 const gems=['ruby','sapph','emer','ame'].map(k=>`gem_${k}_${G.Z&&G.Z.i>=2?2:1}`).filter(k=>G.ITEM[k]);if(gems.length){const g=pick(gems);G.give(g,1,true);parts.push(G.itemName(g).toLowerCase())}
 const room=Math.max(0,5-G.P.pot);if(room){G.give('pot',Math.min(2,room),true);parts.push('зелья')}else{G.give('gold',30,true);parts.push('30 золота')}
 G.sfx('quest');G.toast('Все поручения дня выполнены');R.dnote=`Сундук дня: ${parts.join(' · ')}`;G.save()}
function dailyHTML(){const D=daily(),now=new Date(),mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),left=Math.max(0,mid-now),hh=left/36e5|0,mm=(left%36e5)/6e4|0;
 let h=`<div class="qs-sec" style="margin-top:4px">Поручения дня<span style="float:right;text-transform:none;letter-spacing:0;font-weight:500">новые через ${hh} ч ${mm} мин</span></div>`;
 if(R.dnote)h+=`<div class="qs-note">${R.dnote}</div>`;
 D.t.forEach((q,i)=>{const T=DTK[q.k],pct=Math.round(q.c/q.n*100);
  h+=`<div class="qs-card${q.done?' qs-ok':''}" style="--qc:#7fc8e0"><div class="qs-top"><span class="qs-tag">${T.l}</span>${q.cl?'<span class="qs-zone">награда получена</span>':''}</div><div class="qs-goal">${T.g(q.n)} · ${q.c}/${q.n}</div>`;
  if(!q.done)h+=`<div class="qs-bar"><b style="width:${pct}%"></b></div>`;
  h+=`<div class="qs-rw"><span><b>+${q.rw.gold}</b> золота</span><span><b>+${q.rw.xp}</b> опыта</span></div>`;
  if(q.done&&!q.cl)h+=`<div class="qs-btns"><button class="qs-btn" data-qa="dclaim" data-id="${i}">Забрать награду</button></div>`;h+='</div>'});
 const all=D.t.length&&D.t.every(q=>q.cl);
 h+=`<div class="qs-st${D.b?' qs-ok':''}"><b>Сундук дня</b><small>${D.b?'Получен. Возвращайтесь завтра.':'За все три поручения: эссенция, самоцвет и зелья.'}</small>${all&&!D.b?'<div class="qs-btns"><button class="qs-btn" data-qa="dbonus">Открыть сундук дня</button></div>':''}</div>`;
 return h}

/* ---------- contracts ---------- */
function rewards(z,t){const m=mult(z),B={kill:[56,115],gather:[46,90],elite:[90,190],deliver:[60,100],search:[72,140]}[t],xm=(1+((G.ZONES[z]||{}).i||0)*1.5)*(1+G.cycle*.6),j=()=>.88+Math.random()*.24;
 const rw={gold:Math.round(B[0]*m*j()),xp:Math.round(B[1]*xm*j()),pot:t==='elite'?1:Math.random()<(t==='search'?.5:.25)?1:0,items:[]};
 if(Math.random()<(t==='elite'?.7:.4)){const ext=['pelt','cloth','feather','core','shard','horn','spice','silk','salt'].filter(k=>G.ITEM[k]);
  if(ext.length&&Math.random()<.5)rw.items.push([pick(ext),1+(Math.random()<.4)]);else rw.items.push([pick(['herb','wood','ore']),2+(Math.random()*2|0)])}
 if(t==='elite'){const el=['elixir_str','elixir_def','elixir_spd'].filter(k=>G.ITEM[k]);if(el.length&&Math.random()<.5)rw.items.push([pick(el),1])}
 return rw}
function board(z){let b=S.boards[z];if(!b||b.cy!==G.cycle){b=S.boards[z]={offers:[],recent:b?b.recent||[]:[],cy:G.cycle,seen:0}}return b}
function gen(z){const b=board(z),pool=TPL[z],here=[...b.offers,...S.act.filter(c=>c.z===z)],types=here.map(c=>c.t),titles=here.map(c=>c.title);
 let cands=pool.filter(t=>!titles.includes(t.title)&&!b.recent.includes(t.title));const fresh=cands.filter(t=>!types.includes(t.t));if(fresh.length)cands=fresh;
 if(!cands.length)cands=pool.filter(t=>!titles.includes(t.title));if(!cands.length)cands=pool;
 const t=pick(cands);b.recent=[t.title,...b.recent.filter(x=>x!==t.title)].slice(0,4);
 return{id:S.uid++,z,t:t.t,k:t.k||null,n:t.t==='kill'?t.n+Math.min(G.cycle,3):t.n||1,c:0,title:t.title,desc:t.desc,en:t.name||null,item:t.item||null,rw:rewards(z,t.t),done:0}}
function refill(z){const b=board(z);let g=0;while(b.offers.length+S.act.filter(c=>c.z===z).length<3&&g++<5){b.offers.push(gen(z));b.seen=0}}
function goalText(c){if(c.t==='kill')return`${NPL[c.k]||c.k} · ${c.c}/${c.n}`;if(c.t==='gather')return`${G.itemName(c.k)} · ${c.c}/${c.n}`;
 if(c.t==='deliver')return`Отнести ${DAT[c.z]}: ${G.itemName(c.k).toLowerCase()} · у вас ${prog(c)}/${c.n}`;
 const where=c.x!=null&&c.z===G.zoneId?` · ${dirWord(G.Z.camp,c)} от лагеря`:'';
 if(c.t==='elite')return`Сразить: ${c.en}${where}`;return`Найти: ${c.item}${c.x!=null?' · примерное место на карте':''}`}
function take(id){const b=board(G.zoneId),i=b.offers.findIndex(c=>c.id===id);if(i<0||S.act.length>=3)return;const c=b.offers.splice(i,1)[0];
 if(c.t==='elite'||c.t==='search'){const p=randSpot(c.t==='elite'?700:520);c.x=Math.round(p.x);c.y=Math.round(p.y);
  if(c.t==='search'){const a=Math.random()*TAU,r=110+Math.random()*90;c.ax=Math.round(c.x+Math.cos(a)*r);c.ay=Math.round(c.y+Math.sin(a)*r)}}
 S.act.push(c);setupContract(c);G.sfx('pick');R.note=`Принято: «${c.title}»`+(c.t==='elite'||c.t==='search'?' · цель отмечена на карте':'');G.save()}
function complete(c){if(c.done)return;c.done=1;if(c.t==='elite')S.stats.elite++;if(c.t==='search')S.stats.found++;
 G.toast(`Контракт выполнен: ${c.title} · награда у доски`);G.sfx('quest');flash(c.title,'выполнено, вернитесь к доске');G.save()}
function turnIn(id){const i=S.act.findIndex(c=>c.id===id);if(i<0)return;const c=S.act[i];if(!c.done)return;S.act.splice(i,1);
 const rw=c.rw,P=G.P;let gold=rw.gold,parts=[];
 if(rw.pot){const room=Math.max(0,5-P.pot),n=Math.min(room,rw.pot);if(n)G.give('pot',n,true);if(rw.pot>n)gold+=(rw.pot-n)*15;if(n)parts.push(`${n} ${plural(n,['зелье','зелья','зелий'])}`)}
 for(const[k,n]of rw.items||[]){if(okItem(k)){G.give(k,n,true);parts.push(`${G.itemName(k).toLowerCase()} ×${n}`)}else gold+=n*10}
 G.give('gold',gold,true);G.gainXP(rw.xp);S.stats.done++;S.stats.gold+=gold;dTick('contract');
 G.addText(P.x,P.y-64,`+${gold} золота`,'#ffd36a',15);G.burst(R.board.x,R.board.y,'gold',16,140);G.sfx('coin');G.sfx('quest');
 R.note=`«${c.title}» сдан: +${gold} золота · +${rw.xp} опыта${parts.length?' · '+parts.join(' · '):''}`;
 refill(c.z);G.save()}
function abandon(id){const i=S.act.findIndex(c=>c.id===id);if(i<0)return;const c=S.act.splice(i,1)[0];
 for(const e of G.enemies)if(e.qid===c.id&&!e.dead){e.dead=.001;e.hp=0}
 R.spots=R.spots.filter(s=>s.c!==c);R.note=`Контракт «${c.title}» отменён`;refill(c.z);G.save()}
function setupContract(c){if(c.z!==G.zoneId||c.done)return;
 if(c.t==='elite')spawnElite(c.k,c.x,c.y,c.en,{qid:c.id});
 if(c.t==='search')R.spots.push({x:c.x,y:c.y,c,label:'Осмотреть',kind:'search'})}
function spawnElite(type,x,y,name,tag){const base=G.ET[type];if(!base)return null;
 for(const e of G.enemies)if(!e.dead&&((tag.qid&&e.qid===tag.qid)||(tag.qstory&&e.qstory===tag.qstory)))return e;
 const e=G.spawnEnemy(type,x,y,'q_el_'+(tag.qid||tag.qstory));const heavy=!!base.heavy,s=(base.s||1)*(heavy?1.22:1.28);
 e.d=Object.assign({},base,{s,n:name,spd:base.spd*(heavy?1.05:1.1)});
 if(ELOOK[type]){const key='quests_el_'+type;if(!G.LOOK[key])G.LOOK[key]=Object.assign({},ELOOK[type],{s:(G.LOOK[type]&&G.LOOK[type].s||1)*s});e.d.draw=key}
 e.hp=e.max*=heavy?2.4:3.2;e.dmg*=1.35;e.r*=1.18;e.rew*=3;e.summoned=true;e.elite=true;e.qname=name;Object.assign(e,tag);return e}

/* ---------- side stories ---------- */
const LOOKS={
 mistwood:{cloak:'#8e8c84',cloak2:'#6c6a63',tunic:'#bdb6a2',hood:'#a39e90',skin:'#ecd2b4',belt:'#7a6a52',leg:'#4a4640',w:'staff',orb:'#d8f0ff'},
 stonevale:{cloak:'#4a3a2a',cloak2:'#36291d',tunic:'#7a5a3a',skin:'#c9a07a',belt:'#2e2016',leg:'#2a2420',w:'club'},
 ashfield:{cloak:'#3a1414',cloak2:'#2a0e0e',tunic:'#6a2a1a',hood:'#4a1010',skin:'#d8b090',belt:'#c8823a',leg:'#1e1212',w:'staff',orb:'#ff8a3a'}};
const SN={mistwood:'Паломница Илва',stonevale:'Брокк, беглый мастер',ashfield:'Сайр, культист'};
const ENDS={mistwood:{kind:'Колокол вернулся к паломнице',greed:'Колокол обменян на монеты',odd:''},
 stonevale:{kind:'Ядро стало точильным камнем',greed:'Ядро продано',odd:'Седьмой похоронен с почестями'},
 ashfield:{kind:'Сайр ушёл из культа',greed:'Культ оплатил побег',odd:'Сайр остался в балахоне'}};
function storyLayout(z){const Z=G.Z;R.obj=[];
 if(z==='mistwood'){const pd=Z.ponds[2]||Z.ponds[0];R.npc=nudge(pd.x+pd.rx*.75,pd.y-pd.ry-40,false);
  const pb=Z.ponds[1]||Z.ponds[0];const b=nudge(pb.x-110,pb.y-pb.ry-70,false);R.obj.push({x:b.x,y:b.y,kind:'bell',label:'Поднять колокол'})}
 else if(z==='stonevale'){const pref={x:1150,y:900};let best=null,bd=1e9;
  for(const p of G.props){if(p.type!=='monolith'&&p.type!=='pillar')continue;if(p.x<100||p.y<100||p.x>G.WW-100||p.y>G.WH-100)continue;if(dist(p,Z.camp)<650||dist(p,Z.bossAt)<450||dist(p,Z.portal)<300)continue;const d=dist(p,pref);if(d<bd){bd=d;best=p}}
  R.npc=best?nudge(best.x+60,best.y+40,false):nudge(pref.x,pref.y,false);
  const s=nudge(1980,1000,false);R.obj.push({x:s.x,y:s.y,kind:'seventh'})}
 else if(z==='ashfield'){const pd=Z.ponds[2]||Z.ponds[0];R.npc=nudge(pd.x-20,pd.y+pd.ry+60,false);
  for(const[x,y]of[[700,1120],[1560,1200],[1620,300]]){const p=nudge(x,y,true);R.obj.push({x:p.x,y:p.y,kind:'brazier',label:'Погасить жаровню',i:R.obj.length})}}
 else R.npc=null;
 if(R.npc){Object.assign(R.npc,{face:-1,moving:false,phase:0,flash:0,z,draw:drawNpc});G.addCollider(R.npc.x,R.npc.y,13)}
 for(const o of R.obj){o.draw=drawStoryObj;if(o.kind==='brazier')G.addCollider(o.x,o.y,14)}}
function storySpawn(z){const st=S.story[z];if(!st||st.s!==1)return;
 if(z==='mistwood'){const b=R.obj[0];if(!b)return;if(!G.enemies.some(e=>!e.dead&&e.qguard))for(let k=0;k<2;k++){const e=G.spawnEnemy('wolf',b.x+(k?70:-70),b.y+50,'q_guard');e.summoned=true;e.qguard=1}}
 if(z==='stonevale'){const o=R.obj[0];if(o)spawnElite('golem',o.x,o.y,'Седьмой',{qstory:'stonevale'})}}
function storyMarker(z){const st=S.story[z];return!st?0:st.s===0?1:st.s===2?2:0}
function endStory(z,kind){const st=S.story[z],m=mult(z),P=G.P;st.s=3;st.end=kind;let gold=0,xp=0,pot=0,items=[];
 if(z==='mistwood'){if(kind==='kind'){xp=120;pot=2;S.gift.hp=1;if(st.greed)gold=40}else{gold=150;xp=80}}
 if(z==='stonevale'){if(kind==='kind'){xp=140;S.gift.dmg=1;if(st.greed)gold=50}else if(kind==='greed'){gold=170;xp=70;items=[['ore',3]]}else{xp=200;pot=1}}
 if(z==='ashfield'){if(kind==='kind'){xp=160;S.gift.crit=1;if(st.greed)gold=60}else if(kind==='greed'){gold=190;xp=80;items=[['wood',3]]}else{xp=120;pot=2}}
 gold=Math.round(gold*m);xp=Math.round(xp*m);const room=5-P.pot,pn=Math.min(Math.max(0,room),pot);if(pot>pn)gold+=(pot-pn)*15;
 if(gold){G.give('gold',gold,true);S.stats.gold+=gold}if(pn)G.give('pot',pn,true);for(const[k,n]of items)G.give(k,n,true);G.gainXP(xp);
 if(gold)G.addText(P.x,P.y-64,`+${gold} золота`,'#ffd36a',15);G.sfx('quest');G.burst(R.npc.x,R.npc.y,'gold',20,150);
 G.toast(`История завершена: ${ENDS[z][kind]||'—'}`);G.save()}
const dlg=(z,text,ch,ok)=>G.dialog(SN[z],text,ch,ok);
function talkStory(){const z=G.zoneId,st=S.story[z];if(!st||!R.npc)return;
 const npc=R.npc,o=R.obj[0],dw=o?dirWord(npc,o):'';
 if(z==='mistwood'){
  if(st.s===0){const intro=(joke)=>dlg(z,joke?'— Пни не разговаривают. Обычно. — Илва щурится. — Хотя в этом лесу я уже ни в чём не уверена. Так поможешь?':'Ой! Ты настоящая? В этом тумане я уже дважды поздоровалась с пнём. Я несла в святилище Колокол Тихой Матери, но волки решили, что я — ужин. Колокол я уронила, пока бежала. Без него мне нельзя возвращаться.',[
    {label:'Я найду твой колокол.',act(){st.s=1;st.greed=0;storySpawn(z);G.sfx('quest');dlg(z,`Спасибо! Он звенит, даже когда молчит — поймёшь, когда найдёшь. Ищи ${dw} отсюда, у дальнего озера. Там меня и догнали волки.`)}},
    {label:'Найду. Но не бесплатно.',act(){st.s=1;st.greed=1;storySpawn(z);G.sfx('quest');dlg(z,`Паломники бедны, но… ладно. Заплачу, когда вернёшь. Немного. Совсем немного. Честно. Колокол где-то ${dw} отсюда, у озера.`)}},
    ...(joke?[]:[{label:'А ты точно не пень?',keep:true,act(){intro(true)}}])],'Не сейчас');intro(false);return}
  if(st.s===1){dlg(z,`Колокол где-то ${dw} отсюда, у воды. Если тишина вокруг станет громче обычной — ты рядом. И осторожнее: волки любят блестящее.`);return}
  if(st.s===2){const end=(rang)=>dlg(z,rang?'Ари звонит в колокол. Звука нет, но туман вокруг вздрагивает, и где-то вдалеке волк неловко извиняется. — Ну вот, — вздыхает Илва. — Теперь он тебя запомнил.':'Ты нашла его! Слышишь? Вот и я не слышу. Значит, настоящий.',[
    {label:'Возьми. Ему место в святилище.',act(){endStory(z,'kind');dlg(z,`Илва прижимает колокол к груди и что-то шепчет. Тебе становится теплее, будто кто-то укрыл плащом.${st.greed?' Монеты она всё-таки отдаёт — до последней.':''} Благословение Тихой Матери: +6% к здоровью.`)}},
    {label:st.greed?'Сначала — плата, как договаривались.':'А что мне за это будет?',act(){endStory(z,'greed');dlg(z,'Илва высыпает тебе в ладонь все монеты и пару пуговиц. — Пуговицы на удачу, — говорит она. Удачи, кажется, не прибавилось. Колокол она уносит молча.')}},
    ...(rang?[]:[{label:'А можно в него позвонить?',keep:true,act(){end(true)}}])]);end(false);return}
  dlg(z,st.end==='kind'?'Туман стал мягче, а колокол — тише. Спасибо, Ари. Я дойду.':'Дорога длинная, кошель пустой. Ничего, у меня есть пуговицы.');return}
 if(z==='stonevale'){
  if(st.s===0){const intro=(joke)=>dlg(z,joke?'Орм — отшельник. Он даже себя никому не сдаёт. — Брокк нервно смеётся. — Ты ведь шутишь? Скажи, что шутишь.':'Тише! Ты от Орма? Нет? Хорошо. Я Брокк. Когда-то я собирал големов для войны, а потом решил, что война справится без меня. Големы решили иначе. Мой лучший, Седьмой, до сих пор ищет мастера. Чтобы обнять. Кулаком.',[
    {label:'Я остановлю Седьмого.',act(){st.s=1;st.greed=0;storySpawn(z);G.sfx('quest');dlg(z,`Бей, когда он замахнётся: после удара он открыт. И не ругайся при нём — он всё записывает. Седьмой бродит ${dw} отсюда.`)}},
    {label:'Сколько заплатишь за сломанную железку?',act(){st.s=1;st.greed=1;storySpawn(z);G.sfx('quest');dlg(z,`Торгуешься с дезертиром? Уважаю. Заплачу, когда Седьмой замолчит. Ищи его ${dw} отсюда.`)}},
    ...(joke?[]:[{label:'Может, проще сдать тебя Орму?',keep:true,act(){intro(true)}}])],'Не сейчас');intro(false);return}
  if(st.s===1){dlg(z,`Седьмой где-то ${dw} отсюда. Ищи по грохоту. И по моему имени, нацарапанному на каждом втором камне.`);return}
  if(st.s===2){dlg(z,'Он затих? Правда? Двадцать лет я спал вполглаза. — Брокк вертит в руках ещё тёплое ядро. — Что с ним делать, решай ты.',[
    {label:'Перекуй его во что-нибудь доброе.',act(){endStory(z,'kind');dlg(z,`Брокк точит твой клинок о ядро. Искры летят голубые, металл поёт. — Теперь он режет даже сомнения.${st.greed?' И вот плата, как обещал.':''} Клеймо Брокка: +3 к урону.`)}},
    {label:'Ядро стоит денег. Отдай его мне.',act(){endStory(z,'greed');dlg(z,'Брокк вздыхает и отдаёт ядро — и мешочек руды в придачу. — Продашь — не говори, откуда. Скажи, что нашла. Это даже почти правда.')}},
    {label:'Похорони его. Он просто выполнял приказ.',act(){endStory(z,'odd');dlg(z,'Брокк долго молчит. Потом складывает над ядром маленький курган и кладёт сверху гайку. — Он бы не понял. А я понял. Спасибо, Ари. Вот, возьми, в дороге пригодится.')}}]);return}
  dlg(z,st.end==='kind'?'Собираю нового голема. Садовника. Пока он поливает всё подряд, включая меня.':st.end==='greed'?'Ядро продала? Ну и ладно. Я теперь делаю ложки. Ложки никого не ищут.':'Каждое утро кладу на курган свежую гайку. Глупо, да? Мне помогает.');return}
 if(z==='ashfield'){
  if(st.s===0){const intro=(joke)=>dlg(z,joke?'К лицу?.. Правда? — Сайр расправляет складки. — Нет. Нет-нет-нет. Не сбивай меня. Я тут судьбу решаю.':'Не подходи! Я… очень опасный культист. Видишь балахон? Опасный. — Пауза. — Слушай, скажи честно: Повелитель пепла правда несёт очищение? Пока он несёт только пепел. Мне в сапоги. Каждый день.',[
    {label:'Он несёт только смерть. Я помогу тебе уйти.',act(){st.s=1;st.greed=0;G.sfx('quest');dlg(z,'Тогда помоги мне погасить жаровни. Их три, по ним братья следят за полем. Погаснут — никто не заметит, что я ушёл. Сразу не заметит. Ищи их на западе, в центре и на севере поля.')}},
    {label:'Побег — это услуга. Услуги стоят денег.',act(){st.s=1;st.greed=1;G.sfx('quest');dlg(z,'У культа есть деньги. Они, если честно, у меня в рясе. Договорились: три жаровни — и кошель твой. Они на западе, в центре и на севере поля.')}},
    ...(joke?[]:[{label:'Балахон тебе к лицу. Может, останешься?',keep:true,act(){intro(true)}}])],'Не сейчас');intro(false);return}
  if(st.s===1){const n=litCount();dlg(z,`Осталось погасить: ${n} из 3. Подойди и погаси. Они шипят и ругаются — это нормально. Наверное.`);return}
  if(st.s===2){dlg(z,'Все три? Я видел, как дым стал серым. Серым! Как свобода. Что теперь, Ари?',[
    {label:'Иди в лагерь к Вейлу. Начни заново.',act(){endStory(z,'kind');dlg(z,`Сайр снимает с шеи оберег из чёрного стекла. — Он должен был защищать от сомнений. Мне он больше не нужен: меня спасли как раз сомнения.${st.greed?' И кошель, как договаривались.':''} Пепельный оберег: +5% к шансу крита.`)}},
    {label:'Кошель, как договаривались.',act(){endStory(z,'greed');dlg(z,'Сайр выворачивает рясу: монеты, угольки, чья-то пуговица. — Всё, что нажито культом. Теперь ряса лёгкая. Как и совесть. Почти.')}},
    {label:'Оставь балахон. Он правда тебе идёт.',act(){endStory(z,'odd');dlg(z,'Сайр краснеет под копотью. — Тогда я буду первым культистом, который ни во что не верит. Кроме тебя. Держи зелья — у нас их варят на славу.')}}]);return}
  dlg(z,st.end==='kind'?'Вейл сказал, что я плохо мешаю похлёбку. Это лучшее, что мне говорили за десять лет.':st.end==='greed'?'Пепел всё так же в сапогах. Но теперь это мой пепел.':'Балахон сидит идеально. Вера — нет. Работаю над этим.')}}
function litCount(){const f=S.story.ashfield.f|0;let n=0;for(let i=0;i<3;i++)if(!(f&1<<i))n++;return n}
function useObj(o){const z=G.zoneId,st=S.story[z];
 if(o.kind==='bell'&&st.s===1){st.s=2;G.sfx('quest');G.burst(o.x,o.y,'gold',18,120);G.toast('Колокол Тихой Матери найден · вернитесь к Илве');flash('Колокол Тихой Матери','найден, вернитесь к Илве');G.save()}
 if(o.kind==='brazier'&&st.s===1&&!((st.f|0)&1<<o.i)){st.f=(st.f|0)|1<<o.i;G.sfx('fire');G.burst(o.x,o.y,'#6a6460',16,70,false,4,26);const left=litCount();
  if(!left){st.s=2;G.sfx('quest');G.toast('Все жаровни погашены · вернитесь к Сайру');flash('Жаровни культа','погашены, вернитесь к Сайру')}else flash('Жаровни культа',`погашено ${3-left}/3`);G.save()}}
function storyObjActive(o){const st=S.story[G.zoneId];if(!st||st.s!==1)return false;if(o.kind==='bell')return true;if(o.kind==='brazier')return!((st.f|0)&1<<o.i);return false}

/* ---------- drawing ---------- */
function boardSprite(n){const ash=G.zoneId==='ashfield';
 return G.sprite(`quests:${G.zoneId}:board${n}`,{w:132,h:128,ax:66,ay:112},g=>{
  const wk=ash?'#21160f':'#2e2018',wd=ash?'#3a2a22':'#5a4030',wl=ash?'#4e3a2e':'#7a5a40';
  g.fillStyle='rgba(0,0,0,.32)';g.beginPath();g.ellipse(4,0,54,12,0,0,TAU);g.fill();
  g.fillStyle=wk;g.fillRect(-43,-92,9,94);g.fillRect(34,-92,9,94);g.fillStyle=wd;g.fillRect(-42,-92,5,94);g.fillRect(35,-92,5,94);
  g.fillStyle=wk;g.fillRect(-49,-85,98,58);
  for(let i=0;i<3;i++){g.fillStyle=i%2?wd:wl;g.fillRect(-47,-83+i*18.2,94,16.6);g.fillStyle='rgba(0,0,0,.16)';g.fillRect(-47,-83+i*18.2+12,94,1.3);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(-47,-83+i*18.2,94,1.4)}
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(14,-85,35,58);
  g.fillStyle=ash?'#1c120d':'#3a281c';g.beginPath();g.moveTo(-60,-84);g.lineTo(0,-108);g.lineTo(60,-84);g.lineTo(55,-80);g.lineTo(0,-101);g.lineTo(-55,-80);g.closePath();g.fill();
  g.strokeStyle=wl;g.lineWidth=2;g.beginPath();g.moveTo(-58,-85);g.lineTo(0,-107);g.lineTo(58,-85);g.stroke();
  const N=[[-30,-79,-.09,'#e6dabf'],[-3,-75,.07,'#d8c9a6'],[25,-80,-.05,'#efe3c6']];
  for(let k=0;k<n&&k<3;k++){const[x,y,r,c]=N[k];g.save();g.translate(x,y);g.rotate(r);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-9,1,20,26);g.fillStyle=c;g.fillRect(-10,0,20,26);
   g.fillStyle='rgba(70,48,28,.55)';for(let i=0;i<4;i++)g.fillRect(-7,6+i*4.5,i===3?8:14,1.3);g.fillStyle='#b8463a';g.beginPath();g.arc(0,2.5,2.2,0,TAU);g.fill();g.restore()}
  if(!n){g.fillStyle='rgba(220,205,170,.6)';g.save();g.translate(-4,-76);g.rotate(.2);g.fillRect(-5,0,9,5);g.restore();g.fillStyle='#8a3a30';g.beginPath();g.arc(-4,-75,1.8,0,TAU);g.fill()}
  g.strokeStyle='#1e1612';g.lineWidth=1.2;g.beginPath();g.moveTo(50,-86);g.lineTo(50,-74);g.stroke();
  g.fillStyle='#2e2620';g.fillRect(45,-75,10,3);g.fillRect(45,-62,10,3);g.fillStyle='#ffcf7a';g.fillRect(46.5,-72,7,10);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(47.5,-71,1.6,8)},2)}
function drawBoard(ctx,o){const n=board(G.zoneId).offers.length;G.blit(boardSprite(n),o.x,o.y*G.ISO)}
function drawNpc(ctx,o){const P=G.P,d=Math.hypot(P.x-o.x,P.y-o.y);if(d<300)o.face=P.x>o.x?1:-1;G.humanoid(o,LOOKS[o.z],o.z==='stonevale'?1.25:.9)}
function drawStoryObj(ctx,o){const ISO=G.ISO,t=G.time;
 if(o.kind==='brazier'){const lit=!((S.story.ashfield.f|0)&1<<o.i);ctx.translate(o.x,o.y*ISO);G.shadowC(18,6,.34);
  ctx.strokeStyle='#2a2220';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(-4,-22);ctx.moveTo(11,0);ctx.lineTo(4,-22);ctx.moveTo(0,2);ctx.lineTo(0,-22);ctx.stroke();
  ctx.fillStyle='#3e322e';ctx.beginPath();ctx.moveTo(-17,-26);ctx.quadraticCurveTo(0,-8,17,-26);ctx.closePath();ctx.fill();ctx.fillStyle='#5e4c44';ctx.beginPath();ctx.ellipse(0,-26,17,4.5,0,0,TAU);ctx.fill();
  ctx.fillStyle=lit?'#ff7a2a':'#1e1816';ctx.beginPath();ctx.ellipse(0,-26,13,3.2,0,0,TAU);ctx.fill();
  ctx.fillStyle='#7a2a1a';ctx.beginPath();ctx.moveTo(-5,-18);ctx.lineTo(0,-23);ctx.lineTo(5,-18);ctx.lineTo(0,-13);ctx.closePath();ctx.fill();return}
 if(!storyObjActive(o))return;
 if(o.kind==='bell'){ctx.translate(o.x,o.y*ISO);G.shadowC(9,3,.3);ctx.rotate(-.9);ctx.fillStyle='#8a6a2a';ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(-6,-13,0,-14);ctx.quadraticCurveTo(6,-13,6,0);ctx.lineTo(8,2);ctx.lineTo(-8,2);ctx.closePath();ctx.fill();ctx.fillStyle='#d8b060';ctx.fillRect(-4,-11,2,9);ctx.fillStyle='#5a4418';ctx.beginPath();ctx.arc(0,3,2,0,TAU);ctx.fill()}}
function drawSpot(ctx,s){if(s.c.done)return;const ISO=G.ISO;ctx.translate(s.x,s.y*ISO);G.shadowC(8,3,.25);ctx.rotate(.3);
 ctx.fillStyle='#6a4a2a';ctx.fillRect(-6,-5,12,7);ctx.fillStyle='#a07a48';ctx.fillRect(-6,-5,12,2);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(1,-5,5,7)}
function twinkle(ctx,x,y,r,a){ctx.globalAlpha=a;ctx.fillStyle='#fff3c8';ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.18,y-r*.18);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.18,y+r*.18);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.18,y+r*.18);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.18,y-r*.18);ctx.closePath();ctx.fill()}
function sparkle(ctx,x,y,seed){const t=G.time,ISO=G.ISO;G.glow(x,y*ISO-6,34+Math.sin(t*3+seed)*6,'gold',.4);
 for(let k=0;k<3;k++){const ph=(t*.9+k*.33+seed)%1,a=Math.sin(ph*Math.PI);twinkle(ctx,x+Math.cos(k*2.1+seed)*12,y*ISO-8-k*6-ph*8,3+a*5,a*.9)}ctx.globalAlpha=1}
function marker(ctx,x,yS,q){const t=G.time,y=yS+Math.sin(t*3)*4;G.glow(x,y,20,'gold',.7);ctx.globalAlpha=1;ctx.fillStyle='#ffe2a0';
 if(q){ctx.font='900 19px system-ui,-apple-system,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',x,y+1);ctx.textBaseline='alphabetic'}
 else{ctx.beginPath();ctx.moveTo(x-3,y-10);ctx.lineTo(x+3,y-10);ctx.lineTo(x+1.6,y+3);ctx.lineTo(x-1.6,y+3);ctx.closePath();ctx.fill();ctx.beginPath();ctx.arc(x,y+7.5,2.3,0,TAU);ctx.fill()}}
function hl(o){const u=G.useTarget;return!!u&&u.o===o}

/* ---------- css ---------- */
const CSS=`.qs-head{font-size:13px;color:var(--mute)}.qs-head b{color:var(--ink)}
.qs-sec{margin:16px 0 2px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#7f918a;font-weight:600}
.qs-note{margin-top:10px;padding:9px 12px;border-radius:12px;background:rgba(232,194,122,.12);border:1px solid rgba(232,194,122,.3);color:#f1dfb4;font-size:13px}
.qs-card{position:relative;margin-top:8px;padding:12px 12px 12px 15px;border-radius:14px;background:rgba(255,255,255,.045);border:1px solid var(--line);overflow:hidden}
.qs-card::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--qc,#e8c27a)}
.qs-card.qs-ok{background:rgba(232,194,122,.08);border-color:rgba(232,194,122,.35)}
.qs-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.qs-tag{font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,.07);color:var(--qc,#e8c27a)}
.qs-zone{font-size:11.5px;color:var(--mute)}
.qs-title{margin-top:6px;font-weight:700;font-size:15px;color:var(--ink)}
.qs-desc{margin-top:3px;font-size:13px;color:#b5c2bc;line-height:1.38}
.qs-goal{margin-top:7px;font-size:12.5px;color:#d9cfb6}
.qs-bar{height:5px;margin-top:6px;border-radius:5px;background:rgba(0,0,0,.4);overflow:hidden}.qs-bar b{display:block;height:100%;background:linear-gradient(90deg,#a8834a,#e8c27a);border-radius:5px}
.qs-rw{display:flex;flex-wrap:wrap;gap:3px 10px;margin-top:7px;font-size:12.5px;color:var(--mute)}.qs-rw b{color:#f0d79c;font-weight:700}
.qs-btns{display:flex;gap:8px;margin-top:10px}
.qs-btn{flex:1;min-height:44px;padding:8px 12px;border-radius:12px;background:var(--gold);color:#1d1508;font-weight:700;font-size:14px}
.qs-btn.alt{flex:0 1 auto;background:rgba(255,255,255,.07);color:var(--mute);font-weight:600}
.qs-btn.warn{background:#8c2f36;color:#fff}
.qs-btn:disabled{background:rgba(255,255,255,.06);color:var(--mute)}
.qs-empty{margin-top:8px;padding:14px;border-radius:14px;border:1px dashed rgba(255,255,255,.12);color:var(--mute);font-size:13px;text-align:center}
.qs-st{margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid var(--line)}
.qs-st b{display:block;font-size:14px}.qs-st small{display:block;margin-top:2px;color:var(--mute);font-size:12.5px;line-height:1.35}
.qs-st.qs-ok b{color:var(--gold)}
.qs-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.qs-num{padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid var(--line);font-size:12px;color:var(--mute)}.qs-num b{display:block;font-size:18px;color:var(--ink);font-weight:700}`;

/* ---------- panels ---------- */
function card(c,mode){const here=c.z===G.zoneId,p=prog(c),pct=Math.round(Math.min(1,p/c.n)*100);
 let h=`<div class="qs-card${c.done?' qs-ok':''}" style="--qc:${TC[c.t]}"><div class="qs-top"><span class="qs-tag">${TN[c.t]}</span>${!here||mode==='journal'?`<span class="qs-zone">${ZN(c.z)}</span>`:''}</div>
 <div class="qs-title">${c.title}</div><div class="qs-desc">${c.desc}</div>`;
 if(mode==='offer')h+=`<div class="qs-goal">${c.t==='kill'||c.t==='gather'?(c.t==='kill'?NPL[c.k]:G.itemName(c.k))+' · '+c.n:c.t==='deliver'?`Отнести ${DAT[c.z]}: ${G.itemName(c.k).toLowerCase()} · ${c.n}`:c.t==='elite'?`Сразить: ${c.en}`:`Найти: ${c.item}`}</div>`;
 else{h+=`<div class="qs-goal">${c.done?(c.t==='elite'?`${c.en} · цель повержена`:c.t==='search'?`Найдено: ${c.item}`:'Выполнено')+' · сдайте у любой доски':goalText(c)}</div>`;
  if(c.n>1&&!c.done)h+=`<div class="qs-bar"><b style="width:${pct}%"></b></div>`;
  if(!c.done&&!here)h+=`<div class="qs-goal" style="color:var(--mute)">Выполняется только в локации «${ZN(c.z)}»</div>`}
 h+=`<div class="qs-rw">${rwList(c.rw)}</div>`;
 if(mode==='offer'){const full=S.act.length>=3;h+=`<div class="qs-btns"><button class="qs-btn" data-qa="take" data-id="${c.id}" ${full?'disabled':''}>${full?'Уже 3 контракта':'Взять контракт'}</button></div>`}
 else if(mode==='active'){h+=`<div class="qs-btns">${c.done?`<button class="qs-btn" data-qa="turn" data-id="${c.id}">Сдать и получить награду</button>`:`<button class="qs-btn alt${R.armed===c.id?' warn':''}" data-qa="drop" data-id="${c.id}">${R.armed===c.id?'Точно отказаться?':'Отказаться'}</button>`}</div>`}
 return h+'</div>'}
function boardHTML(){const z=G.zoneId,b=board(z);let h=`<div class="qs-head">${ZN(z)}${G.cycle?` · круг ${ROMAN[Math.min(G.cycle,9)]}`:''} · контрактов <b>${S.act.length}/3</b></div>`;
 if(R.note)h+=`<div class="qs-note">${R.note}</div>`;
 if(S.act.length)h+=`<div class="qs-sec">Взятые</div>`+S.act.slice().sort((a,c)=>c.done-a.done).map(c=>card(c,'active')).join('');
 h+=`<div class="qs-sec">Заказы на доске</div>`;
 h+=b.offers.length?b.offers.map(c=>card(c,'offer')).join(''):`<div class="qs-empty">Доска пуста. Сдайте взятые контракты — и появятся новые.</div>`;
 return h+`<div class="foot">Готовые контракты можно сдать у доски в любой локации</div>`}
function openBoard(){R.note='';R.armed=0;board(G.zoneId).seen=1;
 G.openPanel({title:'Доска заданий',html:boardHTML,click(b){const a=b.dataset.qa,id=+b.dataset.id;if(!a)return false;
  if(a!=='drop')R.armed=0;if(a==='take')take(id);else if(a==='turn')turnIn(id);else if(a==='drop'){if(R.armed===id){R.armed=0;abandon(id)}else R.armed=id}}})}
function journalHTML(){let h=dailyHTML()+`<div class="qs-sec">Контракты · ${S.act.length}/3</div>`;
 h+=S.act.length?S.act.map(c=>card(c,'journal')).join(''):`<div class="qs-empty">Нет взятых контрактов. Загляните к доске заданий у лагеря.</div>`;
 h+=`<div class="qs-sec">Истории</div>`;
 for(const z of['mistwood','stonevale','ashfield']){const st=S.story[z]||{s:0};let t,s;
  if(st.s===0){t='Неизвестный путник';s=`Кто-то в локации «${ZN(z)}» ждёт помощи. Спросите у главного в лагере, есть ли ещё работа.`}
  else if(st.s===3){t=SN[z];s=`Завершена · ${ENDS[z][st.end]||''}`}
  else{t=SN[z];s=({mistwood:['Найти Колокол Тихой Матери у дальнего озера','Вернуть колокол Илве'],stonevale:['Остановить голема Седьмого','Вернуться к Брокку'],ashfield:[`Погасить жаровни культа · ${3-litCount()}/3`,'Вернуться к Сайру']})[z][st.s-1]+` · ${ZN(z)}`}
  h+=`<div class="qs-st${st.s===3?' qs-ok':''}"><b>${t}</b><small>${s}</small></div>`}
 const gifts=[S.gift.hp&&'Благословение Тихой Матери · +6% к здоровью',S.gift.dmg&&'Клеймо Брокка · +3 к урону',S.gift.crit&&'Пепельный оберег · +5% к шансу крита'].filter(Boolean);
 if(gifts.length)h+=`<div class="qs-sec">Дары</div>`+gifts.map(g=>`<div class="qs-st"><small style="color:#e9dcb8;margin:0">${g}</small></div>`).join('');
 const st=S.stats,stories=['mistwood','stonevale','ashfield'].filter(z=>S.story[z]&&S.story[z].s===3).length;
 h+=`<div class="qs-sec">Итоги</div><div class="qs-grid"><div class="qs-num"><b>${st.done}</b>контрактов сдано</div><div class="qs-num"><b>${st.elite}</b>элитных врагов</div><div class="qs-num"><b>${st.found}</b>находок</div><div class="qs-num"><b>${stories}/3</b>историй</div></div>
 <div class="foot">Заработано на заданиях: ${st.gold} золота</div>`;return h}

/* ---------- mod ---------- */
const M={id:'quests',name:'Задания',version:1,
 dbg:{daily,dTick,dClaim,dBonus,dayKey,DTK,rewards,dRw,get S(){return S}},
 init(){try{const el=document.createElement('style');el.textContent=CSS;document.head.appendChild(el)}catch{}
  G.addTab({id:'quests',label:'Журнал',html:journalHTML,click(b){const a=b.dataset.qa;if(a==='dclaim')dClaim(+b.dataset.id);else if(a==='dbonus')dBonus();else return false}})},
 load(d){if(!d||typeof d!=='object'||d.v!==1)return;const f=fresh();
  f.uid=Math.max(1,d.uid|0);f.gift=d.gift&&typeof d.gift==='object'?{hp:!!d.gift.hp,dmg:!!d.gift.dmg,crit:!!d.gift.crit}:{};
  if(d.stats)for(const k in f.stats)f.stats[k]=Math.max(0,d.stats[k]|0);
  const okC=c=>c&&typeof c==='object'&&TN[c.t]&&TPL[c.z]&&c.rw&&typeof c.title==='string';
  if(Array.isArray(d.act))f.act=d.act.filter(okC).slice(0,3).map(c=>Object.assign(c,{n:Math.max(1,c.n|0),c:Math.max(0,c.c|0),done:c.done?1:0}));
  if(d.boards&&typeof d.boards==='object')for(const z in TPL){const b=d.boards[z];if(b&&Array.isArray(b.offers))f.boards[z]={offers:b.offers.filter(okC).slice(0,3),recent:Array.isArray(b.recent)?b.recent.slice(0,4):[],cy:b.cy|0,seen:b.seen?1:0}}
  if(d.story)for(const z in f.story){const s=d.story[z];if(s&&typeof s==='object')f.story[z]={s:Math.max(0,Math.min(3,s.s|0)),greed:s.greed?1:0,f:s.f|0,end:typeof s.end==='string'?s.end:undefined}}
  const dd=d.daily;if(dd&&typeof dd==='object'&&typeof dd.d==='string'&&Array.isArray(dd.t))f.daily={d:dd.d.slice(0,12),b:dd.b?1:0,t:dd.t.filter(q=>q&&DTK[q.k]&&q.rw).slice(0,3).map(q=>({k:q.k,n:Math.max(1,q.n|0),c:Math.max(0,q.c|0),done:q.done?1:0,cl:q.cl?1:0,rw:{gold:Math.max(0,q.rw.gold|0),xp:Math.max(0,q.rw.xp|0)}}))};
  for(const c of f.act)if(c.id>=f.uid)f.uid=c.id+1;for(const z in f.boards)for(const c of f.boards[z].offers)if(c.id>=f.uid)f.uid=c.id+1;
  S=f},
 save(){return S},
 zone(z){R.spots=[];R.flash=null;R.armed=0;const Z=G.Z;
  const s=Math.sign(Z.npc.x-Z.camp.x)||1;R.board={x:Z.camp.x+s*20,y:Z.camp.y-150,draw:drawBoard};G.addCollider(R.board.x,R.board.y-2,18);G.addCollider(R.board.x-38,R.board.y,9);G.addCollider(R.board.x+38,R.board.y,9);
  if(!TPL[z]){R.npc=null;R.obj=[];return}
  storyLayout(z);board(z);refill(z);
  for(const c of S.act)setupContract(c);storySpawn(z)},
 update(dt){const z=G.zoneId;if(z!=='ashfield'||!R.obj.length)return;const st=S.story.ashfield,f=st.f|0;
  if(st.s>=1)for(const o of R.obj)if(o.kind==='brazier'&&f&1<<o.i&&Math.random()<dt*2.2&&Math.hypot(o.x-G.P.x,o.y-G.P.y)<700)G.part(o.x+(Math.random()-.5)*8,o.y,(Math.random()-.5)*8,-4,1.6,3+Math.random()*2,'#5e5854',false,26,22)},
 draw(push,vis){if(!R.board)return;const b=R.board;if(vis(b.x,b.y))push(b);
  if(R.npc&&vis(R.npc.x,R.npc.y))push(R.npc);for(const o of R.obj)if(vis(o.x,o.y))push(o);
  for(const s of R.spots)if(!s.c.done&&vis(s.x,s.y)){if(!s.draw)s.draw=drawSpot;push(s)}},
 lights(add){if(!R.board)return;add(R.board.x+50,R.board.y-30,110,'warm',.5);
  for(const s of R.spots)if(!s.c.done)add(s.x,s.y,90,'gold',.35);
  if(G.zoneId==='ashfield'){const f=S.story.ashfield.f|0;for(const o of R.obj)if(o.kind==='brazier'&&!(f&1<<o.i))add(o.x,o.y,220,'fire',.85)}
  if(R.npc&&LOOKS[R.npc.z].orb)add(R.npc.x,R.npc.y,120,R.npc.z==='ashfield'?'fire':'cool',.4);
  for(const e of G.enemies)if(e.elite&&!e.dead)add(e.x,e.y,140,'#ff5a4a',.45)},
 emissive(ctx,vis){if(!R.board)return;const ISO=G.ISO,t=G.time,b=R.board,z=G.zoneId;
  if(vis(b.x,b.y)){G.glow(b.x+50,b.y*ISO-67,16+Math.sin(t*5)*1.5,'warm',.55);if(hl(b))G.glow(b.x,b.y*ISO-60,70,'gold',.18);
   const done=S.act.some(c=>c.done),bd=board(z);if(done)marker(ctx,b.x,b.y*ISO-128,true);else if(!bd.seen&&bd.offers.length&&S.act.length<3)marker(ctx,b.x,b.y*ISO-128,false)}
  const n=R.npc;if(n&&vis(n.x,n.y)){const orb=LOOKS[n.z].orb;if(orb&&n.z!=='stonevale')G.glow(n.x+6*n.face,n.y*ISO-62,12+Math.sin(t*3)*2,n.z==='ashfield'?'fire':'cool',.6);
   if(hl(n))G.glow(n.x,n.y*ISO-30,46,'gold',.16);const mk=storyMarker(n.z);if(mk)marker(ctx,n.x,n.y*ISO-82,mk===2)}
  for(const o of R.obj){if(!vis(o.x,o.y))continue;
   if(o.kind==='brazier'){if(!((S.story.ashfield.f|0)&1<<o.i)){const y=o.y*ISO-26;G.glow(o.x,y-8,40+Math.sin(t*11+o.i)*4,'fire',.55);ctx.globalAlpha=.85;
     for(const[c,h,w,ph]of[['#ff5a20',22,10,0],['#ffa040',17,7,1.7],['#ffe8a0',11,4,3.1]]){const hh=h+Math.sin(t*11+ph+o.i)*3;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(o.x-w,y);ctx.quadraticCurveTo(o.x-w*.9,y-hh*.6,o.x+Math.sin(t*9+ph)*2,y-hh);ctx.quadraticCurveTo(o.x+w*.9,y-hh*.6,o.x+w,y);ctx.fill()}ctx.globalAlpha=1}
    if(hl(o))G.glow(o.x,o.y*ISO-20,40,'gold',.18)}
   else if(storyObjActive(o)&&o.kind==='bell')sparkle(ctx,o.x,o.y,1.3)}
  for(const s of R.spots)if(!s.c.done&&vis(s.x,s.y))sparkle(ctx,s.x,s.y,s.c.id*.7);
  // elite glows and name tags are drawn by the core (4.6), so they show below ground too
  ctx.globalAlpha=1},
 overlay(ctx,W,H){const cam=G.cam,Zm=G.Zm,ISO=G.ISO,sx=x=>(x-cam.x)*Zm+W/2,sy=y=>(y-cam.y)*ISO*Zm+H/2;
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const n=R.npc;if(n&&Math.hypot(G.P.x-n.x,G.P.y-n.y)<190){const x=sx(n.x),y=sy(n.y)-(storyMarker(n.z)?100:72)*Zm;ctx.font='600 12px system-ui,-apple-system,sans-serif';ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(SN[n.z],x+1,y+1);ctx.fillStyle='#f1e2bf';ctx.fillText(SN[n.z],x,y)}
  const f=R.flash;if(f){const t=G.time;if(t>f.until||t<f.t0-1){R.flash=null;return}
   if(t-R.topT>.4||!R.topY){R.topT=t;R.topEl=R.topEl||document.getElementById('top');if(R.topEl){const r=R.topEl.getBoundingClientRect();R.topY=r.bottom}else R.topY=60}
   const a=Math.max(0,Math.min(1,(t-f.t0)/.25,(f.until-t)/.5));ctx.font='600 12px system-ui,-apple-system,sans-serif';const txt=`${f.a} · ${f.b}`,tw=Math.min(W-40,ctx.measureText(txt).width),y=R.topY+6;
   ctx.globalAlpha=a;ctx.fillStyle='rgba(9,13,15,.55)';const bw=tw+34,bx=W/2-bw/2;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(bx,y,bw,22,11);else ctx.rect(bx,y,bw,22);ctx.fill();
   ctx.fillStyle='#e8c27a';ctx.save();ctx.translate(bx+13,y+11);ctx.rotate(Math.PI/4);ctx.fillRect(-2.6,-2.6,5.2,5.2);ctx.restore();
   ctx.fillStyle='#e6ece8';ctx.textAlign='left';ctx.fillText(txt,bx+23,y+15,W-60);ctx.globalAlpha=1}},
 interact(cand){if(!R.board)return;cand(R.board,95,'Задания',openBoard,10);
  if(R.npc)cand(R.npc,90,'Говорить',talkStory);
  for(const o of R.obj)if(storyObjActive(o))cand(o,80,o.label,useObj);
  for(const s of R.spots)if(!s.c.done)cand(s,80,'Осмотреть',s=>{complete(s.c);G.burst(s.x,s.y,'gold',16,120);G.toast(`Найдено: ${s.c.item}`)})},
 minimap(dot){if(!R.board)return;const t=G.time,p=.5+Math.sin(t*5)*.5,P=G.P,z=G.zoneId;
  if(S.act.some(c=>c.done)&&Math.hypot(P.x-R.board.x,P.y-R.board.y)>450)dot(R.board.x,R.board.y,3.5+p,'#ffe08a',true);
  if(R.npc){const mk=storyMarker(z);if(mk)dot(R.npc.x,R.npc.y,3.6,'#f3dca0',true);else if(S.story[z].s===3)dot(R.npc.x,R.npc.y,2.4,'rgba(243,220,160,.55)',false)}
  for(const o of R.obj)if(storyObjActive(o))dot(o.x,o.y,3+p,'#c99cf0',true);
  for(const e of G.enemies)if(e.elite&&!e.dead)dot(e.x,e.y,4+p*1.2,e.qstory?'#c99cf0':'#ff6a4a',true);
  for(const s of R.spots){if(s.c.done)continue;const c=s.c;if(Math.hypot(P.x-c.x,P.y-c.y)<380)dot(c.x,c.y,3+p*1.5,'#ffe08a',true);
   else{dot(c.ax,c.ay,9+p*3,`rgba(232,194,122,${.12+p*.14})`,true);dot(c.ax,c.ay,2.4,'rgba(232,194,122,.9)',true)}}},
 kill(e){const z=G.zoneId;dTick('kill');if(e.champ||e.elite||e.boss)dTick('champ');
  if(e.qstory==='stonevale'&&S.story.stonevale.s===1){S.story.stonevale.s=2;G.toast('Седьмой затих · вернитесь к Брокку');flash('Седьмой','повержен, вернитесь к Брокку');G.save()}
  for(const c of S.act){if(c.done||c.z!==z)continue;
   if(c.t==='elite'&&e.qid===c.id){c.c=1;complete(c)}
   else if(c.t==='kill'&&e.type===c.k){c.c=Math.min(c.n,c.c+1);if(c.c>=c.n)complete(c);else{flash(c.title,`${NPL[c.k]} ${c.c}/${c.n}`);G.save()}}}},
 collect(kind,n){const z=G.zoneId;if(kind==='herb'||kind==='wood'||kind==='ore')dTick('gather',n);for(const c of S.act){if(c.done||c.z!==z||c.k!==kind)continue;
  if(c.t==='gather'){c.c=Math.min(c.n,c.c+n);if(c.c>=c.n)complete(c);else{flash(c.title,`${G.itemName(kind)} ${c.c}/${c.n}`);G.save()}}
  else if(c.t==='deliver'){const h=G.count(kind);flash(c.title,h>=c.n?`груз собран, отнесите ${DAT[z]}`:`${G.itemName(kind)} ${h}/${c.n}`)}}},
 perfect(){dTick('perfect')},skill(){dTick('skill')},chest(){dTick('chest')},onWorldEvent(){dTick('event')},
 delve(ev){if(ev==='floor')dTick('floor')},
 npcChoices(z){const out=[],Z=G.Z;
  for(const c of S.act){if(c.t!=='deliver'||c.done||c.z!==z)continue;const h=G.count(c.k);
   out.push({label:`Передать: ${G.itemName(c.k).toLowerCase()} ${Math.min(h,c.n)}/${c.n}`,disabled:h<c.n,act(){if(!G.take(c.k,c.n))return;c.c=c.n;complete(c);G.dialog(Z.npc.name,DELIV[z]||'Спасибо. Награда — у доски.')}})}
  out.push({label:'Есть ещё работа?',act(){const st=S.story[z]||{s:3},dw=R.npc?dirWord(Z.camp,R.npc):'';let t;
   if(z==='mistwood')t='Работы всегда больше, чем рук. На доске у палатки — заказы охотников и травниц, плата честная.'+(st.s===0?` И ещё: ${dw} от лагеря, у озера, в тумане бродит паломница. Плачет шёпотом. Загляни к ней.`:st.s<3?' Паломница всё ещё ждёт свой колокол. Не тяни.':' Паломница, говорят, дошла до святилища. Твоя работа.');
   else if(z==='stonevale')t='Доска у лагеря — там просьбы путников. Я их не читаю: от почерка болят глаза.'+(st.s===0?` А в руинах ${dw} отсюда кто-то стучит молотом по ночам. Мне не мешает. Почти.`:st.s<3?' И проверь того, с молотом. Он нервничает громче обычного.':' В руинах стало тихо. Подозрительно тихо. Хорошо.');
   else if(z==='heart')t='Доска у костра. Здесь мало кто пишет — мало кто дошёл. Но те, кто дошёл, платят щедро: деньги здесь не нужны.';
   else if(z==='frostpass')t='На доске у костра — просьбы тех, кто застрял на перевале. Платят скромно, зато от души. Больше историй здесь нет: буран всех распугал.';
   else t='На доске — заказы тех, кто ещё держит оружие.'+(st.s===0?` И присмотрись к лавовому озеру ${dw} от лагеря: там топчется культист в подозрительно чистом балахоне.`:st.s<3?' Твой культист всё ещё топчется у лавы. Пусть уже решится.':' Бывший культист мешает похлёбку. Плохо. Но старается.');
   G.dialog(Z.npc.name,t)}});
  return out},
 filters:{maxHp:v=>S.gift.hp?v*1.06:v,dmg:v=>S.gift.dmg?v+3:v,crit:v=>S.gift.crit?v+.05:v}};
G.register(M);
})();
