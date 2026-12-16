// Smoke test for Aethernfall: core + all mods, portrait and landscape.
// Usage: node tests/smoke.js [baseUrl] [--shots dir]
//   dev:  python3 -m http.server 8780            -> node tests/smoke.js http://localhost:8780/
//   prod: (cd docs && python3 -m http.server 8781) -> node tests/smoke.js http://localhost:8781/
// Exits with code 1 if any check fails.
const {chromium}=require('playwright');
const args=process.argv.slice(2);
const base=args.find(a=>a.startsWith('http'))||'http://localhost:8780/';
const shots=args.includes('--shots')?args[args.indexOf('--shots')+1]:null;
const EXPECT={items:27,tabs:7,mods:['economy','quests','life','fun','hero','story','world']};
const ZONES=['mistwood','stonevale','ashfield','frostpass','heart'];
let fails=0;const check=(ok,msg)=>{console.log((ok?'PASS ':'FAIL ')+msg);if(!ok)fails++};

(async()=>{const b=await chromium.launch();
for(const [w,h,tag] of [[393,852,'portrait'],[852,393,'landscape']]){
 const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:tag==='portrait'?'block':'allow'});
 // portrait blocks the service worker: requests it makes bypass page.route (update-banner test)
 const p=await c.newPage();const errs=[];
 p.on('pageerror',x=>errs.push(x.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(base);await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 await p.touchscreen.tap(w/2,h/2);await p.waitForTimeout(300);

 const items=await p.evaluate(()=>Object.keys(AE.ITEM).length);
 check(items>=EXPECT.items,`${tag}: ${items} mod items registered (>= ${EXPECT.items})`);

 for(const z of ZONES){
  await p.evaluate(z=>__AE.go(z),z);await p.waitForTimeout(300);
  await p.evaluate(()=>{for(let i=0;i<1800;i++)__AE.update(1/60);__AE.render()}); // 30 s of game time
  // useTarget refreshes on the UI tick, so let real frames run after each teleport
  const spots=await p.evaluate(()=>{const C=AE.Z.camp,s=Math.sign(AE.Z.npc.x-C.x);
   return{board:[C.x+s*20,C.y-146],gambler:[C.x+s*125,C.y+147]}/* stand almost on the spot: the priority bonus beats a passing villager only that close */});
  const camp={};
  // this probe checks where the board and the gambler stand, so wandering villagers are kept out of the nearest-target pick
  await p.evaluate(()=>{const l=__AE.mods.find(m=>m.id==='life');l._int=l.interact;l.interact=null});
  const want={board:'Задания',gambler:'Сыграть в кости'};
  // villagers wander through the camp and can be nearer than the target, so retry a few times
  for(const k in spots)for(let i=0;i<5&&camp[k]!==want[k];i++){await p.evaluate(([x,y])=>__AE.tp(x,y),spots[k]);await p.waitForTimeout(350);
   camp[k]=await p.evaluate(()=>AE.useTarget?AE.useTarget.label:null);if(camp[k]!==want[k])await p.waitForTimeout(700)}
  await p.evaluate(()=>{const l=__AE.mods.find(m=>m.id==='life');l.interact=l._int});
  await p.evaluate(()=>{const C=AE.Z.camp;__AE.tp(C.x+70,C.y+60)});
  check(camp.board===want.board&&camp.gambler===want.gambler,`${tag}/${z}: camp interactables ${JSON.stringify(camp)}`);
  if(shots){await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${tag}-${z}.png`})}
 }

 await p.evaluate(()=>AE.openSheet('bag'));await p.waitForTimeout(200);
 const tabs=await p.$$eval('#sheet nav button',bs=>bs.map(b=>b.dataset.tab));
 check(tabs.length===EXPECT.tabs,`${tag}: ${tabs.length} menu tabs [${tabs}]`);
 for(const id of tabs){await p.click(`#sheet nav button[data-tab="${id}"]`);await p.waitForTimeout(120);
  if(shots)await p.screenshot({path:`${shots}/${tag}-tab-${id}.png`})}
 { // menu: the tab row must not move when switching tabs, and the card must stay on screen
  const tops=new Set();let off=0;
  await p.evaluate(()=>AE.openSheet('bag'));
  for(const id of tabs){await p.click(`#sheet nav button[data-tab="${id}"]`);await p.waitForTimeout(100);
   const g=await p.evaluate(()=>{const n=document.querySelector('#sheet nav').getBoundingClientRect(),c=document.querySelector('#sheet .card').getBoundingClientRect();return{top:Math.round(n.top),bottom:c.bottom,h:innerHeight}});
   tops.add(g.top);if(g.bottom>g.h+1)off++}
  check(tops.size===1&&off===0,`${tag}: tab row stays put on every tab (tops ${[...tops]}), card fits the screen`)}
 await p.evaluate(()=>AE.closeSheet());

 await p.evaluate(()=>AE.saveNow());await p.reload();
 await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const saved=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('aethernfall_save_v40')||'{}').mods||{}));
 check(EXPECT.mods.every(m=>saved.includes(m)),`${tag}: save keeps mods [${saved}]`);


 if(tag==='portrait'){ // save safety: export/import code, backup slot, reset
  const boot=()=>p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
  const code=await p.evaluate(()=>{__AE.P.gold=321;AE.saveNow();return __AE.exportCode()});
  check(/^AEF1\./.test(code)&&!!(await p.evaluate(c=>!!__AE.decodeCode(c),code)),`${tag}: export code decodes (${code.length} chars)`);
  await p.evaluate(()=>{__AE.P.gold=777;AE.saveNow();AE.openSheet('set')});await p.waitForTimeout(150);
  await p.click('#impBtn');await p.fill('#impText','garbage');await p.click('[data-x="imp"]');await p.waitForTimeout(150);
  check(await p.isVisible('#impText'),`${tag}: bad code rejected, panel stays open`);
  await p.fill('#impText',code);await Promise.all([p.waitForEvent('load'),p.click('[data-x="imp"]')]);await boot();
  const imp=await p.evaluate(()=>({gold:__AE.P.gold,prev:JSON.parse(localStorage.getItem('aethernfall_save_v40_prev')||'{}').p?.gold,mods:Object.keys(JSON.parse(localStorage.getItem('aethernfall_save_v40')).mods||{})}));
  check(imp.gold===321&&imp.prev===777&&imp.mods.length===EXPECT.mods.length,`${tag}: import restores progress, old one kept as backup ${JSON.stringify(imp)}`);
  // leave the game first: its pagehide handler saves, which would overwrite the corruption
  await p.goto(new URL('manifest.json',base).href);
  const backupGold=await p.evaluate(()=>{localStorage.setItem('aethernfall_save_v40','{');return JSON.parse(localStorage.getItem('aethernfall_save_v40_prev')).p.gold});
  await p.goto(base);await boot();
  const restored=await p.evaluate(()=>__AE.P.gold);
  check(restored===backupGold&&(restored===321||restored===777),`${tag}: corrupted main save falls back to backup slot (gold ${restored})`);
  await p.evaluate(()=>AE.openSheet('set'));await p.click('#resetBtn');await Promise.all([p.waitForEvent('load'),p.click('#resetBtn')]);await boot();
  check(await p.evaluate(()=>__AE.P.gold!==777&&__AE.P.gold!==321&&__AE.P.level===1),`${tag}: "start over" really wipes both slots`);
  await p.evaluate(()=>__AE.a2hs(479.9));await p.waitForTimeout(400);
  check(await p.isHidden('#dialog'),`${tag}: no home-screen hint outside iOS Safari`);
 }

 if(tag==='portrait'){ // mod robustness: save versions + migration, broken mod isolation, update banner
  const boot=()=>p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
  await p.goto(new URL('manifest.json',base).href);
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('aethernfall_save_v40'));s.mods.mtest={a:1};if(s.modv)delete s.modv.mtest;localStorage.setItem('aethernfall_save_v40',JSON.stringify(s))});
  await p.goto(base);await boot();await p.touchscreen.tap(w/2,h/2);
  const mig=await p.evaluate(()=>{AE.register({id:'mtest',version:2,migrate:(d,from)=>({b:d.a+1,from}),load(d){window.__mt=d},save(){return window.__mt}});AE.saveNow();
   const s=JSON.parse(localStorage.getItem('aethernfall_save_v40'));return{got:window.__mt,v:s.modv}});
  check(mig.got&&mig.got.b===2&&mig.got.from===1&&mig.v.mtest===2&&mig.v.economy===1,`${tag}: mod save migrated v1 → v2 ${JSON.stringify(mig)}`);
  const t0=await p.evaluate(()=>{AE.register({id:'broken',name:'Сломанный',init(G){G.addTab({id:'brk',label:'Брк',html(){return'x'}})},update(){throw new Error('boom')}});return AE.time});
  await p.waitForTimeout(600);
  const br=await p.evaluate(()=>({r:AE.modErrors.broken,time:AE.time,toast:document.getElementById('toasts')?.textContent||''}));
  check(br.r&&br.r.off&&br.time>t0+.2,`${tag}: broken mod disabled after 3 errors, game keeps running ${JSON.stringify(br.r)}`);
  await p.evaluate(()=>AE.openSheet('set'));await p.waitForTimeout(150);
  const ui=await p.evaluate(()=>({tabs:[...document.querySelectorAll('#sheet nav button')].map(b=>b.dataset.tab),dot:!!document.querySelector('#sheet nav .dot'),bad:[...document.querySelectorAll('.modrow')].some(r=>/Сломанный/.test(r.textContent)&&r.querySelector('em.bad'))}));
  check(!ui.tabs.includes('brk')&&ui.dot&&ui.bad,`${tag}: settings show the disabled mod, its tab is hidden ${JSON.stringify(ui)}`);
  if(shots){await p.evaluate(()=>document.querySelector('.modrow').scrollIntoView({block:'center'}));await p.screenshot({path:`${shots}/mods-status.png`})}
  await p.evaluate(()=>AE.closeSheet());
  await p.route('**/index.html',async r=>{const res=await r.fetch();const body=(await res.text()).replace(/game\.js\?v=\w+/,'game.js?v=NEWER');await r.fulfill({response:res,body})});
  const upd=await p.evaluate(()=>__AE.checkUpdate());await p.unroute('**/index.html');
  check(upd&&await p.isVisible('#upd'),`${tag}: "new version" banner when index.html has a newer build`);
  if(shots)await p.screenshot({path:`${shots}/update-banner.png`});
  for(let i=errs.length-1;i>=0;i--)if(/\[mod broken\]|boom/.test(errs[i]))errs.splice(i,1);
 }
 if(tag==='landscape'){ // service worker precached the app shell
  const n=await p.evaluate(async()=>{await navigator.serviceWorker.ready;const k=(await caches.keys()).filter(k=>k.startsWith('aethernfall-'));return k.length?(await (await caches.open(k[0])).keys()).length:0});
  check(n>=11,`${tag}: service worker cache holds the app shell (${n} entries)`);
 }
 check(errs.length===0,`${tag}: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // iOS Safari tab (not installed): home-screen hint + settings warning
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
 const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(base);await p.evaluate(()=>localStorage.clear());await p.reload();
 await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});await p.touchscreen.tap(196,426);await p.waitForTimeout(300);
 await p.evaluate(()=>__AE.a2hs(479.9));await p.waitForTimeout(400);
 const txt=await p.textContent('#dlgText');
 check(await p.isVisible('#dialog')&&/На экран Домой/.test(txt),'ios: home-screen hint shown after 8 min of play');
 await p.click('#dlgOk');await p.evaluate(()=>__AE.a2hs(479.9));await p.waitForTimeout(400);
 check(await p.isHidden('#dialog'),'ios: hint not repeated within 3 days');
 await p.evaluate(()=>AE.openSheet('set'));await p.waitForTimeout(150);
 check(await p.isVisible('.warnline'),'ios: settings show the Safari storage warning');
 if(shots)await p.screenshot({path:`${shots}/ios-settings.png`});
 check(errs.length===0,`ios: no page errors${errs.length?' — '+errs.join(' | '):''}`);
 await c.close()}
{ // audio: CC0 samples decode after the first tap, zone music streams and follows the zone, levels persist
 const c=await b.newContext({viewport:{width:852,height:393}});const p=await c.newPage();const bad=[],errs=[];
 p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});p.on('pageerror',x=>errs.push(x.message));
 await p.goto(base);await p.evaluate(()=>localStorage.setItem('aef_settings_v4',JSON.stringify({sound:true})));await p.reload();
 await p.waitForFunction(()=>globalThis.AE&&AE.booted&&document.getElementById('loading').classList.contains('done'),null,{timeout:15000});await p.waitForTimeout(400);await p.mouse.click(200,200);
 await p.waitForFunction(()=>{const a=__AE.audio;return a.want>=40&&a.loaded===a.want},null,{timeout:15000}).catch(()=>{});
 await p.waitForTimeout(1500);let a=await p.evaluate(()=>__AE.audio);
 check(a.on&&a.loaded>=40&&a.loaded===a.want,`audio: ${a.loaded}/${a.want} sounds decoded after the first tap`);
 check(a.music==='mistwood'&&a.src.some(s=>/^mistwood\.mp3:[1-9]/.test(s))&&a.amb.includes('fire'),`audio: forest music playing, campfire crackle on ${JSON.stringify(a)}`);
 await p.evaluate(()=>__AE.go('stonevale'));await p.waitForTimeout(3000);a=await p.evaluate(()=>__AE.audio);
 check(a.music==='stonevale'&&a.src.some(s=>/^stonevale\.mp3:[0-9]/.test(s))&&a.src.some(s=>/:paused$/.test(s)),`audio: zone change crossfades to the valley track, old one stops ${JSON.stringify(a.src)}`);
 await p.evaluate(()=>__AE.musicSeam());await p.waitForTimeout(3000);a=await p.evaluate(()=>__AE.audio);
 check(a.music==='stonevale'&&/^stonevale\.mp3:[0-9.]+$/.test(a.src[1])&&/^stonevale\.mp3:paused$/.test(a.src[0]),`audio: track end crossfades into a fresh copy, no loop gap ${JSON.stringify(a.src)}`);
 await p.evaluate(()=>__AE.go('frostpass'));await p.waitForTimeout(3000);a=await p.evaluate(()=>__AE.audio);
 check(a.music==='frostpass'&&a.src.some(s=>/^frostpass\.mp3:[0-9.]+$/.test(s)),`audio: the pass has its own track ${JSON.stringify(a.src)}`);
 await p.evaluate(()=>__AE.go('heart'));await p.waitForTimeout(3000);a=await p.evaluate(()=>__AE.audio);
 check(a.music==='heart'&&a.src.some(s=>/^heart\.mp3:[0-9.]+$/.test(s)),`audio: the crater has its own track ${JSON.stringify(a.src)}`);
 await p.evaluate(()=>AE.openSheet('set'));await p.click('button[data-s="music"][data-v="0"]');await p.evaluate(()=>AE.closeSheet());await p.waitForTimeout(3000);
 a=await p.evaluate(()=>__AE.audio);const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('aef_settings_v4')));
 check(a.music===null&&a.src.every(s=>/:paused$/.test(s))&&st.music===0&&st.sfx===2&&!('sound' in st),`audio: music off stops it and is saved ${JSON.stringify(st)}`);
 await p.evaluate(()=>localStorage.setItem('aef_settings_v4',JSON.stringify({sound:false})));await p.reload();await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const mg=await p.evaluate(()=>({sfx:__AE.settings.sfx,music:__AE.settings.music}));
 check(mg.sfx===0&&mg.music===0,`audio: old "sound off" migrates to music and sounds off ${JSON.stringify(mg)}`);
 check(!bad.length&&!errs.length,`audio: no failed requests or page errors${bad.length||errs.length?' — '+bad.concat(errs).slice(0,5).join(' | '):''}`);
 await c.close()}
{ // 4.4 content: the Frost Pass, its enemies, the frost slow, the boss's ice spikes, the leap skill, old saves
 const c=await b.newContext({viewport:{width:852,height:393}});const p=await c.newPage();const errs=[];
 p.on('pageerror',x=>errs.push(x.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.setItem('aethernfall_save_v40',JSON.stringify({zoneId:'ashfield',cycle:0,qs:{mistwood:{s:4,c:0},stonevale:{s:4,c:0},ashfield:{s:4,c:0}},p:{level:6,gold:50,inv:{}}})));await p.goto(base);
 await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});await p.mouse.click(420,200);await p.waitForTimeout(300);
 const old=await p.evaluate(()=>({zone:__AE.zone,fp:__AE.qs.frostpass,ash:__AE.qs.ashfield.s,next:AE.Z.next}));
 check(old.zone==='ashfield'&&old.fp&&old.fp.s===0&&old.ash===4&&old.next==='frostpass',`frost: a 4.3 save loads, its portal now leads to the pass ${JSON.stringify(old)}`);
 await p.evaluate(()=>__AE.go('frostpass'));await p.waitForTimeout(300);
 const z=await p.evaluate(()=>{for(let i=0;i<300;i++)__AE.update(1/60);const t={};for(const e of __AE.enemies)t[e.type]=(t[e.type]||0)+1;return{t,npc:AE.Z.npc.name,next:AE.Z.next}});
 check(z.t.icewolf>0&&z.t.troll>0&&z.t.wraith>0&&z.next==='heart',`frost: the pass spawns ice wolves, trolls and wraiths ${JSON.stringify(z)}`);
 const sl=await p.evaluate(()=>{const P=__AE.P;P.max=P.hp=9999;const w=__AE.enemies.find(e=>e.type==='wraith'&&!e.dead);__AE.tp(w.x-220,w.y);let got=0;
  for(let i=0;i<60*10&&!got;i++){__AE.update(1/60);P.hp=Math.max(P.hp,5000);if(P.slowT>AE.time)got=1}return got});
 check(sl===1,'frost: a wraith frost bolt slows the player');
 const lk=await p.evaluate(()=>{const P=__AE.P;P.level=6;P.cd.s3=0;const e=__AE.enemies.find(e=>e.type==='troll'&&!e.dead);__AE.tp(e.x-180,e.y);return{id:__AE.enemies.indexOf(e),hp:e.hp}});
 await p.keyboard.press('t');await p.waitForTimeout(700);
 check(await p.evaluate(id=>__AE.enemies[id].hp,lk.id)===lk.hp,'frost: the leap is locked below level 7');
 await p.evaluate(()=>{__AE.P.level=7});await p.keyboard.press('t');await p.waitForTimeout(700);
 const lp=await p.evaluate(id=>{const e=__AE.enemies[id],P=__AE.P;return{hp:e.hp,st:e.st,d:Math.round(Math.hypot(e.x-P.x,e.y-P.y)),lz:P.lz}},lk.id);
 check(lp.hp<lk.hp&&lp.st==='stun'&&lp.d<80&&lp.lz===0,`frost: "Небесный удар" leaps to the troll, hits and stuns it ${JSON.stringify({was:lk.hp,...lp})}`);
 const bs=await p.evaluate(()=>{const P=__AE.P;__AE.setStep(3);const B=__AE.boss;__AE.tp(B.x-200,B.y);let spk=0,hit=0;
  for(let i=0;i<60*60&&!(spk>20&&i>60*20);i++){const h=P.hp;__AE.update(1/60);if(B.spk)spk++;P.hp=Math.max(P.hp,5000)}return{type:B.type,spk,name:B.d.n}});
 check(bs.type==='frostlord'&&bs.spk>0,`frost: the boss spawns and telegraphs ice spikes ${JSON.stringify(bs)}`);
 await p.evaluate(()=>__AE.go('heart'));await p.waitForTimeout(300);
 const hz=await p.evaluate(()=>{for(let i=0;i<300;i++)__AE.update(1/60);const t={};for(const e of __AE.enemies)t[e.type]=(t[e.type]||0)+1;return{t,npc:AE.Z.npc.name,next:AE.Z.next,pools:AE.Z.ponds.filter(p=>p.lava).length,mods:Object.keys(AE.modErrors)}});
 check(hz.t.voidwolf>0&&hz.t.starknight>0&&hz.t.starcaster>0&&hz.t.shardgolem>0&&hz.npc==='Смотритель Вейл'&&hz.next==='mistwood'&&hz.pools===3&&!hz.mods.length,`heart: the crater spawns its four new enemies, Вейл waits there, the portal leads home ${JSON.stringify(hz)}`);
 const hb=await p.evaluate(()=>{const P=__AE.P;__AE.setStep(3);const B=__AE.boss;__AE.tp(B.x-200,B.y);let spk=0,sum=0;
  for(let i=0;i<60*60&&!(spk>20&&i>60*25);i++){__AE.update(1/60);if(B.spk)spk++;if(__AE.enemies.some(e=>e.type==='voidwolf'&&e.pack==='summon'))sum=1;P.hp=Math.max(P.hp,5000)}return{type:B.type,spk,name:B.d.n}});
 check(hb.type==='kair'&&hb.spk>0,`heart: the father spawns as the boss and telegraphs crystal spikes ${JSON.stringify(hb)}`);
 const hk=await p.evaluate(()=>{const B=__AE.boss;AE.hitEnemy(B,1e8,0,0,false,'swing1');for(let i=0;i<5;i++)__AE.update(1/60);const st=__AE.mods.find(m=>m.id==='story').dbg.S;return{dead:!!B.dead,kair:!!st.ch.kair,q:__AE.qs.heart.s}});
 await p.waitForTimeout(1900);const hv=await p.evaluate(()=>{const n=document.getElementById('dlgName').textContent,t=document.getElementById('dlgText').textContent;AE.closeDialog();return{n,t:/Кайр|костёр|Костёр/.test(t)}});
 check(hk.dead&&hk.kair&&hk.q===4&&hv.n==='Видение',`heart: beating him opens chapter VI and shows the vision ${JSON.stringify({...hk,...hv})}`);
 const cy=await p.evaluate(()=>new Promise(r=>{const c0=AE.cycle;__AE.travel();setTimeout(()=>r({zone:__AE.zone,c0,c1:AE.cycle}),900)}));
 check(cy.zone==='mistwood'&&cy.c1===cy.c0+1,`heart: the portal home starts a new cycle ${JSON.stringify(cy)}`);
 check(!errs.length,`frost: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // test link ?zone=frostpass: own save slot, starts at level 7 in that zone, main save untouched
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 const boot=()=>p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 await p.goto(new URL('manifest.json',base).href);const main=JSON.stringify({zoneId:'stonevale',cycle:0,qs:{mistwood:{s:4,c:0}},p:{level:3,gold:777,inv:{}}});
 await p.evaluate(m=>{localStorage.clear();localStorage.setItem('aethernfall_save_v40',m)},main);
 await p.goto(new URL('?zone=frostpass',base).href);await boot();
 const t=await p.evaluate(()=>{__AE.P.gold=5;AE.saveNow();return{zone:__AE.zone,lvl:__AE.P.level,pot:__AE.P.pot,ash:__AE.qs.ashfield.s,main:localStorage.getItem('aethernfall_save_v40'),slot:!!localStorage.getItem('aethernfall_try_frostpass')}});
 check(t.zone==='frostpass'&&t.lvl>=7&&t.pot===5&&t.ash===4&&t.main===main&&t.slot,`try link: opens the pass at level ${t.lvl}, own slot, main save untouched`);
 await p.goto(new URL('manifest.json',base).href);await p.goto(base);await boot();
 const m=await p.evaluate(()=>({zone:__AE.zone,gold:__AE.P.gold}));
 check(m.zone==='stonevale'&&m.gold===777,`try link: the plain link still loads the main save ${JSON.stringify(m)}`);
 await p.goto(new URL('manifest.json',base).href);await p.goto(new URL('?zone=xyz',base).href);await boot();
 check(await p.evaluate(()=>__AE.P.gold===777),'try link: an unknown zone falls back to the main save');
 check(!errs.length,`try link: no page errors${errs.length?' — '+errs.join(' | '):''}`);
 await c.close()}
{ // hero mod: talents, gear, crafting, drops, champions, cheat-death, save
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=stonevale',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const H="__AE.mods.find(m=>m.id==='hero').dbg";
 const t=await p.evaluate(H=>{const d=eval(H),o={};o.d0=AE.pDmg();o.h0=AE.maxHp();d.learn('edge',5);d.learn('tough',1);o.d1=AE.pDmg();o.h1=AE.maxHp();return o},H);
 check(t.d1>t.d0&&t.h1>t.h0,`hero: talents raise damage and health ${JSON.stringify(t)}`);
 await p.evaluate(H=>{const d=eval(H);d.S.t={};d.calc();d.give(d.makeItem(4,15,'weapon','dawn'));d.give(d.makeItem(0,3,'helm'));d.give(d.makeItem(1,3,'boots'));AE.P.gold=5000;AE.give('essence',40,true)},H);
 await p.evaluate(()=>AE.openSheet('hero'));await p.waitForTimeout(150);
 const d0=await p.evaluate(()=>AE.pDmg());
 await p.click('[data-a="equip"]');await p.waitForTimeout(100);
 const g=await p.evaluate(H=>{const d=eval(H);return{dmg:AE.pDmg(),w:d.S.eq.weapon&&d.S.eq.weapon.name,bag:d.S.bag.length}},H);
 check(g.w==='Клинок Зари'&&g.dmg>d0,`hero: the best item sorts first and equips from the tab, damage ${d0} → ${g.dmg}`);
 await p.click('[data-a="up"][data-k="weapon"]');await p.waitForTimeout(100);
 const u=await p.evaluate(H=>{const d=eval(H);return{up:d.S.eq.weapon.up,dmg:AE.pDmg(),ess:AE.count('essence')}},H);
 check(u.up===1&&u.dmg>g.dmg&&u.ess<40,`hero: upgrade +1 costs essence and adds damage ${JSON.stringify(u)}`);
 await p.click('[data-a="salvageAll"]');await p.waitForTimeout(100);
 const sv=await p.evaluate(H=>{const d=eval(H);return{bag:d.S.bag.length,ess:AE.count('essence')}},H);
 check(sv.bag===0&&sv.ess>u.ess,`hero: salvage-all empties common gear into essence ${JSON.stringify(sv)}`);
 for(const k of['tal','stats']){await p.click(`[data-a="cat"][data-k="${k}"]`);await p.waitForTimeout(80)}
 const ovf=await p.evaluate(()=>{const s=document.getElementById('sheetBody');return s.scrollWidth-s.clientWidth});
 check(ovf<=1,`hero: the tab fits a phone width (overflow ${ovf}px)`);
 await p.evaluate(()=>AE.closeSheet());
 const dr=await p.evaluate(H=>{const d=eval(H),P=AE.P;const e=AE.spawnEnemy('golem',P.x+300,P.y,'t_hero');d.champion(e);const ok=!!e.champ&&e.elite&&/·/.test(e.qname);const n0=d.loot.length;e.hp=1;AE.hitEnemy(e,999,0,0,false,'swing1');
  return{ok,name:e.qname,drops:d.loot.length-n0}},H);
 check(dr.ok&&dr.drops>=1,`hero: a champion gets affixes and a name, and always drops gear ${JSON.stringify(dr)}`);
 await p.evaluate(H=>{const d=eval(H),P=AE.P;for(const l of d.loot){l.x=P.x;l.y=P.y;l.t=1;l.z=0;l.vz=0}},H);await p.waitForTimeout(400);
 const pk=await p.evaluate(H=>{const d=eval(H);return{left:d.loot.length,bag:d.S.bag.length}},H);
 check(pk.left===0&&pk.bag>=1,`hero: walking over drops picks them up ${JSON.stringify(pk)}`);
 const le=await p.evaluate(H=>{const d=eval(H),P=AE.P;d.S.eq.chest=d.makeItem(4,15,'chest','phoenix');d.calc();P.iframes=0;P.hp=5;AE.hurtPlayer(99999,null,true);const a=Math.round(P.hp);P.iframes=0;P.hp=5;AE.hurtPlayer(99999,null,true);return{first:a,dead:!!P.dead}},H);
 check(le.first>0&&le.dead,`hero: Сердце феникса saves once, then the cooldown lets death through ${JSON.stringify(le)}`);
 await p.waitForTimeout(3500);
 const saved=await p.evaluate(()=>{AE.saveNow();const h=JSON.parse(localStorage.getItem('aethernfall_try_stonevale')).mods.hero;return{w:h.eq.weapon&&h.eq.weapon.up,chest:h.eq.chest&&h.eq.chest.leg}});
 check(saved.w===1&&saved.chest==='phoenix',`hero: gear and upgrades are saved ${JSON.stringify(saved)}`);
 const lk=await p.evaluate(H=>{const d=eval(H),S=d.S,L=AE.LOOK.player;for(const lg of ['dawn','crown','phoenix','gale']){const it=d.makeItem(4,10,null,lg);S.eq[it.sl]=it}d.calc();
  const o={helm:L.helm&&L.helm.k,core:!!(L.armor&&L.armor.core),blade:!!(L.blade&&L.blade.glow),boots:!!L.boots};AE.openSheet('hero');return o},H);
 await p.waitForTimeout(150);await p.click('[data-a=cat][data-k=gear]');await p.waitForTimeout(250);
 const px=await p.evaluate(H=>{const c=document.getElementById('hr-doll');let n=0;if(c){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i]>0)n++}
  const S=eval(H).S;for(const sl of ['weapon','helm','chest','boots'])S.eq[sl]=null;eval(H).calc();const L=AE.LOOK.player;AE.closeSheet();return{n,bare:!L.helm&&!L.armor&&!L.boots&&!L.blade}},H);
 check(lk.helm===4&&lk.core&&lk.blade&&lk.boots&&px.n>800&&px.bare,`hero: worn gear shows on the heroine and in the tab portrait, and comes off ${JSON.stringify({...lk,...px})}`);
 check(!errs.length,`hero: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // dungeons: gate, floors, walls, arena, chests, guardian, exit, death below, save
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=mistwood',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const g=await p.evaluate(()=>{const g=__AE.gate,c=AE.Z.camp;__AE.tp(g.x,g.y+80);return{d:Math.round(Math.hypot(g.x-c.x,g.y-c.y))}});await p.waitForTimeout(300);
 const lab=await p.evaluate(()=>document.getElementById('use').textContent);
 check(g.d>500&&/подземелье/.test(lab),`dungeon: each zone has a gate away from camp, the use button offers to go down ${JSON.stringify({...g,lab})}`);
 await p.click('#use');await p.waitForTimeout(150);await p.click('#dlgChoices button');await p.waitForTimeout(1000);
 const f1=await p.evaluate(()=>{const D=__AE.dg;return D&&{floor:D.floor,rooms:D.rooms.length,roles:D.rooms.map(r=>r.role),start:D.rooms[0].role,en:AE.enemies.filter(e=>!e.dead).length,obj:document.getElementById('objText').textContent,api:AE.dungeon}});
 check(f1&&f1.floor===1&&f1.rooms>=5&&f1.roles.includes('end')&&f1.en>0&&/Этаж 1\/3/.test(f1.obj)&&f1.api&&f1.api.floor===1,`dungeon: the gate leads to floor 1 with rooms and enemies ${JSON.stringify(f1)}`);
 // walls stop the player and shots; enemies out of sight don't notice her
 const w=await p.evaluate(()=>{const D=__AE.dg,r=D.rooms[0],P=AE.P;let tx=r.x;while(tx<r.x+r.w&&(D.walk[(r.y-1)*43+tx]||D.walk[(r.y-2)*43+tx]))tx++;const X=(tx+.5)*64;__AE.tp(X,r.cy);for(let i=0;i<200;i++){P.y-=10;__AE.collide(P)}const inY=P.y>=r.y*64;const s0=AE.shots.length;AE.shots.push({x:X,y:r.y*64+20,z:20,vx:0,vy:-600,r:6,dmg:1,life:2,hostile:true,kind:'fire',a:0});__AE.update(1/60);__AE.update(.1);__AE.update(.1);return{inY,shot:AE.shots.length===s0,solid:AE.solidAt(X,r.y*64-40),floor:AE.solidAt(X,r.cy)}});
 check(w.inY&&w.shot&&w.solid&&!w.floor,`dungeon: walls block walking and shots ${JSON.stringify(w)}`);
 const a=await p.evaluate(()=>{const D=__AE.dg,r=D.rooms.find(r=>r.role==='arena');if(!r)return{skip:1};__AE.tp(r.cx,r.cy);for(let i=0;i<4;i++)__AE.update(1/60);const s={sealed:D.sealed===r.id,wave:D.wave};
  const P=AE.P;for(let i=0;i<150;i++){P.x+=9;__AE.collide(P)}s.held=P.x<(r.x+r.w)*64;
  for(let k=0;k<3;k++){for(const e of AE.enemies)if(!e.dead)AE.hitEnemy(e,1e7,0,0,false,'swing1');for(let i=0;i<50;i++)__AE.update(1/60)}
  s.open=D.sealed===null&&r.done;s.chest=D.objs.some(o=>o.t==='chest'&&o.tier===1);return s});
 check(a.skip||(a.sealed&&a.wave===1&&a.held&&a.open&&a.chest),`dungeon: an arena room locks its doors for two waves, then opens with a chest ${JSON.stringify(a)}`);
 const ch=await p.evaluate(()=>{const D=__AE.dg,o=D.objs.find(o=>o.t==='chest'&&!o.open);if(!o)return{skip:1};const n0=AE.enemies.length,k0=__AE.mods.find(m=>m.id==='hero').dbg.loot.length;__AE.dgUse(o);return{open:o.open,gear:__AE.mods.find(m=>m.id==='hero').dbg.loot.length>k0}});
 check(ch.skip||(ch.open&&ch.gear),`dungeon: a chest opens and the hero mod drops gear from it ${JSON.stringify(ch)}`);
 await p.evaluate(()=>__AE.dgDescend());await p.waitForTimeout(800);await p.evaluate(()=>__AE.dgDescend());await p.waitForTimeout(800);
 const gd=await p.evaluate(()=>{const D=__AE.dg;__AE.tp(D.end.cx,D.end.cy+50);for(let i=0;i<5;i++)__AE.update(1/60);const g=D.guard;return{floor:D.floor,g:g&&g.type,boss:__AE.boss===g}});
 check(gd.floor===3&&gd.g==='lich'&&gd.boss,`dungeon: floor 3 ends with the guardian, shown as a boss ${JSON.stringify(gd)}`);
 const dn=await p.evaluate(()=>{const D=__AE.dg;AE.hitEnemy(D.guard,1e8,0,0,false,'swing1');for(let i=0;i<5;i++)__AE.update(1/60);return{done:D.done,exit:D.objs.some(o=>o.t==='exit'),big:D.objs.some(o=>o.t==='chest'&&o.tier===2),rec:AE.dgs.mistwood,qs:__AE.qs.mistwood.s}});
 check(dn.done&&dn.exit&&dn.big&&dn.rec&&dn.rec.clears===1&&dn.rec.best===3&&dn.qs===0,`dungeon: the guardian falls — big chest, exit, a clear on record, zone quest untouched ${JSON.stringify(dn)}`);
 const rf=await p.evaluate(()=>{const o=__AE.dg.objs.find(o=>o.use==='Войти в Разлом');return !!o&&(__AE.dgUse(o),true)});await p.waitForTimeout(900);
 const r4=await p.evaluate(()=>({d:AE.dungeon,obj:document.getElementById('objText').textContent,down:__AE.dg.objs.some(o=>o.t==='down'),n:AE.enemies.filter(e=>!e.dead).length}));
 check(rf&&r4.d.floor===4&&r4.d.rift&&r4.d.aff.length===1&&r4.down&&r4.n>0&&/Разлом/.test(r4.obj),`rift: past the guardian the stairs lead into the Rift, floor 4 with an affix and a way down ${JSON.stringify(r4)}`);
 await p.evaluate(()=>__AE.dgDescend());await p.waitForTimeout(900);
 const r5=await p.evaluate(()=>{const D=__AE.dg;__AE.tp(D.end.cx,D.end.cy);for(let i=0;i<10;i++)__AE.update(1/60);const g=D.guard,ok=!!g&&g.type===D.gtype;AE.hitEnemy(g,1e9,0,0,false,'swing1');for(let i=0;i<5;i++)__AE.update(1/60);return{ok,gt:D.gtype,next:D.objs.some(o=>o.use==='Глубже: этаж 6'),deep:AE.dgs.mistwood.deep,clears:AE.dgs.mistwood.clears}});
 check(r5.ok&&r5.next&&r5.deep===5&&r5.clears===1,`rift: every fifth floor has a guardian from any dungeon, beating it opens the way deeper, the depth is recorded ${JSON.stringify(r5)}`);
 await p.evaluate(()=>__AE.dgLeave());await p.waitForTimeout(900);
 const out=await p.evaluate(()=>({dg:AE.dungeon,near:Math.round(Math.hypot(AE.P.x-__AE.gate.x,AE.P.y-__AE.gate.y)),en:AE.enemies.length,props:AE.props.length,mods:Object.values(AE.modErrors).length,saved:JSON.parse(localStorage.getItem('aethernfall_try_mistwood')).dgs}));
 check(!out.dg&&out.near<120&&out.en>5&&out.props>50&&out.saved.mistwood.clears===1&&out.saved.mistwood.deep===5,`dungeon: the way out returns to the gate, the overworld as it was, the clear saved ${JSON.stringify(out)}`);
 await p.evaluate(()=>__AE.enterDungeon());await p.waitForTimeout(800);
 await p.evaluate(()=>{const P=AE.P;P.iframes=0;P.hp=1;AE.hurtPlayer(1e7,null,true)});await p.waitForTimeout(2300);
 const dd=await p.evaluate(()=>({dg:!!AE.dungeon,dead:AE.P.dead,camp:Math.round(Math.hypot(AE.P.x-AE.Z.camp.x,AE.P.y-AE.Z.camp.y))}));
 check(!dd.dg&&!dd.dead&&dd.camp<150,`dungeon: dying below wakes you at the camp fire ${JSON.stringify(dd)}`);
 check(!errs.length,`dungeon: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // dungeon secrets (5.9): a cracked wall hides a vault, a blood altar, a rune puzzle and blessing shrines
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 const W=ms=>p.waitForTimeout(ms),E=(f,a)=>p.evaluate(f,a);
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 await E(()=>__AE.enterDungeon());await p.waitForFunction(()=>!!__AE.dg,null,{timeout:5000});await W(800);
 // a floor that has all three (generation is seeded, so look for one)
 const seed=await E(()=>{for(let i=0;i<80;i++){const s=1000+i*37;__AE.dg.seed=s;__AE.dgGen(2);const D=__AE.dg;if(D.cracks.length&&D.rooms.some(r=>r.role==='altar')&&D.puz)return s}return -1});
 const gen=async()=>{await E(s=>{__AE.dg.seed=s;__AE.dgGen(2);for(const e of AE.enemies)e.dead=true},seed);await W(300)};
 await gen();
 const f0=await E(()=>{const D=__AE.dg,c=D.cracks[0],v=D.rooms[c.room];return{seed:__AE.dg.seed,role:v.role,hid:D.hid.reduce((a,b)=>a+b,0),bless:D.objs.filter(o=>o.t==='bless').length,casket:D.objs.some(o=>o.t==='casket'&&o.locked),altar:D.objs.some(o=>o.t==='altar'&&o.st==='idle')}});
 check(seed>0&&f0.role==='vault'&&f0.hid>=9&&f0.bless===1&&f0.casket&&f0.altar,`secrets: a floor holds a sealed vault, an altar, a locked rune casket and one blessing shrine ${JSON.stringify(f0)}`);
 // vault: break the cracked wall from outside
 // the side away from the vault is the room the crack faces
 const out=await E(()=>{const D=__AE.dg,c=D.cracks[0],v=D.rooms[c.room],a=c.tx<v.x?-1:c.tx>=v.x+v.w?1:0,b2=a?0:c.ty<v.y?-1:1;return[(c.tx+a+.5)*64,(c.ty+b2+.5)*64]});
 await E(o=>__AE.tp(o[0],o[1]),out);await W(400);
 const v0=await E(()=>({open:__AE.dg.cracks[0].open,hint:!!__AE.dg.cracks[0].hint}));
 await E(()=>{__AE.P.dashT=.2});await W(300);
 const v1=await E(()=>{const D=__AE.dg,c=D.cracks[0],ch=D.objs.find(o=>o.vault);return{open:c.open,hid:D.hid.reduce((a,b)=>a+b,0),chest:!!ch,sec:AE.dgs.ashfield.sec,ch:ch&&[ch.x,ch.y]}});
 check(!v0.open&&v0.hint&&v1.open&&v1.hid===0&&v1.chest&&v1.sec===1,`secrets: the wall hints when near, a dash breaks it, the vault opens with a chest and counts ${JSON.stringify({v0,v1})}`);
 await E(o=>__AE.tp(o[0],o[1]+40),v1.ch);await W(300);
 const inV=await E(o=>Math.hypot(__AE.P.x-o[0],__AE.P.y-o[1]-40)<12,v1.ch);
 check(inV,`secrets: the heroine can walk into the opened vault`);
 // altar: three waves inside 30 s, then a tier-2 chest
 await E(()=>{const o=__AE.dg.objs.find(o=>o.t==='altar');__AE.tp(o.x,o.y+60);__AE.dgUse(o)});await W(500);
 const ws=[];for(let k=0;k<4;k++){ws.push(await E(()=>{const o=__AE.dg.objs.find(o=>o.t==='altar');const es=AE.enemies.filter(e=>!e.dead&&e.oathA===o);for(const e of es){e._hr=1;AE.hitEnemy(e,1e7,0,0,0,'test')}return o.st+':'+o.wave+':'+es.length}));await W(600)}
 const al=await E(()=>{const o=__AE.dg.objs.find(o=>o.t==='altar'),ch=__AE.dg.objs.find(o=>o.oath);return{st:o.st,tier:ch&&ch.tier,oath:AE.dgs.ashfield.oath,obj:document.getElementById('objText').textContent}});
 check(ws[0].startsWith('on:1')&&ws[2].startsWith('on:3')&&al.st==='done'&&al.tier===2&&al.oath===1,`secrets: the oath brings three waves, then a tier-2 chest ${JSON.stringify({ws,al})}`);
 await gen();await E(()=>{const o=__AE.dg.objs.find(o=>o.t==='altar');__AE.tp(o.x,o.y+60);__AE.dgUse(o)});await W(400);
 const ob=await E(()=>document.getElementById('objText').textContent);
 await E(()=>{const s=__AE.dg.rooms[0];__AE.tp(s.cx,s.cy)});await W(400);
 const af=await E(()=>__AE.dg.objs.find(o=>o.t==='altar').st);
 check(/Клятва/.test(ob)&&af==='fail',`secrets: the goal line shows the oath; leaving the room breaks it ${JSON.stringify({ob,af})}`);
 // rune puzzle: a wrong plate hurts and replays, the right order opens the casket
 await gen();
 const pz=await E(()=>{const Z=__AE.dg.puz,r=__AE.dg.rooms[Z.room];__AE.tp(r.cx,r.cy);return{seq:Z.seq,pl:Z.pl.map(q=>[q.x,q.y]),c:[r.cx,r.cy]}});
 await W(300);await p.waitForFunction(()=>__AE.dg.puz.started&&!__AE.dg.puz.showing,null,{timeout:8000});
 const hp0=await E(()=>__AE.P.hp);await E(q=>__AE.tp(q[0],q[1]),pz.pl[(pz.seq[0]+1)%4]);await W(250);
 const pw=await E(()=>{const Z=__AE.dg.puz;return{fails:Z.fails,showing:Z.showing,hp:__AE.P.hp}});
 check(pw.fails===1&&pw.showing&&pw.hp<hp0,`secrets: a wrong rune shocks and replays the order ${JSON.stringify({pw,hp0})}`);
 await E(q=>__AE.tp(q[0],q[1]),pz.c);await p.waitForFunction(()=>!__AE.dg.puz.showing,null,{timeout:8000});
 for(const i of pz.seq){await E(q=>__AE.tp(q[0],q[1]),pz.pl[i]);await W(180);await E(q=>__AE.tp(q[0],q[1]),pz.c);await W(150)}
 const g0=await E(()=>__AE.P.gold);await E(()=>{const ck=__AE.dg.objs.find(o=>o.t==='casket');__AE.tp(ck.x,ck.y+40);__AE.dgUse(ck)});await p.waitForFunction(g=>__AE.P.gold>g,g0,{timeout:4000}).catch(()=>{});
 const pr=await E(()=>{const Z=__AE.dg.puz,ck=__AE.dg.objs.find(o=>o.t==='casket');return{solved:Z.solved,open:ck.open,gold:__AE.P.gold,runes:AE.dgs.ashfield.runes}});
 check(pr.solved&&pr.open&&pr.gold>g0&&pr.runes===1,`secrets: the right order opens the casket ${JSON.stringify({...pr,g0})}`);
 // blessings: each one does its job and runs out
 const bl=await E(()=>{const P=__AE.P,r={};const d0=AE.pDmg();
  P.bless=null;__AE.dgUse({t:'bless',k:'fury',x:P.x,y:P.y});r.fury=AE.pDmg()/d0;
  P.bless=null;__AE.dgUse({t:'bless',k:'stone',x:P.x,y:P.y});P.hp=AE.maxHp();P.iframes=0;const h0=P.hp;AE.hurtPlayer(40,null,false);r.stone=h0-P.hp;
  P.bless=null;P.hp=AE.maxHp();P.iframes=0;const h1=P.hp;AE.hurtPlayer(40,null,false);r.plain=h1-P.hp;
  P.bless=null;__AE.dgUse({t:'bless',k:'wind',x:P.x,y:P.y});r.wind=P.bless.k;r.left=Math.round(P.bless.t-AE.time);return r});
 await W(400);const chip=await E(()=>{const e=document.getElementById('bless'),b=e.getBoundingClientRect();return{shown:!e.classList.contains('hidden'),txt:e.textContent,r:[b.left|0,b.top|0,b.right|0,b.bottom|0]}});
 await E(()=>{__AE.P.bless.t=AE.time-1});await W(400);const gone=await E(()=>document.getElementById('bless').classList.contains('hidden')&&AE.pDmg()>0);
 check(bl.fury>1.25&&bl.stone<bl.plain&&bl.wind==='wind'&&bl.left===60&&chip.shown&&/Ветер/.test(chip.txt)&&chip.r[0]<200&&gone,`secrets: fury, stone and wind work for 60 s; the HUD chip shows and goes away ${JSON.stringify({bl,chip,gone})}`);
 if(shots){await gen();await E(o=>__AE.tp(o[0],o[1]),out);await W(700);await p.screenshot({path:`${shots}/secrets-crack.png`})}
 check(!errs.length,`secrets: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // skill runes: choose in the hero tab, each variant changes the skill, the choice is saved
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=heart',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 await p.evaluate(()=>{AE.P.level=16;AE.openSheet('hero')});await p.waitForTimeout(200);await p.click('[data-a=cat][data-k=sk]');await p.waitForTimeout(200);
 const lk=await p.evaluate(()=>({n:document.querySelectorAll('[data-a=rune]').length}));
 await p.click('[data-a=rune][data-k="s2:1"]');await p.waitForTimeout(200);await p.evaluate(()=>AE.closeSheet());
 const ch=await p.evaluate(()=>{const P=AE.P,E=AE.enemies.filter(e=>!e.dead).slice(0,4);E.forEach((e,i)=>{e.x=P.x+90+i*70;e.y=P.y;e.st='stun';e.t=9;e.kx=e.ky=0});P.dir=0;P.st=100;P.cd.s2=0;return{r:AE.runeOf('s2')}});
 await p.keyboard.press('2');await p.evaluate(()=>{for(let i=0;i<40;i++)__AE.update(1/60)});
 ch.hit=await p.evaluate(()=>AE.enemies.filter(e=>e.hp<e.max).length);
 check(lk.n===9&&ch.r===1&&ch.hit>=3,`runes: the hero tab lists nine runes, the chain lightning jumps between enemies ${JSON.stringify({...lk,...ch})}`);
 const fw=await p.evaluate(()=>{AE.setRune('s1',1);AE.setRune('s3',2);const P=AE.P;P.st=100;P.cd.s1=0;for(const e of AE.enemies.filter(e=>!e.dead).slice(0,3)){e.x=P.x+50;e.y=P.y+20;e.st='stun';e.t=9}return 1});
 await p.keyboard.press('1');await p.evaluate(()=>{for(let i=0;i<40;i++)__AE.update(1/60)});
 const burn=await p.evaluate(()=>AE.enemies.filter(e=>e.burnT>AE.time).length);
 const lock=await p.evaluate(()=>{AE.P.level=5;const r=AE.setRune('s2',2);AE.P.level=16;return r});
 await p.reload();await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const sv=await p.evaluate(()=>AE.P.runes);
 check(burn>0&&lock===false&&sv.s1===1&&sv.s2===1&&sv.s3===2,`runes: the fire whirl sets enemies alight, a locked rune can't be taken, the choice survives a reload ${JSON.stringify({burn,lock,sv})}`);
 check(!errs.length,`runes: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // gems & sets: sockets take gems, punching and cutting cost, set bonuses and the 4-piece effect, save
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const id=await p.evaluate(()=>{const D=__AE.mods.find(m=>m.id==='hero').dbg;AE.P.gold=5000;AE.give('essence',100,true);const w=D.makeItem(3,10,'weapon');w.so=1;w.g=[null];D.give(w);AE.give('gem_ruby_1',4,true);return w.id});
 await p.evaluate(()=>AE.openSheet('hero'));await p.waitForTimeout(200);await p.click(`[data-a=equip][data-k="${id}"]`);await p.waitForTimeout(100);
 const d0=await p.evaluate(()=>AE.pDmg());
 await p.click('[data-a=sock][data-k="weapon:0"]');await p.waitForTimeout(100);await p.click('[data-a=gemin][data-k="weapon:0:gem_ruby_1"]');await p.waitForTimeout(100);
 const d1=await p.evaluate(()=>({d:AE.pDmg(),n:AE.count('gem_ruby_1')}));
 const pcost=await p.evaluate(()=>{const D=__AE.mods.find(m=>m.id==='hero').dbg;return D.punchCost(D.S.eq.weapon).gold});
 await p.click('[data-a=punch][data-k=weapon]');await p.waitForTimeout(100);
 const pu=await p.evaluate(()=>({so:__AE.mods.find(m=>m.id==='hero').dbg.S.eq.weapon.so,ess:AE.count('essence'),gold:AE.P.gold}));
 await p.click('[data-a=cut][data-k=gem_ruby_1]');await p.waitForTimeout(100);
 const cu=await p.evaluate(()=>({r1:AE.count('gem_ruby_1'),r2:AE.count('gem_ruby_2')}));
 check(d1.d>d0&&d1.n===3&&pu.so===2&&pu.ess===80&&pu.gold===5000-pcost&&cu.r1===0&&cu.r2===1,`gems: a ruby in a socket raises damage, a new socket costs essence and gold, three stones cut into one better ${JSON.stringify({d0,d1,pu,cu})}`);
 const st=await p.evaluate(()=>{const D=__AE.mods.find(m=>m.id==='hero').dbg,S=D.S;S.eq.helm=D.makeItem(3,10,'helm',null,'ash');S.eq.chest=D.makeItem(3,10,'chest',null,'ash');D.calc();const two=D.stats.sets.ash===2&&!D.stats.set4.ash;const dm2=AE.pDmg();
  S.eq.weapon.set=null;S.eq.boots=D.makeItem(3,10,'boots',null,'ash');S.eq.weapon=Object.assign(D.makeItem(3,10,'weapon',null,'ash'),{so:2,g:['gem_ruby_1',null]});D.calc();
  const E=AE.enemies.filter(e=>!e.dead)[0],P=AE.P;E.x=P.x+40;E.y=P.y;AE.hitEnemy(E,10,0,0,false,'swing1');return{two,four:!!D.stats.set4.ash,burn:E.burnT>AE.time,name:S.eq.chest.name}});
 check(st.two&&st.four&&st.burn&&st.name==='Латы Ильмара',`sets: two pieces give the bonus, all four set enemies alight ${JSON.stringify(st)}`);
 await p.evaluate(()=>{AE.closeSheet();AE.save()});await p.reload();await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const sv=await p.evaluate(()=>{const S=__AE.mods.find(m=>m.id==='hero').dbg.S;return{set:S.eq.boots&&S.eq.boots.set,g:S.eq.weapon&&S.eq.weapon.g,r2:AE.count('gem_ruby_2')}});
 check(sv.set==='ash'&&sv.g&&sv.g[0]==='gem_ruby_1'&&sv.r2===1,`gems & sets: sockets, stones and set pieces survive a reload ${JSON.stringify(sv)}`);
 check(!errs.length,`gems & sets: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // world mod: the wolf companion and the four world events
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=stonevale',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const early=await p.evaluate(()=>{const c=AE.Z.camp;__AE.tp(c.x+60,c.y+60);for(let i=0;i<240;i++)__AE.update(1/60);return document.body.innerText.includes('Волчонок')});
 const ch=await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world'),c=W.npcChoices('stonevale');if(c[0])c[0].act();return c.map(x=>x.label)});await p.waitForTimeout(200);
 const offer=ch[0]==='Чей это волчонок?'&&await p.evaluate(()=>document.body.innerText.includes('Волчонок'));await p.click('text=Взять с собой');await p.waitForTimeout(150);
 const pf=await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world').dbg,E=AE.enemies.filter(e=>!e.dead&&!e.boss)[0];__AE.tp(E.x-80,E.y);E.st='chase';E.hp=E.max=9e6;E.dmg=0;for(let i=0;i<240;i++)__AE.update(1/60);return{pet:W.S.pet,hit:E.hp<E.max}});
 check(!early&&offer&&pf.pet===1&&pf.hit,`world: the camp NPC asks about the wolf pup (never a popup), it follows and bites enemies next to the heroine ${JSON.stringify({early,offer,...pf})}`);
 const ev=await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world').dbg,c=AE.Z.camp,o={};__AE.tp(c.x+900>AE.WW-200?c.x-900:c.x+900,c.y);
  W.start('inv');const v=W.ev;__AE.tp(v.x+80,v.y);for(let s=0;s<6;s++){for(let i=0;i<10;i++)__AE.update(1/60);for(const e of AE.enemies)if(e.wev===v.id&&!e.dead)AE.hitEnemy(e,1e9,0,0,false,'swing1');for(let i=0;i<10;i++)__AE.update(1/60)}o.inv=!W.ev&&v.wave===3;
  W.start('thief');const t=W.ev.e;__AE.tp(t.x-120,t.y);for(let i=0;i<60;i++)__AE.update(1/60);o.fled=Math.hypot(t.x-AE.P.x,t.y-AE.P.y)>150;AE.hitEnemy(t,1e9,0,0,false,'swing1');__AE.update(1/60);o.thief=!W.ev;
  W.start('star');for(let i=0;i<120;i++)__AE.update(1/60);o.star=W.ev&&W.ev.k==='star';W.ev.until=0;W.ev.met=[];__AE.update(1/60);o.starEnd=!W.ev;
  W.start('car');o.car=W.ev&&W.ev.k==='car';return o});
 check(ev.inv&&ev.fled&&ev.thief&&ev.star&&ev.starEnd&&ev.car,`world: an invasion runs three waves and closes, the thief runs and can be caught, a starfall ends, a caravan stops ${JSON.stringify(ev)}`);
 await p.evaluate(()=>{const v=__AE.mods.find(m=>m.id==='world').dbg.ev;__AE.tp(v.x+40,v.y+30);AE.P.gold=500;AE.P.pot=1;AE.openDialog&&0});
 const tr=await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world');let lab=null;W.interact((o,r,l,act)=>{if(o===W.dbg.ev){lab=l;act(o)}});return lab});await p.waitForTimeout(150);
 await p.click('text=Связка зелий');await p.waitForTimeout(150);
 const bought=await p.evaluate(()=>{const v=__AE.mods.find(m=>m.id==='world').dbg.ev;return{pot:AE.P.pot,gold:AE.P.gold,sold:!!(v&&v.sold&&v.sold.pot)}});
 check(tr==='Торговать'&&bought.pot===5&&bought.sold,`world: the caravan trader sells a potion bundle (gold is not compared: starfall coins can be picked up meanwhile) ${JSON.stringify({tr,...bought})}`);
 await p.evaluate(()=>{AE.closeDialog();AE.save()});await p.reload();await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const sv=await p.evaluate(()=>__AE.mods.find(m=>m.id==='world').dbg.S);
 check(sv.pet===1&&sv.petAsked===1&&sv.ev.inv>=1&&sv.ev.thief>=1,`world: the companion and event counts survive a reload ${JSON.stringify(sv)}`);
 check(!errs.length,`world: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // enchanting and daily tasks: reroll one affix into a choice, lock to it; three daily tasks, rewards, the day chest, save
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const id=await p.evaluate(()=>{const D=__AE.mods.find(m=>m.id==='hero').dbg;AE.P.gold=5000;AE.give('essence',100,true);const w=D.makeItem(2,10,'weapon');D.give(w);return w.id});
 await p.evaluate(()=>AE.openSheet('hero'));await p.waitForTimeout(200);await p.click(`[data-a=equip][data-k="${id}"]`);await p.waitForTimeout(100);
 await p.click('[data-a=ench][data-k=weapon]');await p.waitForTimeout(100);
 const cost=await p.evaluate(()=>{const D=__AE.mods.find(m=>m.id==='hero').dbg;return D.enchCost(D.S.eq.weapon)});
 await p.click('[data-a=enr][data-k="weapon:1"]');await p.waitForTimeout(100);
 const e1=await p.evaluate(()=>{const w=__AE.mods.find(m=>m.id==='hero').dbg.S.eq.weapon;return{eo:w.eo&&w.eo.o.length,ek:w.ek,rc:w.rc,ess:AE.count('essence'),gold:AE.P.gold,btns:document.querySelectorAll('[data-a=enp]').length}});
 const pickA=await p.evaluate(()=>__AE.mods.find(m=>m.id==='hero').dbg.S.eq.weapon.eo.o[0]);
 await p.click('[data-a=enp][data-k="weapon:1"]');await p.waitForTimeout(100);
 const e2=await p.evaluate(()=>{const w=__AE.mods.find(m=>m.id==='hero').dbg.S.eq.weapon;const b0=document.querySelector('[data-a=enr][data-k="weapon:0"]'),b1=document.querySelector('[data-a=enr][data-k="weapon:1"]');return{af1:w.af[1],eo:w.eo,lock0:!!(b0&&b0.disabled),open1:!!(b1&&!b1.disabled)}});
 check(e1.eo===2&&e1.ek===1&&e1.rc===1&&e1.btns===3&&e1.ess===100-cost.ess&&e1.gold===5000-cost.gold&&JSON.stringify(e2.af1)===JSON.stringify(pickA)&&!e2.eo&&e2.lock0&&e2.open1,`enchant: a reroll costs essence and gold, offers two options and the old one, the pick applies and locks the item to that affix ${JSON.stringify({cost,e1,e2})}`);
 await p.evaluate(()=>AE.closeSheet());
 const dl=await p.evaluate(()=>{const Q=__AE.mods.find(m=>m.id==='quests'),D=Q.dbg,S=D.S,rw={gold:100,xp:10};
  S.daily={d:D.dayKey(),b:0,t:[{k:'kill',n:2,c:0,done:0,cl:0,rw},{k:'event',n:1,c:0,done:0,cl:0,rw},{k:'perfect',n:1,c:0,done:0,cl:0,rw}]};
  const P=AE.P;for(const e of AE.enemies.filter(e=>!e.dead&&!e.boss).slice(0,2)){e.x=P.x+40;e.y=P.y;AE.hitEnemy(e,1e9,0,0,false,'swing1')}
  AE.emit('onWorldEvent','car');AE.emit('update',1);Q.perfect();return S.daily.t.map(q=>q.done)});
 await p.evaluate(()=>AE.openSheet('quests'));await p.waitForTimeout(200);
 const g0=await p.evaluate(()=>({g:AE.P.gold,ess:AE.count('essence'),n:document.querySelectorAll('[data-qa=dclaim]').length}));
 for(let i=0;i<3;i++){await p.click('[data-qa=dclaim]');await p.waitForTimeout(80)}
 await p.click('[data-qa=dbonus]');await p.waitForTimeout(100);
 const g1=await p.evaluate(()=>({g:AE.P.gold,ess:AE.count('essence'),b:__AE.mods.find(m=>m.id==='quests').dbg.S.daily.b,txt:document.body.innerText.includes('Сундук дня')}));
 check(dl.every(Boolean)&&g0.n===3&&g1.g>=g0.g+300&&g1.ess===g0.ess+8&&g1.b===1&&g1.txt,`daily: kills, a world event over the mod bus and a perfect dodge fill the tasks, the journal pays them and opens the day chest ${JSON.stringify({dl,g0,g1})}`);
 await p.evaluate(()=>{AE.closeSheet();AE.save()});await p.reload();await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const sv=await p.evaluate(()=>{const H=__AE.mods.find(m=>m.id==='hero').dbg.S,D=__AE.mods.find(m=>m.id==='quests').dbg;const kept={ek:H.eq.weapon.ek,rc:H.eq.weapon.rc,b:D.S.daily.b,cl:D.S.daily.t.filter(q=>q.cl).length};
  D.S.daily.d='2000-1-1';const nd=D.daily();return{...kept,roll:nd.d===D.dayKey()&&nd.t.length===3&&nd.b===0&&nd.t.every(q=>!q.done)}});
 check(sv.ek===1&&sv.rc===1&&sv.b===1&&sv.cl===3&&sv.roll,`enchant & daily: the locked affix and claimed tasks survive a reload, a new day rolls three fresh tasks ${JSON.stringify(sv)}`);
 check(!errs.length,`enchant & daily: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // 5.5 effects: rune fx, the meteor crater, lightning, the rift collapse and star marks, drawn for real without page errors
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=stonevale',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const step=n=>p.evaluate(n=>{for(let i=0;i<n;i++)__AE.update(1/60)},n);
 await p.evaluate(()=>{AE.P.level=16;const c=AE.Z.camp;__AE.tp(c.x+700,c.y);for(const e of AE.enemies.filter(e=>!e.dead&&!e.boss).slice(0,3)){e.x=AE.P.x+70;e.y=AE.P.y+20;e.hp=e.max=1e7;e.dmg=0;e.st='stun';e.t=99}});
 const kinds=()=>p.evaluate(()=>__AE.fx.map(f=>f.k));
 await p.evaluate(()=>{AE.setRune('s1',1);AE.P.st=100;AE.P.cd.s1=0});await p.keyboard.press('1');await step(16);const k1=await kinds();await p.waitForTimeout(80);
 await step(60);await p.evaluate(()=>{AE.setRune('s3',1);AE.P.st=100;AE.P.cd.s3=0});await p.keyboard.press('4');await step(4);const k2=await kinds();await step(30);await p.waitForTimeout(80);
 const sc=await p.evaluate(()=>__AE.scorch.length);await step(60);
 await p.evaluate(()=>{AE.setRune('s3',2);AE.P.st=100;AE.P.cd.s3=0});await p.keyboard.press('4');await step(30);const k3=await kinds();await p.waitForTimeout(80);
 await p.evaluate(()=>{AE.setRune('s2',2);AE.P.st=100;AE.P.cd.s2=0});await p.keyboard.press('2');await step(3);const fr=await p.evaluate(()=>AE.shots.filter(s=>s.kind==='frost'&&!s.hostile).length);await p.waitForTimeout(80);
 await step(400);const sc2=await p.evaluate(()=>__AE.scorch.length);
 check(k1.includes('flame')&&k2.includes('meteor')&&sc===1&&k3.includes('strike')&&fr>0&&sc2===0,`fx: the fire whirl leaves a flame ring, the meteor falls and scorches the ground for 6 s, the thunder leap calls lightning, ice sparks fly ${JSON.stringify({k1:[...new Set(k1)],k2:[...new Set(k2)],sc,k3:[...new Set(k3)],fr,sc2})}`);
 const wv=await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world').dbg,o={};for(const e of AE.enemies)if(!e.boss)e.dead=.001;
  W.start('inv');const v=W.ev;__AE.tp(v.x+80,v.y);for(let s=0;s<6;s++){for(let i=0;i<10;i++)__AE.update(1/60);for(const e of AE.enemies)if(e.wev===v.id&&!e.dead)AE.hitEnemy(e,1e9,0,0,false,'swing1');for(let i=0;i<10;i++)__AE.update(1/60)}
  o.fade=!!W.fade;W.start('star');for(let i=0;i<150;i++)__AE.update(1/60);o.marks=W.marks.length;return o});
 await p.waitForTimeout(120);await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world').dbg;W.start('car');__AE.tp(W.ev.x+60,W.ev.y+30)});await p.waitForTimeout(150);
 await p.evaluate(()=>{const W=__AE.mods.find(m=>m.id==='world').dbg;W.start('thief');__AE.tp(W.ev.e.x-100,W.ev.e.y)});await p.waitForTimeout(150);
 check(wv.fade&&wv.marks>0,`fx: a closed rift collapses, falling stars leave glowing marks ${JSON.stringify(wv)}`);
 check(!errs.length,`fx: no page errors while drawing runes, events, the caravan and the thief${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // economy guard (5.6): in the ash fields an invasion, a contract and a daily task pay within their corridors, counted in kills of the zone (see tests/econ.js)
 const c=await b.newContext({viewport:{width:393,height:852}});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const r=await p.evaluate(()=>{const P=AE.P,W=__AE.mods.find(m=>m.id==='world').dbg,Q=__AE.mods.find(m=>m.id==='quests').dbg,xpNeed=l=>Math.round(45*l**1.4+25),up=n=>{for(let i=0;i<n;i++)__AE.update(1/60)};
  P.level=11;P.xp=0;P.hp=P.maxHp=1e7;const tot=()=>{let x=P.xp;for(let l=1;l<P.level;l++)x+=xpNeed(l);return{g:P.gold,x}};
  const collect=()=>{for(let k=0;k<6;k++){up(30);for(const pk of __AE.pickups.slice()){__AE.tp(pk.x,pk.y);up(4)}}},kill=e=>{__AE.tp(e.x-40,e.y);AE.hitEnemy(e,1e12,0,0,false,'swing1');up(2)};
  let t0=tot(),n=0;for(const e of AE.enemies.filter(e=>!e.dead&&!e.boss&&!e.elite&&!e.champ).slice(0,20)){if(e.dead)continue;kill(e);n++}collect();let t1=tot();const K={g:(t1.g-t0.g)/n,x:(t1.x-t0.x)/n};
  for(const e of AE.enemies)if(!e.boss&&!e.dead)e.dead=.001;up(10);const c0=AE.Z.camp;__AE.tp(c0.x+900>AE.WW-200?c0.x-900:c0.x+900,c0.y);
  t0=tot();W.start('inv');const v=W.ev;let kn=0;__AE.tp(v.x+80,v.y);for(let s=0;s<8&&W.ev;s++){up(12);for(const e of AE.enemies)if(e.wev===v.id&&!e.dead){kill(e);kn++}up(12)}collect();t1=tot();
  const inv={g:(t1.g-t0.g-kn*K.g)/K.g,x:(t1.x-t0.x-kn*K.x)/K.x};let cg=0,cx=0;for(let i=0;i<40;i++){const rw=Q.rewards('ashfield','kill');cg+=rw.gold;cx+=rw.xp}
  const dr=Q.dRw(0);const f=v=>+v.toFixed(1);return{K:{g:f(K.g),x:f(K.x)},inv:{g:f(inv.g),x:f(inv.x)},ct:{g:f(cg/40/K.g),x:f(cx/40/K.x)},daily:{g:f(dr.gold/K.g),x:f(dr.xp/K.x)}}});
 const inR=(v,a,b)=>v>=a&&v<=b;// corridors widened for the noise of a 20-kill sample
 check(r.K.g>0&&r.K.x>0&&inR(r.inv.g,5,25)&&inR(r.inv.x,5,25)&&inR(r.ct.g,5,22)&&inR(r.ct.x,5,22)&&inR(r.daily.g,7,35)&&inR(r.daily.x,7,35),`economy: an invasion, a contract and a daily task pay within their corridors in kills of the zone ${JSON.stringify(r)}`);
 check(!errs.length,`economy: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // arsenal (5.8): each slot also holds a second skill with two runes; the choice survives a reload and old saves keep the base skills (every hit crits here, so damage compares without crit luck)
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const lk=await p.evaluate(()=>({l:AE.P.level,s3:AE.setAlt('s3',true),s1:AE.setAlt('s1',true),id:AE.skillOf('s1'),n:AE.SK.a1.n}));
 await p.waitForTimeout(250);const lab=await p.evaluate(()=>document.querySelector('[data-a="s1"]').getAttribute('aria-label'));
 check(lk.l<9&&lk.s3===false&&lk.s1===true&&lk.id==='a1'&&lab===lk.n,`arsenal: a locked alternate can't be worn, an open one takes the slot and its button ${JSON.stringify({...lk,lab})}`);
 const r=await p.evaluate(()=>{const P=AE.P,up=n=>{for(let i=0;i<n;i++)__AE.update(1/60)},o={},X=P.x,Y=P.y;P.level=20;
  const press=s=>{const b=document.querySelector('[data-a="'+s+'"]');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))};
  const dummy=(dx,dy)=>{const e=AE.spawnEnemy('imp',P.x+dx,P.y+dy,'t');e._hr=1;e.hp=e.max=1e6;e.dmg=0;e.st='stun';e.t=99;return e};
  const go=(slot,ru,place,extra)=>{for(const e of __AE.enemies)e.dead=true;up(1);for(const e of __AE.enemies)e.dead=true;__AE.tp(X,Y);AE.setAlt(slot,true);AE.setRune(AE.skillOf(slot),ru);P.cd[slot]=0;P.st=100;P.iframes=0;P.shield=null;P.hp=AE.maxHp();P.dir=0;P.empower=AE.time+999;
   const es=place.map(([x,y])=>dummy(x,y));press(slot);if(extra)extra(es);up(150);return es.map(e=>Math.round(1e6-e.hp))};
  o.dash=go('s1',0,[[120,0],[200,0]]);o.echo=go('s1',1,[[120,0]]);o.triple=go('s1',2,[[120,0]],()=>{up(20);P.st=100;press('s1');up(20);P.st=100;press('s1')});
  o.orb=go('s2',0,[[150,0]]);o.nova=go('s2',1,[[150,0],[300,30]]);o.pull=go('s2',2,[[150,0],[200,120]]);
  o.dash1=go('s1',0,[[120,0]]);
  go('s3',0,[]);const S=P.shield;o.sh=!!S&&S.max>0;const h=P.hp;const att=dummy(60,0);AE.hurtPlayer(20,att,false);o.absorb=P.hp===h&&!!P.shield&&P.shield.hp<S.max;up(60*6);o.burst=Math.round(1e6-att.hp);o.ended=!P.shield;
  AE.setRune('a3',1);P.cd.s3=0;P.st=100;press('s3');P.iframes=0;const a0=att.hp;AE.hurtPlayer(100,att,false);o.reflect=Math.round(a0-att.hp);
  AE.setRune('a3',2);P.shield=null;P.cd.s3=0;P.st=100;const d0=AE.pDmg();press('s3');o.buff=+(AE.pDmg()/d0).toFixed(2);P.shield=null;
  P.empower=0;for(const e of __AE.enemies)e.dead=true;AE.setAlt('s1',true);AE.setRune('a1',1);AE.setAlt('s2',false);AE.setAlt('s3',true);AE.save();return o});
 check(r.dash.every(x=>x>0)&&r.echo[0]>r.dash1[0]*1.2&&r.triple[0]>r.dash1[0]*1.8&&r.orb[0]>0&&r.nova[1]>0&&r.pull[1]>0,`arsenal: the blade dash cuts everyone on its path, the echo and the triple dash add more, the star orb burns, the supernova bursts, the pull drags enemies in ${JSON.stringify(r)}`);
 check(r.sh&&r.absorb&&r.burst>0&&r.ended&&r.reflect>0&&r.buff===1.25,`arsenal: the Aethern shield absorbs, flashes at the end, reflects with its rune and lifts damage with the other ${JSON.stringify(r)}`);
 await p.reload();await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const sv=await p.evaluate(()=>({s1:AE.skillOf('s1'),s2:AE.skillOf('s2'),s3:AE.skillOf('s3'),ru:AE.runeOf('a1')}));
 const key=await p.evaluate(()=>Object.keys(localStorage).find(k=>/^aethernfall_try_ashfield$/.test(k)));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k));delete o.p.alt;for(const x of['a1','a2','a3'])delete o.p.runes[x];localStorage.setItem(k,JSON.stringify(o))},key);
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const old=await p.evaluate(()=>({s1:AE.skillOf('s1'),s3:AE.skillOf('s3'),ru:AE.runeOf('a1')}));
 check(sv.s1==='a1'&&sv.s2==='s2'&&sv.s3==='a3'&&sv.ru===1&&old.s1==='s1'&&old.s3==='s3'&&old.ru===0,`arsenal: the slots and runes survive a reload; an old save keeps the base skills ${JSON.stringify({sv,old,key})}`);
 check(!errs.length,`arsenal: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // bosses (5.7): a title card, three phases with an untouchable roar, no skipping a phase, the six new attacks hurt and the wave can be dodged
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=ashfield',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const ph=await p.evaluate(()=>{__AE.setStep(3);const B=__AE.boss,P=AE.P,up=n=>{for(let i=0;i<n;i++)__AE.update(1/60)};P.hp=P.maxHp=1e6;__AE.tp(B.x-160,B.y);B.dmg=0;AE.hitEnemy(B,10,0,0,false,'swing1');up(2);
  const card=!document.getElementById('bossCard').classList.contains('hidden');const o={card,max:B.max};AE.hitEnemy(B,B.max*.6,0,0,false,'swing1');o.ph2=B.ph;o.hp2=B.hp/B.max;o.roar=B.st;
  const h=B.hp;AE.hitEnemy(B,B.max*.2,0,0,false,'swing1');o.blocked=B.hp===h;up(80);AE.hitEnemy(B,B.max*.5,0,0,false,'swing1');o.ph3=B.ph;o.hp3=B.hp/B.max;o.atks=(B.atks||[]).join(',');return o});
 await p.waitForTimeout(400);const bar=await p.evaluate(()=>document.getElementById('bossName').textContent);
 check(ph.card&&ph.ph2===2&&Math.abs(ph.hp2-.66)<.01&&ph.roar==='roar'&&ph.blocked&&ph.ph3===3&&Math.abs(ph.hp3-.33)<.01&&ph.atks.includes('spiral')&&/фаза III/.test(bar),`bosses: the title card, phases at 66% and 33% that a big hit can't skip, an untouchable roar, a new attack set and the phase on the bar ${JSON.stringify({...ph,bar})}`);
 const at=await p.evaluate(()=>{const B=__AE.boss,P=AE.P,up=n=>{for(let i=0;i<n;i++)__AE.update(1/60)},o={};B.dmg=20;B.hp=B.max;
  const run=(a,f)=>{B.st='chase';B.invT=0;B.cd=9;P.iframes=0;P.hp=P.maxHp=1e6;__AE.tp(B.x-120,B.y);P.vx=P.vy=0;const h=P.hp,bx=B.x,by=B.y,sh=AE.shots.filter(s=>s.hostile).length;__AE.windAtk(B,a);f&&f();
   for(let i=0;i<150;i++){P.vx=P.vy=0;__AE.update(1/60);if(f)f()}return{hurt:P.hp<h,moved:Math.hypot(B.x-bx,B.y-by)>40,shots:AE.shots.filter(s=>s.hostile).length>sh||B.st==='spiral'}};
  o.rain=run('rain').hurt;o.pool=run('pool').hurt&&__AE.pools.length>0;const sp=run('spiral');o.spiral=sp.shots||sp.hurt;o.chain=run('chain').moved;o.blink=run('blink').moved;o.wave=run('wave').hurt;
  o.dodge=!run('wave',()=>{P.iframes=AE.time+5}).hurt;return o});
 check(Object.values(at).every(Boolean),`bosses: rain, fire pools, the spiral, chained lunges, the blink and the ground wave all work; a dodge clears the wave ${JSON.stringify(at)}`);
 check(!errs.length,`bosses: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // story mod: shards from bosses, visions, conversations, echoes, codex, save
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
 await p.goto(new URL('manifest.json',base).href);await p.evaluate(()=>localStorage.clear());
 await p.goto(new URL('?zone=mistwood',base).href);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});
 const S="__AE.mods.find(m=>m.id==='story').dbg";
 const ec=await p.evaluate(S=>{const d=eval(S),C=AE.Z.camp,o=d.echoes[0];__AE.tp(o.x-40,o.y+30);return{n:d.echoes.length,far:Math.min(...d.echoes.map(e=>Math.hypot(e.x-C.x,e.y-C.y)))|0}},S);
 await p.waitForTimeout(700);const lab=await p.evaluate(()=>AE.useTarget&&AE.useTarget.label);
 check(ec.n===2&&ec.far>=500&&lab==='Коснуться отголоска',`story: two echoes per zone away from camp, the use button reaches them ${JSON.stringify({...ec,lab})}`);
 const et=await p.evaluate(S=>{const d=eval(S),xp=AE.P.xp,l=AE.P.level;d.touchEcho(d.echoes[0]);const t=document.getElementById('dlgText').textContent;AE.closeDialog();return{t:t.length,xp:AE.P.xp>xp||AE.P.level>l,e:Object.keys(d.S.e).length}},S);
 check(et.t>40&&et.xp&&et.e===1,`story: touching an echo shows a memory, gives xp and records it ${JSON.stringify(et)}`);
 const bk=await p.evaluate(S=>{const d=eval(S),P=AE.P;const e=AE.spawnEnemy('alpha',P.x+260,P.y,'t_story');e.boss=true;e.hp=1;AE.hitEnemy(e,999,0,0,false,'swing1');for(let i=0;i<3;i++)__AE.update(1/60);return{dead:e.dead,sh:d.shards(),item:AE.has('aeth_mistwood'),ch:!!d.S.ch.mistwood}},S);
 await p.waitForTimeout(1900);const vis=await p.evaluate(()=>({open:AE.paused,name:document.getElementById('dlgName').textContent}));
 check(bk.dead&&bk.sh===1&&bk.item&&bk.ch&&vis.name==='Видение',`story: a zone boss drops its shard, opens a chapter and shows a vision ${JSON.stringify({...bk,...vis})}`);
 await p.evaluate(()=>AE.closeDialog());
 const tk=await p.evaluate(S=>{const d=eval(S);const m=__AE.mods.find(m=>m.id==='story');const ch=m.npcChoices('mistwood');ch[0].act();const q=[...document.querySelectorAll('#dlgChoices button')].map(b=>b.textContent);
  document.querySelectorAll('#dlgChoices button')[1].click();const a=document.getElementById('dlgText').textContent,r=[...document.querySelectorAll('#dlgChoices button')].map(b=>b.textContent);AE.closeDialog();return{l:ch[0].label,q:q.length,shardTopic:q.some(x=>/Осколок/.test(x)),a:a.length,r:r.length,read:Object.keys(d.S.t).length}},S);
 check(tk.l==='Расспросить…'&&tk.q===5&&tk.shardTopic&&tk.a>60&&tk.r===2&&tk.read===1,`story: the NPC has topics (one opens with a shard) and answers with replies ${JSON.stringify(tk)}`);
 await p.evaluate(()=>AE.openSheet('codex'));await p.waitForTimeout(200);
 const cx={};for(const k of ['saga','who','beast','echo']){await p.click(`[data-a=cat][data-k=${k}]`);await p.waitForTimeout(120);
  cx[k]=await p.evaluate(()=>{const s=document.querySelector('#sheet .body')||document.querySelector('#sheet');return{ch:document.querySelectorAll('.st-ch:not(.st-lock)').length,on:document.querySelectorAll('.st-b:not(.st-lock),.st-p:not(.st-lock)').length,ovf:Math.max(0,document.documentElement.scrollWidth-innerWidth)}})}
 check(cx.saga.ch===2&&cx.who.on>=1&&cx.beast.on>=1&&cx.echo.on===1&&!cx.saga.ovf&&!cx.beast.ovf,`story: the codex shows the prologue and chapter, people, beasts and echoes ${JSON.stringify(cx)}`);
 const sv=await p.evaluate(()=>{AE.saveNow();const s=JSON.parse(localStorage.getItem('aethernfall_try_mistwood')).mods.story;return{sh:s.sh.mistwood,ch:Object.keys(s.ch).length,e:Object.keys(s.e).length,k:s.k.alpha}});
 check(sv.sh===1&&sv.ch===2&&sv.e===1&&sv.k===1,`story: shards, chapters, echoes and kills are saved ${JSON.stringify(sv)}`);
 check(!errs.length,`story: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
{ // frame budget: a mod that eats the frame gets its update halved and shows in the perf overlay
 const c=await b.newContext({viewport:{width:852,height:393}});const p=await c.newPage();
 await p.goto(base);await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:15000});await p.mouse.click(420,200);
 await p.evaluate(()=>{__AE.settings.perf=true;window.__heavy={id:'heavy',update(){const t=performance.now();while(performance.now()-t<12);}};AE.register(window.__heavy)});
 await p.waitForFunction(()=>window.__heavy.half,null,{timeout:15000}).catch(()=>{});
 const r=await p.evaluate(()=>({half:!!window.__heavy.half,avg:+window.__heavy.avg.toFixed(1),perf:document.getElementById('perf').textContent}));
 check(r.half&&/heavy/.test(r.perf),`budget: heavy mod switched to every other frame ${JSON.stringify(r)}`);
 await c.close()}
await b.close();
console.log(fails?`\n${fails} check(s) failed`:'\nall checks passed');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
