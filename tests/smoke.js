// Smoke test for Aethernfall: core + all mods, portrait and landscape.
// Usage: node tests/smoke.js [baseUrl] [--shots dir]
//   dev:  python3 -m http.server 8780            -> node tests/smoke.js http://localhost:8780/
//   prod: (cd docs && python3 -m http.server 8781) -> node tests/smoke.js http://localhost:8781/
// Exits with code 1 if any check fails.
const {chromium}=require('playwright');
const args=process.argv.slice(2);
const base=args.find(a=>a.startsWith('http'))||'http://localhost:8780/';
const shots=args.includes('--shots')?args[args.indexOf('--shots')+1]:null;
const EXPECT={items:22,tabs:5,mods:['economy','quests','life','fun']};
const ZONES=['mistwood','stonevale','ashfield'];
let fails=0;const check=(ok,msg)=>{console.log((ok?'PASS ':'FAIL ')+msg);if(!ok)fails++};

(async()=>{const b=await chromium.launch();
for(const [w,h,tag] of [[393,852,'portrait'],[852,393,'landscape']]){
 const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];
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
   return{board:[C.x+s*20,C.y-105],gambler:[C.x+s*125,C.y+190]}});
  const camp={};
  const want={board:'Задания',gambler:'Сыграть в кости'};
  // villagers wander through the camp and can be nearer than the target, so retry a few times
  for(const k in spots)for(let i=0;i<5&&camp[k]!==want[k];i++){await p.evaluate(([x,y])=>__AE.tp(x,y),spots[k]);await p.waitForTimeout(350);
   camp[k]=await p.evaluate(()=>AE.useTarget?AE.useTarget.label:null);if(camp[k]!==want[k])await p.waitForTimeout(700)}
  await p.evaluate(()=>{const C=AE.Z.camp;__AE.tp(C.x+70,C.y+60)});
  check(camp.board===want.board&&camp.gambler===want.gambler,`${tag}/${z}: camp interactables ${JSON.stringify(camp)}`);
  if(shots){await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${tag}-${z}.png`})}
 }

 await p.evaluate(()=>AE.openSheet('bag'));await p.waitForTimeout(200);
 const tabs=await p.$$eval('#sheet nav button',bs=>bs.map(b=>b.dataset.tab));
 check(tabs.length===EXPECT.tabs,`${tag}: ${tabs.length} menu tabs [${tabs}]`);
 for(const id of tabs){await p.click(`#sheet nav button[data-tab="${id}"]`);await p.waitForTimeout(120);
  if(shots)await p.screenshot({path:`${shots}/${tag}-tab-${id}.png`})}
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
  check(imp.gold===321&&imp.prev===777&&imp.mods.length===4,`${tag}: import restores progress, old one kept as backup ${JSON.stringify(imp)}`);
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
await b.close();
console.log(fails?`\n${fails} check(s) failed`:'\nall checks passed');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
