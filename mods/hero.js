/* Aethernfall mod: hero — talent trees, gear with rarity and affixes (drops, upgrade, salvage), legendary effects, champion enemies. */
(()=>{'use strict';
const G=globalThis.AE;if(!G)return;
const TAU=Math.PI*2,ISO=G.ISO,R=Math.round,P=()=>G.P,rnd=Math.random;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=v=>R(v*100)+'%',pct1=v=>(R(v*1000)/10)+'%';
const pick=a=>a[rnd()*a.length|0];

/* ---------- talents: 3 branches, a tier opens after 3 points in the branch ---------- */
const BR=['Клинок','Стойкость','Чары'],BRC=['#ff9a6a','#8fd07a','#8fc8ff'];
const TAL=[
 {id:'edge',b:0,t:0,max:5,n:'Острота',d:r=>`Урон +${r*4}%`},
 {id:'calc',b:0,t:0,max:5,n:'Расчёт',d:r=>`Шанс крита +${r*2}%`},
 {id:'crush',b:0,t:1,max:3,n:'Сокрушение',d:r=>`Сила крита +${r*15}%`},
 {id:'exec',b:0,t:1,max:3,n:'Добивание',d:r=>`Урон по врагам с здоровьем ниже 35% +${r*12}%`},
 {id:'bleed',b:0,t:2,max:3,n:'Кровопускание',d:r=>`Крит вызывает кровотечение: ${r*10}% удара в секунду, 4 с`},
 {id:'third',b:0,t:3,max:3,n:'Третий удар',d:r=>`Третий удар серии +${r*20}% урона`},
 {id:'master',b:0,t:4,max:1,n:'Мастер клинка',d:()=>'Каждый крит сокращает перезарядку навыков на 0,4 с'},
 {id:'tough',b:1,t:0,max:5,n:'Закалка',d:r=>`Здоровье +${r*6}%`},
 {id:'skin',b:1,t:0,max:5,n:'Дублёная кожа',d:r=>`Поглощение урона +${r*2}%`},
 {id:'breath',b:1,t:1,max:3,n:'Второе дыхание',d:r=>`Восстановление здоровья вне боя +${r*50}%`},
 {id:'thorn',b:1,t:1,max:3,n:'Шипы',d:r=>`Возвращает ${r*15}% полученного урона в ближнем бою`},
 {id:'leech',b:1,t:2,max:3,n:'Жажда',d:r=>`Вампиризм: ${r*2}% урона в здоровье`},
 {id:'guard',b:1,t:2,max:2,n:'Несгибаемость',d:r=>`Получаемый урон −${r*5}%`},
 {id:'rage',b:1,t:3,max:3,n:'Ярость боя',d:r=>`При здоровье ниже 40% урон +${r*12}%`},
 {id:'stand',b:1,t:4,max:1,n:'Последний рубеж',d:()=>'Смертельный удар оставляет 30% здоровья. Раз в 90 с'},
 {id:'hands',b:2,t:0,max:5,n:'Быстрые руки',d:r=>`Перезарядка навыков −${r*4}%`},
 {id:'stam',b:2,t:0,max:5,n:'Неутомимость',d:r=>`Восстановление выносливости +${r*8}%`},
 {id:'step',b:2,t:1,max:3,n:'Лёгкий шаг',d:r=>`Скорость +${r*3}%`},
 {id:'spark',b:2,t:1,max:3,n:'Искромёт',d:r=>`Искра и Вихрь +${r*20}% урона`},
 {id:'rhythm',b:2,t:2,max:3,n:'Идеальный ритм',d:r=>`Идеальный уклон лечит ${r*5}% здоровья`},
 {id:'luck',b:2,t:2,max:2,n:'Удача',d:r=>`Золото +${r*10}%, опыт +${r*5}%, редкие вещи чаще`},
 {id:'sky',b:2,t:3,max:3,n:'Небесный гнев',d:r=>`Небесный удар +${r*25}% урона и шире`},
 {id:'storm',b:2,t:4,max:1,n:'Буря',d:()=>'Крит с шансом 30% бьёт молнией соседнего врага'}];
const TBY={};for(const t of TAL)TBY[t.id]=t;
const TIER=[0,3,6,9,12];

/* ---------- gear ---------- */
const SLOTS={weapon:'Оружие',helm:'Шлем',chest:'Доспех',boots:'Сапоги'};
const RAR=[{n:'Обычный',c:'#c9c4b8',af:0,m:.8},{n:'Добротный',c:'#7fd36a',af:1,m:.9},{n:'Редкий',c:'#69a8ff',af:2,m:1},{n:'Эпический',c:'#c07cff',af:3,m:1.12},{n:'Легендарный',c:'#ffa040',af:3,m:1.25}];
// affix: key, label, roll(lv)→value, format
const AF={
 dmgP:{l:'Урон',r:lv=>.03+Math.min(.15,lv*.0035),f:v=>'+'+pct(v)},
 crit:{l:'Шанс крита',r:lv=>.015+Math.min(.04,lv*.001),f:v=>'+'+pct1(v)},
 critMul:{l:'Сила крита',r:lv=>.08+Math.min(.25,lv*.005),f:v=>'+'+pct(v)},
 hp:{l:'Здоровье',r:lv=>8+lv*2.2,f:v=>'+'+R(v)},
 armor:{l:'Поглощение',r:lv=>.01+Math.min(.03,lv*.0007),f:v=>'+'+pct1(v)},
 speed:{l:'Скорость',r:lv=>.02+Math.min(.04,lv*.001),f:v=>'+'+pct(v)},
 cd:{l:'Перезарядка',r:lv=>.03+Math.min(.07,lv*.0015),f:v=>'−'+pct(v)},
 leech:{l:'Вампиризм',r:lv=>.008+Math.min(.02,lv*.0005),f:v=>pct1(v)},
 stRegen:{l:'Выносливость',r:lv=>.06+Math.min(.14,lv*.003),f:v=>'+'+pct(v)},
 gold:{l:'Золото',r:lv=>.05+Math.min(.15,lv*.003),f:v=>'+'+pct(v)},
 xp:{l:'Опыт',r:lv=>.03+Math.min(.07,lv*.0015),f:v=>'+'+pct(v)},
 thorns:{l:'Шипы',r:lv=>.05+Math.min(.12,lv*.0025),f:v=>pct(v)}};
const AFK=Object.keys(AF);
const SLOT_AF={weapon:['dmgP','crit','critMul','leech','cd','xp'],helm:['hp','crit','cd','armor','xp','gold'],chest:['hp','armor','thorns','leech','stRegen','dmgP'],boots:['speed','stRegen','hp','gold','armor','cd']};
const BASE={weapon:lv=>({dmg:3+lv*.9}),helm:lv=>({hp:10+lv*2}),chest:lv=>({hp:16+lv*3,armor:.015+Math.min(.04,lv*.0008)}),boots:lv=>({speed:.02+Math.min(.03,lv*.0006),hp:5+lv})};
const NAMES={weapon:['Тесак','Меч','Клинок','Палаш','Рунный меч','Меч света'],helm:['Колпак','Шлем','Шишак','Барбют','Рунный шлем','Корона'],chest:['Куртка','Кольчуга','Бригантина','Латы','Рунные латы','Доспех зари'],boots:['Обмотки','Сапоги','Поножи','Латные сапоги','Рунные сапоги','Сапоги ветра']};
const PREF={dmgP:'Острый',crit:'Меткий',critMul:'Сокрушающий',hp:'Крепкий',armor:'Прочный',speed:'Лёгкий',cd:'Быстрый',leech:'Кровавый',stRegen:'Неутомимый',gold:'Счастливый',xp:'Мудрый',thorns:'Колючий'};
// legendaries: a fixed name and a unique effect on top of rolled affixes
const LEG={
 dawn:{sl:'weapon',n:'Клинок Зари',d:'Третий удар серии выпускает три искры'},
 crown:{sl:'helm',n:'Венец грозы',d:'Каждый крит бьёт молнией соседнего врага'},
 phoenix:{sl:'chest',n:'Сердце феникса',d:'Спасает от смерти и лечит 50% здоровья. Раз в 120 с'},
 gale:{sl:'boots',n:'Сапоги бурана',d:'Уклон даёт +35% скорости на 2 с и оставляет ледяной вихрь'}};
const MAXUP=5,BAG=24;

/* ---------- state ---------- */
const S={t:{},eq:{weapon:null,helm:null,chest:null,boots:null},bag:[],uid:1,seen:1};
let ST=null,cat='gear',brTab=0,sel=null,loot=[],blasts=[],lastStand=-999,phoenixT=-999,galeT=-999,lastLv=0,dawnT=-9;

const tr=id=>S.t[id]|0;
const spent=()=>{let n=0;for(const k in S.t)n+=S.t[k]|0;return n};
const total=()=>Math.max(0,P().level-1);
const free=()=>total()-spent();
const inBranch=b=>{let n=0;for(const t of TAL)if(t.b===b)n+=tr(t.id);return n};
const canLearn=t=>free()>0&&tr(t.id)<t.max&&inBranch(t.b)>=TIER[t.t];

function itemStats(it){const k=1+.08*(it.up|0),o={};const b=BASE[it.sl](it.lv);for(const s in b)o[s]=(o[s]||0)+b[s]*k*RAR[it.r].m;for(const[a,v]of it.af)o[a]=(o[a]||0)+v*k;return o}
function calc(){const s={dmg:0,dmgP:0,crit:0,critMul:0,hp:0,hpP:0,armor:0,speed:0,cd:0,leech:0,stRegen:0,gold:0,xp:0,thorns:0,regen:0,taken:0,legs:{}};
 for(const sl in S.eq){const it=S.eq[sl];if(!it)continue;const o=itemStats(it);for(const k in o)s[k]=(s[k]||0)+o[k];if(it.leg)s.legs[it.leg]=1}
 s.dmgP+=tr('edge')*.04;s.crit+=tr('calc')*.02;s.critMul+=tr('crush')*.15;s.hpP+=tr('tough')*.06;s.armor+=tr('skin')*.02;s.regen+=tr('breath')*.5;
 s.thorns+=tr('thorn')*.15;s.leech+=tr('leech')*.02;s.taken+=tr('guard')*.05;s.cd+=tr('hands')*.04;s.stRegen+=tr('stam')*.08;s.speed+=tr('step')*.03;
 s.gold+=tr('luck')*.1;s.xp+=tr('luck')*.05;
 s.cd=Math.min(.45,s.cd);s.leech=Math.min(.12,s.leech);s.taken=Math.min(.4,s.taken);ST=s;dress()}
/* gear shows on the heroine: material by rarity, unique looks for legendaries, a glowing blade from +3 */
const MAT=[{c:'#7a5638',t:'#a8835a'},{c:'#6e6a4e',t:'#7fd36a'},{c:'#9aa6b4',t:'#69a8ff'},{c:'#4e4864',t:'#c07cff'}];
function dress(){const L=G.LOOK&&G.LOOK.player;if(!L)return;const E=S.eq,m=it=>MAT[Math.min(3,it.r)];
 const h=E.helm;L.helm=!h?null:h.leg==='crown'?{k:4,c:'#e8c060',t:'#8fe8ff'}:{k:h.r>=3?3:h.r>=2?2:1,...m(h)};
 const c=E.chest;L.armor=!c?null:c.leg==='phoenix'?{c:'#a8452a',t:'#ffd36a',core:'#ffb040',pl:1}:{...m(c),pl:c.r>=2?1:0,core:c.r>=3?RAR[c.r].c:null};
 const b=E.boots;L.boots=!b?null:b.leg==='gale'?{c:'#cfe6f4',t:'#8fe8ff'}:m(b);
 const w=E.weapon;if(!w)L.blade=null;else{const B=w.leg==='dawn'?{c:'#fff1c8',glow:'#ffd36a',len:41,guard:'#e8c060',wide:1,rune:'#ffb040'}:
  [{},{c:'#e4efe0'},{c:'#d8e8ff',rune:'#69a8ff',len:37},{c:'#e6dcff',glow:'#c07cff',rune:'#c07cff',len:39,guard:'#8a6ad8'}][Math.min(3,w.r)];
  if(w.up>=3&&!B.glow)B.glow=RAR[w.r].c;L.blade=B}}
const st=()=>ST||(calc(),ST);

/* ---------- item generation ---------- */
function itemLevel(){const z=G.Z?G.Z.i:0;return Math.max(1,Math.min(90,P().level+z*2+G.cycle*6+(rnd()*3|0)-1))}
function rollRarity(w){let r=rnd()*w.reduce((a,b)=>a+b,0),i=0;for(;i<w.length-1;i++){r-=w[i];if(r<=0)break}
 // «Удача»: a chance to step one rarity up, only to a rarity this source can drop
 if(i<4&&w[i+1]>0&&rnd()<tr('luck')*.08)i++;return i}
function makeItem(r,lv,sl,leg){sl=sl||(leg?LEG[leg].sl:pick(Object.keys(SLOTS)));if(r===4&&!leg){const ls=Object.keys(LEG).filter(k=>LEG[k].sl===sl);leg=pick(ls)}
 const pool=SLOT_AF[sl].slice(),af=[];for(let i=0;i<RAR[r].af&&pool.length;i++){const a=pool.splice(rnd()*pool.length|0,1)[0];af.push([a,+(AF[a].r(lv)*(.8+rnd()*.4)*RAR[r].m).toFixed(4)])}
 const tier=Math.min(5,lv/14|0),base=NAMES[sl][tier];
 const name=leg?LEG[leg].n:af.length?agree(PREF[af[0][0]],base):base;
 return{id:S.uid++,sl,r,lv,af,up:0,name,leg:leg||null}}
// the adjective follows the base noun: feminine (куртка, корона), plural (латы, сапоги) or masculine
const FEM=/^(Куртка|Кольчуга|Бригантина|Корона)$/,PLUR=/^(Латы|Рунные латы|Обмотки|Сапоги|Поножи|Латные сапоги|Рунные сапоги|Сапоги ветра)$/;
function agree(adj,base){const n=base.charAt(0).toLowerCase()+base.slice(1);
 if(PLUR.test(base))adj=adj.replace(/ый$/,'ые').replace(/ий$/,'ие');else if(FEM.test(base))adj=adj.replace(/[ыи]й$/,'ая');return adj+' '+n}
function sellValue(it){return R((6+it.lv*1.2)*(1+it.r*.9)*(1+(it.up|0)*.3))}
function essValue(it){return 1+it.r*2+(it.up|0)}
function upCost(it){const u=(it.up|0)+1;return{ess:3*u*(1+it.r),gold:R(25*u*(1+it.r)*(1+it.lv/30))}}

/* ---------- drops on the ground: bounce, a beam of the rarity colour, picked up by walking over ---------- */
function dropItem(it,x,y){const a=rnd()*TAU,v=50+rnd()*80;loot.push({it,x,y,z:8,vz:200,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0});if(it.r>=3)G.sfx('quest')}
function rollDrop(e){const d=e.d;let w=null,n=1;
 if(e.boss){w=[0,0,50,38,12];n=2}else if(e.champ){w=[0,35,42,19,4]}else if(e.qid||e.qstory){w=[0,30,45,22,3]}else{const ch=e.funTrial?.02:.045+(e.d.heavy?.03:0);if(rnd()<ch)w=[58,28,11,3,0]}
 if(!w)return;for(let i=0;i<n;i++)dropItem(makeItem(rollRarity(w),itemLevel()),e.x,e.y)}
function pickLoot(l){if(S.bag.length>=BAG){if(!l.warn||G.time-l.warn>4){l.warn=G.time;G.toast('Сумка снаряжения полна · разберите лишнее в меню «Герой»')}return false}
 S.bag.push(l.it);const r=RAR[l.it.r];G.addText(P().x,P().y-64,l.it.name,r.c,l.it.r>=3?16:13);if(l.it.r>=3)G.toast(`${r.n}: ${l.it.name}`);G.sfx('pick');S.seen=0;G.save();return true}

/* ---------- champions: some enemies get one or two affixes, a name tag (shared with the quests mod) and better loot ---------- */
const CH={
 fast:{n:'Быстрый',w:'скорость',f:e=>{e.d.spd*=1.45;e.d.cd*=.7;e.d.wind*=.85}},
 stone:{n:'Каменный',w:'камень',f:e=>{e.hp=e.max*=1.6;e.d.heavy=true;e.r*=1.05}},
 vamp:{n:'Вампир',w:'вампир',f:()=>{}},
 frost:{n:'Ледяной',w:'холод',f:()=>{}},
 blast:{n:'Взрывной',w:'взрыв',f:()=>{}},
 lord:{n:'Вожак',w:'вожак',f:()=>{}}};
const CHK=Object.keys(CH);
function makeChampion(e){if(e.boss||e.champ||e.summoned||e.elite)return;e.d=Object.assign({},e.d);
 const n=G.cycle>0&&rnd()<.5?2:1,ks=[];while(ks.length<n){const k=pick(CHK);if(!ks.includes(k))ks.push(k)}
 e.champ=ks;e.hp=e.max*=2.4;e.dmg*=1.3;e.r*=1.12;e.rew*=3;e.d.s=(e.d.s||1)*1.15;e.elite=true;
 for(const k of ks)CH[k].f(e);e.qname=`${e.d.n||e.type} · ${ks.map(k=>CH[k].w).join(', ')}`}
function tagNew(){for(const e of G.enemies){if(e._hr)continue;e._hr=1;if(!e.boss&&!e.summoned&&!e.elite&&!e.funTrial&&rnd()<.07+G.cycle*.03)makeChampion(e)}}

/* ---------- combat effects ---------- */
const NOPROC={bleed:1,storm:1,thorns:1,gale:1,trap:1};
function lightning(from,dmg){let best=null,bd=230;for(const o of G.enemies){if(o===from||o.dead)continue;const d=Math.hypot(o.x-from.x,o.y-from.y);if(d<bd){bd=d;best=o}}
 if(!best)return;bolts.push({x1:from.x,y1:from.y,x2:best.x,y2:best.y,t:0});G.hitEnemy(best,dmg,60,Math.atan2(best.y-from.y,best.x-from.x),false,'storm');G.sfx('spark')}
const bolts=[];
function slowE(e,dur){if(!e._sd){if(e.d===G.ET[e.type])e.d=Object.assign({},e.d);e._sd=e.d.spd;e.d.spd*=.55}e.slowUntil=G.time+dur}
const M={id:'hero',name:'Герой: таланты и снаряжение',version:1,dungeon:true,
 init(){G.registerItem('essence',{name:'Эссенция',color:'#c9a0ff',price:4,desc:'Остаток разобранных вещей. Нужна для улучшения снаряжения',drawPick(c){c.fillStyle='#7a4ab8';c.beginPath();c.moveTo(0,-8);c.lineTo(6,0);c.lineTo(0,8);c.lineTo(-6,0);c.closePath();c.fill();c.fillStyle='#d9b8ff';c.beginPath();c.moveTo(0,-5);c.lineTo(3,0);c.lineTo(0,2);c.lineTo(-3,0);c.closePath();c.fill()}});
  G.addTab({id:'hero',label:'Герой',html:heroHTML,click:heroClick});css()},
 load(d){if(!d||typeof d!=='object')return;
  if(d.t&&typeof d.t==='object')for(const k in d.t)if(TBY[k])S.t[k]=Math.max(0,Math.min(TBY[k].max,d.t[k]|0));
  const ok=it=>it&&SLOTS[it.sl]&&RAR[it.r|0]&&Array.isArray(it.af)?{id:it.id|0,sl:it.sl,r:Math.min(4,it.r|0),lv:Math.max(1,it.lv|0),af:it.af.filter(a=>Array.isArray(a)&&AF[a[0]]&&isFinite(a[1])).map(a=>[a[0],+a[1]]),up:Math.min(MAXUP,Math.max(0,it.up|0)),name:String(it.name||'Вещь').slice(0,40),leg:LEG[it.leg]?it.leg:null}:null;
  if(d.eq)for(const sl in SLOTS){const it=ok(d.eq[sl]);if(it&&it.sl===sl)S.eq[sl]=it}
  if(Array.isArray(d.bag))S.bag=d.bag.map(ok).filter(Boolean).slice(0,BAG);
  S.uid=Math.max(d.uid|0,1,...S.bag.map(i=>i.id+1),...Object.values(S.eq).filter(Boolean).map(i=>i.id+1));S.seen=d.seen===0?0:1;
  // trim talents if the save holds more points than the level allows
  while(spent()>total()){const t=TAL.slice().reverse().find(t=>tr(t.id)>0);if(!t)break;S.t[t.id]--}
  calc()},
 save(){return{t:S.t,eq:S.eq,bag:S.bag,uid:S.uid,seen:S.seen}},
 zone(){loot=[];blasts=[];bolts.length=0;tagNew()},
 ready(){lastLv=P().level},
 update(dt){const p=P(),t=G.time;
  if(p.level>lastLv){if(lastLv)setTimeout(()=>G.toast(`Очко таланта · меню «Герой»`),1400);lastLv=p.level}
  tagNew();
  // bleeding enemies take a tick every 0.5 s
  for(const e of G.enemies){if(!e.bleed||e.dead)continue;e.bleed.t-=dt;e.bleed.n-=dt;if(e.bleed.n<=0){e.bleed.n=.5;G.hitEnemy(e,e.bleed.dps*.5,0,0,false,'bleed')}if(e.bleed.t<=0)e.bleed=null}
  for(let i=loot.length-1;i>=0;i--){const l=loot[i];l.t+=dt;if(l.z>0||l.vz>0){l.vz-=620*dt;l.z=Math.max(0,l.z+l.vz*dt);if(l.z===0)l.vz=l.vz<-60?-l.vz*.3:0;l.x+=l.vx*dt;l.y+=l.vy*dt;if(G.solidAt(l.x,l.y)){l.x-=l.vx*dt;l.y-=l.vy*dt;l.vx*=-.4;l.vy*=-.4}const f=Math.exp(-dt*2.5);l.vx*=f;l.vy*=f}
   if(l.t>.6&&!p.dead&&Math.hypot(p.x-l.x,p.y-l.y)<34&&pickLoot(l))loot.splice(i,1)}
  for(let i=blasts.length-1;i>=0;i--){const b=blasts[i];b.t+=dt;if(b.t>=1){blasts.splice(i,1);G.shockwave(b.x,b.y,110);G.ring(b.x,b.y,110,'fire',.4);G.burst(b.x,b.y,'fire',24,220,true,3,10);G.shake(7);G.sfx('slam');if(!p.dead&&Math.hypot(p.x-b.x,p.y-b.y)<110+p.r)G.hurtPlayer(b.dmg,b,true)}}
  for(let i=bolts.length-1;i>=0;i--){bolts[i].t+=dt;if(bolts[i].t>.25)bolts.splice(i,1)}
  // gale boots: an icy whirl around the player after a dodge slows enemies it touches
  if(t<galeT+2&&ST&&ST.legs.gale)for(const e of G.enemies){if(!e.dead&&!e.boss&&Math.hypot(e.x-p.x,e.y-p.y)<75+e.r)slowE(e,2)}
  for(const e of G.enemies)if(e._sd&&(t>=e.slowUntil||e.dead)){e.d.spd=e._sd;e._sd=0;e.slowUntil=0}
  for(const e of G.enemies)if(e.bleed&&!e.dead&&rnd()<dt*8)G.part(e.x+(rnd()-.5)*12,e.y,0,0,.5,2.6,'#b01818',false,e.d.h*.5*(e.d.s||1),20,300);
  // summoner champions call two helpers once, at half health
  for(const e of G.enemies){if(e.dead||!e.champ||!e.champ.includes('lord')||e.called||e.hp>e.max*.5)continue;e.called=1;for(let k=0;k<2;k++){const m=G.spawnEnemy(e.type,e.x+(k?55:-55),e.y+35,e.pack);m.summoned=true;m._hr=1;m.st='chase';m.cd=1}G.addText(e.x,e.y-80,'Ко мне!','#ffb48a',15)}
 },
 hit(e,amt,crit,src){const s=st(),p=P();if(NOPROC[src])return;
  if(s.leech>0&&!p.dead)p.hp=Math.min(G.maxHp(),p.hp+amt*s.leech);
  if(crit){if(tr('bleed'))e.bleed={dps:amt*tr('bleed')*.1,t:4,n:.5};
   if(tr('master'))for(const k of['s1','s2','s3'])p.cd[k]=Math.max(G.time,p.cd[k]-.4);
   if((tr('storm')&&rnd()<.3)||s.legs.crown)lightning(e,amt*.6)}
  if(s.legs.dawn&&src==='swing3'&&G.time-dawnT>.3){dawnT=G.time;const a=p.dir;for(let i=-1;i<=1;i++){const b=a+i*.22;G.shots.push({x:p.x+Math.cos(b)*20,y:p.y+Math.sin(b)*20,z:26,vx:Math.cos(b)*620,vy:Math.sin(b)*620,r:10,dmg:G.pDmg()*.8,life:.55,hostile:false,kind:'spark',hit:[e],pierce:2,a:b,src:'dawn'})}G.sfx('spark')}},
 hurt(amt,src){const s=st();if(!src||src.dk!=='enemy')return;
  if(s.thorns>0&&!src.dead&&Math.hypot(src.x-P().x,src.y-P().y)<180)G.hitEnemy(src,amt*s.thorns,40,Math.atan2(src.y-P().y,src.x-P().x),false,'thorns');
  if(src.champ){if(src.champ.includes('vamp')&&!src.dead){src.hp=Math.min(src.max,src.hp+amt*1.5);G.addText(src.x,src.y-70,'+'+R(amt*1.5),'#ff6a7a',13)}if(src.champ.includes('frost'))G.chill()}},
 // dungeon chests: one item, better with the chest tier (0 room, 1 arena, 2 guardian)
 chest(o){const w=[[30,45,20,5,0],[0,40,40,17,3],[0,0,45,40,15]][o.tier|0]||[30,45,20,5,0];for(let i=0;i<(o.tier===2?2:1);i++)dropItem(makeItem(rollRarity(w),itemLevel()+(o.tier|0)),o.x,o.y+12)},
 kill(e){if(e.champ&&e.champ.includes('blast'))blasts.push({x:e.x,y:e.y,t:0,dmg:e.dmg*1.6});rollDrop(e);
  if(e.champ)G.toast(`Чемпион повержен: ${e.qname}`)},
 perfect(){const r=tr('rhythm');if(r)G.heal(G.maxHp()*.05*r)},
 dodge(){if(st().legs.gale){galeT=G.time}},
 die(){blasts=[]},
 filters:{
  dmg:v=>{const s=st(),p=P();let m=1+s.dmgP;if(tr('rage')&&p.hp<G.maxHp()*.4)m+=tr('rage')*.12;return(v+s.dmg)*m},
  crit:v=>v+st().crit,
  critMul:v=>v+st().critMul,
  maxHp:v=>(v+st().hp)*(1+st().hpP),
  armor:v=>v+st().armor,
  speed:v=>v+st().speed+(G.time<galeT+2&&st().legs.gale?.35:0),
  cd:v=>v*(1-st().cd),
  stRegen:v=>v*(1+st().stRegen),
  regen:v=>v*(1+st().regen),
  gold:v=>v*(1+st().gold),
  xp:v=>v*(1+st().xp),
  taken:v=>v*(1-st().taken),
  dmgVs:(v,e,src)=>{let m=1;if(tr('exec')&&e.hp<e.max*.35)m+=tr('exec')*.12;if(src==='swing3')m+=tr('third')*.2;if(src==='s1'||src==='s2')m+=tr('spark')*.2;if(src==='s3')m+=tr('sky')*.25;if(e.slowUntil&&G.time<e.slowUntil)m+=.1;return v*m},
  lethal:v=>{const t=G.time;if(v>0)return v;
   if(st().legs.phoenix&&t-phoenixT>120){phoenixT=t;G.burst(P().x,P().y,'fire',40,240,true,3.4,20);G.ring(P().x,P().y,140,'fire',.6);G.toast('Сердце феникса спасло вас');G.sfx('boss');return G.maxHp()*.5}
   if(tr('stand')&&t-lastStand>90){lastStand=t;G.burst(P().x,P().y,'gold',30,200,true,3,20);G.toast('Последний рубеж!');G.sfx('perfect');return G.maxHp()*.3}
   return v}},
 draw(push,vis){for(const l of loot){if(!vis(l.x,l.y))continue;push({x:l.x,y:l.y,draw(c){c.translate(l.x,l.y*ISO);G.shadowC(9,3,.28);c.translate(0,-l.z-6-Math.sin(G.time*3+l.x)*1.5);c.scale(.9,.9);gearArt(c,l.it.sl,l.it.r)}})}},
 ground(c,vis){for(const b of blasts){if(!vis(b.x,b.y))continue;const k=b.t;c.strokeStyle=`rgba(255,90,40,${.35+.5*k})`;c.lineWidth=3;c.beginPath();c.ellipse(b.x,b.y*ISO,110,110*ISO,0,0,TAU);c.stroke();c.fillStyle=`rgba(255,80,30,${.1+.25*k})`;c.beginPath();c.ellipse(b.x,b.y*ISO,110*k,110*k*ISO,0,0,TAU);c.fill()}
  for(const e of G.enemies){if(!e.champ||e.dead||!vis(e.x,e.y))continue;const r=e.r*1.6,a=.4+Math.sin(G.time*4+e.x)*.15;c.strokeStyle=e.champ.includes('frost')?`rgba(150,220,255,${a})`:e.champ.includes('vamp')?`rgba(255,80,110,${a})`:`rgba(255,190,90,${a})`;c.lineWidth=2.2;c.beginPath();c.ellipse(e.x,e.y*ISO,r,r*ISO,0,0,TAU);c.stroke()}
  if(ST&&ST.legs.gale&&G.time<galeT+2){const p=P(),k=1-(G.time-galeT)/2;c.strokeStyle=`rgba(190,235,255,${.5*k})`;c.lineWidth=2;for(let i=0;i<3;i++){const r=40+i*14+((G.time*60)%14);c.beginPath();c.ellipse(p.x,p.y*ISO,r,r*ISO,0,0,TAU);c.stroke()}}},
 emissive(c,vis){const t=G.time;
  for(const l of loot){if(!vis(l.x,l.y)||l.it.r<1)continue;const col=RAR[l.it.r].c,h=l.it.r>=3?150:l.it.r===2?90:50,a=.22+l.it.r*.06+Math.sin(t*3+l.x)*.05;
   const gr=c.createLinearGradient(0,l.y*ISO-h,0,l.y*ISO);gr.addColorStop(0,G.rgba(col,0));gr.addColorStop(1,G.rgba(col,a));c.fillStyle=gr;c.fillRect(l.x-5,l.y*ISO-h,10,h);G.glow(l.x,l.y*ISO-8,22+l.it.r*4,col,.35+l.it.r*.06)}
  for(const b of bolts){const k=1-b.t/.25;c.strokeStyle=`rgba(190,230,255,${k})`;c.lineWidth=2.4;c.beginPath();const n=6,y1=b.y1*ISO-30,y2=b.y2*ISO-30;c.moveTo(b.x1,y1);for(let i=1;i<n;i++){const f=i/n;c.lineTo(b.x1+(b.x2-b.x1)*f+(rnd()-.5)*18,y1+(y2-y1)*f+(rnd()-.5)*18)}c.lineTo(b.x2,y2);c.stroke();G.glow(b.x2,y2,30,'cool',.6*k)}
  },
 minimap(dot){for(const l of loot)if(l.it.r>=2)dot(l.x,l.y,2.6,RAR[l.it.r].c,false)}
};

/* ---------- art ---------- */
function gearArt(g,sl,r){const c=RAR[r].c,dk=G.shade(c,-.45),mt='#c8ccd4',mtd='#6a707c';g.lineJoin='round';g.lineCap='round';
 if(sl==='weapon'){g.rotate(-.7);g.fillStyle='#4a3020';g.fillRect(-2,4,4,9);g.fillStyle=c;g.fillRect(-7,2,14,3);g.fillStyle=mtd;g.beginPath();g.moveTo(-3,2);g.lineTo(-3,-14);g.lineTo(0,-19);g.lineTo(3,-14);g.lineTo(3,2);g.closePath();g.fill();g.fillStyle=mt;g.beginPath();g.moveTo(0,2);g.lineTo(0,-18);g.lineTo(2.4,-14);g.lineTo(2.4,2);g.closePath();g.fill();g.fillStyle=c;g.beginPath();g.arc(0,14,2.2,0,TAU);g.fill()}
 else if(sl==='helm'){g.fillStyle=mtd;g.beginPath();g.moveTo(-9,4);g.quadraticCurveTo(-9,-10,0,-11);g.quadraticCurveTo(9,-10,9,4);g.closePath();g.fill();g.fillStyle=mt;g.beginPath();g.moveTo(-6,2);g.quadraticCurveTo(-6,-8,0,-9);g.lineTo(0,2);g.closePath();g.fill();g.fillStyle='#22252c';g.fillRect(-6,-2,12,2.4);g.fillStyle=c;g.fillRect(-1.5,-12,3,5);g.fillRect(-9,3,18,2.4)}
 else if(sl==='chest'){g.fillStyle=mtd;g.beginPath();g.moveTo(-10,-8);g.lineTo(-4,-10);g.lineTo(0,-7);g.lineTo(4,-10);g.lineTo(10,-8);g.lineTo(8,8);g.lineTo(-8,8);g.closePath();g.fill();g.fillStyle=mt;g.beginPath();g.moveTo(-7,-6);g.lineTo(-1,-5);g.lineTo(-1,6);g.lineTo(-6,6);g.closePath();g.fill();g.fillStyle=c;g.fillRect(-8,2,16,2.4);g.beginPath();g.arc(0,-3,2,0,TAU);g.fill()}
 else{g.fillStyle=dk;g.beginPath();g.moveTo(-8,-9);g.lineTo(-2,-9);g.lineTo(-2,4);g.lineTo(5,6);g.lineTo(5,9);g.lineTo(-8,9);g.closePath();g.fill();g.fillStyle=mt;g.fillRect(-8,-9,6,3);g.fillStyle=c;g.fillRect(-8,5,13,2);g.fillStyle=mtd;g.beginPath();g.moveTo(1,-9);g.lineTo(7,-9);g.lineTo(7,2);g.lineTo(10,4);g.lineTo(10,7);g.lineTo(1,7);g.closePath();g.fill()}}
const icons=new Map();
function icon(sl,r){const key=sl+r;let u=icons.get(key);if(u===undefined){u='';try{const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d');g.setTransform(1.8,0,0,1.8,24,25);gearArt(g,sl,r);u=c.toDataURL()}catch{}icons.set(key,u)}
 return`<img class="hr-ico" style="border-color:${RAR[r].c}" src="${u}" alt="">`}

/* ---------- UI ---------- */
// one line per stat: the base and a rolled affix of the same kind are summed
function statLines(it){const o=itemStats(it),out=[];for(const s in o){const v=o[s];out.push(s==='dmg'?`Урон +${R(v)}`:AF[s]?`${AF[s].l} ${AF[s].f(v)}`:'')}return out.filter(Boolean)}
// a single "power" number to compare items of the same slot
function power(it){if(!it)return 0;const o=itemStats(it),w={dmg:4,dmgP:260,crit:420,critMul:110,hp:.9,armor:900,speed:500,cd:380,leech:900,stRegen:60,gold:40,xp:60,thorns:120};let s=0;for(const k in o)s+=(w[k]||0)*o[k];return R(s)+(it.leg?40:0)}
function itemRow(it,where){const r=RAR[it.r],cur=S.eq[it.sl],dp=where==='bag'?power(it)-power(cur):0;
 const delta=where==='bag'?`<span class="hr-d ${dp>0?'up':dp<0?'dn':''}">${dp>0?'▲ +'+dp:dp<0?'▼ '+dp:'='}</span>`:'';
 const btns=where==='eq'?`<button data-a="unequip" data-k="${it.sl}" class="hr-sec">Снять</button>${it.up<MAXUP?(()=>{const c=upCost(it),ok=G.count('essence')>=c.ess&&P().gold>=c.gold;return`<button data-a="up" data-k="${it.sl}" ${ok?'':'disabled'}>+${it.up+1}<small>${c.ess} эсс · ${c.gold} з</small></button>`})():''}`
  :`<button data-a="equip" data-k="${it.id}">Надеть</button><button data-a="salvage" data-k="${it.id}" class="hr-sec">Разобрать<small>+${essValue(it)} эсс</small></button><button data-a="sell" data-k="${it.id}" class="hr-sec">Продать<small>${sellValue(it)} з</small></button>`;
 return`<div class="hr-it" style="--rc:${r.c}">${icon(it.sl,it.r)}<div class="hr-tx"><b style="color:${r.c}">${esc(it.name)}${it.up?` +${it.up}`:''}</b><small>${r.n} · ${SLOTS[it.sl].toLowerCase()} · ур. ${it.lv} ${delta}</small><small class="hr-st">${statLines(it).join(' · ')}</small>${it.leg?`<small class="hr-leg">★ ${esc(LEG[it.leg].d)}</small>`:''}</div><div class="hr-bt">${btns}</div></div>`}
function heroHTML(){S.seen=1;const pts=free();
 let h=`<div class="hr-seg">${[['gear','Снаряжение'],['tal',`Таланты${pts>0?` <i class="hr-pip">${pts}</i>`:''}`],['sk','Навыки'],['stats','Статы']].map(([k,l])=>`<button data-a="cat" data-k="${k}" class="${cat===k?'on':''}">${l}</button>`).join('')}</div>`;
 if(cat==='gear'){const P=G.P;
  h+=`<div class="hr-doll"><canvas id="hr-doll" width="150" height="180"></canvas><div><b>Ари · ур. ${P.level}</b><small>Урон ${G.pDmg()} · здоровье ${G.maxHp()}</small><small>Броня ${Math.round(G.armorRed()*100)}% · сила снаряжения ${Object.values(S.eq).reduce((a,it)=>a+(it?power(it):0),0)|0}</small></div></div>`;
  if(G.portrait)requestAnimationFrame(()=>{const c=document.getElementById('hr-doll');if(c)G.portrait(c)});
  for(const sl in SLOTS){const it=S.eq[sl];h+=it?itemRow(it,'eq'):`<div class="hr-it hr-empty">${icon(sl,0)}<div class="hr-tx"><b>${SLOTS[sl]}</b><small>Пусто. Вещи падают с врагов, чемпионов и боссов</small></div></div>`}
  h+=`<div class="hr-h">Сумка снаряжения · ${S.bag.length}/${BAG}<span>Эссенция: <b>${G.count('essence')}</b></span></div>`;
  if(!S.bag.length)h+=`<div class="hr-note">Пусто. Чем реже вещь, тем ярче столб света над ней: зелёные, синие, фиолетовые и оранжевые легендарные. ▲ — вещь сильнее надетой.</div>`;
  const bag=S.bag.slice().sort((a,b)=>b.r-a.r||b.lv-a.lv);for(const it of bag)h+=itemRow(it,'bag');
  if(S.bag.some(i=>i.r<=1))h+=`<button class="hr-all" data-a="salvageAll">Разобрать все обычные и добротные</button>`}
 else if(cat==='tal'){
  h+=`<div class="hr-pts">Свободных очков: <b>${pts}</b> из ${total()}${spent()?`<button data-a="respec" class="hr-sec" ${P().gold>=respecCost()?'':'disabled'}>Сбросить · ${respecCost()} з</button>`:''}</div>`;
  h+=`<div class="hr-seg hr-br">${BR.map((n,i)=>`<button data-a="br" data-k="${i}" class="${brTab===i?'on':''}" style="--bc:${BRC[i]}">${n} <small>${inBranch(i)}</small></button>`).join('')}</div>`;
  for(let ti=0;ti<TIER.length;ti++){const ts=TAL.filter(t=>t.b===brTab&&t.t===ti);if(!ts.length)continue;const lock=inBranch(brTab)<TIER[ti];
   h+=`<div class="hr-tier${lock?' lock':''}">${lock?`Откроется после ${TIER[ti]} очков в ветке`:`Ступень ${ti+1}`}</div>`;
   for(const t of ts){const r=tr(t.id);h+=`<div class="hr-tal${r?' on':''}${lock?' lock':''}" style="--bc:${BRC[t.b]}"><div><b>${t.n} <span>${r}/${t.max}</span></b><small>${r?t.d(r):t.d(1)}${r&&r<t.max?` → ${t.d(r+1)}`:''}</small></div><button data-a="learn" data-k="${t.id}" ${canLearn(t)?'':'disabled'}>+</button></div>`}}}
 else if(cat==='sk'){const p=P(),R=G.RUNES||{},SKN={s1:'Вихрь',s2:'Искра',s3:'Небесный удар'},SKL={s1:2,s2:4,s3:7};
  h+=`<div class="hr-note">Руна меняет, как работает навык. Новые руны открываются с уровнем, менять можно в любой момент.</div>`;
  for(const k of['s1','s2','s3']){const cur=G.runeOf?G.runeOf(k):0,lockS=p.level<SKL[k];h+=`<div class="hr-h">${SKN[k]}${lockS?` · откроется на ${SKL[k]} ур.`:''}</div>`;
   (R[k]||[]).forEach((r,i)=>{const lock=r.lvl&&p.level<r.lvl,on=cur===i;h+=`<div class="hr-tal hr-rune${on?' on':''}${lock?' lock':''}" style="--bc:${['#cfd8e0','#ff9a4a','#8fd8ff'][i]}"><div><b>${r.n}${on?' <span>выбрана</span>':''}</b><small>${esc(r.d)}${lock?` · с ${r.lvl} ур.`:''}</small></div><button data-a="rune" data-k="${k}:${i}" ${on||lock?'disabled':''}>${on?'✓':'Взять'}</button></div>`})}}
 else{const s=st(),p=P(),row=(a,b)=>`<div class="hr-sr"><span>${a}</span><b>${b}</b></div>`;
  h+=`<div class="hr-stats">${row('Уровень',p.level)}${row('Урон',G.pDmg())}${row('Шанс крита',pct1(G.clamp(.1+s.crit,0,1)))}${row('Сила крита','×'+(1.8+s.critMul).toFixed(2))}${row('Здоровье',G.maxHp())}${row('Поглощение',pct1(G.armorRed()))}${row('Скорость','+'+pct(s.speed))}${row('Перезарядка','−'+pct(s.cd))}${row('Вампиризм',pct1(s.leech))}${row('Шипы',pct(s.thorns))}${row('Выносливость','+'+pct(s.stRegen))}${row('Золото','+'+pct(s.gold))}${row('Опыт','+'+pct(s.xp))}${row('Снижение урона',pct(s.taken))}</div>`;
  const legs=Object.keys(s.legs);if(legs.length)h+=`<div class="hr-h">Легендарные свойства</div>`+legs.map(k=>`<div class="hr-note hr-leg">★ ${LEG[k].n}: ${esc(LEG[k].d)}</div>`).join('');
  h+=`<div class="hr-note">Здесь видны все бонусы: закалка в кузнице, обереги, эликсиры, таланты и снаряжение.</div>`}
 return h}
const respecCost=()=>20+P().level*15;
function heroClick(b){const a=b.dataset.a,k=b.dataset.k,p=P();
 if(a==='cat'){cat=k;return}
 if(a==='rune'){const[sk,i]=k.split(':');if(G.setRune&&G.setRune(sk,+i)){G.sfx('magic');G.toast(`${G.RUNES[sk][+i].n} · руна выбрана`)}else G.sfx('deny');return}if(a==='br'){brTab=+k;return}
 if(a==='learn'){const t=TBY[k];if(!t||!canLearn(t)){G.sfx('deny');return}const before=G.maxHp();S.t[k]=tr(k)+1;calc();if(G.maxHp()>before)p.hp+=G.maxHp()-before;G.sfx('lvl')}
 else if(a==='respec'){const c=respecCost();if(p.gold<c){G.sfx('deny');return}p.gold-=c;S.t={};calc();p.hp=Math.min(p.hp,G.maxHp());G.toast('Таланты сброшены');G.sfx('quest')}
 else if(a==='equip'){const i=S.bag.findIndex(x=>x.id===+k);if(i<0)return;const it=S.bag[i],before=G.maxHp(),old=S.eq[it.sl];S.bag.splice(i,1);S.eq[it.sl]=it;if(old)S.bag.push(old);calc();const d=G.maxHp()-before;if(d>0)p.hp+=d;p.hp=Math.min(p.hp,G.maxHp());G.sfx('cloth')}
 else if(a==='unequip'){const it=S.eq[k];if(!it)return;if(S.bag.length>=BAG){G.toast('Сумка полна');G.sfx('deny');return}S.eq[k]=null;S.bag.push(it);calc();p.hp=Math.min(p.hp,G.maxHp());G.sfx('cloth')}
 else if(a==='salvage'||a==='sell'){const i=S.bag.findIndex(x=>x.id===+k);if(i<0)return;const it=S.bag[i];S.bag.splice(i,1);if(a==='sell'){p.gold+=sellValue(it);G.sfx('coin')}else{G.give('essence',essValue(it),true);G.sfx('metal')}}
 else if(a==='salvageAll'){let n=0;S.bag=S.bag.filter(it=>{if(it.r<=1){n+=essValue(it);return false}return true});if(n){G.give('essence',n,true);G.toast(`+${n} эссенции`);G.sfx('metal')}}
 else if(a==='up'){const it=S.eq[k];if(!it||it.up>=MAXUP)return;const c=upCost(it);if(G.count('essence')<c.ess||p.gold<c.gold){G.sfx('deny');return}G.take('essence',c.ess);p.gold-=c.gold;const before=G.maxHp();it.up++;calc();const d=G.maxHp()-before;if(d>0)p.hp+=d;G.toast(`${it.name} +${it.up}`);G.sfx('quest')}
 G.save()}

function css(){const s=document.createElement('style');s.textContent=`
.hr-doll{display:flex;align-items:center;gap:12px;padding:4px 0 8px;border-bottom:1px solid var(--line);margin-bottom:4px}.hr-doll canvas{width:75px;height:90px;flex:none;background:radial-gradient(ellipse at 50% 70%,rgba(255,255,255,.08),transparent 70%);border-radius:12px}.hr-doll b{display:block;font-size:15px}.hr-doll small{display:block;color:var(--mute);font-size:12.5px;margin-top:3px}
.hr-seg{display:flex;gap:6px;margin:12px 0 4px;flex-wrap:wrap}.hr-seg button{flex:1;padding:9px 8px;border-radius:10px;background:rgba(255,255,255,.06);color:var(--mute);font-size:13.5px;min-height:40px}.hr-seg button.on{background:rgba(255,255,255,.14);color:var(--ink)}
.hr-br button.on{box-shadow:inset 0 -2px 0 var(--bc)}.hr-br small{opacity:.7;margin-left:3px}
.hr-pip{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:var(--gold);color:#1d1508;font-style:normal;font-weight:700;font-size:12px;line-height:18px}
.hr-it{display:grid;grid-template-columns:46px minmax(0,1fr);gap:4px 10px;padding:11px 0;border-top:1px solid var(--line);align-items:start}
.hr-ico{width:44px;height:44px;border-radius:10px;border:1.5px solid;background:rgba(0,0,0,.25)}
.hr-tx b{font-size:14.5px;display:block}.hr-tx small{display:block;color:var(--mute);font-size:12px;line-height:1.35}.hr-st{color:#d8d2c2 !important}.hr-leg{color:#ffb060 !important}
.hr-bt{grid-column:1/3;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.hr-bt button,.hr-tal button,.hr-pts button,.hr-all{padding:8px 12px;border-radius:10px;background:var(--gold);color:#1d1508;font-weight:700;font-size:13px;min-height:40px;line-height:1.1}
.hr-bt button small{display:block;font-weight:500;font-size:10.5px;opacity:.8}
.hr-bt button:disabled,.hr-tal button:disabled,.hr-pts button:disabled{background:rgba(255,255,255,.08);color:var(--mute)}
.hr-sec{background:rgba(255,255,255,.1) !important;color:var(--ink) !important}
.hr-d{font-weight:700;margin-left:4px}.hr-d.up{color:#7fe07a}.hr-d.dn{color:#ef7b7b}
.hr-h{display:flex;justify-content:space-between;margin:16px 0 2px;font-size:13px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em}.hr-h span{text-transform:none;letter-spacing:0}
.hr-note{color:var(--mute);font-size:12.5px;padding:10px 0;line-height:1.4}.hr-empty{opacity:.6}
.hr-all{width:100%;margin-top:10px;background:rgba(255,255,255,.1) !important;color:var(--ink) !important}
.hr-pts{display:flex;justify-content:space-between;align-items:center;margin:10px 0 2px;font-size:14px}
.hr-tier{margin:14px 0 2px;font-size:12px;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}.hr-tier.lock{color:#8a7a6a}
.hr-tal{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:10px;align-items:center;padding:10px 0 10px 12px;border-left:3px solid rgba(255,255,255,.1);margin:6px 0}
.hr-rune{grid-template-columns:minmax(0,1fr) 76px}.hr-rune.on{border-left-color:var(--bc);background:linear-gradient(90deg,rgba(255,255,255,.05),transparent)}.hr-rune b span{color:var(--gold);font-size:12px;font-weight:600;margin-left:4px}.hr-tal.hr-rune button{font-size:13px;width:76px;height:40px;padding:6px 4px}
.hr-tal.on{border-left-color:var(--bc)}.hr-tal.lock{opacity:.5}.hr-tal b{font-size:14.5px}.hr-tal b span{color:var(--bc);font-size:12.5px;margin-left:4px}.hr-tal small{display:block;color:var(--mute);font-size:12.5px;line-height:1.35}
.hr-tal button{font-size:20px;padding:0;width:44px;height:44px}
.hr-stats{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin-top:12px}.hr-sr{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line);font-size:13.5px}.hr-sr span{color:var(--mute)}`;
 document.head.appendChild(s)}

// test hooks for the smoke test
M.dbg={makeItem,give(it){S.bag.push(it)},get S(){return S},calc,get loot(){return loot},champion:makeChampion,learn(id,n=1){S.t[id]=Math.min(TBY[id].max,tr(id)+n);calc()},get stats(){return st()},power};
G.register(M);
})();
