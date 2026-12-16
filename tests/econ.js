// Economy probe (5.6): measures what each source pays in "kill equivalents" of its own zone, and what sinks cost
// in minutes of killing. A manual tool, not run in CI: node tests/econ.js http://localhost:8780/ [zone...]
const {chromium}=require('playwright');
const base=process.argv[2]||'http://localhost:8780/';
const ZONES=process.argv.slice(3).length?process.argv.slice(3):['mistwood','stonevale','ashfield','frostpass','heart'];
const LV={mistwood:3,stonevale:7,ashfield:11,frostpass:15,heart:19};// the level a player usually has there
const KPM=6;// kills per minute assumed for time estimates
const xpNeed=l=>Math.round(45*l**1.4+25);
(async()=>{const b=await chromium.launch();const out=[];
for(const z of ZONES){const c=await b.newContext({viewport:{width:393,height:852}});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone='+z,base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const r=await p.evaluate(({L,KPM})=>{const P=AE.P,W=__AE.mods.find(m=>m.id==='world').dbg,Q=__AE.mods.find(m=>m.id==='quests').dbg,H=__AE.mods.find(m=>m.id==='hero').dbg;
  const xpNeed=l=>Math.round(45*l**1.4+25),up=n=>{for(let i=0;i<n;i++)__AE.update(1/60)};
  P.level=L;P.xp=0;P.hp=P.maxHp=1e7;const zi=AE.Z.i,cyc=1+AE.cycle*.5;
  const tot=()=>{let x=P.xp;for(let l=1;l<P.level;l++)x+=xpNeed(l);return{g:P.gold,x}};
  const collect=()=>{for(let k=0;k<6;k++){up(30);for(const pk of __AE.pickups.slice()){__AE.tp(pk.x,pk.y);up(4)}}};
  const kill=e=>{__AE.tp(e.x-40,e.y);AE.hitEnemy(e,1e12,0,0,false,'swing1');up(2)};
  // base: ordinary enemies only
  let t0=tot(),n=0;const pool=AE.enemies.filter(e=>!e.dead&&!e.boss&&!e.elite&&!e.champ).slice(0,24);for(const e of pool){if(e.dead)continue;kill(e);n++}collect();let t1=tot();
  const K={g:(t1.g-t0.g)/n,x:(t1.x-t0.x)/n,n};
  for(const e of AE.enemies)if(!e.boss&&!e.dead)e.dead=.001;up(10);
  const c0=AE.Z.camp;__AE.tp(c0.x+900>AE.WW-200?c0.x-900:c0.x+900,c0.y);
  // invasion: everything it pays minus its own kills at the base rate
  t0=tot();W.start('inv');let v=W.ev,kn=0;__AE.tp(v.x+80,v.y);for(let s=0;s<8&&W.ev;s++){up(12);for(const e of AE.enemies)if(e.wev===v.id&&!e.dead){kill(e);kn++}up(12)}collect();t1=tot();
  const inv={g:(t1.g-t0.g-kn*K.g)/K.g,x:(t1.x-t0.x-kn*K.x)/K.x,kills:kn};
  t0=tot();W.start('thief');const th=W.ev.e;kill(th);collect();t1=tot();const thief={g:(t1.g-t0.g)/K.g,x:(t1.x-t0.x)/K.x};
  for(const e of AE.enemies)if(!e.boss&&!e.dead)e.dead=.001;
  t0=tot();W.start('star');for(let i=0;i<60*24&&W.ev;i++)__AE.update(1/60);collect();t1=tot();const star={g:(t1.g-t0.g)/K.g,x:(t1.x-t0.x)/K.x};
  // contracts and daily tasks (their formulas, averaged)
  const ct={};for(const t of['kill','gather','elite','deliver','search']){let g=0,x=0;for(let i=0;i<60;i++){const rw=Q.rewards(AE.zoneId,t);g+=rw.gold;x+=rw.xp}ct[t]={g:g/60/K.g,x:x/60/K.x}}
  const dl=[0,1,2].map(i=>{const rw=Q.dRw(i);return{g:rw.gold/K.g,x:rw.xp/K.x}});
  // dungeons (core formulas at floor 3, the rift at floors 6/10/20)
  const chest=[1.4,2.2,4].map(k=>Math.round((14+zi*12+3*8)*cyc*k)/K.g);
  const guard=Math.round((200+zi*450)*cyc)/K.x;const rfl=[6,10,20].map(f=>Math.round((60+zi*90)*cyc*(1+.06*(f-5)))/K.x);const rgd=[10,20].map(f=>Math.round((200+zi*450)*cyc*(1+.03*f))/K.x);
  // sinks in minutes of killing
  const ilv=Math.max(1,Math.min(90,L+zi*2)),ep=H.makeItem(3,ilv,'weapon');let ug=0,ue=0;for(let u=0;u<5;u++){ep.up=u;const c=H.upCost(ep);ug+=c.gold;ue+=c.ess}ep.up=0;
  const en=[];for(let k=0;k<5;k++){ep.rc=k;en.push(H.enchCost(ep).gold)}ep.rc=0;const pc=H.punchCost(ep).gold;
  const gpm=K.g*KPM,min=g=>+(g/gpm).toFixed(1);
  return{zone:AE.zoneId,L,K:{g:+K.g.toFixed(1),x:+K.x.toFixed(1),n:K.n},lvlMin:+(xpNeed(L)/(K.x*KPM)).toFixed(1),inv,thief,star,ct,dl,chest,guard,rfl,rgd,
   sinks:{upEpicGold:ug,upEpicEss:ue,upMin:min(ug),ench1Min:min(en[0]),ench5Min:min(en[4]),punchMin:min(pc),respecMin:min(H.respecCost()),cutMin:min(50)}}},{L:LV[z]||10,KPM});
 r.errs=errs.length;out.push(r);await c.close()}
await b.close();
const f=x=>typeof x==='number'?x.toFixed(1):x;
for(const r of out){console.log(`\n== ${r.zone} · lv ${r.L} · kill ${r.K.g} g / ${r.K.x} xp (n=${r.K.n}) · level in ${r.lvlMin} min @${KPM}/min${r.errs?' · PAGE ERRORS '+r.errs:''}`);
 console.log(`events (kill eq, gold/xp): invasion bonus ${f(r.inv.g)}/${f(r.inv.x)} (kills ${r.inv.kills}) · thief ${f(r.thief.g)}/${f(r.thief.x)} · starfall ${f(r.star.g)}/${f(r.star.x)}`);
 console.log('contracts: '+Object.entries(r.ct).map(([k,v])=>`${k} ${f(v.g)}/${f(v.x)}`).join(' · '));
 console.log('daily: '+r.dl.map(v=>`${f(v.g)}/${f(v.x)}`).join(' · '));
 console.log(`dungeon: chests t0/t1/t2 ${r.chest.map(f).join('/')} · guardian xp ${f(r.guard)} · rift floor 6/10/20 xp ${r.rfl.map(f).join('/')} · rift guardian 10/20 xp ${r.rgd.map(f).join('/')}`);
 const s=r.sinks;console.log(`sinks (min of killing): epic +1..+5 ${s.upMin} (${s.upEpicGold} g, ${s.upEpicEss} ess) · enchant 1st ${s.ench1Min} / 5th ${s.ench5Min} · socket ${s.punchMin} · respec ${s.respecMin} · cut ${s.cutMin}`)}
})().catch(e=>{console.error(e);process.exit(1)});
