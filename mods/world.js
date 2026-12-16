/* Aethernfall mod: world — random world events (an invasion rift, a starfall, a caravan, a thief) and a wolf companion. */
(()=>{'use strict';
const G=globalThis.AE;if(!G)return;
const TAU=Math.PI*2,ISO=G.ISO,rnd=Math.random,hyp=Math.hypot,P=()=>G.P,R=Math.round;
const pick=a=>a[rnd()*a.length|0];
const zi=()=>G.Z?G.Z.i:0,cyc=()=>1+G.cycle*.5;

/* ---------- state ---------- */
// pet: 0 not met yet, 1 follows the heroine, 2 waits by the camp fire
const S={pet:0,petName:'Тень',petKills:0,petAsked:0,hint:0,ev:{inv:0,star:0,car:0,thief:0}};
let ev=null,nextEv=0,pet=null,howlT=0,zonePool=[],evId=0,fade=null,marks=[],howlFx=0;

/* ---------- the companion: a young wolf ---------- */
const petLvl=()=>Math.min(10,1+Math.floor(Math.sqrt(S.petKills/5)));
const petDmg=()=>G.pDmg()*(.32+.03*petLvl());
function petLook(o){const lv=petLvl();o.d.s=.74+lv*.018;o.d.fur=lv>=5?'#565a66':'#43464f';o.d.dark=lv>=5?'#2c2f38':'#23252c';return o}
function newPet(x,y){return{x,y,face:1,phase:0,moving:false,st:'idle',t:0,windT:.2,tg:null,bite:0,flash:0,dead:0,boss:false,r:14,d:{s:.74,fur:'#43464f',dark:'#23252c',eye:'#8fe8ff'}}}
function campSpot(){const c=G.Z.camp;return{x:c.x-90,y:c.y+50}}
function petUpdate(dt){const p=P();
 if(S.pet===0&&!S.petAsked&&p.level>=4&&!G.dungeon){const c=campSpot();if(!pet)pet=petLook(newPet(c.x,c.y));pet.x=c.x+Math.sin(G.time*.7)*14;pet.y=c.y;pet.face=Math.cos(G.time*.7)>0?1:-1;pet.moving=true;pet.phase+=dt*4;pet.st='idle';return}
 if(S.pet===2){if(G.dungeon){pet=null;return}const c=campSpot();if(!pet)pet=petLook(newPet(c.x,c.y));pet.st='idle';pet.moving=false;pet.x=c.x;pet.y=c.y;pet.face=p.x>pet.x?1:-1;return}
 if(S.pet!==1)return;
 if(!pet)pet=petLook(newPet(p.x-40,p.y+30));
 if(hyp(pet.x-p.x,pet.y-p.y)>650||(G.dungeon&&G.solidAt(pet.x,pet.y))){pet.x=p.x-30;pet.y=p.y+25;pet.tg=null}
 if(pet.tg&&(pet.tg.dead||hyp(pet.tg.x-p.x,pet.tg.y-p.y)>380))pet.tg=null;
 if(!pet.tg&&!p.dead){let bd=300;for(const e of G.enemies){if(e.dead||e.st==='idle'||e.st==='return'||e.thief)continue;const de=hyp(e.x-p.x,e.y-p.y);if(de<bd){bd=de;pet.tg=e}}}
 let tx,ty,spd;
 if(pet.tg){const e=pet.tg,a=Math.atan2(pet.y-e.y,pet.x-e.x);tx=e.x+Math.cos(a)*(e.r+14);ty=e.y+Math.sin(a)*(e.r+14);spd=310;
  pet.bite-=dt;if(hyp(pet.x-tx,pet.y-ty)<22&&pet.bite<=0){pet.bite=.9;pet.st='wind';pet.t=pet.windT=.2;pet.face=e.x>pet.x?1:-1;
   G.hitEnemy(e,petDmg(),70,Math.atan2(e.y-pet.y,e.x-pet.x),false,'pet');
   for(let k=0;k<5;k++)G.part(pet.x+(e.x-pet.x)*k/5,pet.y+(e.y-pet.y)*k/5,0,0,.25,2.4,'#9fb4c8',false,14,0);
   if(e.dead){const l0=petLvl();S.petKills++;if(petLvl()>l0){petLook(pet);G.toast(`${S.petName} подрос · уровень ${petLvl()}`);G.burst(pet.x,pet.y,'cool',14,140)}}}}
 else{const a=p.dir+Math.PI;tx=p.x+Math.cos(a)*55;ty=p.y+Math.sin(a)*38;spd=hyp(pet.x-p.x,pet.y-p.y)>200?330:235}
 const dx=tx-pet.x,dy=ty-pet.y,dd=hyp(dx,dy);
 if(dd>8){const v=Math.min(spd*dt,dd);pet.x+=dx/dd*v;pet.y+=dy/dd*v;pet.phase+=v*.06;pet.moving=true;if(spd*dt>4&&rnd()<dt*9)G.part(pet.x-pet.face*8,pet.y,-pet.face*20,0,.5,3,G.dungeon?'#5a5650':'#8a7a62',false,2,12);if(Math.abs(dx)>2)pet.face=dx>0?1:-1}else pet.moving=false;
 if(pet.t>0){pet.t-=dt;if(pet.t<=0)pet.st='chase'}else if(!pet.tg)pet.st='idle';
 // a howl every 14 s in a fight: ordinary enemies next to the wolf freeze for a second
 if(pet.tg&&G.time>howlT){howlT=G.time+14;let n=0;for(const e of G.enemies)if(!e.dead&&!e.boss&&!e.thief&&(e.st==='chase'||e.st==='wind'||e.st==='rec')&&hyp(e.x-pet.x,e.y-pet.y)<140){e.st='stun';e.t=1;e.atk=null;n++}
  howlFx=G.time;if(n){G.ring(pet.x,pet.y,140,'cool',.5);G.addText(pet.x,pet.y-46,'Вой!','#bfe6ff',14);G.play((tone)=>{tone(330,520,.5,'sawtooth',.04);tone(440,700,.45,'sine',.05,.05)})}}}
function petTalk(){const lv=petLvl();
 G.dialog(S.petName,`Волчонок тычется носом в ладонь. Уровень ${lv}, повержено врагов: ${S.petKills}. ${S.pet===1?'Он идёт за вами, кусает врагов рядом и иногда воет — враги вокруг замирают.':'Он ждёт у костра.'}`,
  [S.pet===1?{label:'Оставить у костра',act:()=>{S.pet=2;pet=null;G.save()}}:{label:'Идём со мной',act:()=>{S.pet=1;pet=null;G.toast(`${S.petName} идёт с вами`);G.save()}}],'Погладить')}
function offerPet(){
 G.dialog('Волчонок',`У костра крутится волчонок с серой шерстью и светлыми глазами — отбился от стаи. Он не отходит от вас ни на шаг. Тавин смеётся: «Похоже, он выбрал тебя. Назови его Тенью — ходит же тенью».`,
  [{label:'Взять с собой',act:()=>{S.petAsked=1;S.pet=1;pet=null;G.toast('Тень теперь с вами');G.sfx('quest');G.save()}},{label:'Пусть ждёт у костра',act:()=>{S.petAsked=1;S.pet=2;pet=null;G.save()}}],'Потом')}

/* ---------- world events ---------- */
const EVN={inv:'Нашествие',star:'Звездопад',car:'Караван',thief:'Вор-кладовщик'};
function spotNear(min,max){const p=P(),c=G.Z.camp;for(let i=0;i<40;i++){const a=rnd()*TAU,r=min+rnd()*(max-min),x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
  if(x<140||y<140||x>G.WW-140||y>G.WH-140||hyp(x-c.x,y-c.y)<420||!G.freeSpot(x,y,34))continue;return{x,y}}return null}
function safeForEvent(){const p=P(),c=G.Z.camp;if(p.dead||G.dungeon||hyp(p.x-c.x,p.y-c.y)<450)return false;return!G.enemies.some(e=>e.boss&&!e.dead&&e.st!=='idle')}
function gemKeys(g){return Object.keys(G.ITEM).filter(k=>new RegExp(`^gem_[a-z]+_${g}$`).test(k))}
// 5.6: gold and xp sized in kills of the zone (invasion ~10, thief ~8)
function reward(x,y,k){const g=R((40+zi()*28)*cyc()*k);G.gainXP(R((60+zi()*95)*cyc()*k));for(let i=0;i<6;i++)G.drop('gold',Math.max(1,R(g/6)),x,y);
 const gk=gemKeys(rnd()<.2+zi()*.08?2:1);if(gk.length&&rnd()<.5+k*.25)G.drop(pick(gk),1,x,y);
 if(G.ITEM.essence)G.drop('essence',2+(rnd()*3|0)+zi(),x,y);if(rnd()<.4)G.drop('pot',1,x,y);
 G.gainXP(R((40+zi()*30)*cyc()*k));G.burst(x,y,'gold',30,200)}
function startEvent(){const ks=['inv','star','car','thief'].filter(k=>k!=='inv'||zonePool.length);const k=pick(ks);let s=null;
 if(k!=='star'){s=spotNear(k==='car'?220:300,k==='car'?360:460);if(!s)return false}
 evId++;
 if(k==='inv'){ev={k,id:evId,x:s.x,y:s.y,wave:0,t:0,until:G.time+110};G.toast('Нашествие! Рядом открылся разлом');G.sfx('boss')}
 else if(k==='star'){ev={k,id:evId,t:0,until:G.time+22,nt:0,met:[]};G.toast('Звездопад! Берегитесь кругов на земле');G.sfx('portal')}
 else if(k==='car'){ev={k,id:evId,x:s.x,y:s.y,until:G.time+150,sold:{},face:-1,phase:0,moving:false,flash:0,dead:0};G.toast('Рядом остановился караван купца');G.sfx('coin')}
 else{const e=G.spawnEnemy('raider',s.x,s.y,'wthief'+evId);e.thief=1;e.d=Object.assign({},e.d,{n:'Вор-кладовщик',aggro:0,spd:640,s:(e.d.s||1)*.92});e.hp=e.max*=2.2;e.rew*=2;e.elite=true;e._hr=1;e.summoned=true;e.qname='Вор-кладовщик · убегает';e.st='idle';e.wt=G.time+99;
  ev={k,id:evId,e,until:G.time+24};G.toast('Вор с мешком золота! Догоните его');G.sfx('growl')}
 S.ev[k]=(S.ev[k]|0)+1;return true}
function endEvent(msg){if(msg)G.toast(msg);ev=null;nextEv=G.time+150+rnd()*120}
function evUpdate(dt){if(!ev){if(G.time>nextEv&&safeForEvent()){if(!startEvent())nextEv=G.time+20}return}
 const p=P(),t=G.time;
 if(ev.k==='inv'){
  const live=G.enemies.filter(e=>!e.dead&&e.wev===ev.id);
  if(!live.length&&ev.wave<3&&hyp(p.x-ev.x,p.y-ev.y)<700){ev.wave++;const n=Math.min(6,3+zi())+(ev.wave===3?1:0);
   for(let i=0;i<n;i++){const a=i/n*TAU,e=G.spawnEnemy(pick(zonePool),ev.x+Math.cos(a)*60,ev.y+Math.sin(a)*40,'wev'+ev.id);e.wev=ev.id;e.summoned=true;e._hr=1;e.st='chase';e.cd=.8+rnd();if(ev.wave===3&&i===0){e.hp=e.max*=2.2;e.dmg*=1.25;e.elite=true;e.qname=`${e.d.n||e.type} · предводитель`}}
   G.burst(ev.x,ev.y,'violet',30,220);G.shockwave(ev.x,ev.y,90);ev.flash=G.time;if(ev.wave>1)G.toast(`Нашествие · волна ${ev.wave} из 3`)}
  else if(!live.length&&ev.wave>=3){fade={x:ev.x,y:ev.y,t0:G.time};G.burst(ev.x,ev.y,'violet',40,280);reward(ev.x,ev.y,1.4);G.sfx('quest');G.emit&&G.emit('onWorldEvent','inv');endEvent('Разлом закрыт · награда у края')}
  else if(t>ev.until&&!live.length||hyp(p.x-ev.x,p.y-ev.y)>1400){for(const e of live)e.dead=.001;endEvent('Разлом угас')}}
 else if(ev.k==='star'){
  if(t<ev.until&&(ev.nt-=dt)<=0){ev.nt=.55+rnd()*.3;const a=rnd()*TAU,r=40+rnd()*300;let x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;x=Math.max(60,Math.min(G.WW-60,x));y=Math.max(60,Math.min(G.WH-60,y));ev.met.push({x,y,t:0,T:1.15})}
  for(let i=ev.met.length-1;i>=0;i--){const m=ev.met[i];m.t+=dt;if(m.t<m.T)continue;ev.met.splice(i,1);
   marks.push({x:m.x,y:m.y,t0:G.time});if(marks.length>8)marks.shift();G.shockwave(m.x,m.y,70);G.burst(m.x,m.y,'violet',18,220);G.burst(m.x,m.y,'gold',10,160);G.shake&&G.shake(4);G.sfx('slam');
   if(!p.dead&&hyp(p.x-m.x,p.y-m.y)<62)G.hurtPlayer(R((14+zi()*9)*(1+G.cycle*.45)),{x:m.x,y:m.y},true);
   for(const e of G.enemies)if(!e.dead&&hyp(e.x-m.x,e.y-m.y)<70+e.r)G.hitEnemy(e,G.pDmg()*1.4,200,Math.atan2(e.y-m.y,e.x-m.x),true,'meteor');
   if(rnd()<.28)G.drop('gold',R((4+zi()*4)*cyc()),m.x,m.y);if(rnd()<.1){const gk=gemKeys(1);if(gk.length)G.drop(pick(gk),1,m.x,m.y)}if(G.ITEM.essence&&rnd()<.2)G.drop('essence',1,m.x,m.y)}
  if(t>=ev.until&&!ev.met.length){G.gainXP(R((60+zi()*80)*cyc()));G.emit&&G.emit('onWorldEvent','star');endEvent('Звездопад стих')}}
 else if(ev.k==='car'){ev.face=p.x>ev.x?1:-1;if(t>ev.until&&hyp(p.x-ev.x,p.y-ev.y)>500)endEvent('Караван ушёл дальше')}
 else if(ev.k==='thief'){const e=ev.e;
  if(e.dead){if(e.hp<=0&&!(G.time>ev.until))G.emit&&G.emit('onWorldEvent','thief');ev=null;nextEv=G.time+150+rnd()*120;return}
  // keep the core AI idle and steer the walk target away from the heroine
  e.st='idle';e.wt=t+9;const dx=e.x-p.x,dy=e.y-p.y,d=hyp(dx,dy)||1;let fx=e.x+dx/d*220,fy=e.y+dy/d*220;
  if(fx<120||fx>G.WW-120||fy<120||fy>G.WH-120){fx=e.x-dy/d*220;fy=e.y+dx/d*220}e.wx=Math.max(100,Math.min(G.WW-100,fx));e.wy=Math.max(100,Math.min(G.WH-100,fy));
  if(d>520){e.wx=e.x;e.wy=e.y}
  if(rnd()<dt*10)G.part(e.x,e.y,0,0,.6,2.4,'gold',true,30,30);
  if(e.moving&&rnd()<dt*8)G.part(e.x+(rnd()-.5)*10,e.y,(rnd()-.5)*20,0,.5,3.2,'#8a7a62',false,2,10);if(rnd()<dt*3)G.part(e.x-e.face*12,e.y,(rnd()-.5)*40,0,.7,2.2,'gold',true,40,60,260);
  if(t>ev.until){G.burst(e.x,e.y,'violet',20,180);e.dead=.001;endEvent('Вор скрылся вместе с мешком')}}}
function carTrade(){const z=zi(),c=ev,o=[];
 const gp=260+z*40,gk=gemKeys(2);
 if(gk.length)o.push({id:'gem',label:`Чистый самоцвет · ${gp} з`,cost:gp,give:()=>G.give(pick(gk),1)});
 if(G.ITEM.essence)o.push({id:'ess',label:`10 эссенции · ${120+z*20} з`,cost:120+z*20,give:()=>G.give('essence',10)});
 o.push({id:'pot',label:'Связка зелий (до 5) · 60 з',cost:60,give:()=>{P().pot=5},dis:()=>P().pot>=5});
 if(G.ITEM.map)o.push({id:'map',label:'Карта сокровищ · 90 з',cost:90,give:()=>G.give('map',1)});
 G.dialog('Купец Сайм',`«Караван идёт через все пять земель, и у меня всегда есть то, чего нет у Миры. Каждая вещь — по одной, пока я здесь.» У вас ${P().gold} золота.`,
  o.map(x=>({label:c.sold[x.id]?`${x.label.split(' · ')[0]} · продано`:x.label,disabled:!!c.sold[x.id]||P().gold<x.cost||(x.dis&&x.dis()),keep:true,act:()=>{if(c.sold[x.id]||!G.take('gold',x.cost))return;if(!Object.keys(c.sold).length&&G.emit)G.emit('onWorldEvent','car');c.sold[x.id]=1;x.give();G.sfx('coin');G.save();carTrade()}})),'Уйти')}

/* ---------- drawing ---------- */
function drawRift(c,x,y,sc=1){const t=G.time,Y=y*ISO;c.save();c.translate(x,Y-46);c.scale(sc,sc);
 for(let i=0;i<4;i++){const a=t*(1.4+i*.5)+i*1.7;c.strokeStyle=G.rgba(i%2?'#e0c8ff':'#8a5ad8',.5);c.lineWidth=2;c.beginPath();c.ellipse(0,0,30+i*6,52+i*7,0,a,a+1.6);c.stroke()}
 for(let i=0;i<3;i++){c.strokeStyle=G.rgba('#b48cff',.55-i*.15);c.lineWidth=4-i;c.beginPath();c.ellipse(0,0,22+i*7+Math.sin(t*3+i)*2,44+i*9,0,0,TAU);c.stroke()}
 const g=c.createRadialGradient(0,0,2,0,0,40);g.addColorStop(0,'rgba(20,8,40,.95)');g.addColorStop(1,'rgba(60,30,110,.15)');c.fillStyle=g;c.beginPath();c.ellipse(0,0,22,44,0,0,TAU);c.fill();c.restore()}
function drawThiefBag(c,e){const Y=e.y*ISO,b=Math.sin(e.phase||0)*2;c.save();c.translate(e.x-e.face*11,Y-34+b);c.fillStyle='#7a5a32';c.beginPath();c.ellipse(0,0,10,12,e.face*.3,0,TAU);c.fill();c.fillStyle='#5a3e20';c.beginPath();c.ellipse(-e.face*3,4,6,7,0,0,TAU);c.fill();
 c.strokeStyle='#3a2616';c.lineWidth=2;c.beginPath();c.moveTo(-3,-11);c.lineTo(e.face*9,-16);c.stroke();c.fillStyle='#ffd36a';c.beginPath();c.arc(e.face*2,-9,2.4,0,TAU);c.fill();c.restore()}
function drawCart(c,x,y,f){const Y=y*ISO;c.save();c.translate(x-46*f,Y);c.scale(f,1);G.shadowC(40,10,.3);
 c.fillStyle='#5a3a22';c.fillRect(-34,-34,68,22);c.fillStyle='#7a5232';c.fillRect(-34,-38,68,6);
 c.fillStyle='#d8c8a0';c.beginPath();c.moveTo(-32,-38);c.quadraticCurveTo(0,-76,32,-38);c.closePath();c.fill();c.strokeStyle='#a8946a';c.lineWidth=1.5;for(const k of[-16,0,16]){c.beginPath();c.moveTo(k,-38);c.quadraticCurveTo(k*.8,-66,k*.6,-70);c.stroke()}
 c.fillStyle='#b8862a';c.fillRect(-26,-30,10,8);c.fillStyle='#7a3b4f';c.fillRect(-12,-31,14,9);c.fillStyle='#4f7a9a';c.fillRect(6,-30,12,8);
 for(const w of[-22,22]){c.fillStyle='#3a2616';c.beginPath();c.arc(w,-10,11,0,TAU);c.fill();c.strokeStyle='#6a4a2a';c.lineWidth=1.6;const sa=(ev&&ev.moving?G.time*4:0)+w;for(let k=0;k<3;k++){const a=sa+k/3*Math.PI;c.beginPath();c.moveTo(w+Math.cos(a)*9,-10+Math.sin(a)*9);c.lineTo(w-Math.cos(a)*9,-10-Math.sin(a)*9);c.stroke()}c.fillStyle='#8a6a42';c.beginPath();c.arc(w,-10,3,0,TAU);c.fill()}
 c.strokeStyle='#2a1a10';c.lineWidth=1.4;c.beginPath();c.moveTo(30,-40);c.lineTo(36,-46);c.lineTo(36,-40);c.stroke();c.fillStyle='#2e2620';c.fillRect(32,-40,8,2);c.fillStyle='#ffcf7a';c.fillRect(33,-38,6,8);c.fillStyle='#2e2620';c.fillRect(32,-30,8,2);
 c.strokeStyle='#5a3a22';c.lineWidth=3;c.beginPath();c.moveTo(34,-18);c.lineTo(58,-12);c.stroke();c.restore()}
const LOOK={w:'staff',orb:'#ffcf7a',cloak:'#3f5a7a',cloak2:'#2c4058',tunic:'#c8a060',hood:'#2c4058',skin:'#d8b08a',belt:'#8a5a2a',leg:'#2a2a30'};

/* ---------- mod ---------- */
const M={id:'world',name:'Мир: события и спутник',version:1,dungeon:['update','draw','interact'],
 init(){},
 load(d){if(!d||typeof d!=='object')return;S.pet=[0,1,2].includes(d.pet)?d.pet:0;S.petKills=Math.max(0,d.petKills|0);S.petAsked=d.petAsked?1:0;S.hint=d.hint?1:0;if(d.ev&&typeof d.ev==='object')for(const k in S.ev)S.ev[k]=Math.max(0,d.ev[k]|0)},
 save(){return{pet:S.pet,petKills:S.petKills,petAsked:S.petAsked,hint:S.hint,ev:S.ev}},
 zone(){marks.length=0;fade=null;if(!G.dungeon){ev=null;nextEv=G.time+100+rnd()*80;zonePool=[...new Set(G.enemies.filter(e=>!e.boss&&!e.summoned&&!e.elite&&G.ET[e.type]&&!G.ET[e.type].boss).map(e=>e.type))]}pet=null},
 update(dt){const p=P();
  // from level 4 a pup waits by every camp fire; a hint once, the offer itself is a topic with the camp's main NPC
  if(!S.petAsked&&!S.hint&&p.level>=4&&!G.dungeon){S.hint=1;setTimeout(()=>G.toast('У костра крутится волчонок · спросите о нём в лагере'),2500)}
  petUpdate(dt);if(!G.dungeon)evUpdate(dt)},
 kill(e){if(e.thief&&ev&&ev.k==='thief'&&ev.e===e){reward(e.x,e.y,1);G.sfx('quest');G.toast('Вор пойман! Золото рассыпалось');ev=null;nextEv=G.time+150+rnd()*120}},
 die(){if(ev&&ev.k==='star')ev.met=[]},
 npcChoices(){return P().level>=4&&!S.petAsked?[{label:'Чей это волчонок?',act:offerPet}]:[]},
 interact(cand){if(pet&&!G.dungeon&&hyp(P().x-G.Z.camp.x,P().y-G.Z.camp.y)<320)cand(pet,70,S.petAsked?S.petName:'Волчонок',S.petAsked?petTalk:offerPet,-40);
  if(ev&&ev.k==='car')cand(ev,95,'Торговать',carTrade)},
 draw(push,vis){if(pet&&vis(pet.x,pet.y))push({x:pet.x,y:pet.y,draw(){G.drawWolf(pet)}});
  if(fade&&!G.dungeon){const f=fade,k=(G.time-f.t0)/.6;if(k>=1||k<0)fade=null;else if(vis(f.x,f.y))push({x:f.x,y:f.y,draw(c){c.globalAlpha=1-k;drawRift(c,f.x,f.y,1-k*.9);c.globalAlpha=1}})}
  if(!ev||G.dungeon)return;
  if(ev.k==='inv'&&vis(ev.x,ev.y))push({x:ev.x,y:ev.y,draw(c){drawRift(c,ev.x,ev.y)}});
  if(ev.k==='thief'&&!ev.e.dead&&vis(ev.e.x,ev.e.y)){const e=ev.e;push({x:e.x,y:e.y-.5,draw(c){drawThiefBag(c,e)}})}
  if(ev.k==='car'&&vis(ev.x,ev.y)){const o=ev;push({x:o.x-40,y:o.y-8,draw(c){drawCart(c,o.x,o.y-8,o.face)}});push({x:o.x,y:o.y,draw(c){if(G.useTarget&&G.useTarget.o===o){c.strokeStyle=G.rgba('#e8c27a',.55+Math.sin(G.time*6)*.25);c.lineWidth=2;c.beginPath();c.ellipse(o.x,o.y*ISO,24,9,0,0,TAU);c.stroke()}const near=hyp(P().x-o.x,P().y-o.y)<220;G.humanoid(o,LOOK,near?.9+Math.sin(G.time*9)*.55:.9)}})}},
 ground(c,vis){const t=G.time;for(let i=marks.length-1;i>=0;i--){const m=marks[i],a=1-(t-m.t0)/4;if(a<=0||t<m.t0-1){marks.splice(i,1);continue}if(!vis(m.x,m.y))continue;c.globalAlpha=a;c.fillStyle='rgba(30,16,48,.55)';c.beginPath();c.ellipse(m.x,m.y*ISO,30,30*ISO,0,0,TAU);c.fill();c.strokeStyle='rgba(120,80,170,.6)';c.lineWidth=1.5;c.stroke();c.globalAlpha=1}
  if(!ev||ev.k!=='star')return;for(const m of ev.met){if(!vis(m.x,m.y))continue;const k=Math.min(1,m.t/m.T),rr=Math.round(200+55*k),gg=Math.round(150-90*k),bb=Math.round(255-170*k);c.strokeStyle=`rgba(${rr},${gg},${bb},${.4+.5*k})`;c.lineWidth=2.4;c.beginPath();c.ellipse(m.x,m.y*ISO,62,62*ISO,0,0,TAU);c.stroke();c.lineWidth=1.6;c.beginPath();c.ellipse(m.x,m.y*ISO,62*(1.5-k*.5),62*(1.5-k*.5)*ISO,0,0,TAU);c.stroke();c.fillStyle=`rgba(170,110,255,${.08+.22*k})`;c.beginPath();c.ellipse(m.x,m.y*ISO,62*k,62*k*ISO,0,0,TAU);c.fill()}},
 emissive(c,vis){const t=G.time;for(const m of marks){const a=1-(t-m.t0)/4;if(a>0&&vis(m.x,m.y))G.glow(m.x,m.y*ISO,40,'violet',.35*a)}
  if(fade&&vis(fade.x,fade.y)){const k=(t-fade.t0)/.6;if(k>=0&&k<1){G.glow(fade.x,fade.y*ISO-46,160*(1-k),'violet',.9*(1-k));G.glow(fade.x,fade.y*ISO-46,40*(1-k),'white',1-k)}}
  if(pet&&vis(pet.x,pet.y)){const lv=petLvl(),s=pet.d.s,ex=pet.x+pet.face*30*s,ey=pet.y*ISO-30*s;if(lv>=10)G.glow(ex,ey,10,'cool',.55+Math.sin(t*3)*.15);
   const hk=(t-howlFx)/.8;if(hk>=0&&hk<1){G.glow(ex,ey,14,'white',1-hk);c.save();c.strokeStyle=`rgba(190,230,255,${.6*(1-hk)})`;c.lineWidth=2;for(let i=0;i<3;i++){const r=(hk*1.4-i*.2);if(r<=0)continue;c.beginPath();c.ellipse(pet.x,pet.y*ISO-20,r*150,r*150*ISO,0,0,TAU);c.stroke()}c.restore()}}
  if(!ev)return;
  if(ev.k==='inv'&&vis(ev.x,ev.y)){G.glow(ev.x,ev.y*ISO-46,70+Math.sin(t*3)*6,'violet',.55);if(ev.flash&&t-ev.flash<.5)G.glow(ev.x,ev.y*ISO-46,180,'violet',.8*(1-(t-ev.flash)/.5));if(rnd()<.6){const a=rnd()*TAU,d=90+rnd()*50;G.part(ev.x+Math.cos(a)*d,ev.y+Math.sin(a)*d*.5,-Math.cos(a)*d*1.6,-Math.sin(a)*d*.8,.55,2.6,rnd()<.3?'white':'violet',true,46,0)}if(rnd()<.5)G.part(ev.x+(rnd()-.5)*30,ev.y,(rnd()-.5)*30,0,.8,3,'violet',true,20+rnd()*60,30)}
  if(ev.k==='star')for(const m of ev.met){const k=Math.min(1,m.t/m.T),x=m.x+(1-k)*160,y=m.y*ISO-(1-k)*520;G.glow(x,y,26,'violet',.9);G.glow(x,y,10,'white',1);const g=c.createLinearGradient(x,y,x+50,y-160);g.addColorStop(0,'rgba(240,220,255,.85)');g.addColorStop(1,'rgba(160,110,255,0)');c.strokeStyle=g;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+50,y-160);c.stroke()}
  if(ev.k==='thief'&&!ev.e.dead&&vis(ev.e.x,ev.e.y))G.glow(ev.e.x,ev.e.y*ISO-30,34,'gold',.35+Math.sin(t*5)*.1)},
 lights(add){if(ev&&ev.k==='inv')add(ev.x,ev.y,260,'violet',.8);if(ev&&ev.k==='car')add(ev.x-10*ev.face,ev.y-8,170,'warm',.6)},
 minimap(dot){if(!ev)return;if(ev.k==='inv')dot(ev.x,ev.y,3.4,'#b48cff',true);else if(ev.k==='car')dot(ev.x,ev.y,3.2,'#e8c27a',true);else if(ev.k==='thief'&&!ev.e.dead)dot(ev.e.x,ev.e.y,3,'#ffd36a',true)},
 overlay(c,W){if(!ev||G.dungeon)return;const left=Math.max(0,Math.ceil(ev.until-G.time));
  const txt=ev.k==='inv'?`Нашествие · ${ev.wave?`волна ${ev.wave}/3`:'разлом рядом'}`:ev.k==='star'?`Звездопад · ${left} с`:ev.k==='car'?`Караван Сайма · ещё ${Math.ceil(left/60)} мин`:`Вор-кладовщик · ${left} с`;
  c.save();c.font='600 12.5px system-ui,-apple-system,sans-serif';const w=c.measureText(txt).width+26,x=14,y=58;c.fillStyle='rgba(18,14,26,.72)';c.beginPath();c.roundRect?c.roundRect(x,y,w,24,12):c.rect(x,y,w,24);c.fill();
  c.fillStyle=ev.k==='car'?'#e8c27a':ev.k==='thief'?'#ffd36a':'#cdb4ff';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x+w/2,y+12.5);c.restore()}
};
M.dbg={S,get ev(){return ev},get pet(){return pet},get marks(){return marks},get fade(){return fade},start(k){// tests: retry until the random pick lands on the wanted kind
  for(let i=0;i<80&&(!ev||ev.k!==k);i++){if(ev&&ev.k==='thief')ev.e.dead=.001;ev=null;startEvent()}return ev},petLvl,get pool(){return zonePool},offerPet};
G.register(M);
})();
