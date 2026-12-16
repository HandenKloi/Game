/* Aethernfall mod: economy — travelling trader, trade goods, materials, crafting, trinkets, buffs. */
(()=>{'use strict';
const G=globalThis.AE;if(!G)return;
const TAU=Math.PI*2,R=Math.round;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P=()=>G.P;

/* ---------- item art (shared by pickups and UI icons) ---------- */
function bottle(g,c){g.fillStyle='#8a6a4a';g.fillRect(-1.8,-9,3.6,2.2);g.fillStyle='#cfc6b0';g.fillRect(-1.5,-7,3,3);g.fillStyle=G.shade(c,-.35);g.beginPath();g.arc(0,1,5.6,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(-.4,.4,4.6,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.fillRect(-3,-2,1.6,3)}
function trinketArt(g,slot,t){const gem=['#c9b89a','#9fd8ff','#ff9a5a'][t-1]||'#ccc';
 if(slot==='ring'){g.strokeStyle='#8a6a2a';g.lineWidth=3.2;g.beginPath();g.arc(0,2,5,0,TAU);g.stroke();g.strokeStyle='#e0bd6a';g.lineWidth=1.8;g.beginPath();g.arc(0,2,5,0,TAU);g.stroke();g.fillStyle=G.shade(gem,-.3);g.beginPath();g.moveTo(0,-7);g.lineTo(3.4,-3.5);g.lineTo(0,0);g.lineTo(-3.4,-3.5);g.closePath();g.fill();g.fillStyle=gem;g.beginPath();g.moveTo(0,-7);g.lineTo(3.4,-3.5);g.lineTo(0,-3.5);g.lineTo(-3.4,-3.5);g.closePath();g.fill()}
 else if(slot==='amulet'){g.strokeStyle='#6a5a48';g.lineWidth=1.2;g.beginPath();g.moveTo(-6,-8);g.lineTo(0,0);g.lineTo(6,-8);g.stroke();g.fillStyle='#b08a3a';g.beginPath();g.arc(0,3,5,0,TAU);g.fill();g.fillStyle=gem;g.beginPath();g.arc(0,3,3.4,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(-1.6,1,1.4,1.4)}
 else{g.fillStyle='#4a3a2c';g.beginPath();g.arc(0,0,6.4,0,TAU);g.fill();g.strokeStyle=gem;g.lineWidth=1.4;g.beginPath();g.arc(0,0,4.6,0,TAU);g.moveTo(0,-4);g.lineTo(0,4);g.moveTo(-2.6,-1.6);g.lineTo(0,1);g.lineTo(2.6,-1.6);g.stroke();g.fillStyle='#e8e2d2';g.beginPath();g.ellipse(5,6,1.6,4,-.5,0,TAU);g.fill()}}
const ART={
 herb(g){g.fillStyle='#5aa048';g.beginPath();g.ellipse(-2,0,6,3,-.6,0,TAU);g.ellipse(3,-1,6,3,.6,0,TAU);g.fill();g.fillStyle='#f4f0ff';g.beginPath();g.arc(0,-3,2,0,TAU);g.fill()},
 wood(g){g.fillStyle='#7a5434';g.fillRect(-7,-3,14,6);g.fillStyle='#d1a46c';g.beginPath();g.ellipse(7,0,2,3,0,0,TAU);g.fill()},
 ore(g){g.fillStyle='#5aa8d8';g.beginPath();g.moveTo(-5,3);g.lineTo(0,-8);g.lineTo(5,3);g.closePath();g.fill();g.fillStyle='#e0f6ff';g.beginPath();g.moveTo(-5,3);g.lineTo(0,-8);g.lineTo(0,3);g.fill()},
 gold(g){g.fillStyle='#b8862a';g.beginPath();g.ellipse(0,1,5.5,5,0,0,TAU);g.fill();g.fillStyle='#f2cc63';g.beginPath();g.ellipse(0,0,5.5,5,0,0,TAU);g.fill();g.fillStyle='#fff3c0';g.fillRect(-2,-2.5,2,2)},
 pot(g){bottle(g,'#e0607a')},
 pelt(g){g.fillStyle='#4e3422';for(const[x,y]of[[-6,-4],[6,-4],[-6,4],[6,4]]){g.beginPath();g.ellipse(x,y,2.4,1.8,0,0,TAU);g.fill()}g.beginPath();g.ellipse(0,0,7,5,0,0,TAU);g.fill();g.fillStyle='#a07a58';g.beginPath();g.ellipse(0,-.4,5.2,3.5,0,0,TAU);g.fill();g.fillStyle='rgba(255,240,220,.25)';g.fillRect(-3,-2.2,3.5,1.1)},
 cloth(g){g.fillStyle='#7d705a';g.fillRect(-7,-4,14,9);g.fillStyle='#c8b894';g.fillRect(-7,-5,14,4.5);g.fillStyle='#8a3a3a';g.fillRect(-7,-.5,14,1.6);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(3,-5,4,10)},
 feather(g){g.save();g.rotate(-.8);g.fillStyle='#bdb6a6';g.beginPath();g.ellipse(1,0,7.5,2.8,0,0,TAU);g.fill();g.fillStyle='#ece6d6';g.beginPath();g.ellipse(1,-.7,7,1.8,0,0,TAU);g.fill();g.strokeStyle='#7a6a56';g.lineWidth=1;g.beginPath();g.moveTo(-8,0);g.lineTo(8,0);g.stroke();g.restore()},
 core(g){g.fillStyle='#34505a';g.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+Math.PI/6;g.lineTo(Math.cos(a)*6.5,Math.sin(a)*6.5)}g.closePath();g.fill();g.fillStyle='#8fe8ff';g.beginPath();g.moveTo(0,-4.2);g.lineTo(3.2,0);g.lineTo(0,4.2);g.lineTo(-3.2,0);g.closePath();g.fill();g.fillStyle='#fff';g.fillRect(-.9,-.9,1.8,1.8)},
 shard(g){g.fillStyle='#8a2e1a';g.beginPath();g.moveTo(-6,5);g.lineTo(-2,-8);g.lineTo(2,5);g.closePath();g.fill();g.fillStyle='#ff8a4a';g.beginPath();g.moveTo(-1,5);g.lineTo(4,-5);g.lineTo(6,5);g.closePath();g.fill();g.fillStyle='#ffd27a';g.beginPath();g.moveTo(-2,-8);g.lineTo(-1,4);g.lineTo(-4,4);g.closePath();g.fill()},
 horn(g){g.fillStyle='#d8c8a8';g.beginPath();g.moveTo(-7,6);g.quadraticCurveTo(-8,-6,7,-7);g.quadraticCurveTo(-2,-3,-1,6);g.closePath();g.fill();g.fillStyle='#8a6a4a';g.fillRect(-7.5,3,7,3);g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(-6,2);g.quadraticCurveTo(-6,-4,2,-6);g.lineTo(2,-5);g.quadraticCurveTo(-4,-3,-5,2);g.fill()},
 spice(g){g.fillStyle='#7a3a20';g.beginPath();g.ellipse(0,2,6.5,5.5,0,0,TAU);g.fill();g.fillStyle='#9a4a2a';g.beginPath();g.ellipse(-1,1.5,5,4.4,0,0,TAU);g.fill();g.fillStyle='#d8b070';g.fillRect(-3,-4.5,6,1.8);g.fillStyle='#d0502a';g.beginPath();g.ellipse(0,-5.5,3.6,1.8,0,0,TAU);g.fill()},
 silk(g){g.fillStyle='#4e2e66';g.fillRect(-7,-4,12,8);g.fillStyle='#7a4a9a';g.fillRect(-7,-4,12,5);g.fillStyle='#b07ad0';g.beginPath();g.ellipse(5,0,2.4,4,0,0,TAU);g.fill();g.fillStyle='#e0c0f0';g.beginPath();g.arc(5,0,1,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.3)';g.fillRect(-7,-3,12,1)},
 salt(g){g.fillStyle='#bcb6aa';g.beginPath();g.moveTo(-6,-1);g.lineTo(0,2);g.lineTo(0,8);g.lineTo(-6,5);g.closePath();g.fill();g.fillStyle='#d8d4c8';g.beginPath();g.moveTo(6,-1);g.lineTo(0,2);g.lineTo(0,8);g.lineTo(6,5);g.closePath();g.fill();g.fillStyle='#f6f4ee';g.beginPath();g.moveTo(-6,-1);g.lineTo(0,-4);g.lineTo(6,-1);g.lineTo(0,2);g.closePath();g.fill()},
 elixir_str(g){bottle(g,'#e0503a')},
 elixir_def(g){bottle(g,'#4a8ae0')},
 elixir_spd(g){bottle(g,'#5ad08a')},
 meal(g){g.fillStyle='#e8a050';g.beginPath();g.ellipse(0,-1,6.5,2.4,0,0,TAU);g.fill();g.fillStyle='#8fcf6a';g.beginPath();g.arc(-2,-1.6,1.2,0,TAU);g.fill();g.fillStyle='#c8502a';g.beginPath();g.arc(2,-1,1.1,0,TAU);g.fill();g.fillStyle='#7a5434';g.beginPath();g.moveTo(-7,-1);g.quadraticCurveTo(-6,6,0,6);g.quadraticCurveTo(6,6,7,-1);g.quadraticCurveTo(0,1.6,-7,-1);g.fill();g.fillStyle='rgba(255,255,255,.18)';g.fillRect(-5,1,3,1)},
 bait(g){g.fillStyle='#6a6f76';g.beginPath();g.ellipse(0,2,6,3.6,0,0,TAU);g.fill();g.fillRect(-6,-1,12,3);g.fillStyle='#b8bcc2';g.beginPath();g.ellipse(0,-1,6,2.6,0,0,TAU);g.fill();g.strokeStyle='#e08a9a';g.lineWidth=1.8;g.lineCap='round';g.beginPath();g.moveTo(-3,-1);g.quadraticCurveTo(-1,-6,1,-2);g.quadraticCurveTo(3,1,4,-4);g.stroke()}
};

/* ---------- items ---------- */
const DEFS={
 pelt:{name:'Шкура',color:'#a07a58',price:6,desc:'Плотный мех волка'},
 cloth:{name:'Ткань',color:'#c8b894',price:5,desc:'Отрез с плаща налётчика'},
 feather:{name:'Перо',color:'#ece6d6',price:5,desc:'Маховое перо со стрел лучников'},
 core:{name:'Ядро голема',color:'#8fe8ff',price:12,desc:'Тёплый рунный камень'},
 shard:{name:'Осколок пепла',color:'#ff8a4a',price:10,desc:'Застывшее пламя беса'},
 horn:{name:'Рог',color:'#d8c8a8',price:10,desc:'Рог громилы'},
 spice:{name:'Пряности',color:'#d0502a',price:20,desc:'Товар для торговли'},
 silk:{name:'Шёлк',color:'#b07ad0',price:30,desc:'Товар для торговли'},
 salt:{name:'Соль',color:'#f0ede4',price:12,desc:'Товар для торговли'},
 elixir_str:{name:'Эликсир силы',color:'#e0503a',price:14,desc:'+25% урона на 90 с'},
 elixir_def:{name:'Эликсир стойкости',color:'#4a8ae0',price:14,desc:'+15% защиты на 90 с'},
 elixir_spd:{name:'Эликсир ветра',color:'#5ad08a',price:12,desc:'+20% скорости на 60 с'},
 meal:{name:'Сытный обед',color:'#e8a050',price:10,desc:'Восстанавливает здоровье 45 с'},
 bait:{name:'Наживка',color:'#e08a9a',price:1,desc:'Для рыбалки'}
};
const BASE={herb:{name:'Трава',color:'#8fcf6a',price:3},wood:{name:'Древесина',color:'#b07a4a',price:3},ore:{name:'Руда',color:'#9fd8ff',price:5}};
const nameOf=k=>G.itemName(k);
const colorOf=k=>k==='gold'?'#e8c27a':k==='pot'?'#e0607a':BASE[k]?BASE[k].color:(G.ITEM[k]&&G.ITEM[k].color)||'#cccccc';

/* trade goods: each zone has a price multiplier; buy low, sell high elsewhere */
const GOODS={
 salt:{stock:10,m:{mistwood:1,stonevale:.62,ashfield:1.45,frostpass:1.2,heart:1.7},rumor:'В Пепельных полях соль на вес золота — ею там лечат ожоги.'},
 spice:{stock:8,m:{mistwood:1.45,stonevale:1,ashfield:.62,frostpass:1.6,heart:1.3},rumor:'В сыром Туманном лесу за пряности платят втридорога.'},
 silk:{stock:6,m:{mistwood:.62,stonevale:1.45,ashfield:1,frostpass:.8,heart:.7},rumor:'Отшельники Каменной долины скупают шёлк за любые деньги.'}
};
const ZSHORT={mistwood:'Лес',stonevale:'Долина',ashfield:'Поля',frostpass:'Перевал',heart:'Кратер'};
const SHOP=[{k:'pot',p:28},{k:'bait',p:4,m:5},{k:'elixir_str',p:60},{k:'elixir_def',p:55},{k:'elixir_spd',p:45},{k:'meal',p:32},{k:'herb',p:7,m:5},{k:'wood',p:7,m:5},{k:'ore',p:11,m:5}];
const DEAL=.35;

/* buffs */
const BUFF={
 str:{item:'elixir_str',name:'Сила',dur:90,color:'#e0503a',txt:'+25% урона',end:'Эликсир силы выдохся'},
 def:{item:'elixir_def',name:'Стойкость',dur:90,color:'#4a8ae0',txt:'+15% защиты',end:'Эликсир стойкости выдохся'},
 spd:{item:'elixir_spd',name:'Ветер',dur:60,color:'#5ad08a',txt:'+20% скорости',end:'Эликсир ветра выдохся'},
 meal:{item:'meal',name:'Сытость',dur:45,color:'#e8a050',txt:'Восстановление',end:'Сытость прошла'}
};
const BY_ITEM={};for(const b in BUFF)BY_ITEM[BUFF[b].item]=b;

/* recipes */
const ELIX=[{out:'elixir_str',need:{herb:2,pelt:2}},{out:'elixir_def',need:{herb:2,core:1}},{out:'elixir_spd',need:{herb:2,feather:2}}];
const SLOTS={ring:'Кольцо',amulet:'Амулет',talisman:'Талисман'};
const TRINK=[
 {id:'ring1',slot:'ring',t:1,name:'Костяное кольцо',fx:{crit:.04},need:{pelt:2,ore:2,gold:40}},
 {id:'ring2',slot:'ring',t:2,name:'Серебряное кольцо',fx:{crit:.07},need:{feather:2,core:1,ore:4,gold:110}},
 {id:'ring3',slot:'ring',t:3,name:'Рунное кольцо',fx:{crit:.11},need:{shard:3,core:2,horn:1,gold:240}},
 {id:'amu1',slot:'amulet',t:1,name:'Клык на шнурке',fx:{hp:15,xp:.05},need:{pelt:3,cloth:1,gold:50}},
 {id:'amu2',slot:'amulet',t:2,name:'Амулет стража',fx:{hp:35,xp:.1},need:{core:2,cloth:2,gold:130}},
 {id:'amu3',slot:'amulet',t:3,name:'Сердце пепла',fx:{hp:60,xp:.15},need:{shard:2,horn:2,core:1,gold:260}},
 {id:'tal1',slot:'talisman',t:1,name:'Тканевый оберег',fx:{gold:.1,spd:.03},need:{cloth:2,wood:3,gold:45}},
 {id:'tal2',slot:'talisman',t:2,name:'Перьевой талисман',fx:{gold:.2,spd:.06},need:{feather:3,silk:1,gold:120}},
 {id:'tal3',slot:'talisman',t:3,name:'Талисман ветра',fx:{gold:.3,spd:.09},need:{horn:2,shard:2,silk:2,gold:250}}
];
const TBY={};for(const t of TRINK)TBY[t.id]=t;
const fxText=fx=>[fx.crit&&`крит +${R(fx.crit*100)}%`,fx.hp&&`здоровье +${fx.hp}`,fx.xp&&`опыт +${R(fx.xp*100)}%`,fx.gold&&`золото +${R(fx.gold*100)}%`,fx.spd&&`скорость +${R(fx.spd*100)}%`].filter(Boolean).join(', ');

/* ---------- state ---------- */
const S={buffs:{},own:{},eq:{ring:null,amulet:null,talisman:null},v:{z:null,n:0,seed:1,stock:{},sold:{}},known:{}};
let firstZone=true,shopTab='buy',craftCat=null;
const st={x:0,y:0,s:1},tr={x:0,y:0,face:1,moving:false,phase:0,flash:0,anim:'idle',at:0,next:3,greet:false};
let lit=.5,hudX=24,hudY=62,hudT=0;
const fxSum=k=>{let v=0;for(const s in S.eq){const t=TBY[S.eq[s]];if(t&&t.fx[k])v+=t.fx[k]}return v};

/* ---------- helpers ---------- */
const cnt=k=>G.count(k);
const cyc=()=>1+.2*G.cycle;
function visitRng(salt){return G.rng((S.v.seed*31+salt*7919+S.v.n*131)>>>0)}
function goodPrices(k){const g=GOODS[k],m=g.m[G.zoneId]||1,f=.9+visitRng(k.length*13+k.charCodeAt(0))()*.2,base=DEFS[k].price*cyc();
 const buy=Math.max(1,R(base*m*f)),sell0=Math.max(1,R(buy*.8)),sold=S.v.sold[k]|0,sell=Math.max(1,R(sell0*Math.max(.7,1-.04*sold)));return{buy,sell,sell0,m}}
function dealIdx(){return Math.floor(visitRng(99)()*SHOP.length)}
function shopPrice(i){const it=SHOP[i];return i===dealIdx()?Math.max(1,R(it.p*(1-DEAL))):it.p}
function sellPrice(k){if(BASE[k])return BASE[k].price;const it=G.ITEM[k];return it&&it.price>0?Math.round(it.price):0}
function newVisit(z){const stock={};for(const k in GOODS){const g=GOODS[k],m=g.m[z]||1;stock[k]=m<.85?g.stock:m>1.15?Math.ceil(g.stock*.3):Math.ceil(g.stock*.6)}
 S.v={z,n:(S.v.n|0)+1,seed:(Math.random()*1e9)>>>0,stock,sold:{}};tr.greet=false}
function recordPrices(){const z=G.zoneId,o=S.known[z]||(S.known[z]={});for(const k in GOODS){const p=goodPrices(k);o[k]=[p.buy,p.sell0]}}
function fishKinds(){const out=[];for(const k in G.ITEM)if(k.startsWith('fish_'))out.push(k);for(const k in P().inv)if(k.startsWith('fish_')&&!out.includes(k))out.push(k);return out}
function fishCount(){let n=0;for(const k of fishKinds())n+=cnt(k);return n}
function takeFish(){const ks=fishKinds().filter(k=>cnt(k)>0).sort((a,b)=>sellPrice(a)-sellPrice(b));return ks.length?G.take(ks[0],1):false}
function fmtT(s){s=Math.max(0,Math.ceil(s));return s>=60?`${s/60|0}:${String(s%60).padStart(2,'0')}`:`${s} с`}
function hasNeed(need){for(const k in need)if(!G.has(k,need[k]))return false;return true}
function payNeed(need){if(!hasNeed(need))return false;for(const k in need)G.take(k,need[k]);return true}

/* ---------- icons for UI ---------- */
const icons=new Map();
function iconURL(key,draw){let u=icons.get(key);if(u!==undefined)return u;u='';try{const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d');g.setTransform(3,0,0,3,24,25);draw(g);u=c.toDataURL()}catch{u=''}icons.set(key,u);return u}
function itemIcon(k){const a=ART[k];let draw=a;if(!draw){const it=G.ITEM[k];if(it&&it.drawPick)draw=g=>it.drawPick(g,{kind:k,x:0,y:0,z:0,t:0,ph:0,n:1});}
 const u=draw?iconURL(k,draw):'';return u?`<img class="ec-ico" src="${u}" alt="">`:`<i class="ec-ico ec-dot" style="background:${esc(colorOf(k))}"></i>`}
function trinketIcon(t){const u=iconURL('tr:'+t.id,g=>trinketArt(g,t.slot,t.t));return`<img class="ec-ico" src="${u}" alt="">`}
let portrait='';
function portraitURL(){if(portrait)return portrait;try{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');
 g.fillStyle='#1c2624';g.beginPath();g.arc(48,48,48,0,TAU);g.fill();g.save();g.beginPath();g.arc(48,48,47,0,TAU);g.clip();
 g.fillStyle='#ffd27a';g.globalAlpha=.18;g.beginPath();g.arc(74,26,30,0,TAU);g.fill();g.globalAlpha=1;
 g.fillStyle='#5a2a3a';g.beginPath();g.ellipse(48,104,40,30,0,0,TAU);g.fill();g.fillStyle='#7a3b4f';g.beginPath();g.ellipse(48,100,30,22,0,0,TAU);g.fill();
 g.fillStyle='#dcb48e';g.beginPath();g.arc(50,50,19,0,TAU);g.fill();
 g.fillStyle='#a8553a';g.beginPath();g.arc(48,47,23,Math.PI*.95,Math.PI*2.02);g.quadraticCurveTo(66,40,58,34);g.quadraticCurveTo(44,34,30,52);g.lineTo(24,74);g.closePath();g.fill();
 g.fillStyle='#d6a94a';g.beginPath();g.arc(34,62,2.6,0,TAU);g.fill();
 g.fillStyle='#16110f';g.fillRect(56,50,3.5,3.5);g.fillRect(45,50,3,3);g.strokeStyle='#9a5a4a';g.lineWidth=1.6;g.beginPath();g.moveTo(49,62);g.quadraticCurveTo(53,64,57,61);g.stroke();g.restore();
 portrait=c.toDataURL()}catch{portrait=''}return portrait}

/* ---------- world art ---------- */
function crate(g,x,y,w,h){g.fillStyle='#6e4c30';g.fillRect(x-w/2,y-h,w,h);g.fillStyle='#93694a';g.beginPath();g.moveTo(x-w/2,y-h);g.lineTo(x-w/2+4,y-h-5);g.lineTo(x+w/2+4,y-h-5);g.lineTo(x+w/2,y-h);g.closePath();g.fill();g.fillStyle='#4e3420';g.beginPath();g.moveTo(x+w/2,y-h);g.lineTo(x+w/2+4,y-h-5);g.lineTo(x+w/2+4,y-5);g.lineTo(x+w/2,y);g.closePath();g.fill();
 g.strokeStyle='rgba(40,24,12,.7)';g.lineWidth=1.4;g.strokeRect(x-w/2+1.5,y-h+1.5,w-3,h-3);g.beginPath();g.moveTo(x-w/2+2,y-h+2);g.lineTo(x+w/2-2,y-2);g.stroke()}
function wheel(g,x,y,r){g.strokeStyle='#2e2016';g.lineWidth=4;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.strokeStyle='#5a3d26';g.lineWidth=2;g.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI/4+.3;g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x-Math.cos(a)*r,y-Math.sin(a)*r)}g.stroke();g.fillStyle='#c8a050';g.beginPath();g.arc(x,y,2.8,0,TAU);g.fill()}
function drawStall(g,s){
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,2,92,20,0,0,TAU);g.fill();
 // back poles + back awning edge
 g.fillStyle='#3e2a1a';g.fillRect(-55,-126,4,80);g.fillRect(51,-126,4,80);
 // side goods (crates, sack) on the far side
 crate(g,-s*84,4,26,21);crate(g,-s*80,-17,19,15);
 g.fillStyle='#8a7a5a';g.beginPath();g.ellipse(-s*62,0,9,10,0,0,TAU);g.fill();g.fillStyle='#a8966e';g.beginPath();g.ellipse(-s*63,-2,7,7,0,0,TAU);g.fill();g.fillStyle='#6a5a40';g.fillRect(-s*62-3,-12,6,3);
 // barrel on the near side
 const bx=s*92;g.fillStyle='#5e4028';g.beginPath();g.ellipse(bx,-2,11,6,0,0,TAU);g.fill();g.fillRect(bx-11,-26,22,24);g.fillStyle='#7a5636';g.beginPath();g.ellipse(bx,-26,11,5,0,0,TAU);g.fill();g.fillStyle='#3a2818';g.fillRect(bx-11,-21,22,2.2);g.fillRect(bx-11,-9,22,2.2);g.fillStyle='rgba(255,230,190,.12)';g.fillRect(bx-9,-24,4,20);
 // cart body
 g.fillStyle='#6b4a30';g.fillRect(-60,-48,120,28);
 g.fillStyle='rgba(0,0,0,.2)';g.fillRect(-60,-38.5,120,1.3);g.fillRect(-60,-29,120,1.3);g.fillRect(-60,-22,120,2);
 g.fillStyle='rgba(255,230,190,.12)';g.fillRect(-60,-48,120,2.5);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(30,-48,30,28);
 g.fillStyle='#8a6440';g.beginPath();g.moveTo(-62,-48);g.lineTo(-56,-57);g.lineTo(56,-57);g.lineTo(62,-48);g.closePath();g.fill();
 // goods on the counter
 g.fillStyle='#4e2e66';g.fillRect(-50,-64,20,9);g.fillStyle='#7a4a9a';g.fillRect(-50,-64,20,5);g.fillStyle='#b07ad0';g.beginPath();g.ellipse(-30,-59.5,2.8,4.5,0,0,TAU);g.fill();
 g.fillStyle='#2e5a6e';g.fillRect(-48,-71,16,7);g.fillStyle='#5a9ab8';g.beginPath();g.ellipse(-32,-67.5,2.4,3.5,0,0,TAU);g.fill();
 g.fillStyle='#7a3a20';g.beginPath();g.ellipse(-16,-58,8,6,0,0,TAU);g.fill();g.fillStyle='#d0502a';g.beginPath();g.ellipse(-16,-63,6,2.6,0,0,TAU);g.fill();
 g.fillStyle='#8a6a2a';g.beginPath();g.ellipse(-3,-57,6,4.5,0,0,TAU);g.fill();g.fillStyle='#e0b040';g.beginPath();g.ellipse(-3,-61,4.6,2,0,0,TAU);g.fill();
 for(const[x,c]of[[10,'#e0503a'],[17,'#4a8ae0'],[24,'#5ad08a']]){g.fillStyle='#cfc6b0';g.fillRect(x-1.2,-69,2.4,4);g.fillStyle=c;g.beginPath();g.arc(x,-61,3.8,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x-2,-63,1.2,2)}
 g.fillStyle='#d8d4c8';g.beginPath();g.moveTo(32,-55);g.quadraticCurveTo(39,-68,46,-55);g.closePath();g.fill();g.fillStyle='#f6f4ee';g.beginPath();g.moveTo(34,-56);g.quadraticCurveTo(38,-66,41,-57);g.closePath();g.fill();
 // wheels
 wheel(g,-38,-16,15);wheel(g,38,-16,15);
 // front poles
 g.fillStyle='#5a3d26';g.fillRect(-64,-110,5,64);g.fillRect(59,-110,5,64);
 // awning (striped, clipped)
 g.save();g.beginPath();g.moveTo(-58,-130);g.lineTo(58,-130);g.lineTo(70,-106);g.lineTo(-70,-106);g.closePath();g.clip();
 for(let i=-8;i<8;i++){g.fillStyle=i&1?'#d8c49a':'#8a3a3a';g.beginPath();g.moveTo(i*9,-130);g.lineTo(i*9+9,-130);g.lineTo(i*10.8+10.8,-106);g.lineTo(i*10.8,-106);g.closePath();g.fill()}
 g.fillStyle='rgba(0,0,0,.18)';g.fillRect(-80,-130,160,6);g.restore();
 for(let i=0;i<10;i++){const x=-70+i*14+7;g.fillStyle=i&1?'#c2ae84':'#7a3030';g.beginPath();g.arc(x,-106,7,0,Math.PI);g.fill()}
 // hanging sign with a coin
 g.strokeStyle='#3a2818';g.lineWidth=1;g.beginPath();g.moveTo(-s*24,-104);g.lineTo(-s*24,-98);g.moveTo(-s*8,-104);g.lineTo(-s*8,-98);g.stroke();
 g.fillStyle='#5e4028';g.fillRect(-s*16-11,-98,22,11);g.fillStyle='#e0b040';g.beginPath();g.arc(-s*16,-92.5,3.4,0,TAU);g.fill();
 // lantern bracket + lantern (glass lit in emissive)
 g.strokeStyle='#2a2420';g.lineWidth=2;g.beginPath();g.moveTo(s*61,-104);g.lineTo(s*76,-104);g.moveTo(s*76,-104);g.lineTo(s*76,-99);g.stroke();
 g.fillStyle='#2a2420';g.beginPath();g.moveTo(s*76-5,-95);g.lineTo(s*76,-100);g.lineTo(s*76+5,-95);g.closePath();g.fill();g.fillRect(s*76-5,-95,10,13);
 g.fillStyle='#ffcf7a';g.fillRect(s*76-3.4,-93.5,6.8,10);g.fillStyle='#2a2420';g.fillRect(s*76-.6,-93.5,1.2,10);g.fillRect(s*76-5.5,-82.5,11,2.5)}
function drawRug(g){g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(0,2,58,15,0,0,TAU);g.fill();g.fillStyle='#5a2a34';g.beginPath();g.ellipse(0,0,54,13,0,0,TAU);g.fill();g.strokeStyle='#c8a060';g.lineWidth=1.4;g.beginPath();g.ellipse(0,0,47,10,0,0,TAU);g.stroke();g.fillStyle='#8a4a3a';g.beginPath();g.ellipse(0,0,26,5.5,0,0,TAU);g.fill();g.fillStyle='#c8a060';for(const x of[-34,0,34]){g.beginPath();g.moveTo(x,-3);g.lineTo(x+4,0);g.lineTo(x,3);g.lineTo(x-4,0);g.closePath();g.fill()}}
const LOOK={cloak:'#7a3b4f',cloak2:'#5a2a3a',tunic:'#b08a52',hood:'#a8553a',skin:'#dcb48e',belt:'#d6a94a',leg:'#3a2a2a'};

/* ---------- consumables ---------- */
function useItem(k){const b=BY_ITEM[k];if(!b||P().dead)return false;if(!G.take(k,1)){G.sfx('deny');return false}
 const B=BUFF[b],had=(S.buffs[b]||0)>0;S.buffs[b]=B.dur;const p=P();
 G.addText(p.x,p.y-70,B.txt,B.color,14);G.burst(p.x,p.y,B.color,16,110,true,3,30);G.sfx('potion');G.toast(had?`${B.name}: эффект обновлён`:`${B.name} · ${fmtT(B.dur)}`);G.save();return true}

/* ---------- shop panel ---------- */
function btn(a,k,n,label,price,ok,cls=''){return`<button class="ec-btn ${cls}" data-a="${a}" data-k="${esc(k)}" data-n="${n}" ${ok?'':'disabled'}><span>${label}</span>${price!=null?`<small><i class="ec-coin"></i>${price}</small>`:''}</button>`}
function row(icon,title,sub,btns,extra='',cls=''){return`<div class="ec-row ${cls}">${icon}<div class="ec-info"><b>${title}</b>${sub?`<small>${sub}</small>`:''}${extra}</div><div class="ec-btns">${btns}</div></div>`}
function shopHTML(){const p=P(),q=['Заходи, Ари! Товар свежий, цены честные — почти.','Слышала, ты гоняешь волков. Шкуры беру не торгуясь.','Дорога длинная, а кошелёк лёгкий? Исправим.','Я бывала во всех трёх краях — и везде мне кто-то должен.','Смотри, трогай, приценивайся. Платить — потом.'];
 const quote=q[Math.floor(visitRng(5)()*q.length)];
 let h=`<div class="ec-head"><img class="ec-face" src="${portraitURL()}" alt=""><p>«${quote}»</p><span class="ec-purse"><i class="ec-coin"></i>${p.gold}</span></div>
 <div class="ec-seg">${[['buy','Купить'],['sell','Продать'],['trade','Обмен']].map(([k,l])=>`<button data-a="tab" data-k="${k}" class="${shopTab===k?'on':''}">${l}</button>`).join('')}</div>`;
 if(shopTab==='buy'){const di=dealIdx();
  SHOP.forEach((it,i)=>{const k=it.k,pr=shopPrice(i),deal=i===di,full=k==='pot'&&p.pot>=5,have=k==='pot'?`${p.pot}/5`:cnt(k);
   const sub=(k==='pot'?'Восстанавливает 45% здоровья':BASE[k]?'Базовый материал':(G.ITEM[k]&&G.ITEM[k].desc)||'')+` · есть ${have}`;
   const tag=deal?`<span class="ec-tag ec-dear">Товар дня −${R(DEAL*100)}%</span>`:'';
   let b=btn('buy',k,1,full?'Полно':'Купить',deal?`${pr} <s>${it.p}</s>`:pr,!full&&p.gold>=pr);
   if(it.m)b+=btn('buy',k,it.m,`×${it.m}`,pr*it.m,p.gold>=pr*it.m,'ec-sec');
   h+=row(itemIcon(k),esc(nameOf(k))+tag,sub,b,'',deal?'ec-hot':'')});
 }else if(shopTab==='sell'){const ks=Object.keys(p.inv).filter(k=>p.inv[k]>0&&!GOODS[k]&&sellPrice(k)>0).sort((a,b)=>(BASE[b]?1:0)-(BASE[a]?1:0)||sellPrice(b)-sellPrice(a));
  if(!ks.length)h+=`<div class="ec-empty">Продать пока нечего. Мира берёт травы, руду, древесину, шкуры, перья и прочую добычу.</div>`;
  let total=0;for(const k of ks){const n=p.inv[k],pr=sellPrice(k);total+=n*pr;
   h+=row(itemIcon(k),esc(nameOf(k)),`есть ${n} · по ${pr} за шт.`,btn('sell',k,1,'Продать',pr,true)+(n>1?btn('sell',k,n,`Все ${n}`,pr*n,true,'ec-sec'):''))}
  if(ks.length)h+=`<div class="ec-note">Всё вместе стоит ${total} золота. Травы, руда и древесина нужны и для кузницы.</div>`;
 }else{recordPrices();
  for(const k in GOODS){const pr=goodPrices(k),stock=S.v.stock[k]|0,n=cnt(k);
   const tag=pr.m<.85?'<span class="ec-tag ec-cheap">дёшево</span>':pr.m>1.15?'<span class="ec-tag ec-dear">дорого</span>':'<span class="ec-tag ec-norm">обычно</span>';
   const others=Object.keys(S.known).filter(z=>z!==G.zoneId&&S.known[z][k]).map(z=>`${ZSHORT[z]||esc(z)}: ${S.known[z][k][1]}`);
   const extra=`<em>${others.length?'Скупали: '+others.join(' · '):'Цены в других краях пока неизвестны'}</em>`;
   h+=row(itemIcon(k),esc(nameOf(k))+tag,`есть ${n} · у Миры ${stock}`,btn('tbuy',k,1,stock?'Купить':'Нет',pr.buy,stock>0&&p.gold>=pr.buy)+btn('tsell',k,1,'Продать',pr.sell,n>0,'ec-sec'),extra)}
  const ks=Object.keys(GOODS),rk=ks[Math.floor(visitRng(17)()*ks.length)];
  h+=`<div class="ec-note">Слух: ${GOODS[rk].rumor}<br>Покупайте там, где «дёшево», и везите туда, где «дорого». Чем больше продаёте за раз, тем ниже цена.</div>`}
 return h}
function shopClick(b){const a=b.dataset.a,k=b.dataset.k,n=+b.dataset.n||1,p=P();
 if(a==='tab'){shopTab=k;return}
 if(a==='buy'){const i=SHOP.findIndex(x=>x.k===k);if(i<0)return;const pr=shopPrice(i)*n;if(k==='pot'&&p.pot>=5)return;if(!G.take('gold',pr)){G.sfx('deny');return}G.give(k,n,true);G.sfx('coin');G.toast(`Куплено: ${nameOf(k)}${n>1?' ×'+n:''}`)}
 else if(a==='sell'){const pr=sellPrice(k),have=cnt(k),m=Math.min(n,have);if(!pr||m<=0||!G.take(k,m))return;G.give('gold',pr*m,true);G.sfx('coin');G.toast(`Продано: ${nameOf(k)}${m>1?' ×'+m:''} · +${pr*m} золота`)}
 else if(a==='tbuy'){if(!GOODS[k]||(S.v.stock[k]|0)<=0)return;const pr=goodPrices(k).buy;if(!G.take('gold',pr)){G.sfx('deny');return}S.v.stock[k]--;G.give(k,1,true);G.sfx('coin')}
 else if(a==='tsell'){if(!GOODS[k]||!G.take(k,1))return;const pr=goodPrices(k).sell;S.v.sold[k]=(S.v.sold[k]|0)+1;G.give('gold',pr,true);G.sfx('coin');G.toast(`${nameOf(k)} продан · +${pr} золота`)}
 G.save()}
function openShop(){shopTab='buy';recordPrices();G.openPanel({title:'Торговка Мира',html:shopHTML,click:shopClick})}

/* ---------- craft tab ---------- */
function costHTML(need){return Object.keys(need).map(k=>{const n=need[k],h=cnt(k),ok=h>=n;return k==='gold'?`<span class="${ok?'':'no'}"><i class="dot" style="background:#e8c27a"></i>${n} золота</span>`:`<span class="${ok?'':'no'}"><i class="dot" style="background:${esc(colorOf(k))}"></i>${esc(nameOf(k))} ${Math.min(h,999)}/${n}</span>`}).join('')}
function buffsHTML(){const ks=Object.keys(S.buffs).filter(b=>S.buffs[b]>0&&BUFF[b]);if(!ks.length)return'';
 return`<div class="ec-buffs">${ks.map(b=>`<span class="ec-buff"><i style="background:${BUFF[b].color}"></i>${BUFF[b].name} · ${BUFF[b].txt.toLowerCase()} <b>${fmtT(S.buffs[b])}</b></span>`).join('')}</div>`}
function consumables(){return Object.keys(BY_ITEM).filter(k=>cnt(k)>0)}
function craftHTML(){if(!craftCat)craftCat=consumables().length||Object.keys(S.buffs).length?'use':'elix';
 let h=`<div class="ec-seg">${[['use','Запасы'],['elix','Эликсиры'],['food','Еда'],['trink','Обереги']].map(([k,l])=>`<button data-a="cat" data-k="${k}" class="${craftCat===k?'on':''}">${l}</button>`).join('')}</div>`+buffsHTML();
 if(craftCat==='use'){const ks=consumables();
  if(!ks.length)h+=`<div class="ec-empty">Запасы пусты. Эликсиры варятся из трав и добычи, обед готовят из рыбы или мяса. Многое продаёт Торговка Мира у лагеря.</div>`;
  for(const k of ks){const b=BUFF[BY_ITEM[k]],act=(S.buffs[BY_ITEM[k]]||0)>0;h+=row(itemIcon(k),`${esc(nameOf(k))} <span class="ec-n">×${cnt(k)}</span>`,`${b.txt}${k==='meal'?' здоровья':''} · ${fmtT(b.dur)}${act?' · обновит действующий':''}`,btn('use',k,1,'Использовать',null,!P().dead))}
 }else if(craftCat==='elix'){
  for(const r of ELIX){const ok=hasNeed(r.need);h+=row(itemIcon(r.out),`${esc(nameOf(r.out))} <span class="ec-n">×${cnt(r.out)}</span>`,esc(DEFS[r.out].desc),btn('brew',r.out,1,'Сварить',null,ok),`<div class="cost">${costHTML(r.need)}</div>`)}
  h+=`<div class="ec-note">Шкуры — с волков, ядра — с големов, перья — с лучников. Эффекты одного эликсира не складываются, а продлеваются.</div>`;
 }else if(craftCat==='food'){const fishReg=fishKinds().length>0,meatReg=!!G.ITEM.meat||cnt('meat')>0;
  const fc=fishCount(),mc=cnt('meat'),w=cnt('wood');
  const ing=(have,label)=>`<span class="${have>=1?'':'no'}"><i class="dot" style="background:#7ab8c8"></i>${label} ${have}/1</span>`;
  h+=row(itemIcon('meal'),`Обед из рыбы <span class="ec-n">×${cnt('meal')}</span>`,fishReg?'Уха на костре. Любая рыба подойдёт':'Нужна рыба — её пока негде поймать',btn('cook','fish',1,'Готовить',null,fishReg&&fc>=1&&w>=1),`<div class="cost">${ing(fc,'Рыба')}<span class="${w>=1?'':'no'}"><i class="dot" style="background:#b07a4a"></i>Древесина ${w}/1</span></div>`);
  h+=row(itemIcon('meal'),'Обед из мяса',meatReg?'Жаркое с травами':'Нужно мясо — пока его негде добыть',btn('cook','meat',1,'Готовить',null,meatReg&&mc>=1&&w>=1),`<div class="cost"><span class="${mc>=1?'':'no'}"><i class="dot" style="background:#c86a5a"></i>Мясо ${mc}/1</span><span class="${w>=1?'':'no'}"><i class="dot" style="background:#b07a4a"></i>Древесина ${w}/1</span></div>`);
  h+=`<div class="ec-note">Сытный обед восстанавливает около половины здоровья за 45 секунд — даже в бою. Готовый обед продаёт и Мира.</div>`;
 }else{const tot=[`крит <b>${R((.1+fxSum('crit'))*100)}%</b>`,`здоровье <b>${G.maxHp()}</b>`];if(fxSum('gold'))tot.push(`золото <b>+${R(fxSum('gold')*100)}%</b>`);if(fxSum('xp'))tot.push(`опыт <b>+${R(fxSum('xp')*100)}%</b>`);if(fxSum('spd'))tot.push(`скорость <b>+${R(fxSum('spd')*100)}%</b>`);
  h+=`<div class="stats">${tot.join(' · ')}</div>`;
  for(const sl in SLOTS){const eq=TBY[S.eq[sl]];h+=`<div class="ec-h">${SLOTS[sl]} · <span>${eq?esc(eq.name):'пусто'}</span></div>`;
   for(const t of TRINK){if(t.slot!==sl)continue;const own=!!S.own[t.id],on=S.eq[sl]===t.id;
    const b=on?btn('unequip',t.id,1,'Снять',null,true,'ec-sec'):own?btn('equip',t.id,1,'Надеть',null,true):btn('forge',t.id,1,'Создать',null,hasNeed(t.need));
    h+=row(trinketIcon(t),`${esc(t.name)} <span class="ec-n">${['I','II','III'][t.t-1]}</span>${on?'<span class="ec-tag ec-cheap">надето</span>':''}`,fxText(t.fx),b,own?'':`<div class="cost">${costHTML(t.need)}</div>`,on?'ec-hot':'')}}
 }
 return h}
function craftClick(b){const a=b.dataset.a,k=b.dataset.k,p=P();
 if(a==='cat'){craftCat=k;return}
 if(a==='use'){useItem(k);return}
 if(a==='brew'){const r=ELIX.find(x=>x.out===k);if(!r||!payNeed(r.need)){G.sfx('deny');return}G.give(k,1,true);G.sfx('potion');G.toast(`${nameOf(k)} готов`)}
 else if(a==='cook'){if(!G.has('wood',1)){G.sfx('deny');return}let ok=false;if(k==='fish')ok=takeFish();else if(k==='meat')ok=G.take('meat',1);if(!ok){G.sfx('deny');return}G.take('wood',1);G.give('meal',1,true);G.sfx('fire');G.toast('Сытный обед готов')}
 else if(a==='forge'){const t=TBY[k];if(!t||S.own[k]||!payNeed(t.need)){G.sfx('deny');return}S.own[k]=true;const cur=TBY[S.eq[t.slot]];if(!cur||cur.t<t.t)equip(k);G.sfx('quest');G.toast(`${t.name} · ${fxText(t.fx)}`)}
 else if(a==='equip'){if(S.own[k])equip(k);G.sfx('pick')}
 else if(a==='unequip'){const t=TBY[k];if(t&&S.eq[t.slot]===k){S.eq[t.slot]=null;p.hp=Math.min(p.hp,G.maxHp())}G.sfx('pick')}
 G.save()}
function equip(id){const t=TBY[id],p=P();if(!t)return;const before=G.maxHp();S.eq[t.slot]=id;const d=G.maxHp()-before;if(d>0)p.hp+=d;p.hp=Math.min(p.hp,G.maxHp())}

/* ---------- css ---------- */
const CSS=`.ec-head{display:flex;align-items:center;gap:10px;margin-bottom:2px}.ec-face{width:46px;height:46px;border-radius:50%;flex:none;border:1.5px solid rgba(232,194,122,.5)}
.ec-head p{flex:1;margin:0;font-size:13px;line-height:1.35;color:#cfd8d3;font-style:italic}
.ec-purse{flex:none;display:flex;align-items:center;gap:5px;padding:5px 10px;border-radius:12px;background:rgba(232,194,122,.12);color:var(--gold);font-weight:700;font-size:14px}
.ec-coin{display:inline-block;width:9px;height:9px;border-radius:50%;background:#e8c27a;box-shadow:inset -1.5px -1.5px 0 #b8862a;margin-right:3px;vertical-align:0}
.ec-seg{display:flex;gap:4px;background:rgba(255,255,255,.05);border-radius:12px;padding:3px;margin:10px 0 4px}
.ec-seg button{flex:1;min-height:44px;padding:4px 2px;border-radius:9px;font-size:13.5px;color:var(--mute)}
.ec-seg button.on{background:rgba(232,194,122,.9);color:#1d1508;font-weight:700}
.ec-row{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}
.ec-seg+.ec-row,.ec-buffs+.ec-row,.stats+.ec-h{border-top:0}
.ec-row.ec-hot{background:linear-gradient(90deg,rgba(232,194,122,.1),rgba(232,194,122,0) 70%);border-radius:12px;padding-left:6px;margin-left:-6px}
.ec-ico{width:28px;height:28px;display:block}.ec-dot{border-radius:50%;width:14px;height:14px;margin:7px}
.ec-info{min-width:0}.ec-info b{font-size:14.5px;font-weight:600}.ec-info small{display:block;color:var(--mute);font-size:12px;line-height:1.3;margin-top:1px}
.ec-info em{display:block;font-style:normal;font-size:11.5px;color:#7f948c;margin-top:2px}.ec-info .cost{margin-top:4px;font-size:12px}
.ec-n{color:var(--mute);font-weight:500;font-size:12.5px}
.ec-btns{display:flex;gap:6px}
.ec-btn{min-height:44px;min-width:62px;padding:5px 9px;border-radius:12px;background:var(--gold);color:#1d1508;font-weight:700;font-size:13px;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ec-btn small{display:flex;align-items:center;font-size:12px;font-weight:600;opacity:.85;margin-top:1px}.ec-btn s{opacity:.55;margin-left:4px;font-weight:500}
.ec-btn.ec-sec{background:rgba(255,255,255,.1);color:var(--ink)}
.ec-btn:disabled{background:rgba(255,255,255,.06);color:var(--mute)}
.ec-tag{display:inline-block;padding:1px 7px;border-radius:8px;font-size:11px;font-weight:600;margin-left:6px;vertical-align:1px;white-space:nowrap}
.ec-cheap{background:rgba(143,207,106,.16);color:#a8e08a}.ec-dear{background:rgba(232,194,122,.18);color:#e8c27a}.ec-norm{background:rgba(255,255,255,.07);color:var(--mute)}
.ec-note,.ec-empty{margin-top:12px;font-size:12.5px;line-height:1.45;color:#8a9b95}.ec-empty{padding:14px 2px;border-top:1px solid var(--line)}
.ec-h{margin:14px 0 0;padding-top:12px;border-top:1px solid var(--line);font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--mute)}.ec-h span{color:var(--gold);text-transform:none;letter-spacing:0;font-size:13px}
.ec-h+.ec-row{border-top:0}
.ec-buffs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}
.ec-buff{display:flex;align-items:center;gap:6px;padding:5px 10px 5px 7px;border-radius:14px;background:rgba(255,255,255,.06);font-size:12.5px;color:#cfd8d3}
.ec-buff i{width:9px;height:9px;border-radius:50%}.ec-buff b{color:var(--ink)}`;

/* ---------- mod ---------- */
const M={id:'economy',name:'Торговля и ремесло',version:1,dungeon:['update','overlay'],
 init(){
  for(const k in DEFS)G.registerItem(k,Object.assign({},DEFS[k],{drawPick:ART[k]}));
  try{const s=document.createElement('style');s.id='ec-style';s.textContent=CSS;document.head.appendChild(s)}catch{}
  G.addTab({id:'craft',label:'Ремесло',html:craftHTML,click:craftClick});
 },
 load(d){if(!d||typeof d!=='object')return;
  if(d.b&&typeof d.b==='object')for(const b in BUFF){const v=+d.b[b];if(v>0)S.buffs[b]=Math.min(v,BUFF[b].dur)}
  if(Array.isArray(d.own))for(const id of d.own)if(TBY[id])S.own[id]=true;
  if(d.eq&&typeof d.eq==='object')for(const sl in SLOTS){const id=d.eq[sl];if(TBY[id]&&S.own[id]&&TBY[id].slot===sl)S.eq[sl]=id}
  if(d.v&&typeof d.v==='object'){const v=d.v,stock={},sold={};for(const k in GOODS){stock[k]=Math.max(0,v.stock&&v.stock[k]|0);sold[k]=Math.max(0,v.sold&&v.sold[k]|0)}S.v={z:typeof v.z==='string'?v.z:null,n:Math.max(0,v.n|0),seed:(v.seed>>>0)||1,stock,sold}}
  if(d.k&&typeof d.k==='object')for(const z in d.k){const o=d.k[z];if(!o||typeof o!=='object')continue;S.known[z]={};for(const k in GOODS)if(Array.isArray(o[k]))S.known[z][k]=[o[k][0]|0,o[k][1]|0]}
  if(d.hp>0){const p=P();p.hp=Math.max(p.hp,Math.min(d.hp,G.maxHp()))}
 },
 save(){const b={};for(const k in S.buffs)if(S.buffs[k]>0)b[k]=Math.round(S.buffs[k]*10)/10;
  return{b,own:Object.keys(S.own),eq:S.eq,v:S.v,k:S.known,hp:Math.round(P().hp)}},
 zone(z){const Z=G.Z,C=Z.camp,s=Math.sign(Z.npc.x-C.x)||1;
  st.x=C.x-s*175;st.y=C.y+55;st.s=s;tr.x=st.x+s*62;tr.y=st.y+14;tr.face=s;tr.anim='idle';tr.at=0;tr.next=G.time+3+G.rnd()*4;
  G.addCollider(st.x-30,st.y-8,30);G.addCollider(st.x+30,st.y-8,30);G.addCollider(st.x-s*84,st.y-2,16);G.addCollider(st.x+s*92,st.y-4,13);G.addCollider(tr.x,tr.y,11);
  if(!(firstZone&&S.v.z===z))newVisit(z);firstZone=false},
 update(dt){
  const p=P();
  for(const b in S.buffs){if(!(S.buffs[b]>0)){delete S.buffs[b];continue}S.buffs[b]-=dt;
   if(b==='meal'&&!p.dead)G.heal(G.maxHp()*.011*dt);
   if(S.buffs[b]<=0){delete S.buffs[b];if(BUFF[b])G.toast(BUFF[b].end);G.save()}}
  if((hudT-=dt)<=0){hudT=1;try{const r=document.getElementById('hud').getBoundingClientRect(),pf=document.getElementById('perf');hudX=r.left+11;hudY=r.bottom+15+(pf&&!pf.classList.contains('hidden')?16:0)}catch{}}
  const d=G.hyp(p.x-tr.x,p.y-tr.y);lit+=((d<340?1:.4)-lit)*Math.min(1,dt*1.5);
  if(d>1000)return;
  const toward=p.x>tr.x?1:-1;
  if(tr.anim==='idle'){tr.moving=false;tr.face=d<420?toward:st.s;
   if(!tr.greet&&d<190&&!p.dead){tr.greet=true;G.addText(tr.x,tr.y-92,G.rnd()<.5?'Загляни к Мире!':'Свежий товар!','#e8c27a',13)}
   if(G.time>tr.next){tr.anim=G.rnd()<.5?'rummage':'coin';tr.at=0}}
  else{tr.at+=dt;
   if(tr.anim==='rummage'){tr.face=-st.s;tr.moving=tr.at>.25&&tr.at<1.5;if(tr.moving)tr.phase+=dt*4.5;if(tr.at>1.9)tr.anim='idle'}
   else{tr.face=d<420?toward:st.s;tr.moving=false;if(tr.at>1.15){tr.anim='idle';if(d<300)G.sfx('coin')}}
   if(tr.anim==='idle')tr.next=G.time+5+G.rnd()*7}
 },
 ground(ctx,vis){if(!vis(st.x,st.y))return;G.blit(G.sprite(`economy:${G.zoneId}:rug`,{w:124,h:36,ax:62,ay:18},drawRug),st.x,(st.y+30)*G.ISO)},
 draw(push,vis){if(!vis(st.x,st.y)&&!vis(tr.x,tr.y))return;push(stallObj);push(traderObj)},
 lights(add){add(st.x+st.s*76,st.y-20,190+Math.sin(G.time*9)*6,'warm',.7*lit)},
 emissive(ctx,vis){if(!vis(st.x,st.y))return;const x=st.x+st.s*76,y=st.y*G.ISO-88,f=Math.sin(G.time*11)*.06+Math.sin(G.time*5.3)*.05;G.glow(x,y,30+f*40,'warm',(.45+f)*lit);G.glow(x,y,9,'white',.55*lit);
  if(tr.anim==='coin'){const t=tr.at/1.15,h=Math.sin(Math.min(1,t)*Math.PI)*30;if(Math.sin(G.time*40)>.6)G.glow(tr.x+8*tr.face,tr.y*G.ISO-36-h,7,'gold',.8)}},
 overlay(c){const ks=Object.keys(S.buffs);if(!ks.length||G.paused)return;let x=hudX;const y=hudY;
  for(const b of ks){const B=BUFF[b];if(!B)continue;const f=G.clamp(S.buffs[b]/B.dur,0,1),blink=S.buffs[b]<8?.55+Math.sin(G.time*8)*.45:1;
   c.globalAlpha=.85*blink;c.fillStyle='rgba(9,13,15,.6)';c.beginPath();c.arc(x,y,10,0,TAU);c.fill();
   c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=2;c.beginPath();c.arc(x,y,8.5,0,TAU);c.stroke();
   c.strokeStyle=B.color;c.beginPath();c.arc(x,y,8.5,-Math.PI/2,-Math.PI/2+f*TAU);c.stroke();
   c.fillStyle=B.color;c.beginPath();c.arc(x,y,3.6,0,TAU);c.fill();x+=25}
  c.globalAlpha=1},
 interact(cand){cand(tr,96,'Торговать',openShop,4)},
 minimap(dot){dot(tr.x,tr.y,3.5,'#7fd6b0',false)},
 kill(e){const t=e.type;
  if(e.boss){const B={alpha:[['pelt',3],['silk',1]],guardian:[['core',2],['feather',2],['salt',2]],ember:[['shard',3],['horn',1],['spice',2]]}[t]||[['pelt',1],['core',1],['shard',1]];
   const extra=G.cycle>0?1:0;for(const[k,n]of B)for(let i=0;i<n+(k in GOODS?0:extra);i++)G.drop(k,1,e.x,e.y);return}
  const D={wolf:['pelt',.3],raider:['cloth',.3],archer:['feather',.35],golem:['core',.25],imp:['shard',.3],brute:['horn',.35]}[t];
  if(D&&G.rnd()<D[1]*(e.summoned?.5:1))G.drop(D[0],1,e.x,e.y);
  if(!e.summoned&&G.rnd()<.015){const gk=Object.keys(GOODS);G.drop(gk[G.rnd()*gk.length|0],1,e.x,e.y)}},
 filters:{
  dmg:v=>S.buffs.str>0?v*1.25:v,
  armor:v=>S.buffs.def>0?v+.15:v,
  speed:v=>v*(S.buffs.spd>0?1.2:1)*(1+fxSum('spd')),
  crit:v=>v+fxSum('crit'),
  maxHp:v=>v+fxSum('hp'),
  xp:v=>v*(1+fxSum('xp')),
  gold:v=>{const m=fxSum('gold');if(!m)return v;const x=v*(1+m),f=Math.floor(x);return f+(G.rnd()<x-f?1:0)}
 }
};
const stallObj={x:0,y:0,draw(ctx){const s=G.sprite(`economy:${G.zoneId}:stall:${st.s}`,{w:230,h:178,ax:115,ay:148},g=>drawStall(g,st.s),2);G.blit(s,st.x,st.y*G.ISO)}};
const traderObj={x:0,y:0,draw(ctx){const I=G.ISO;
 if(G.useTarget&&G.useTarget.o===tr){ctx.strokeStyle=G.rgba('#e8c27a',.55+Math.sin(G.time*6)*.25);ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(tr.x,tr.y*I,24,9,0,0,TAU);ctx.stroke()}
 G.humanoid(tr,LOOK,.9);
 if(tr.anim==='coin'){const t=Math.min(1,tr.at/1.15),h=Math.sin(t*Math.PI)*30;ctx.save();ctx.translate(tr.x+8*tr.face,tr.y*I-36-h);ctx.scale(Math.max(.15,Math.abs(Math.cos(tr.at*14))),1);ctx.fillStyle='#b8862a';ctx.beginPath();ctx.arc(0,.6,3.4,0,TAU);ctx.fill();ctx.fillStyle='#f2cc63';ctx.beginPath();ctx.arc(0,0,3.2,0,TAU);ctx.fill();ctx.restore()}
 else{ctx.fillStyle='#6a4a2a';ctx.beginPath();ctx.ellipse(tr.x-5*tr.face,tr.y*I-16,3.4,4.2,0,0,TAU);ctx.fill();ctx.fillStyle='#d6a94a';ctx.fillRect(tr.x-5*tr.face-2,tr.y*I-20.5,4,1.4)}}};
Object.defineProperty(stallObj,'y',{get:()=>st.y,set(){}});Object.defineProperty(stallObj,'x',{get:()=>st.x,set(){}});
Object.defineProperty(traderObj,'y',{get:()=>tr.y,set(){}});Object.defineProperty(traderObj,'x',{get:()=>tr.x,set(){}});
G.register(M);
})();
