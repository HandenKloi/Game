/* Aethernfall mod: fun — fishing, dice, trial stones, treasure maps, trophies. */
(()=>{'use strict';
const G=globalThis.AE;if(!G)return;
const TAU=Math.PI*2,ISO=G.ISO,{clamp,lerp,hyp}=G,rnd=Math.random;
const GOLD='#e8c27a',FONT='system-ui,-apple-system,"SF Pro Text","Segoe UI",Roboto,sans-serif';
const ZIDS=['mistwood','stonevale','ashfield','frostpass','heart'];

/* ---------- data ---------- */
const FISH={
 fish_perch:{name:'Окунь',color:'#b6c27a',price:6,diff:.12,w:[.2,1.3],body:'#7f9046',belly:'#e4dca4',fin:'#d0673a',stripes:1},
 fish_trout:{name:'Форель',color:'#d9a294',price:10,diff:.3,w:[.4,2.8],body:'#7f939c',belly:'#f1d6c6',fin:'#a8786c',spots:'#3a3a40',blush:'#e0807a'},
 fish_pike:{name:'Щука',color:'#8aa462',price:18,diff:.5,w:[1.5,8],body:'#566c3c',belly:'#d8d8a8',fin:'#8a7040',long:1,spots:'#c8d49a'},
 fish_eel:{name:'Угорь',color:'#9a8ab0',price:24,diff:.66,w:[.6,4.5],body:'#3e3a4c',belly:'#8a8070',fin:'#2a2632',eel:1},
 fish_gold:{name:'Золотая рыбка',color:'#ffd36a',price:80,diff:.84,w:[.1,.7],body:'#f0a830',belly:'#ffe9a0',fin:'#ff8a3a',glow:'gold'},
 fish_ember:{name:'Огнепёрка',color:'#ff8a3a',price:30,diff:.58,w:[.6,4],body:'#3a1a16',belly:'#ff7a2a',fin:'#ffb040',glow:'fire',ember:1}
};
const FORDER=['fish_perch','fish_trout','fish_pike','fish_eel','fish_gold','fish_ember'];
const TABLES=[
 [['fish_perch',46],['fish_trout',30],['fish_pike',14],['fish_eel',8],['fish_gold',2]],
 [['fish_perch',26],['fish_trout',34],['fish_pike',22],['fish_eel',14],['fish_gold',4]],
 [['fish_perch',20],['fish_trout',30],['fish_pike',26],['fish_eel',18],['fish_gold',6]]
];
const LAVA_TABLE=[['fish_ember',72],['fish_eel',22],['fish_gold',6]];
const BAIT_MUL={fish_gold:2.6,fish_eel:1.6,fish_pike:1.35,fish_ember:1.2};
const TRIAL_W={wolf:1,icewolf:1,raider:2,archer:2,imp:2,wraith:2,golem:4,brute:4,troll:4};
const TIERS=[8,18,30],MEDAL=['—','Бронза','Серебро','Золото'],MEDAL_C=['#4a5452','#c98a52','#cfd6dc','#f2c95a'];
const GAMB=[
 {name:'Ян «Кость»',look:{cloak:'#5b2f4f',cloak2:'#3f2038',tunic:'#7a5a32',skin:'#e0bc94',belt:'#e8c27a',leg:'#2a2026'},hat:'#2a1c26',band:'#e8c27a'},
 {name:'Хромой Борг',look:{cloak:'#4a4f6a',cloak2:'#33374d',tunic:'#6b5a44',skin:'#d8b088',belt:'#b08a4a',leg:'#2a2830'},hat:'#3a3226',band:'#9fd0e0'},
 {name:'Мадам Зола',look:{cloak:'#6a2a2a',cloak2:'#4a1c1c',tunic:'#3a2a30',skin:'#ecc8a8',belt:'#e8c27a',leg:'#241a1a'},hat:'#1e1416',band:'#ff9a5a'}
];
const LINES={
 greet:['Кости не врут, Ари. Врут люди. Сыграем?','Садись. Ставка маленькая — сожаление большое.','Два кубика, одна судьба. Ну, почти одна.','Удача любит смелых. А я люблю их золото.','Одна партия — и ты свободна. Обычно говорят «ещё одна».'],
 win:['Хм. Кости сегодня на твоей стороне. Пока.','Забирай. И никому не рассказывай.','Ах ты ж… Ладно, твоя взяла.','Везёт тебе, путница. Подозрительно везёт.'],
 lose:['Не переживай: монеты просто сменили хозяина.','Кости помнят каждую ставку. И я тоже.','Ещё партию? Отыграться — дело святое.','Удача — дама капризная. Сегодня она со мной.'],
 tie:['Ничья. Кости дразнятся.','Поровну. Скучно, но честно.','Ни тебе, ни мне. Ещё раз?'],
 myRe:['Хм… этот кубик мне не нравится.','Позволь-ка, перекину один.','Не торопись радоваться.'],
 yourRe:['Смело. Посмотрим, любит ли тебя удача.','Перебросишь? Риск — дело благородное.'],
 broke:['Без монет за стол не садятся, путница.','Пустой кошель — плохой собеседник. Приходи с золотом.'],
 call:['Сыграем в кости?','Эй, путница! Испытай удачу.','Кости скучают без тебя.','Пять монет — и судьба в твоих руках.']
};
const pick=a=>a[rnd()*a.length|0];

/* ---------- saved state ---------- */
const DEF=()=>({fish:{},big:null,casts:0,caught:0,dice:{w:0,l:0,t:0,net:0,streak:0,best:0,bet:10},trial:{},dig:null,digs:0,ach:{},hint:0});
let S=DEF();
const tier=s=>s>=TIERS[2]?3:s>=TIERS[1]?2:s>=TIERS[0]?1:0;

const ACH=[
 {id:'fish1',n:'Первый улов',d:'Поймать рыбу',ok:()=>S.caught>=1},
 {id:'fish25',n:'Рыбачка',d:'Поймать 25 рыб',ok:()=>S.caught>=25,p:()=>`${Math.min(S.caught,25)}/25`},
 {id:'fishall',n:'Ихтиолог',d:'Поймать все 6 видов',ok:()=>FORDER.every(k=>S.fish[k]),p:()=>`${FORDER.filter(k=>S.fish[k]).length}/6`},
 {id:'fishgold',n:'Золотая рыбка',d:'Выловить золотую рыбку',ok:()=>!!S.fish.fish_gold},
 {id:'fishember',n:'Рыба из пламени',d:'Поймать огнепёрку в лаве',ok:()=>!!S.fish.fish_ember},
 {id:'fishbig',n:'Трофейный улов',d:'Рыба тяжелее 5 кг',ok:()=>!!(S.big&&S.big.w>=5)},
 {id:'dice5',n:'Везунчик',d:'Выиграть 5 партий в кости',ok:()=>S.dice.w>=5,p:()=>`${Math.min(S.dice.w,5)}/5`},
 {id:'dice3',n:'Полоса удачи',d:'Три победы в кости подряд',ok:()=>S.dice.best>=3},
 {id:'trial1',n:'Испытуемая',d:'Медаль у камня испытаний',ok:()=>ZIDS.some(z=>tier(S.trial[z]|0)>=1)},
 {id:'trialgold',n:'Золотой круг',d:'Золотая медаль в испытании',ok:()=>ZIDS.some(z=>tier(S.trial[z]|0)>=3)},
 {id:'dig1',n:'Кладоискательница',d:'Выкопать клад',ok:()=>S.digs>=1},
 {id:'dig5',n:'Охотница за сокровищами',d:'Выкопать 5 кладов',ok:()=>S.digs>=5,p:()=>`${Math.min(S.digs,5)}/5`},
 {id:'dg1',n:'Спуск во тьму',d:'Пройти подземелье до конца',ok:()=>dgClears()>=1},
 {id:'dgall',n:'Хозяйка глубин',d:'Пройти все пять подземелий',ok:()=>ZIDS.every(z=>((G.dgs||{})[z]||{}).clears>0),p:()=>`${ZIDS.filter(z=>((G.dgs||{})[z]||{}).clears>0).length}/${ZIDS.length}`},
 {id:'rift10',n:'Дно без дна',d:'Дойти до 10-го этажа Разлома',ok:()=>riftDeep()>=10,p:()=>`${Math.min(riftDeep(),10)}/10`},
 {id:'secret5',n:'Простукивающая стены',d:'Найти 5 тайников в подземельях',ok:()=>dgSum('sec')>=5,p:()=>`${Math.min(dgSum('sec'),5)}/5`},
 {id:'oath1',n:'Клятва крови',d:'Исполнить клятву у алтаря',ok:()=>dgSum('oath')>=1},
 {id:'rift20',n:'Сквозь бездну',d:'Дойти до 20-го этажа Разлома',ok:()=>riftDeep()>=20,p:()=>`${Math.min(riftDeep(),20)}/20`}
];
const riftDeep=()=>{let n=0;const d=G.dgs||{};for(const k in d)n=Math.max(n,d[k].deep|0);return n};
const dgSum=k=>{let n=0;const d=G.dgs||{};for(const z in d)n+=d[z][k]|0;return n};
const dgClears=()=>{let n=0;const d=G.dgs||{};for(const k in d)n+=d[k].clears|0;return n};
function checkAch(){let k=0;for(const a of ACH)if(!S.ach[a.id]&&a.ok()){S.ach[a.id]=1;const n=a.n;setTimeout(()=>{G.toast(`Достижение · ${n}`);snd.ach();const P=G.P;G.burst(P.x,P.y,'gold',16,150)},400+k++*900)}if(k)G.save()}

/* ---------- sound ---------- */
const snd={
 cast:()=>G.play((t,n)=>n(.3,1900,.7,.13)),
 plop:lava=>(!lava&&G.sample('plop',.7))||G.play((t,n)=>{if(lava){t(150,70,.22,'sine',.1);n(.35,520,.6,.14)}else{t(430,140,.12,'sine',.09);n(.12,1100,1.2,.12)}}),
 nib:()=>G.play(t=>t(640,420,.06,'sine',.04)),
 bite:()=>(G.sample('splash',.7),G.play((t,n)=>{n(.3,900,.8,.24);t(990,0,.1,'triangle',.07);t(1320,0,.12,'triangle',.06,.07)})),
 hook:()=>G.play(t=>t(260,640,.12,'square',.045)),
 click:()=>G.play(t=>t(1500+rnd()*300,0,.025,'square',.014)),
 snap:()=>G.play((t,n)=>{t(520,140,.24,'sawtooth',.05);n(.18,2400,1.5,.1)}),
 early:()=>G.play(t=>t(300,200,.12,'triangle',.05)),
 catch:rare=>G.play(t=>{const f=rare?[523,659,784,1046,1318]:[523,659,784];f.forEach((v,i)=>t(v,0,.24,'triangle',.07,i*.08))}),
 dice:()=>G.sample('wood',.45,1.4)||G.play((t,n)=>{n(.05,2200+rnd()*1800,3,.16);n(.04,3200+rnd()*900,3,.1,.03)}),
 dig:()=>G.sample('slam',.4,1.3)||G.play((t,n)=>{n(.16,380,.8,.3);t(120,60,.12,'sine',.12)}),
 chest:()=>G.play(t=>[392,523,659,880].forEach((f,i)=>t(f,0,.26,'triangle',.07,i*.07))),
 gong:()=>G.sample('gong',.8)||G.play((t,n)=>{t(147,0,1.4,'sine',.15);t(220,0,1.1,'sine',.07);n(.5,300,.6,.08)}),
 beep:hi=>G.play(t=>t(hi?1046:660,0,.14,'square',.035)),
 ach:()=>G.play(t=>[659,880,1175].forEach((f,i)=>t(f,0,.3,'sine',.07,i*.1))),
 spawn:()=>G.play((t,n)=>{t(220,110,.35,'sine',.06);n(.3,700,.7,.08)})
};

/* ---------- drawing helpers ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function glass(c,x,y,w,h,r,a=.62){rr(c,x,y,w,h,r);c.fillStyle=`rgba(9,13,15,${a})`;c.fill();c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1;c.stroke()}
function pill(c,text,x,y,col='#dfe7e2',size=12.5){c.font=`600 ${size}px ${FONT}`;const w=c.measureText(text).width+24,h=size+15;glass(c,x-w/2,y-h/2,w,h,h/2,.6);c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+.5);c.textBaseline='alphabetic'}
/* fish centered at origin facing right, body length L. sil = flat fill colour or null */
function drawFish(c,k,L,sil,wig=0){
 const f=FISH[k];if(!f)return;const h=L*(f.eel?.17:f.long?.25:.38);
 const body=sil||f.body,fin=sil||f.fin;c.save();
 if(f.eel){c.strokeStyle=body;c.lineCap='round';c.lineWidth=h;c.beginPath();c.moveTo(-L*.48,Math.sin(wig*2)*h*.6);c.bezierCurveTo(-L*.2,-h*.9+wig,L*.05,h*.9-wig,L*.3,0);c.stroke();
  c.fillStyle=body;c.beginPath();c.ellipse(L*.34,0,L*.14,h*.62,0,0,TAU);c.fill();
  if(!sil){c.strokeStyle=f.belly;c.globalAlpha=.45;c.lineWidth=h*.3;c.beginPath();c.moveTo(-L*.4,h*.15);c.bezierCurveTo(-L*.2,-h*.5+wig,L*.05,h*1.1-wig,L*.3,h*.2);c.stroke();c.globalAlpha=1}}
 else{
  c.fillStyle=fin;c.beginPath();c.moveTo(-L*.36,0);c.lineTo(-L*.54,-h*.72+wig);c.quadraticCurveTo(-L*.46,0,-L*.54,h*.72+wig);c.closePath();c.fill();
  c.beginPath();c.moveTo(-L*.16,-h*.36);c.quadraticCurveTo(-L*.02,-h*(f.long?.75:.95),L*.14,-h*.4);c.closePath();c.fill();
  c.fillStyle=body;c.beginPath();c.ellipse(0,0,L*.42,h*.5,0,0,TAU);c.fill();
  if(!sil){c.fillStyle=f.belly;c.beginPath();c.ellipse(L*.03,h*.17,L*.33,h*.24,0,0,TAU);c.fill();
   if(f.stripes){c.fillStyle='rgba(30,40,20,.45)';for(let i=0;i<4;i++){c.beginPath();c.ellipse(-L*.18+i*L*.11,-h*.12,L*.025,h*.3,0,0,TAU);c.fill()}}
   if(f.spots){c.fillStyle=f.spots;for(let i=0;i<6;i++){c.beginPath();c.arc(-L*.24+i*L*.085,-h*.18+(i%2)*h*.14,Math.max(.6,L*.018),0,TAU);c.fill()}}
   if(f.blush){c.fillStyle=f.blush;c.globalAlpha=.55;c.beginPath();c.ellipse(0,h*.02,L*.3,h*.08,0,0,TAU);c.fill();c.globalAlpha=1}
   if(f.ember){c.strokeStyle='#ffb040';c.lineWidth=Math.max(.7,L*.02);c.beginPath();c.moveTo(-L*.3,-h*.05);c.lineTo(-L*.1,h*.08);c.lineTo(L*.08,-h*.1);c.lineTo(L*.22,h*.05);c.stroke()}
   c.fillStyle=f.fin;c.globalAlpha=.85;c.beginPath();c.moveTo(L*.08,h*.12);c.lineTo(-L*.06,h*.42);c.lineTo(L*.16,h*.2);c.closePath();c.fill();c.globalAlpha=1}}
 if(!sil){const ex=f.eel?L*.4:L*.27,ey=-h*.08;c.fillStyle='#f4f0e0';c.beginPath();c.arc(ex,ey,Math.max(.9,L*.045),0,TAU);c.fill();c.fillStyle='#111';c.beginPath();c.arc(ex+L*.012,ey,Math.max(.6,L*.026),0,TAU);c.fill()}
 c.restore()}
const icons={};
function fishIcon(k,sil){const key=k+(sil?'s':'');if(icons[key])return icons[key];const cv=document.createElement('canvas');cv.width=112;cv.height=70;const g=cv.getContext('2d');g.translate(58,36);g.rotate(-.12);drawFish(g,k,88,sil?'rgba(255,255,255,.13)':null);try{icons[key]=cv.toDataURL()}catch{icons[key]=''}return icons[key]}
function drawMapPick(c){c.rotate(-.2);c.fillStyle='#b89a62';c.fillRect(-7,-4.5,14,9);c.fillStyle='#e8d4a0';c.fillRect(-7,-4.5,14,7);c.fillStyle='#9a7a48';c.beginPath();c.ellipse(-7,-1,2,5,0,0,TAU);c.ellipse(7,-1,2,5,0,0,TAU);c.fill();c.strokeStyle='#b0302a';c.lineWidth=1.4;c.beginPath();c.moveTo(-1.5,-3);c.lineTo(2.5,1);c.moveTo(2.5,-3);c.lineTo(-1.5,1);c.stroke()}
const SP={x:0,y:0};
function toScreen(x,y,z=0){const cam=G.cam,Zm=G.Zm;SP.x=(x-cam.x)*Zm+G.W/2;SP.y=((y-cam.y)*ISO-z)*Zm+G.H/2;return SP}

/* ---------- capture / hold tracking ---------- */
let cap=null;const holdIds=new Set(),keyHold=new Set();
function grab(kind){cap=kind;holdIds.clear();keyHold.clear();G.capture(onInput)}
function release(){if(cap){cap=null;if(G.captured)G.capture(null)}holdIds.clear();keyHold.clear()}
const holding=()=>holdIds.size>0||keyHold.size>0;
function onInput(k){try{if(cap==='fish'&&F)fishInput(k);else if(cap==='dig'&&Dg)digInput(k);else release()}catch(e){console.error('[mod fun] input',e);F=null;Dg=null;release()}}

/* ---------- per-zone objects ---------- */
let gam=null,table=null,stone=null,holes=[];const rings=[];
const shoreO={x:0,y:0,p:null},digO={x:0,y:0};
function ring(x,y,r,life,col){if(rings.length>18)rings.shift();rings.push({x,y,r,t:0,life,col})}

/* ---------- fishing ---------- */
let F=null;
function findShore(){const P=G.P;let best=null,bd=70;for(const p of G.Z.ponds){const nx=(P.x-p.x)/p.rx,ny=(P.y-p.y)/p.ry,k=hyp(nx,ny);if(k<1||k>3)continue;const ex=p.x+nx/k*p.rx,ey=p.y+ny/k*p.ry,d=hyp(P.x-ex,P.y-ey);if(d<bd){bd=d;best=p;shoreO.x=ex;shoreO.y=ey}}shoreO.p=best;return best?shoreO:null}
function rollFish(lava,bait){const tb=lava?LAVA_TABLE:TABLES[Math.min(2,G.Z.i+(G.cycle?1:0))];let sum=0;const w=tb.map(([k,v])=>{let m=v*(bait?BAIT_MUL[k]||1:1);if(G.cycle&&k==='fish_gold')m*=1+G.cycle*.3;sum+=m;return m});let r=rnd()*sum;for(let i=0;i<tb.length;i++){r-=w[i];if(r<=0)return tb[i][0]}return tb[0][0]}
function genNibs(){const n=rnd()<.25?0:rnd()<.6?1:2;F.nib.length=0;for(let i=0;i<n;i++)F.nib.push(.6+rnd()*Math.max(.2,F.wait-1.2));F.nib.sort((a,b)=>a-b);F.ni=0}
function startFish(sh){const P=G.P;if(cap||T||P.dead||!sh||!sh.p)return;const p=sh.p,lava=!!p.lava;
 const nx=(sh.x-p.x)/p.rx,ny=(sh.y-p.y)/p.ry,k=hyp(nx,ny)||1,ux=nx/k,uy=ny/k,span=hyp(ux*p.rx,uy*p.ry),kt=clamp(1-(42+rnd()*22)/span,.4,.86);
 const tx=p.x+ux*p.rx*kt+(rnd()-.5)*16,ty=p.y+uy*p.ry*kt+(rnd()-.5)*10;
 const bait=!!(G.ITEM.bait&&G.take('bait',1));
 F={st:'cast',t:0,p,lava,ex:sh.x,ey:sh.y,tx,ty,bx:P.x,by:P.y,bz:40,b0x:0,b0y:0,b0z:0,bait,hp:P.hp,wait:2+rnd()*4,nib:[],ni:0,tw:0,ra:-1,bend:0,kind:null,R:null,w:0,rec:false,first:false,early:0};
 genNibs();P.dir=Math.atan2(ty-P.y,tx-P.x);S.casts++;grab('fish');snd.cast();if(bait)G.addText(P.x,P.y-70,'Наживка','#d9c08a',12)}
let lastEnd='';
function endFish(msg,col){lastEnd=(msg||'')+'@'+(F&&F.st);if(msg)G.addText(G.P.x,G.P.y-70,msg,col||'#d8d2c0',13);F=null;release()}
function rodTip(){const P=G.P,f=P.face,hx=P.x+7*f,hy=P.y*ISO-27;return[hx+Math.cos(F.ra)*46*f,hy+Math.sin(F.ra)*46]}
function fishInput(k){
 if(k==='dodge'||k==='cancel'){if(F.st==='card'){endFish();return}if(F.st!=='cast')ring(F.bx,F.by,10,.5,F.lava?'#ffb060':null);endFish('Удочка смотана');return}
 switch(F.st){
  case'wait':{F.early++;F.st='wait';F.t=0;F.wait=2+rnd()*3;genNibs();F.tw=1.4;snd.early();G.addText(F.bx,F.by-16,'Рано!','#ff9a8a',13);ring(F.bx,F.by,12,.5,F.lava?'#ffb060':null);break}
  case'bite':{F.st='reel';F.t=0;snd.hook();const d=FISH[F.kind].diff;F.R={d,z:.32,zv:0,zs:.36-.13*d,f:.36,fv:0,ft:.6,tt:.5,dash:0,prog:.3,ov:false,ck:0,shake:0,hint:S.caught<3,
   label:d>=.8?'Что-то невероятное!':d>=.55?'Крупная добыча!':d>=.28?'Сильная рыба':'Клюёт!'};break}
  case'reel':{const R=F.R;R.zv=Math.min(R.zv+.62,1.6);break}
  case'card':if(F.t>.35)endFish();break}}
function updFish(dt){const P=G.P;
 if(P.dead){endFish();return}
 if(P.hp<F.hp-.5&&F.st!=='card'&&F.st!=='land'){snd.snap();endFish('Рыбалку прервали','#ff9a8a');return}
 F.hp=P.hp;F.t+=dt;F.tw=Math.max(0,F.tw-dt*3);const t=F.t;
 switch(F.st){
  case'cast':{F.ra=t<.28?lerp(-1,-2.5,easeIO(t/.28)):t<.42?lerp(-2.5,-.45,(t-.28)/.14):lerp(-.45,-.75,clamp((t-.42)/.3,0,1));
   if(t<.38){const[tx,ty]=rodTip();F.bx=tx;F.by=P.y;F.bz=P.y*ISO-ty-7;F.b0x=F.bx;F.b0y=F.by;F.b0z=F.bz}
   else{const k=clamp((t-.38)/.42,0,1);F.bx=lerp(F.b0x,F.tx,k);F.by=lerp(F.b0y,F.ty,k);F.bz=lerp(F.b0z,0,k)+Math.sin(k*Math.PI)*46;
    if(k>=1){F.st='wait';F.t=0;F.bz=0;snd.plop(F.lava);ring(F.tx,F.ty,16,.9,F.lava?'#ffb060':null);G.burst(F.tx,F.ty,F.lava?'fire':'cool',6,70,true,2.2,4)}}
   break}
  case'wait':{F.ra=-.8+Math.sin(G.time*1.3)*.03+F.tw*.06;F.bx=F.tx;F.by=F.ty;F.bz=Math.sin(G.time*2.6)*.8-F.tw*2.6;
   if(F.ni<F.nib.length&&t>=F.nib[F.ni]){F.ni++;F.tw=1;snd.nib();ring(F.tx,F.ty,8,.6,F.lava?'#ffb060':null)}
   if(t>=F.wait){F.st='bite';F.t=0;F.kind=rollFish(F.lava,F.bait);snd.bite();ring(F.tx,F.ty,18,.8,F.lava?'#ffb060':null);ring(F.tx,F.ty,9,.5,F.lava?'#ffd27a':null);
    G.burst(F.tx,F.ty,F.lava?'fire':'cool',10,120,true,2.6,4);G.burst(F.tx,F.ty,F.lava?'#ffb060':'#d8f2ff',6,90,false,2,6);try{navigator.vibrate&&navigator.vibrate(35)}catch{}}
   break}
  case'bite':{F.ra=-.5+Math.sin(t*40)*.04;F.bz=-3+Math.sin(t*30)*1;F.bend=.6;
   if(t>.62){F.st='wait';F.t=0;F.wait=1.8+rnd()*3.5;genNibs();snd.early();G.addText(F.bx,F.by-16,'Сорвалась','#b8c4c0',13)}
   break}
  case'reel':updReel(dt);break;
  case'land':{F.ra=lerp(-.9,-1.7,clamp(t/.3,0,1));if(t>=.5){F.st='card';F.t=0;landFish()}break}
  case'card':{F.ra=-1.5;if(t>=2.4)endFish();break}}}
function easeIO(x){return x<.5?2*x*x:1-(-2*x+2)**2/2}
function updReel(dt){const R=F.R,d=R.d,hold=holding();
 R.zv+=((hold?3.4:0)-1.55)*dt;R.zv=clamp(R.zv,-1.8,1.8);R.z+=R.zv*dt;const lo=R.zs/2,hi=1-R.zs/2;
 if(R.z<lo){R.z=lo;if(R.zv<0)R.zv=-R.zv*.3}if(R.z>hi){R.z=hi;if(R.zv>0)R.zv=-R.zv*.25}
 R.tt-=dt;if(R.tt<=0){const far=rnd()<.35+d*.4;R.ft=far?(R.f>.5?.04+rnd()*.3:.66+rnd()*.3):clamp(R.f+(rnd()-.5)*.5,.04,.96);R.tt=lerp(1.3,.5,d)*(.6+rnd()*.8);if(rnd()<d*.5){R.dash=.32;R.shake=.25}}
 R.dash=Math.max(0,R.dash-dt);R.shake=Math.max(0,R.shake-dt);
 const sp=lerp(.3,.95,d)*(R.dash>0?1.7:1),want=clamp((R.ft-R.f)*4,-sp,sp);R.fv=lerp(R.fv,want,1-Math.exp(-dt*6));R.f=clamp(R.f+R.fv*dt+Math.sin(G.time*13)*.0025*d,.02,.98);
 R.ov=Math.abs(R.f-R.z)<R.zs/2;R.prog+=R.ov?(.32-.06*d)*dt:-(.13+.1*d)*dt;
 R.ck-=dt;if(R.ov&&R.ck<=0){R.ck=.14;snd.click()}
 const ux=F.ex-F.tx,uy=F.ey-F.ty,ul=hyp(ux,uy)||1,pull=clamp(R.prog,0,1)*.65;
 F.bx=F.tx+ux*pull+(-uy/ul)*(R.f-.5)*46;F.by=F.ty+uy*pull+(ux/ul)*(R.f-.5)*46;F.bz=-1+Math.sin(G.time*20)*.8;
 if(!G.inPond(F.bx,F.by,-6)){F.bx=lerp(F.bx,F.tx,.5);F.by=lerp(F.by,F.ty,.5)}
 F.ra=-.95+Math.sin(G.time*(R.ov?28:12))*.035+(hold?-.1:0);F.bend=R.ov?.9:.5;
 if(rnd()<dt*(R.ov?7:3))ring(F.bx,F.by,7,.45,F.lava?'#ffb060':null);
 if(R.prog>=1){F.st='land';F.t=0;F.bx0=F.bx;F.by0=F.by;snd.plop(F.lava);G.burst(F.bx,F.by,F.lava?'fire':'cool',12,140,true,2.6,6);G.burst(F.bx,F.by,F.lava?'#ffb060':'#d8f2ff',8,110,false,2.2,8);ring(F.bx,F.by,18,.8,F.lava?'#ffb060':null)}
 else if(R.prog<=0){snd.snap();ring(F.bx,F.by,16,.7,F.lava?'#ffb060':null);G.burst(F.bx,F.by,F.lava?'fire':'cool',8,100,true,2.4,4);endFish('Сорвалась!','#ff9a8a')}}
function landFish(){const k=F.kind,f=FISH[k],P=G.P;
 let w=lerp(f.w[0],f.w[1],Math.pow(rnd(),1.7))*(F.bait?1.1:1)*(1+G.cycle*.1);w=Math.round(w*100)/100;F.w=w;
 const r=S.fish[k];F.first=!r;F.rec=!!r&&w>r.best;S.fish[k]={n:(r?r.n:0)+1,best:Math.max(r?r.best:0,w)};S.caught++;
 F.big=!S.big||w>S.big.w;if(F.big)S.big={k,w};
 G.give(k,1);snd.catch(f.diff>=.55||F.rec);G.burst(P.x,P.y,f.glow||'gold',f.diff>=.55?18:9,140,true,2.6,50);checkAch();G.save()}
const fmtW=w=>w.toFixed(2).replace('.',',')+' кг';

/* ---------- dice ---------- */
let D=null,diceOpen=false,diceGen=0;
const dsum=a=>a[0]+a[1];
const roll=()=>1+(rnd()*6|0);
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function dieHTML(v,btn,i,cls=''){const on=PIPS[v]||[],rot=D&&D.rolling&&D.rolling.includes(btn?'p'+i:'o'+i)?` style="transform:rotate(${(rnd()*50-25)|0}deg) translateY(${(rnd()*-6)|0}px)"`:'';
 let s='';for(let k=0;k<9;k++)s+=on.includes(k)?'<i class="on"></i>':'<i></i>';
 return btn?`<button class="fn-die ${cls}" data-fn="rr" data-i="${i}"${D.ph==='decide'?'':' disabled'}${rot}>${s}</button>`:`<div class="fn-die op ${cls}"${rot}>${s}</div>`}
function diceHTML(){if(!D)return'';const g=gam?gam.d:GAMB[0],ph=D.ph,show=ph!=='bet'||D.res;
 const os=D.oShown?dsum(D.o):'—',ps=D.pShown?dsum(D.p):'—';
 let mid='';
 if(ph==='bet'){const bets=[5,10,25,50],gold=G.P.gold;
  mid=`${D.res?`<div class="fn-res ${D.res.c}">${D.res.t}</div>`:''}<div class="seg fn-bets">${bets.map(b=>`<button data-fn="bet" data-v="${b}" class="${D.bet===b?'on':''}"${gold<b?' disabled':''}>${b}</button>`).join('')}</div>
  <button class="fn-go" data-fn="go"${gold<D.bet||gold<5?' disabled':''}>${gold<5?'Нет золота':`${D.res?'Ещё раз':'Бросить'} · ${D.bet} золота`}</button><small class="fn-tip">Выше сумма — ставка ×2, ничья — ставка назад. Один переброс за игру.</small>`}
 else if(ph==='decide')mid=`<small class="fn-tip fn-hl">Коснитесь кости, чтобы перебросить её — один раз</small><button class="fn-go" data-fn="keep">Оставить · ${dsum(D.p)}</button>`;
 else mid=`<small class="fn-tip">${ph==='orr'?'Соперник перебрасывает…':ph==='opp'?'Бросок соперника…':'Кости катятся…'}</small><button class="fn-go" disabled>Ставка · ${D.stake}</button>`;
 return`<div class="fn-dice"><p class="fn-say">«${D.line}»</p>
 <div class="fn-tbl"><div class="fn-side"><small>${g.name}</small><div class="fn-dd">${show&&D.oShown?dieHTML(D.o[0],0,0,D.oRe===0?'re':'')+dieHTML(D.o[1],0,1,D.oRe===1?'re':''):'<div class="fn-die ghost"></div><div class="fn-die ghost"></div>'}</div><b>${os}</b></div>
 <div class="fn-side me"><small>Вы</small><div class="fn-dd">${show&&D.pShown?dieHTML(D.p[0],1,0,D.pRe===0?'re':'')+dieHTML(D.p[1],1,1,D.pRe===1?'re':''):'<div class="fn-die ghost"></div><div class="fn-die ghost"></div>'}</div><b>${ps}</b></div></div>
 <div class="fn-ctl">${mid}</div><div class="fn-st">Золото <b>${G.P.gold}</b> · Победы <b>${S.dice.w}</b> · Поражения <b>${S.dice.l}</b></div></div>`}
function rerender(){if(diceOpen&&G.sheetOpen)G.renderSheet()}
function animDice(keys,steps,done){const gen=diceGen;D.rolling=keys;let k=0;const step=()=>{if(!D||gen!==diceGen)return;k++;for(const key of keys){const a=key[0]==='p'?D.p:D.o;a[+key[1]]=roll()}snd.dice();
  if(k<steps){rerender();setTimeout(step,60+k*14)}else{D.rolling=null;done();rerender()}};step()}
function openDice(){if(cap||T)return;const g=gam.d;if(G.P.gold<5){G.dialog(g.name,pick(LINES.broke));return}
 const bets=[50,25,10,5];let bet=S.dice.bet||10;if(G.P.gold<bet)bet=bets.find(b=>b<=G.P.gold)||5;
 D={ph:'bet',bet,stake:0,p:[1,1],o:[1,1],pShown:false,oShown:false,pRe:-1,oRe:-1,rolling:null,res:null,line:pick(LINES.greet)};diceOpen=true;diceGen++;
 G.openPanel({title:g.name,html:diceHTML,click:diceClick,close:diceClose})}
function diceClick(b){if(!D)return false;const fn=b.dataset.fn;
 if(fn==='bet'&&D.ph==='bet'){D.bet=+b.dataset.v;S.dice.bet=D.bet;return}
 if(fn==='go'&&D.ph==='bet'){if(!G.take('gold',D.bet)){snd.early();return}D.stake=D.bet;D.res=null;D.ph='roll';D.pRe=D.oRe=-1;D.oShown=false;D.pShown=true;D.line=pick(['Ну, с богом.','Бросай, не тяни.','Кости — на стол!']);
  const fp=[roll(),roll()];animDice(['p0','p1'],7,()=>{D.p[0]=fp[0];D.p[1]=fp[1];if(dsum(D.p)===12){D.line='Две шестёрки? Ну-ну…';oppTurn()}else D.ph='decide'});rerender();return false}
 if(fn==='rr'&&D.ph==='decide'){const i=+b.dataset.i;D.pRe=i;D.ph='roll';D.line=pick(LINES.yourRe);const v=roll();animDice(['p'+i],6,()=>{D.p[i]=v;oppTurn()});rerender();return false}
 if(fn==='keep'&&D.ph==='decide'){oppTurn();return}
 return false}
function oppTurn(){D.ph='opp';D.oShown=true;const fo=[roll(),roll()];
 animDice(['o0','o1'],7,()=>{D.o[0]=fo[0];D.o[1]=fo[1];
  if(dsum(D.o)<dsum(D.p)){const i=D.o[0]<=D.o[1]?0:1;D.oRe=i;D.ph='orr';D.line=pick(LINES.myRe);const v=roll();setTimeout(()=>{if(!D||D.ph!=='orr')return;animDice(['o'+i],6,()=>{D.o[i]=v;settle()});rerender()},380)}
  else settle()});rerender()}
function settle(){if(!D||D.ph==='bet')return;const ps=dsum(D.p),os=dsum(D.o),b=D.stake,d=S.dice;
 if(ps>os){G.give('gold',b*2,true);d.w++;d.streak++;d.best=Math.max(d.best,d.streak);d.net+=b;D.res={c:'win',t:`Победа · +${b} золота`};D.line=pick(LINES.win);G.sfx('coin')}
 else if(ps<os){d.l++;d.streak=0;d.net-=b;D.res={c:'lose',t:`Проигрыш · −${b} золота`};D.line=pick(LINES.lose);G.sfx('deny')}
 else{G.give('gold',b,true);d.t++;D.res={c:'tie',t:'Ничья · ставка возвращена'};D.line=pick(LINES.tie)}
 D.ph='bet';D.stake=0;if(G.P.gold<D.bet){const bb=[50,25,10,5].find(x=>x<=G.P.gold);if(bb)D.bet=bb}checkAch();G.save()}
function diceClose(){diceOpen=false;diceGen++;if(D&&D.ph!=='bet'){// resolve an unfinished game instantly
  if(D.rolling){for(const key of D.rolling){const a=key[0]==='p'?D.p:D.o;a[+key[1]]=roll()}D.rolling=null}
  if(!D.oShown||D.ph==='opp'){D.o=[roll(),roll()];if(dsum(D.o)<dsum(D.p)){const i=D.o[0]<=D.o[1]?0:1;D.o[i]=roll()}}
  settle();if(D.res)G.toast(`Кости: ${D.res.t}`)}D=null}

/* ---------- trial stone ---------- */
let T=null,trialN=0,trialDur=60;
function placeStone(){const Z=G.Z,R=G.rng(Z.seed*7+911),homes=G.enemies.filter(e=>typeof e.pack==='number').map(e=>[e.hx,e.hy]);
 for(let pass=0;pass<3;pass++)for(let i=0;i<500;i++){const x=260+R()*(G.WW-520),y=240+R()*(G.WH-480);
  if(hyp(x-Z.camp.x,y-Z.camp.y)<(pass<2?700:480)||hyp(x-Z.portal.x,y-Z.portal.y)<320||hyp(x-Z.bossAt.x,y-Z.bossAt.y)<(pass<2?560:420))continue;
  if(pass<2&&homes.some(h=>hyp(h[0]-x,h[1]-y)<(pass?360:450)))continue;
  if(G.inPond(x,y,pass<2?150:90)||!G.freeSpot(x,y,70))continue;
  let open=0;for(let k=0;k<8;k++){const a=k/8*TAU;if(G.freeSpot(x+Math.cos(a)*150,y+Math.sin(a)*150,0))open++}if(open<(pass<2?7:5))continue;
  return{x,y}}
 return{x:Z.camp.x+(Z.camp.x<G.WW/2?520:-520),y:Z.camp.y+(Z.camp.y<G.WH/2?260:-260)}}
function stoneAct(){if(cap||T)return;const best=S.trial[G.zoneId]|0,tr=tier(best);
 G.dialog('Камень испытаний',`Древний камень гудит под ладонью. Продержитесь ${trialDur} секунд в круге и сразите как можно больше врагов. Бронза — ${TIERS[0]}, серебро — ${TIERS[1]}, золото — ${TIERS[2]} очков.${best?` Ваш рекорд здесь: ${best} (${MEDAL[tr].toLowerCase()}).`:''}`,[{label:'Начать испытание',act:startTrial}])}
function startTrial(){if(T||cap||G.P.dead)return;T={t:trialDur,cd:3.2,beat:4,score:0,kills:0,wave:0,next:0,pack:'fun_trial_'+(++trialN),warn:0,pop:0};snd.gong();ring(stone.x,stone.y,120,1,G.Z.pal.accent)}
function trialTypes(){const out=[];for(const pk of G.Z.packs)for(const t of pk)out.push(t);return out}
function spawnWave(){const n=Math.min(2+(T.wave>>1),5),alive=trialAlive(),room=Math.max(0,8-alive),types=trialTypes(),P=G.P;T.wave++;
 for(let i=0;i<Math.min(n,room);i++){let x=0,y=0;for(let k=0;k<12;k++){const a=rnd()*TAU,r=230+rnd()*100;x=stone.x+Math.cos(a)*r;y=stone.y+Math.sin(a)*r;if(!G.inPond(x,y,30)&&hyp(x-P.x,y-P.y)>160&&x>80&&y>80&&x<G.WW-80&&y<G.WH-80)break}
  let ty=types[rnd()*types.length|0];if(T.wave<2&&ET_HEAVY(ty))ty=types.find(t=>!ET_HEAVY(t))||ty;
  const e=G.spawnEnemy(ty,x,y,T.pack);if(!e)continue;e.summoned=true;e.funTrial=1;e.hx=stone.x;e.hy=stone.y;e.st='chase';e.cd=.8+rnd()*.7;
  if(T.wave%3===0&&i===0){e.hp=e.max*=1.8;e.elite=true}
  G.burst(x,y,G.Z.pal.accent,14,150,true,3,20);ring(x,y,30,.6,G.Z.pal.accent)}
 snd.spawn();T.next=7.5}
const ET_HEAVY=t=>G.ET[t]&&G.ET[t].heavy;
function trialAlive(){let n=0;for(const e of G.enemies)if(e.funTrial&&!e.dead)n++;return n}
function clearTrialEnemies(){for(const e of G.enemies)if(e.funTrial&&!e.dead){e.dead=.001;G.burst(e.x,e.y,'violet',10,120,true,2.6,24)}}
function updTrial(dt){const P=G.P;
 if(T.cd>0){const b=Math.ceil(T.cd);T.cd-=dt;if(b!==T.beat&&b<=3){T.beat=b;snd.beep(false)}if(T.cd<=0){snd.beep(true);G.sfx('boss');spawnWave()}}
 else{T.t-=dt;T.next-=dt;if(T.next<=0||(trialAlive()<=1&&T.next<6))spawnWave();if(T.t<=0){endTrial(true);return}}
 T.pop=Math.max(0,T.pop-dt*3);const d=hyp(P.x-stone.x,P.y-stone.y);T.warn=d>330?Math.min(1,T.warn+dt*4):Math.max(0,T.warn-dt*4);
 if(d>400)endTrial(false,'Вы покинули круг · испытание прервано')}
function trialKill(e){const w=(TRIAL_W[e.type]||2)*(e.elite?2:1);T.score+=w;T.kills++;T.pop=1;G.addText(e.x,e.y-70,'+'+w,GOLD,15)}
function endTrial(ok,msg){const t=T;T=null;if(!t)return;clearTrialEnemies();
 if(!ok){if(msg){G.toast(msg);G.sfx('deny')}return}
 const z=G.zoneId,score=t.score,tr=tier(score),prev=S.trial[z]|0,newBest=score>prev;if(newBest)S.trial[z]=score;
 const zm=(1+G.Z.i*.5)*(1+G.cycle*.5),gold=Math.round([0,25,50,100][tr]*zm),xp=Math.round([0,30,70,140][tr]*zm),pots=[0,0,1,2][tr],map=tr===3&&(tier(prev)<3||rnd()<.35);
 const rew=[];if(gold){G.give('gold',gold,true);rew.push(`${gold} золота`)}if(xp){G.gainXP(xp);rew.push(`${xp} опыта`)}if(pots){G.give('pot',pots,true);rew.push(pots>1?`${pots} зелья`:'зелье')}if(map){G.give('map',1,true);rew.push('карта сокровищ')}
 if(tr){G.sfx('lvl');G.burst(G.P.x,G.P.y,'gold',24,180,true,3,40)}else G.sfx('deny');
 ring(stone.x,stone.y,140,1.1,tr?MEDAL_C[tr]:G.Z.pal.accent);checkAch();G.save();
 setTimeout(()=>{if(G.P.dead)return;G.dialog('Камень испытаний',tr?`Счёт ${score} · ${MEDAL[tr].toLowerCase()}${newBest&&prev?' · новый рекорд!':''}. Награда: ${rew.join(', ')}.`:`Счёт ${score}. Камень молчит — для бронзы нужно ${TIERS[0]} очков.`,[],tr?'Забрать':'Ещё попробую')},450)}

/* ---------- treasure maps ---------- */
let Dg=null;
function pickDigSpot(){const Z=G.Z;for(let i=0;i<400;i++){const x=220+rnd()*(G.WW-440),y=200+rnd()*(G.WH-400);
  if(hyp(x-Z.camp.x,y-Z.camp.y)<520||hyp(x-Z.portal.x,y-Z.portal.y)<220||hyp(x-Z.bossAt.x,y-Z.bossAt.y)<330)continue;
  if(stone&&hyp(x-stone.x,y-stone.y)<140)continue;if(G.inPond(x,y,50)||!G.freeSpot(x,y,26))continue;return{x,y}}
 return{x:Z.camp.x+(Z.camp.x<G.WW/2?360:-360),y:Z.camp.y}}
function useMap(){if(S.dig||!G.take('map',1))return false;const s=pickDigSpot();S.dig={z:G.zoneId,x:Math.round(s.x),y:Math.round(s.y)};G.sfx('quest');G.save();return true}
function startDig(){if(cap||T||!S.dig||S.dig.z!==G.zoneId)return;const P=G.P,s=S.dig,side=P.x<s.x?-1:1;
 Dg={st:'dig',n:0,need:3+(rnd()*3|0),anim:0,t:0,hp:P.hp,sx:s.x+side*24,sy:s.y+4,x:s.x,y:s.y,loot:null};P.dir=Math.atan2(s.y-P.y,s.x-P.x);grab('dig')}
function digInput(k){if(k==='dodge'||k==='cancel'){if(Dg.st==='dig'){Dg=null;release()}return}
 if(Dg.st!=='dig'||Dg.anim>.12)return;Dg.n++;Dg.anim=.26;snd.dig();G.burst(Dg.x,Dg.y,'#5a4030',9,110,false,3,4);G.burst(Dg.x,Dg.y,'#8a6a48',5,80,false,2.4,6);
 if(Dg.n>=Dg.need){Dg.st='chest';Dg.t=0;snd.chest();ring(Dg.x,Dg.y,40,.8,GOLD)}}
function updDig(dt){const P=G.P;if(P.dead){Dg=null;release();return}
 if(Dg.st==='dig'&&P.hp<Dg.hp-.5){Dg=null;release();G.addText(P.x,P.y-70,'Копать мешают','#ff9a8a',13);return}Dg.hp=P.hp;
 Dg.anim=Math.max(0,Dg.anim-dt);Dg.t+=dt;
 if(Dg.st==='dig'){const k=1-Math.exp(-dt*10);P.x=lerp(P.x,Dg.sx,k);P.y=lerp(P.y,Dg.sy,k);P.dir=Math.atan2(Dg.y-P.y,Dg.x-P.x)}
 else if(Dg.st==='chest'){if(!Dg.loot&&Dg.t>=.85){Dg.loot=1;openChest()}if(Dg.t>=2){holes.push({x:Dg.x,y:Dg.y});Dg=null;release()}}}
function openChest(){const zm=(1+G.Z.i*.6)*(1+G.cycle*.5),out=[['gold',Math.round((35+rnd()*55)*zm)]];
 const pool=[[G.P.pot<5?'pot':'gold',G.P.pot<5?1:20,3],['herb',3,2],['ore',2,2],['wood',3,1.2],['fish_gold',1,.35]];
 for(const k of['shard','core','silk','spice','elixir_str','elixir_def','elixir_spd','bait'])if(G.ITEM[k])pool.push([k,k==='bait'?3:1,1]);
 for(let r=0;r<2&&pool.length;r++){let sum=0;for(const p of pool)sum+=p[2];let x=rnd()*sum,i=0;for(;i<pool.length-1;i++){x-=pool[i][2];if(x<=0)break}out.push([pool[i][0],pool[i][1]]);pool.splice(i,1)}
 if(rnd()<.12)out.push(['map',1]);
 S.dig=null;S.digs++;out.forEach(([k,n],i)=>setTimeout(()=>G.give(k,n),i*260));
 G.burst(Dg.x,Dg.y,'gold',22,170,true,3,18);G.sfx('coin');checkAch();G.save()}

/* ---------- world drawing ---------- */
const gamO={x:0,y:0,draw:c=>drawGambler(c)},tabO={x:0,y:0,draw:c=>drawTable(c)},stoneO={x:0,y:0,draw:c=>drawStone(c)},rodO={x:0,y:0,draw:c=>drawRod(c)},bobO={x:0,y:0,draw:c=>drawBob(c)},chestO={x:0,y:0,draw:c=>drawChest(c)},shovO={x:0,y:0,draw:c=>drawShovel(c)};
function drawGambler(c){const g=gam,x=g.x,y=g.y*ISO,o=g.o,P=G.P;
 o.face=hyp(P.x-g.x,P.y-g.y)<260?(P.x>g.x?1:-1):-g.s;const f=o.face;
 c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y,21,6.5,0,0,TAU);c.fill();
 o.x=x;o.y=(y-12)/ISO;G.humanoid(o,g.d.look,.9);
 const bob=Math.sin(G.time*2.1+o.x*.01)*.7,hx=x+f,hy=y-12-45+bob;
 c.fillStyle=g.d.hat;c.beginPath();c.ellipse(hx,hy-6,12.5,3.4,0,0,TAU);c.fill();c.beginPath();c.moveTo(hx-7,hy-6);c.lineTo(hx-5.5,hy-15);c.quadraticCurveTo(hx,hy-17,hx+5.5,hy-15);c.lineTo(hx+7,hy-6);c.closePath();c.fill();
 c.fillStyle=g.d.band;c.fillRect(hx-6.6,hy-9,13.2,2);
 c.fillStyle='#5a3d26';c.fillRect(x-14,y-18,28,18);c.fillStyle='#74512f';c.fillRect(x-14,y-20,28,3);c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1;c.beginPath();c.moveTo(x-14,y-10);c.lineTo(x+14,y-10);c.moveTo(x-6,y-17);c.lineTo(x-6,y);c.moveTo(x+6,y-17);c.lineTo(x+6,y);c.stroke();
 c.fillStyle=g.d.look.leg;c.fillRect(f>0?x:x-12,y-22,12,5);c.fillRect(f>0?x+8:x-12,y-20,4.5,18);c.fillStyle='#1d1612';c.fillRect(f>0?x+7:x-14,y-3,7,3);
 if(G.useTarget&&G.useTarget.o===g){c.strokeStyle=`rgba(232,194,122,${.55+Math.sin(G.time*6)*.25})`;c.lineWidth=2;c.beginPath();c.ellipse(x-g.s*14,y+2,40,13,0,0,TAU);c.stroke()}}
function drawTable(c){const t=table,x=t.x,y=t.y*ISO;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y,17,5.5,0,0,TAU);c.fill();
 c.fillStyle='#4e3420';c.fillRect(x-13,y-15,26,15);c.fillStyle='#6b4a2c';c.beginPath();c.ellipse(x,y-15,13,4.5,0,0,TAU);c.fill();c.strokeStyle='#2e2016';c.lineWidth=1.4;c.beginPath();c.moveTo(x-13,y-9);c.lineTo(x+13,y-9);c.moveTo(x-13,y-4);c.lineTo(x+13,y-4);c.stroke();
 const a=t.anim>0?t.anim:0;for(let i=0;i<2;i++){const dx=x-6+i*7+(a?Math.sin(a*30+i)*2:0),dy=y-17-(a?Math.abs(Math.sin(a*14+i*2))*6:0);c.fillStyle='#efe6d2';c.fillRect(dx-2.4,dy-2.4,4.8,4.8);c.fillStyle='#2a1d14';c.fillRect(dx-.6,dy-.6,1.2,1.2)}
 const lx=x-8*gam.s,ly=y-16;c.fillStyle='#2a221c';c.fillRect(lx-3.5,ly-11,7,10);c.fillStyle='#ffcf7a';c.fillRect(lx-2.3,ly-9.5,4.6,7);c.strokeStyle='#2a221c';c.lineWidth=1.2;c.beginPath();c.moveTo(lx-2,ly-11);c.quadraticCurveTo(lx,ly-15,lx+2,ly-11);c.stroke()}
