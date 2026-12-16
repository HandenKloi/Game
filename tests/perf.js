// Performance budget check: boot time, ground chunk generation, zone build.
// These numbers decide when lazy-loading mods or a chunk worker (ARCHITECTURE.md, P2) become worth it.
// Usage: node tests/perf.js [baseUrl] [--cpu 4]   (--cpu emulates a slower device via CDP throttling)
// Exits with code 1 if a budget is exceeded. Frame timings are printed for reference only:
// headless Chromium renders the canvas on the CPU, so they say little about a phone's GPU.
const {chromium}=require('playwright');
const args=process.argv.slice(2);
const base=args.find(a=>a.startsWith('http'))||'http://localhost:8780/';
const cpu=args.includes('--cpu')?+args[args.indexOf('--cpu')+1]:1;
const BUDGET={boot:2000*cpu,chunkMax:16,zone:150*cpu}; // ms; a chunk must fit in one 60 fps frame
(async()=>{const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 if(cpu>1)await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:cpu});
 await p.goto(base); // fresh context: empty cache and storage, i.e. a first visit
 await p.waitForFunction(()=>globalThis.AE&&AE.booted,null,{timeout:60000});
 await p.touchscreen.tap(196,426);await p.waitForTimeout(300);
 await p.evaluate(()=>{globalThis.__F=[];let l=performance.now();const f=t=>{__F.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)});
 for(const k of ['KeyD','KeyS','KeyA','KeyW','KeyD'])
  {await p.keyboard.down(k);await p.waitForTimeout(3000);await p.keyboard.up(k)}       // walk to make new ground chunks
 const zones=[];for(const z of ['stonevale','ashfield','frostpass','heart','mistwood']){await p.evaluate(z=>__AE.go(z),z);await p.waitForTimeout(600);zones.push(await p.evaluate(()=>__AE.pf.zoneMs))}
 const r=await p.evaluate(()=>{const pf=__AE.pf,F=__F.slice(5).sort((a,b)=>a-b),q=x=>F[Math.floor(F.length*x)]||0;
  return{boot:pf.boot,chunks:pf.chN,chunkAvg:pf.chSum/Math.max(1,pf.chN),chunkMax:pf.chMax,frames:F.length,p50:q(.5),p95:q(.95)}});
 const zone=Math.max(...zones),f=x=>x.toFixed(1);
 let fail=0;const row=(name,val,budget)=>{const ok=val<=budget;if(!ok)fail++;console.log(`${ok?'PASS':'FAIL'} ${name}: ${f(val)} ms (budget ${budget} ms)`)};
 console.log(`CPU x${cpu} · ${base}`);
 row('first visit to playable',r.boot,BUDGET.boot);
 row(`ground chunk, worst of ${r.chunks} (avg ${f(r.chunkAvg)})`,r.chunkMax,BUDGET.chunkMax);
 row(`zone build, worst of ${zones.length} (${zones.map(f).join(' / ')})`,zone,BUDGET.zone);
 console.log(`info frames: ${r.frames}, p50 ${f(r.p50)} ms, p95 ${f(r.p95)} ms (headless CPU rendering)`);
 if(errs.length){fail++;console.log('FAIL page errors: '+errs.join(' | '))}
 await b.close();process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
