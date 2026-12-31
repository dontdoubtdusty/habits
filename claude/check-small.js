// Catch Up small lines in Big Healthy 0.22.0+: S6 as-needed meds, S7 habits on chosen days or times a week, S3 doses CSV,
// S4 welcome back (the stretch map starts again from today), S2 snapshot. Drives the app in headless Edge with made-up data;
// screenshots at 320 px. Run: node habits/claude/check-small.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = 9364, WEB = 8810;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

// Serve the app folder over http so localStorage behaves as on the real site
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(APP, u === "/" ? "index.html" : u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(b); }); });

(async () => {
  await new Promise(r => srv.listen(WEB, r));
  fs.mkdirSync(OUT, { recursive: true });
  const prof = fs.mkdtempSync(path.join(OUT, "prof-"));
  const ed = cp.spawn(EDGE, ["--headless=new", "--disable-features=msWindowTabManagerPublic", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"]);
  // Deletes the throwaway browser profile however the script ends; retries because Edge holds its files for a moment after it closes
  process.on("exit", () => { ed.kill(); for (let i = 0; i < 40 && fs.existsSync(prof); i++) { try { fs.rmSync(prof, { recursive: true, force: true }); } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } } });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async x => { const r = await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x + "\n" + JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const size = async w => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: 1800, deviceScaleFactor: 1, mobile: true }); await sleep(300); };
  const card = t => `[...document.querySelectorAll('#app .card')].find(c=>c.querySelector('h2,h3')?.textContent.startsWith(${JSON.stringify(t)}))`;
  // Screenshot of one card, found by its heading
  const shot = async (t, name) => { const b = await ev(`(()=>{const c=${card(t)};if(!c)return null;scrollTo(0,0);const r=c.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,w:r.width,h:r.height}})()`);
    if (!b) { ok(false, "card for screenshot: " + t); return; }
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: Math.max(0, b.x - 8), y: b.y - 8, width: b.w + 16, height: b.h + 16, scale: 2 } }); fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(r.result.data, "base64")); };
  const open = async () => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/index.html` }); await sleep(1200);
    for (let i = 0; i < 20 && !(await ev(`typeof S=='object'&&!!S&&!!document.querySelector('#app .card')`).catch(() => false)); i++) await sleep(250); };
  await send("Page.enable"); await send("Runtime.enable"); await size(412);
  await open();
  await ev(`S.set.theme='light';S.set.welcome=0;S.set.since=Date.now();S.set.lastBk=Date.now();save();R()`);

  // Migration v9 on version 8 data
  ok(await ev(`(()=>{const o=JSON.parse(JSON.stringify(S));o.v=8;o.meds=[{id:'m1',n:'A',times:['08:00'],left:null,per:1}];o.habits=[{id:'h1',n:'H',a:'',since:tdy(),days:[]}];delete o.body.calm;const keep=S;S=o;migrate();const r=S.v==9&&S.meds[0].prn===0&&S.meds[0].gap===4&&Array.isArray(S.habits[0].on)&&S.habits[0].per===0&&S.body.calm==='';S=keep;return r})()`), "migration v9 fills prn, gap, on, per and calm");

  // S6: an as-needed med
  await ev(`(()=>{S.meds=[{id:'m1',n:'Vitamin D',dose:'1 tablet',times:['08:00'],left:null,per:1,prn:0,gap:4},{id:'m2',n:'Ibuprofen',dose:'200 mg',times:['09:00'],left:10,per:1,prn:1,gap:4}];S.taken={};S.habits=[];T='today';save();R()})()`);
  ok(await ev(`doses().length==1&&doses()[0].m.id=='m1'`), "an as-needed med has no scheduled doses (its times are kept but not used)");
  let t = await ev(`document.getElementById('app').textContent`);
  ok(/As needed/.test(t) && /Ibuprofen/.test(t) && /OK to take/.test(t), "Today: As needed, Ibuprofen, OK to take");
  await ev(`document.querySelector('[data-a=prnTake]').click()`);
  const st = await ev(`(()=>{const s=prnState(S.meds[1]);return [s.today,s.next-s.last,S.meds[1].left]})()`);
  ok(st[0] === 1 && st[1] === 4 * 36e5 && st[2] === 9, "Took one: logged, next OK 4 hours later, a pill counted off: " + st);
  t = await ev(`document.querySelector('.dose.prn').textContent`);
  ok(/OK again at/.test(t) && /1 today/.test(t), "the row says 1 today and OK again at: " + t);
  await ev(`document.querySelector('[data-a=prnTake]').click()`);
  ok(await ev(`!!DLG&&/early/.test(document.getElementById('dlg').textContent)`), "taking another before the wait asks first");
  await ev(`[...document.querySelectorAll('#dlg button')].find(b=>b.textContent=='Cancel').click()`);
  ok(await ev(`prnState(S.meds[1]).today==1`), "Cancel logs nothing");
  await ev(`(()=>{const k=Object.keys(S.taken[tdy()])[0];S.taken[tdy()][k]=Date.now()-5*36e5;R()})()`);
  ok(/OK to take/.test(await ev(`document.querySelector('.dose.prn').textContent`)), "5 hours later: OK to take again");
  await ev(`(()=>{const y=addD(tdy(),-1);S.taken={[y]:{'m2@prn-1':Date.now()-2*36e5}};R()})()`);
  ok(/OK again at/.test(await ev(`document.querySelector('.dose.prn').textContent`)), "a dose late last night still counts toward the wait today");
  await size(320); await shot("Medications", "prn-320"); await size(412);
  await ev(`T='meds';R()`);
  ok(await ev(`(()=>{const m=document.querySelectorAll('.med')[1];return !m.querySelector('input[type=time]')&&!!m.querySelector('[data-a=prnGap]')&&m.querySelector('[data-a=prnOn]').checked})()`), "Meds tab: as needed shows the wait, not the times");
  await ev(`(()=>{const c=document.querySelectorAll('.med')[1].querySelector('[data-a=prnOn]');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  ok(await ev(`S.meds[1].prn==0&&doses().length==2&&S.meds[1].times[0]=='09:00'`), "switching it off brings its set time back");
  await ev(`S.meds[1].prn=1;save();T='today';R()`);

  // S7: habits on chosen days and times a week
  await ev(`(()=>{const t=tdy(),a=n=>addD(t,-n),dow=new Date(t+'T00:00').getDay();
   S.habits=[{id:'h1',n:'Gym',a:'work',since:a(30),days:[],on:[dow,(dow+2)%7,(dow+4)%7],per:0},{id:'h2',n:'Run',a:'',since:a(30),days:[],on:[],per:3}];
   S.habits[0].days=[a(5)].filter(d=>isDay(S.habits[0],d));S.habits[1].days=[t];save();R()})()`);
  const hw = await ev(`(()=>{const w=habitDays(S.habits[0],7);return [w.of,w.dots.filter(x=>x.r).length,hCount(S.habits[0],w,7)]})()`);
  ok(hw[0] === 3 && hw[1] === 4, "chosen days: 3 planned days in the last 7, the other 4 are rest days: " + hw);
  t = await ev(`[...document.querySelectorAll('#app .card')].find(c=>c.querySelector('h2')?.textContent.startsWith('Habits')).textContent`);
  ok(/planned days this week/.test(t) && /1 of 3 this week/.test(t), "Today: 'x of 3 planned days' and 'Run: 1 of 3 this week': " + t.slice(0, 200));
  ok(await ev(`(()=>{const h=S.habits[0];return missedSince(h,addD(tdy(),-1))==false})()`) , "chosen days: yesterday a rest day, so no welcome back");
  ok(await ev(`(()=>{const h={on:[],per:0};return missedSince(h,addD(tdy(),-2))&&!missedSince(h,addD(tdy(),-1))})()`), "every day: a gap of one day gives a welcome back, none does not");
  await ev(`T='habits';R()`);
  await ev(`(()=>{const s=document.querySelector('[data-a=hMode][data-i="1"]');s.value='days';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  ok(await ev(`S.habits[1].per==0&&S.habits[1].on.join()=='1,3,5'`), "switching Run to chosen days starts with Mon, Wed, Fri");
  await ev(`document.querySelector('[data-a=hDay][data-i="1"][data-w="3"]').click()`);
  ok(await ev(`S.habits[1].on.join()=='1,5'`), "tapping Wed takes it off");
  await size(320); await shot("Your habits", "habits-320"); await size(412);
  ok(await ev(`[...document.querySelectorAll('.wdays button')].every(b=>b.offsetWidth>=48&&b.offsetHeight>=48)`), "day buttons are at least 48 px");

  // S3: doses as rows
  await ev(`(()=>{S.taken={'2026-12-01':{'m1@08:00':new Date('2026-12-01T08:05').getTime()},'2026-12-02':{'m2@prn-5':new Date('2026-12-02T14:30').getTime(),'gone@09:00':new Date('2026-12-02T09:00').getTime()}};save()})()`);
  const rows = await ev(`doseRows()`);
  ok(JSON.stringify(rows) === JSON.stringify([["2026-12-01","Vitamin D","1 tablet","08:00","08:05"],["2026-12-02","(removed medication)","","09:00","09:00"],["2026-12-02","Ibuprofen","200 mg","As needed","14:30"]]), "dose rows: date, med, dose, planned or As needed, taken at: " + JSON.stringify(rows));
  ok(/Download doses \(CSV\)/.test(await ev(`(T='more',R(),document.getElementById('app').textContent)`)), "Settings has Download doses (CSV)");

  // S2 snapshot
  await ev(`T='today';R()`); await sleep(900);
  ok(await ev(`(()=>{const q=JSON.parse(localStorage.getItem('habits-v1-snap')||'null');return !!q&&q.v==document.querySelector('.ver').textContent&&q.h.app.includes('Medications')})()`), "Today snapshot saved with this version");

  // S4: welcome back; Start from today calms the stretch map
  await ev(`(()=>{const p=S.body.parts.neck;p.every=3;p.last=addD(tdy(),-30);S.body.calm='';flush();localStorage.setItem('habits-v1-seen',String(Date.now()-12*864e5))})()`);
  await open();
  ok(await ev(`partState('neck')=='over'`), "before: neck is overdue");
  ok(/It's been 12 days/.test(await ev(`document.getElementById('app').textContent`)), "12 days away: welcome back card");
  await size(320); await shot("Welcome back", "welcome-back-320"); await size(412);
  await ev(`document.querySelector('[data-a=awayStart]').click()`);
  ok(await ev(`S.body.calm==tdy()&&partState('neck')=='due'&&!/It's been/.test(document.getElementById('app').textContent)`), "Start from today: neck is just due, not overdue, and the card goes");
  ok(await ev(`(()=>{const c=S.body.calm;S.body.calm=addD(tdy(),-2);const r=partState('neck');S.body.calm=c;return r})()`) === "over", "two days after starting again, a part not stretched is overdue again");

  // 320 px: nothing wider than the screen
  await size(320);
  for (const t of ["today", "move", "habits", "meds", "more"]) { await ev(`T='${t}';R()`); await sleep(100);
    const w = await ev(`document.documentElement.scrollWidth`); ok(w <= 320, `${t}: no sideways scroll at 320 px (${w})`); }

  ws.close(); ed.kill(); srv.close();
  console.log(fails ? `Verdict: FAIL (${fails})` : "Verdict: ALL PASS");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log("Verdict: FAIL " + e.message); process.exit(1); });
