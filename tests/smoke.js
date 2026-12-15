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
  for(const k in spots){await p.evaluate(([x,y])=>__AE.tp(x,y),spots[k]);await p.waitForTimeout(350);
   camp[k]=await p.evaluate(()=>AE.useTarget?AE.useTarget.label:null)}
  await p.evaluate(()=>{const C=AE.Z.camp;__AE.tp(C.x+70,C.y+60)});
  check(camp.board==='Задания'&&camp.gambler==='Сыграть в кости',`${tag}/${z}: camp interactables ${JSON.stringify(camp)}`);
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

 check(errs.length===0,`${tag}: no page errors${errs.length?' — '+errs.slice(0,5).join(' | '):''}`);
 await c.close()}
await b.close();
console.log(fails?`\n${fails} check(s) failed`:'\nall checks passed');process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(1)});