function lanternPos(){return[table.x-8*gam.s,table.y*ISO-22]}
function stoneSprite(){const Z=G.Z;return G.sprite(`fun:${G.zoneId}:stone`,{w:90,h:130,ax:45,ay:108},g=>{const b=Z.pal.rock[0],l=Z.pal.rock[1];
 g.fillStyle='rgba(0,0,0,.32)';g.beginPath();g.ellipse(4,0,36,11,0,0,TAU);g.fill();
 g.fillStyle=G.shade(b,-.3);g.beginPath();g.ellipse(0,-2,31,9.5,0,0,TAU);g.fill();g.fillStyle=G.shade(b,-.08);g.beginPath();g.ellipse(0,-5,28,8,0,0,TAU);g.fill();
 const gr=g.createLinearGradient(-18,0,18,0);gr.addColorStop(0,l);gr.addColorStop(.5,b);gr.addColorStop(1,G.shade(b,-.45));g.fillStyle=gr;
 g.beginPath();g.moveTo(-16,-5);g.lineTo(-19,-62);g.lineTo(-10,-86);g.lineTo(5,-92);g.lineTo(17,-72);g.lineTo(16,-5);g.quadraticCurveTo(0,1,-16,-5);g.fill();
 g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.moveTo(-19,-62);g.lineTo(-10,-86);g.lineTo(-4,-88);g.lineTo(-8,-6);g.lineTo(-16,-5);g.closePath();g.fill();
 g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=2;g.beginPath();g.arc(0,-50,9,0,TAU);g.stroke();g.beginPath();g.moveTo(0,-70);g.lineTo(0,-62);g.moveTo(-6,-33);g.lineTo(6,-33);g.moveTo(-4,-27);g.lineTo(4,-27);g.stroke();
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.2;g.beginPath();g.moveTo(10,-80);g.lineTo(6,-70);g.lineTo(9,-62);g.stroke()},2)}
function drawStone(c){const x=stone.x,y=stone.y*ISO;G.blit(stoneSprite(),x,y,1);const tr=tier(S.trial[G.zoneId]|0);
 if(tr){const my=y-104+Math.sin(G.time*2)*2;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(x,my+1,6,0,TAU);c.fill();c.fillStyle=MEDAL_C[tr];c.beginPath();c.arc(x,my,5.5,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.5)';c.fillRect(x-2,my-3,2,2)}
 if(G.useTarget&&G.useTarget.o===stone){c.strokeStyle=`rgba(232,194,122,${.55+Math.sin(G.time*6)*.25})`;c.lineWidth=2;c.beginPath();c.ellipse(x,y,38,13,0,0,TAU);c.stroke()}}
function drawRod(c){if(!F)return;const P=G.P,f=P.face,hx=P.x+7*f,hy=P.y*ISO-27,[tx,ty]=rodTip();
 const bsx=F.bx,bsy=F.by*ISO-F.bz;let cx=(hx+tx)/2,cy=(hy+ty)/2;if(F.bend){const dx=bsx-tx,dy=bsy-ty,l=hyp(dx,dy)||1;cx+=dx/l*F.bend*9;cy+=dy/l*F.bend*9}
 c.lineCap='round';c.strokeStyle='#3a2616';c.lineWidth=2.6;c.beginPath();c.moveTo(hx,hy);c.quadraticCurveTo(cx,cy,tx,ty);c.stroke();c.strokeStyle='#9a7448';c.lineWidth=1;c.stroke();
 c.fillStyle='#6d6a64';c.beginPath();c.arc(hx+f*4,hy+2,2.3,0,TAU);c.fill();
 if(F.st==='cast'&&F.t<.38){c.strokeStyle='rgba(235,235,225,.55)';c.lineWidth=.8;c.beginPath();c.moveTo(tx,ty);c.lineTo(tx,ty+7);c.stroke();bobber(c,tx,ty+8,F.lava);return}
 if(F.st==='land'||F.st==='card'){const k=F.st==='land'?clamp(F.t/.5,0,1):1,fx=lerp(F.bx0,P.x+f*6,k),fy=lerp(F.by0*ISO,P.y*ISO-70,k)-Math.sin(k*Math.PI)*40;
  c.strokeStyle='rgba(235,235,225,.55)';c.lineWidth=.8;c.beginPath();c.moveTo(tx,ty);c.lineTo(fx,fy-6);c.stroke();
  c.save();c.translate(fx,fy);c.rotate(F.st==='land'?k*7:Math.PI/2+Math.sin(G.time*14)*.25);drawFish(c,F.kind,Math.min(30,14+F.w*3),null,Math.sin(G.time*20)*2);c.restore();return}
 const sag=F.st==='wait'?14:F.st==='cast'?6:1.5,vib=F.st==='reel'?Math.sin(G.time*60)*1.2:0;
 c.strokeStyle='rgba(235,235,225,.6)';c.lineWidth=.8;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo((tx+bsx)/2+vib,(ty+bsy)/2+sag,bsx,bsy);c.stroke()}
function bobber(c,x,y,lava){if(lava){c.fillStyle='#2e2a2a';c.beginPath();c.arc(x,y,3.3,0,TAU);c.fill();c.fillStyle='#ffb050';c.fillRect(x-1,y-1,2,2)}else{c.fillStyle='#efe6d2';c.beginPath();c.arc(x,y,3.2,0,Math.PI);c.fill();c.fillStyle='#d6463a';c.beginPath();c.arc(x,y,3.2,Math.PI,TAU);c.fill()}c.strokeStyle='#2a1a14';c.lineWidth=1;c.beginPath();c.moveTo(x,y-3);c.lineTo(x,y-6);c.stroke()}
function drawBob(c){if(!F||(F.st==='cast'&&F.t<.38)||F.st==='land'||F.st==='card')return;const x=F.bx,y=F.by*ISO-F.bz;
 if(F.bz<-1.5){c.fillStyle=F.lava?'#2e2a2a':'#d6463a';c.beginPath();c.ellipse(x,F.by*ISO,2.6,1.2,0,0,TAU);c.fill();return}
 if(F.st!=='cast'){c.strokeStyle=F.lava?'rgba(255,190,110,.35)':'rgba(220,240,255,.3)';c.lineWidth=1;c.beginPath();c.ellipse(x,F.by*ISO+1,6,2.2,0,0,TAU);c.stroke()}
 bobber(c,x,y,F.lava)}
function drawChest(c){if(!Dg||Dg.st!=='chest')return;const x=Dg.x,y=Dg.y*ISO,k=clamp(Dg.t/.55,0,1),rise=G.easeOut(k)*10,open=clamp((Dg.t-.6)/.3,0,1);
 c.save();c.beginPath();c.rect(x-30,y-60,60,58+3);c.clip();
 c.fillStyle='#5a3a20';c.fillRect(x-11,y-rise-10+8,22,12);c.fillStyle='#e0b04a';c.fillRect(x-11,y-rise-6+8,22,2);c.fillRect(x-1.5,y-rise-10+8,3,12);
 c.save();c.translate(x-11,y-rise-10+8);c.rotate(-open*1.1);c.fillStyle='#6e4826';c.fillRect(0,-6,22,6);c.fillStyle='#e0b04a';c.fillRect(0,-6,22,1.6);c.restore();c.restore()}
function drawShovel(c){if(!Dg||Dg.st!=='dig')return;const P=G.P,f=P.face,hx=P.x+7*f,hy=P.y*ISO-26,a=Dg.anim/.26,lift=Math.sin(a*Math.PI)*12;
 const bx=Dg.x-f*3,by=Dg.y*ISO-2-lift;c.lineCap='round';c.strokeStyle='#5a3d26';c.lineWidth=2.6;c.beginPath();c.moveTo(hx-f*4,hy-8-lift*.4);c.lineTo(bx,by-6);c.stroke();
 c.fillStyle='#9aa0a4';c.beginPath();c.moveTo(bx-4,by-7);c.lineTo(bx+4,by-7);c.lineTo(bx+3,by+1);c.lineTo(bx,by+3);c.lineTo(bx-3,by+1);c.closePath();c.fill()}

/* ---------- overlay ---------- */
let objB=48,objT=0;
function objBottom(){if(G.time-objT>.5||G.time<objT){objT=G.time;const el=document.getElementById('obj');if(el){const r=el.getBoundingClientRect();objB=r.height?r.bottom:48}}return objB}
function drawReel(c,W,H){const R=F.R,P=G.P,s=toScreen(P.x,P.y),sx=s.x,sy=s.y,bh=Math.round(clamp(H*.44,150,240)),bw=36;
 let bx=Math.round(Math.min(W-96,sx+58)),by=Math.round(clamp(sy-34-bh/2,Math.max(78,objBottom()+40),H-bh-70));if(R.shake>0){bx+=Math.round((rnd()-.5)*4);by+=Math.round((rnd()-.5)*3)}
 const low=R.prog<.2;glass(c,bx-12,by-34,bw+46,bh+48,14,.66);if(low){rr(c,bx-12,by-34,bw+46,bh+48,14);c.strokeStyle=`rgba(224,96,90,${.4+Math.sin(G.time*14)*.3})`;c.lineWidth=1.5;c.stroke()}
 c.font=`700 11px ${FONT}`;c.textAlign='center';c.fillStyle=GOLD;c.fillText(R.label,bx+bw/2+8,by-14);
 const gr=c.createLinearGradient(0,by,0,by+bh);if(F.lava){gr.addColorStop(0,'#5a2410');gr.addColorStop(1,'#2a0e08')}else{gr.addColorStop(0,'#1f4a55');gr.addColorStop(1,'#0e2328')}rr(c,bx,by,bw,bh,9);c.fillStyle=gr;c.fill();
 c.save();rr(c,bx,by,bw,bh,9);c.clip();c.strokeStyle=F.lava?'rgba(255,170,90,.12)':'rgba(180,230,255,.1)';c.lineWidth=1;for(let i=1;i<6;i++){const yy=by+((i/6+G.time*.05)%1)*bh;c.beginPath();c.moveTo(bx+4,yy);c.lineTo(bx+bw-4,yy);c.stroke()}
 const zh=R.zs*bh,zy=by+(1-R.z)*bh-zh/2;rr(c,bx+2,zy,bw-4,zh,7);c.fillStyle=R.ov?'rgba(232,194,122,.42)':'rgba(232,194,122,.2)';c.fill();c.strokeStyle=R.ov?'#ffe2a0':GOLD;c.lineWidth=R.ov?2:1.4;c.stroke();
 const fy=by+(1-R.f)*bh,fk=FISH[F.kind];c.save();c.translate(bx+bw/2,fy);c.rotate(clamp(-R.fv*.6,-.6,.6)-Math.PI/2*0);drawFish(c,F.kind,26,fk.glow==='gold'?'#ffd36a':F.lava?'#ffe0b8':'#d4ecf2',Math.sin(G.time*16)*2);c.restore();c.restore();
 const px=bx+bw+10,pw=8;rr(c,px,by,pw,bh,4);c.fillStyle='rgba(0,0,0,.45)';c.fill();const ph=clamp(R.prog,0,1)*bh;if(ph>1){rr(c,px,by+bh-ph,pw,ph,4);c.fillStyle=R.prog<.3?'#e0605e':R.prog<.7?GOLD:'#9fe08a';c.fill()}
 if(R.hint&&F.t<4){c.globalAlpha=clamp(4-F.t,0,1);pill(c,'Держите или жмите — держите рыбу в рамке',W/2,Math.min(H-34,Math.max(sy+44,by+bh+30)),'#dfe7e2',12);c.globalAlpha=1}}
function drawCard(c,W,H){const P=G.P,s=toScreen(P.x,P.y),f=FISH[F.kind],w=236,h=84,x=Math.round(clamp(s.x-w/2,10,W-w-10)),y=Math.round(clamp(s.y+26,56,H-h-16)),a=clamp(F.t/.2,0,1)*clamp((2.4-F.t)/.3,0,1);
 c.globalAlpha=a;glass(c,x,y,w,h,16,.72);rr(c,x,y,w,h,16);c.strokeStyle=rgbaHex(f.color,.5);c.lineWidth=1.2;c.stroke();
 c.save();c.translate(x+46,y+h/2);c.rotate(-.15+Math.sin(G.time*3)*.05);drawFish(c,F.kind,62,null,Math.sin(G.time*8)*1.5);c.restore();
 c.textAlign='left';c.font=`700 15px ${FONT}`;c.fillStyle=f.color;c.fillText(f.name,x+90,y+28);c.font=`600 13px ${FONT}`;c.fillStyle='#eef2ee';c.fillText(fmtW(F.w),x+90,y+48);
 c.font=`600 11.5px ${FONT}`;c.fillStyle=F.first?'#9fe6ff':F.rec||F.big?'#9fe08a':'#9fb0aa';c.fillText(F.first?'Новый вид в коллекции':F.big&&S.caught>1?'Самая крупная рыба!':F.rec?'Новый рекорд вида!':`Цена ${f.price} золота`,x+90,y+67);c.globalAlpha=1}
const rgbaHex=(h,a)=>G.rgba(h,a);
function drawFishUI(c,W,H){const P=G.P,s=toScreen(P.x,P.y),sx=s.x,sy=s.y;
 if(F.st==='reel'){drawReel(c,W,H);return}if(F.st==='card'){drawCard(c,W,H);return}
 if(F.st==='bite'){const k=1+Math.sin(F.t*30)*.08,hy=sy-84*G.Zm;c.save();c.translate(sx,hy);c.scale(k,k);c.fillStyle='rgba(9,13,15,.6)';c.beginPath();c.arc(0,0,16,0,TAU);c.fill();c.fillStyle=GOLD;c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.fillStyle='#1d1508';c.font=`900 18px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('!',0,1);c.textBaseline='alphabetic';c.restore();
  pill(c,'Клюёт! Жмите!',W/2,Math.min(H-34,sy+44),GOLD,14);return}
 if(F.st==='wait'||F.st==='cast')pill(c,S.casts<4?'Ждите поклёвки — не спешите · уклон: смотать':'Ждите поклёвки',W/2,Math.min(H-34,sy+44),'#c9d4cf',12)}
function drawDigUI(c,W,H){const P=G.P,s=toScreen(P.x,P.y),sx=s.x,sy=s.y;if(Dg.st!=='dig')return;const n=Dg.need,y=sy-88*G.Zm;
 for(let i=0;i<n;i++){const x=sx+(i-(n-1)/2)*18;c.fillStyle='rgba(9,13,15,.6)';c.beginPath();c.arc(x,y,7,0,TAU);c.fill();c.fillStyle=i<Dg.n?GOLD:'rgba(255,255,255,.18)';c.beginPath();c.arc(x,y,4.6,0,TAU);c.fill()}
 pill(c,'Жмите, чтобы копать',W/2,Math.min(H-34,sy+44),'#c9d4cf',12)}
function drawTrialUI(c,W,H){const t=T,top=Math.round(objBottom()+8);
 if(t.cd>0){const n=Math.ceil(t.cd),fr=t.cd-Math.floor(t.cd),txt=t.cd>3?'Приготовьтесь':String(n),k=1+(fr>.75?(fr-.75)*2:0);c.save();c.translate(W/2,H*.36);c.scale(k,k);c.globalAlpha=clamp(fr*2.5,0,1);c.font=`800 ${t.cd>3?22:56}px ${FONT}`;c.textAlign='center';c.fillStyle='rgba(0,0,0,.5)';c.fillText(txt,2,3);c.fillStyle=GOLD;c.fillText(txt,0,0);c.restore();c.globalAlpha=1}
 else if(t.t>trialDur-1.2){c.globalAlpha=clamp((t.t-(trialDur-1.2))/.5,0,1);c.font=`800 48px ${FONT}`;c.textAlign='center';c.fillStyle='rgba(0,0,0,.5)';c.fillText('Бой!',W/2+2,H*.36+3);c.fillStyle='#ffe2a0';c.fillText('Бой!',W/2,H*.36);c.globalAlpha=1}
 const w=Math.min(240,W-40),h=40,x=Math.round((W-w)/2);glass(c,x,top,w,h,12,.55);
 const sec=Math.max(0,Math.ceil(t.cd>0?trialDur:t.t)),tl=`${sec/60|0}:${String(sec%60).padStart(2,'0')}`;
 c.textAlign='left';c.font=`800 16px ${FONT}`;c.fillStyle=sec<=10&&t.cd<=0?(Math.sin(G.time*10)>0?'#ff8a7a':'#ffd0c8'):'#eef2ee';c.fillText(tl,x+12,top+20);
 c.textAlign='center';c.font=`600 11px ${FONT}`;c.fillStyle='#9fb0aa';c.fillText('Испытание',x+w/2,top+18);
 const tr=tier(t.score);c.textAlign='right';c.font=`800 ${14+t.pop*3}px ${FONT}`;c.fillStyle=GOLD;c.fillText(String(t.score),x+w-12,top+20);
 if(tr){c.fillStyle=MEDAL_C[tr];c.beginPath();c.arc(x+w-12-c.measureText(String(t.score)).width-9,top+15,4.5,0,TAU);c.fill()}
 const bx=x+12,bw=w-24,by=top+29;rr(c,bx,by,bw,4,2);c.fillStyle='rgba(255,255,255,.1)';c.fill();const fw=clamp(t.score/TIERS[2],0,1)*bw;if(fw>1){rr(c,bx,by,fw,4,2);c.fillStyle=tr?MEDAL_C[tr]:GOLD;c.fill()}
 for(let i=0;i<3;i++){const mx=bx+TIERS[i]/TIERS[2]*bw;c.fillStyle=t.score>=TIERS[i]?MEDAL_C[i+1]:'rgba(255,255,255,.35)';c.beginPath();c.arc(Math.min(mx,bx+bw-2),by+2,3,0,TAU);c.fill()}
 if(t.warn>0){c.globalAlpha=t.warn;pill(c,'Вернитесь в круг!',W/2,top+h+18,'#ff9a8a',12.5);c.globalAlpha=1}}
function drawDigPointer(c,W,H){const s=S.dig,P=G.P;if(!s||s.z!==G.zoneId||P.dead)return;const p=toScreen(s.x,s.y),sx=p.x,sy=p.y;
 if(sx>10&&sx<W-10&&sy>30&&sy<H-10)return;const dx=sx-W/2,dy=sy-H/2,a=Math.atan2(dy,dx);let k=Infinity;const mL=46,mR=W-46,mT=78,mB=H-80;
 if(dx)k=Math.min(k,(dx>0?mR-W/2:mL-W/2)/dx);if(dy)k=Math.min(k,(dy>0?mB-H/2:mT-H/2)/dy);const px=W/2+dx*k,py=H/2+dy*k;
 c.save();c.translate(px,py);c.fillStyle='rgba(10,12,14,.55)';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.rotate(a);c.fillStyle='#d9b77a';c.beginPath();c.moveTo(17,0);c.lineTo(11,-5);c.lineTo(11,5);c.closePath();c.fill();c.rotate(-a);
 c.strokeStyle='#e06a4a';c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(-4,-4);c.lineTo(4,4);c.moveTo(4,-4);c.lineTo(-4,4);c.stroke();c.restore()}

/* ---------- trophies tab ---------- */
function tabHTML(){const fishN=FORDER.filter(k=>S.fish[k]).length;
 const cards=FORDER.map(k=>{const r=S.fish[k],f=FISH[k];return`<div class="fn-fc${r?'':' no'}"><img src="${fishIcon(k,!r)}" alt=""><b${r?` style="color:${f.color}"`:''}>${r?f.name:'???'}</b>${r?`${r.n} шт · ${fmtW(r.best)}`:k==='fish_ember'?'Только в лаве':'Не поймана'}</div>`}).join('');
 const d=S.dice,net=d.net>0?'+'+d.net:String(d.net).replace('-','−');
 const trials=ZIDS.map(z=>{const b=S.trial[z]|0,tr=tier(b);return`<div class="fn-tr"><span><i class="fn-medal" style="background:${MEDAL_C[tr]}"></i>${G.ZONES[z].name}</span><span>${b?`<b>${b}</b> · ${MEDAL[tr]}`:'<em>нет попыток</em>'}</span></div>`}).join('');
 const rift=ZIDS.map(z=>{const b=((G.dgs||{})[z]||{}).deep|0;return`<div class="fn-tr"><span>${G.ZONES[z].name}</span><span>${b?`этаж <b>${b}</b>`:'<em>не открыт</em>'}</span></div>`}).join('');
 const maps=G.count('map'),here=S.dig&&S.dig.z===G.zoneId,sub=S.dig?(here?'Клад отмечен на миникарте — найдите крест и копайте':`Клад ждёт: ${G.ZONES[S.dig.z].name}`):maps?'Откроет место клада в этой зоне':'Выпадает с врагов, с боссов — всегда';
 const done=ACH.filter(a=>S.ach[a.id]).length;
 const ach=ACH.map(a=>`<div class="fn-a${S.ach[a.id]?' on':''}"><b>${a.n}</b>${a.d}${!S.ach[a.id]&&a.p?` · ${a.p()}`:''}</div>`).join('');
 return`<div class="fn-tab"><div class="fn-h">Рыбалка · ${fishN}/6</div><div class="fn-fish">${cards}</div>
 <div class="fn-kv"><span>Поймано <b>${S.caught}</b></span>${S.big?`<span>Самая крупная <b>${FISH[S.big.k].name} · ${fmtW(S.big.w)}</b></span>`:''}${G.ITEM.bait?`<span>Наживка <b>${G.count('bait')}</b></span>`:''}</div>
 <div class="fn-h">Кости</div><div class="fn-kv"><span>Победы <b>${d.w}</b></span><span>Поражения <b>${d.l}</b></span><span>Ничьи <b>${d.t}</b></span><span>Итог <b>${net}</b></span><span>Лучшая серия <b>${d.best}</b></span></div>
 <div class="fn-h">Камень испытаний</div>${trials}<div class="fn-note">Бронза ${TIERS[0]} · серебро ${TIERS[1]} · золото ${TIERS[2]} очков</div>
 <div class="fn-h">Разлом · рекорд глубины</div>${rift}<div class="fn-note">Открывается за стражем подземелья. Каждый пятый этаж — страж, с этажа 6 можно начинать с контрольной точки.</div>
 <div class="fn-h">Карты сокровищ</div><div class="row"><div><b>Карта сокровищ · ${maps}</b><small>${sub}</small></div><button data-fn="map"${maps&&!S.dig?'':' disabled'}>Использовать</button></div>
 <div class="fn-h">Достижения · ${done}/${ACH.length}</div><div class="fn-ach">${ach}</div></div>`}
function tabClick(b){if(b.dataset.fn==='map'){if(useMap()){G.closeSheet();G.toast('Клад отмечен на карте');setTimeout(()=>{const s=S.dig;if(s&&s.z===G.zoneId)ring(s.x,s.y,40,1,GOLD)},50)}}}

const CSS=`.fn-h{margin:16px 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold)}.fn-tab>.fn-h:first-child{margin-top:2px}
.fn-fish{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.fn-fc{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:12px;padding:6px 4px 8px;text-align:center;font-size:11.5px;color:var(--mute);line-height:1.3}
.fn-fc img{width:56px;height:35px;display:block;margin:0 auto 3px}.fn-fc b{display:block;color:var(--ink);font-size:12.5px;line-height:1.2;min-height:15px}.fn-fc.no b{color:var(--mute)}
.fn-kv{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:13px;color:var(--mute)}.fn-kv b{color:var(--ink)}
.fn-tr{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid var(--line);font-size:13.5px}.fn-tr:first-of-type{border-top:0}.fn-tr em{color:var(--mute);font-style:normal;font-size:12.5px}
.fn-medal{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:8px;vertical-align:-1px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25)}
.fn-note{font-size:12px;color:#6f7f79;margin-top:2px}
.fn-ach{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.fn-a{padding:7px 9px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid var(--line);font-size:11.5px;color:#6f7f79;line-height:1.3}.fn-a b{display:block;font-size:12.5px;color:var(--mute);margin-bottom:1px}
.fn-a.on{border-color:rgba(232,194,122,.4);background:rgba(232,194,122,.07);color:var(--mute)}.fn-a.on b{color:var(--gold)}
.fn-say{margin:0 0 12px;color:#d5ddd8;font-style:italic;font-size:14.5px;line-height:1.45;min-height:42px}
.fn-tbl{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}
.fn-side{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:14px;padding:8px 6px 8px;text-align:center}.fn-side.me{border-color:rgba(232,194,122,.35)}
.fn-side small{display:block;color:var(--mute);font-size:12px;margin-bottom:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fn-side>b{display:block;margin-top:6px;font-size:21px;line-height:1.2}
.fn-dd{display:flex;justify-content:center;gap:10px;min-height:48px}
.fn-die{width:48px;height:48px;border-radius:10px;background:linear-gradient(#f4ecda,#d8cbae);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18),0 3px 8px rgba(0,0,0,.4);display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:7px;gap:1px}
.fn-die.op{background:linear-gradient(#e9d3c6,#c7a796)}.fn-die.ghost{background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px var(--line)}
.fn-die i{display:block;margin:auto;width:8px;height:8px;border-radius:50%}.fn-die i.on{background:#2a1d14}
.fn-die.re{box-shadow:inset 0 -3px 0 rgba(0,0,0,.18),0 0 0 2px rgba(232,194,122,.7)}
button.fn-die:not(:disabled){animation:fnPulse 1.1s ease-in-out infinite}@keyframes fnPulse{50%{box-shadow:inset 0 -3px 0 rgba(0,0,0,.18),0 0 0 3px rgba(232,194,122,.8),0 0 14px rgba(232,194,122,.5)}}
.fn-res{text-align:center;font-weight:700;font-size:16px;margin:0 0 10px}.fn-res.win{color:#9fe08a}.fn-res.lose{color:#e07a6a}.fn-res.tie{color:var(--gold)}
.fn-bets button{min-height:44px;font-size:15px}.fn-bets button:disabled{opacity:.3}
.fn-go{display:block;width:100%;min-height:48px;margin-top:8px;border-radius:12px;background:var(--gold);color:#1d1508;font-weight:700;font-size:15px}.fn-go:disabled{background:rgba(255,255,255,.08);color:var(--mute)}
.fn-tip{display:block;text-align:center;color:var(--mute);font-size:12.5px;margin:8px 0 0}.fn-hl{color:var(--gold);margin:0}
.fn-st{margin-top:12px;font-size:12.5px;color:var(--mute);text-align:center}.fn-st b{color:var(--ink)}
@media (max-height:500px) and (min-width:560px){.fn-dice{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 14px;align-items:start}.fn-say,.fn-st{grid-column:1/3}.fn-say{min-height:0;margin-bottom:10px;font-size:14px}.fn-tbl{margin:0}.fn-ctl .fn-res{margin-bottom:6px}.fn-ctl .fn-go{margin-top:6px}.fn-st{margin-top:8px}}`;

/* ---------- mod ---------- */
const M={id:'fun',name:'Развлечения',version:1,
 init(){
  for(const k of FORDER){const f=FISH[k];G.registerItem(k,{name:f.name,color:f.color,price:f.price,desc:k==='fish_ember'?'Живёт в лаве и не остывает.':k==='fish_gold'?'Говорят, приносит удачу.':'Свежий улов.',drawPick:(c,p)=>{c.rotate(-.25+Math.sin(G.time*3+p.ph)*.1);drawFish(c,k,k==='fish_eel'||k==='fish_pike'?19:15)}})}
  G.registerItem('map',{name:'Карта сокровищ',color:'#d9b77a',price:15,desc:'Отмечает место клада в текущей зоне.',drawPick:c=>drawMapPick(c)});
  G.addTab({id:'fun',label:'Трофеи',html:tabHTML,click:tabClick});
  try{const st=document.createElement('style');st.id='fn-style';st.textContent=CSS;document.head.appendChild(st)}catch{}
  const skip=t=>t&&t.closest&&t.closest('.dodge,#menuBtn,#sheet,#dialog');
  addEventListener('pointerdown',e=>{if(cap&&!skip(e.target))holdIds.add(e.pointerId)},true);
  const up=e=>holdIds.delete(e.pointerId);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
  addEventListener('keydown',e=>{if(cap&&(e.code==='KeyJ'||e.code==='Space'||e.code==='KeyE'||e.code==='Enter'))keyHold.add(e.code)},true);
  addEventListener('keyup',e=>keyHold.delete(e.code),true);addEventListener('blur',()=>{holdIds.clear();keyHold.clear()})},
 load(d){S=DEF();if(!d||typeof d!=='object')return;
  if(d.fish&&typeof d.fish==='object')for(const k of FORDER){const r=d.fish[k];if(r&&typeof r==='object'&&r.n>0)S.fish[k]={n:r.n|0,best:Math.max(0,+r.best||0)}}
  if(d.big&&FISH[d.big.k])S.big={k:d.big.k,w:Math.max(0,+d.big.w||0)};
  S.casts=Math.max(0,d.casts|0);S.caught=Math.max(0,d.caught|0);
  if(d.dice&&typeof d.dice==='object')for(const k in S.dice)if(d.dice[k]!=null)S.dice[k]=d.dice[k]|0;if(![5,10,25,50].includes(S.dice.bet))S.dice.bet=10;
  if(d.trial&&typeof d.trial==='object')for(const z of ZIDS)if(d.trial[z]>0)S.trial[z]=d.trial[z]|0;
  if(d.dig&&G.ZONES[d.dig.z]&&isFinite(d.dig.x)&&isFinite(d.dig.y))S.dig={z:d.dig.z,x:+d.dig.x,y:+d.dig.y};
  S.digs=Math.max(0,d.digs|0);if(d.ach&&typeof d.ach==='object')for(const a of ACH)if(d.ach[a.id])S.ach[a.id]=1;S.hint=d.hint?1:0},
 save(){return S},
 zone(){F=null;Dg=null;T=null;release();rings.length=0;holes=[];
  const Z=G.Z,C=Z.camp,s=Math.sign(Z.npc.x-C.x)||1,d=GAMB[Z.i%3];
  gam={x:C.x+s*125,y:C.y+145,s,d,o:{x:0,y:0,face:-s,moving:false,phase:0,flash:0},say:0};table={x:gam.x-s*34,y:gam.y+5,anim:0,next:3};
  G.addCollider(gam.x,gam.y,17);G.addCollider(table.x,table.y,14);
  const st=placeStone();stone={x:st.x,y:st.y};G.addCollider(stone.x,stone.y,22)},
 update(dt){
  if(cap&&!G.captured){cap=null;F=null;Dg=null}
  try{if(F)updFish(dt);if(Dg)updDig(dt);if(T)updTrial(dt)}catch(e){console.error('[mod fun] update',e);F=null;Dg=null;release()}
  for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;if(r.t>=r.life)rings.splice(i,1)}
  if(table){table.anim=Math.max(0,table.anim-dt);table.next-=dt;if(table.next<=0){table.next=4+rnd()*4;if(!diceOpen&&hyp(G.P.x-gam.x,G.P.y-gam.y)<700){table.anim=.6;if(hyp(G.P.x-gam.x,G.P.y-gam.y)<500)snd.dice()}}}
  if(gam&&!cap&&!T){const d=hyp(G.P.x-gam.x,G.P.y-gam.y);if(d<170&&G.time>gam.say){gam.say=G.time+25+rnd()*15;G.addText(gam.x,gam.y-78,pick(LINES.call),GOLD,12)}}},
 interact(cand){if(cap||T||G.P.dead)return;
  if(gam)cand(gam,92,'Сыграть в кости',openDice);
  if(stone)cand(stone,96,'Камень испытаний',stoneAct);
  if(S.dig&&S.dig.z===G.zoneId){digO.x=S.dig.x;digO.y=S.dig.y;cand(digO,66,'Копать',startDig,30)}
  const sh=findShore();if(sh)cand(sh,76,G.Z.ponds.some(p=>p===sh.p&&p.lava)?'Рыбачить в лаве':'Рыбачить',startFish,-14)},
 kill(e){if(e.funTrial&&T&&T.cd<=0)trialKill(e);if(e.boss||rnd()<.02)G.drop('map',1,e.x,e.y)},
 collect(k){if(k==='map'&&!S.hint){S.hint=1;setTimeout(()=>G.toast('Карта сокровищ · откройте «Трофеи» в меню'),300)}},
 delve(ev){if(ev==='clear'||ev==='floor'||ev==='rguard'||ev==='secret'||ev==='oath'||ev==='runes')checkAch()},
 die(){if(F){F=null}if(Dg){Dg=null}release();if(T)endTrial(false,'Испытание провалено')},
 ground(c,vis){const Z=G.Z;
  if(stone&&vis(stone.x,stone.y+60)){c.strokeStyle=G.rgba(Z.pal.accent,T?.28:.12);c.lineWidth=2;c.beginPath();c.ellipse(stone.x,stone.y*ISO,62,62*ISO,0,0,TAU);c.stroke();
   for(let i=0;i<10;i++){const a=i/10*TAU+.2;c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(stone.x+Math.cos(a)*62,(stone.y+Math.sin(a)*62)*ISO,4,2.2,0,0,TAU);c.fill()}}
  if(T&&stone){const warn=T.warn;c.save();c.setLineDash(DASH);c.lineDashOffset=-G.time*20;c.strokeStyle=warn>0?`rgba(255,110,90,${.35+warn*.4})`:G.rgba(Z.pal.accent,.32);c.lineWidth=3;c.beginPath();c.ellipse(stone.x,stone.y*ISO,400,400*ISO,0,0,TAU);c.stroke();c.restore()}
  for(const h of holes)if(vis(h.x,h.y)){c.fillStyle='rgba(20,12,8,.55)';c.beginPath();c.ellipse(h.x,h.y*ISO,13,5.5,0,0,TAU);c.fill();c.fillStyle='rgba(90,64,42,.6)';c.beginPath();c.ellipse(h.x+16,h.y*ISO+2,8,3.5,0,0,TAU);c.fill()}
  const s=S.dig;if(s&&s.z===G.zoneId&&vis(s.x,s.y)){const x=s.x,y=s.y*ISO;
   if(Dg&&Dg.n){const k=Dg.st==='dig'?Dg.n/Dg.need:1;c.fillStyle='rgba(20,12,8,.7)';c.beginPath();c.ellipse(x,y,6+k*9,(6+k*9)*.42,0,0,TAU);c.fill();c.fillStyle='rgba(96,68,44,.85)';c.beginPath();c.ellipse(x+15,y+2,3+k*7,(3+k*7)*.45,0,0,TAU);c.fill()}
   else{c.lineCap='round';c.strokeStyle='rgba(30,16,10,.55)';c.lineWidth=6;c.beginPath();c.moveTo(x-9,y-4);c.lineTo(x+9,y+4);c.moveTo(x+9,y-4);c.lineTo(x-9,y+4);c.stroke();c.strokeStyle='#b8442e';c.lineWidth=3;c.stroke()}
   if(G.useTarget&&G.useTarget.o===digO){c.strokeStyle=`rgba(232,194,122,${.55+Math.sin(G.time*6)*.25})`;c.lineWidth=2;c.beginPath();c.ellipse(x,y,24,9,0,0,TAU);c.stroke()}}
  for(const r of rings){if(!vis(r.x,r.y))continue;const k=r.t/r.life,R=r.r*(.3+.7*G.easeOut(k));c.strokeStyle=r.col?G.rgba(r.col,(1-k)*.7):`rgba(220,240,255,${(1-k)*.55})`;c.lineWidth=1.4;c.beginPath();c.ellipse(r.x,r.y*ISO,R,R*.42,0,0,TAU);c.stroke()}
  if(!cap&&G.useTarget&&G.useTarget.o===shoreO&&vis(shoreO.x,shoreO.y)){const a=.25+Math.sin(G.time*4)*.12;c.strokeStyle=`rgba(232,194,122,${a})`;c.lineWidth=1.5;c.beginPath();c.ellipse(shoreO.x,shoreO.y*ISO,18,7,0,0,TAU);c.stroke()}},
 draw(push,vis){
  if(gam&&vis(gam.x,gam.y)){gamO.x=gam.x;gamO.y=gam.y;push(gamO);tabO.x=table.x;tabO.y=table.y;push(tabO)}
  if(stone&&vis(stone.x,stone.y)){stoneO.x=stone.x;stoneO.y=stone.y;push(stoneO)}
  if(F){const P=G.P;rodO.x=P.x;rodO.y=P.y+.5;push(rodO);bobO.x=F.bx;bobO.y=F.by;push(bobO)}
  if(Dg){chestO.x=Dg.x;chestO.y=Dg.y+.2;push(chestO);const P=G.P;shovO.x=P.x;shovO.y=P.y+.5;push(shovO)}},
 lights(add){if(gam){const[lx,ly]=lanternPos();add(lx,ly/ISO+16,170,'warm',.6+Math.sin(G.time*9)*.04)}
  if(stone&&(T||tier(S.trial[G.zoneId]|0)))add(stone.x,stone.y,T?300:150,G.Z.pal.accent,T?.55:.25);
  if(F&&F.lava&&F.st!=='cast')add(F.bx,F.by,60,'fire',.4);
  if(Dg&&Dg.st==='chest')add(Dg.x,Dg.y,200,'gold',.7)},
 emissive(c,vis){const t=G.time;
  if(gam&&vis(gam.x,gam.y)){const[lx,ly]=lanternPos();G.glow(lx,ly+3,24+Math.sin(t*9)*2,'warm',.65)}
  if(stone&&vis(stone.x,stone.y)){const x=stone.x,y=stone.y*ISO,a=T?.75+Math.sin(t*6)*.2:.32+Math.sin(t*1.6)*.12,ac=G.Z.pal.accent;G.glow(x,y-50,T?40:24,ac,a*.6);
   c.globalAlpha=a;c.strokeStyle=ac;c.lineWidth=1.6;c.beginPath();c.arc(x,y-50,8.5,0,TAU);c.moveTo(x,y-70);c.lineTo(x,y-62);c.moveTo(x-6,y-33);c.lineTo(x+6,y-33);c.moveTo(x-4,y-27);c.lineTo(x+4,y-27);c.stroke();c.globalAlpha=1}
  const s=S.dig;if(s&&s.z===G.zoneId&&vis(s.x,s.y)&&!(Dg&&Dg.st==='chest')){const k=(t*.6+s.x*.001)%2;if(k<.5)G.glow(s.x+4,s.y*ISO-6,14*Math.sin(k/.5*Math.PI),'gold',.9)}
  if(Dg&&Dg.st==='chest'){const o=clamp((Dg.t-.6)/.3,0,1);if(o>0){G.glow(Dg.x,Dg.y*ISO-18,50*o,'gold',.75*o);G.glow(Dg.x,Dg.y*ISO-14,16,'white',.6*o)}}
  if(F&&F.st!=='cast'&&F.st!=='land'&&F.st!=='card'){if(F.lava)G.glow(F.bx,F.by*ISO-F.bz,10,'fire',.6);if(F.st==='bite')G.glow(F.bx,F.by*ISO,22,F.lava?'fire':'cool',.5+Math.sin(F.t*30)*.2)}
  if(F&&(F.st==='land'||F.st==='card')&&FISH[F.kind].glow){const P=G.P;G.glow(P.x,P.y*ISO-70,26,FISH[F.kind].glow,.5)}
  if(T)for(const e of G.enemies)if(e.funTrial&&e.elite&&!e.dead&&vis(e.x,e.y))G.glow(e.x,e.y*ISO-24,36+Math.sin(t*8)*4,'red',.35)},
 overlay(c,W,H){c.save();try{if(F)drawFishUI(c,W,H);else if(Dg)drawDigUI(c,W,H);if(T)drawTrialUI(c,W,H);if(!cap&&!T)drawDigPointer(c,W,H)}catch(e){console.error('[mod fun] overlay',e)}c.restore()},
 minimap(dot){if(gam)dot(gam.x,gam.y,3,'#c58be0',false);if(stone){const tr=tier(S.trial[G.zoneId]|0);dot(stone.x,stone.y,T?5:3.5,T?G.Z.pal.accent:tr?MEDAL_C[tr]:'rgba(200,210,230,.8)',!!T)}
  const s=S.dig;if(s&&s.z===G.zoneId)dot(s.x,s.y,3.5+(Math.sin(G.time*5)*.5+.5)*1.5,'#ffb347',true)}
};
const DASH=[16,12];
/* debug helpers for automated tests */
M.dbg={get state(){return{F,T,Dg,D,S,cap,stone,gam,diceOpen,lastEnd}},
 bite(){if(F&&F.st==='wait')F.wait=F.t+.001},
 forceKind(k){if(F)F.forceKind=k},
 reelWin(){if(F&&F.R)F.R.prog=1.01},
 trialDur(s){trialDur=s>0?s:60},
 shore(i=0){const p=G.Z.ponds[i];return p?{x:p.x,y:p.y+p.ry+18,p}:null},
 useMap,openDice,setGold(n){G.P.gold=n}};
const _roll=rollFish;rollFish=(l,b)=>F&&F.forceKind?F.forceKind:_roll(l,b);
if(globalThis.__AE)globalThis.__AE.fun=M;
G.register(M);
})();
