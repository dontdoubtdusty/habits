// Rotation check for Big Healthy 0.12.0+: drives the app in headless Edge. Loads an old (v1) save, checks it migrates,
// checks due states on set dates, taps a part, marks it done and undoes it, the purple selected fill, the folded due list,
// the baseline stretch (edit, Start, finish marks done), a v2 save migrating to v3, and takes screenshots.
// Run: node habits/claude/check-rotation.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = 9351, WEB = 8797;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

// Serve the app folder over http so localStorage behaves as on the real site
const srv = http.createServer((q, r) => { if (q.url.startsWith("/blank")) { r.writeHead(200, { "Content-Type": "text/html" }); r.end("<p>blank</p>"); return; } const f = path.join(APP, decodeURIComponent(q.url.split("?")[0]) === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }); r.end(b); }); }).listen(WEB);

(async () => {
  const prof = fs.mkdtempSync(path.join(OUT, "prof-"));
  const ed = cp.spawn(EDGE, ["--headless=new", "--disable-features=msWindowTabManagerPublic", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"]);
  // Deletes the throwaway browser profile however the script ends; retries because Edge holds its files for a moment after it closes
  process.on("exit", () => { ed.kill(); for (let i = 0; i < 40 && fs.existsSync(prof); i++) { try { fs.rmSync(prof, { recursive: true, force: true }); } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } } });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async x => { const r = await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x + "\n" + JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const shot = async (name, w = 412) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: 1400, deviceScaleFactor: 1, mobile: true }); await sleep(300); const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(r.result.data, "base64")); };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 1400, deviceScaleFactor: 1, mobile: true });
  const go = async q => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/index.html${q || ""}` }); await sleep(1500); };

  // 1. An old v1 save (from 0.10.0) migrates: meds, routines and water kept, body added with defaults
  await go();
  const v1 = { v: 1, set: { theme: "light", since: Date.now(), water: 8 }, water: { "2026-12-10": 3 }, meds: [{ id: "m1", n: "Vit D", dose: "1", times: ["08:00"] }], taken: {}, routines: [{ id: "r1", n: "Mine", k: "stretch", rounds: 1, steps: [{ id: "s1", n: "Reach", s: 30 }] }], log: [] };
  // written from a blank page on the same site, so the app's save-on-leave can't overwrite it
  await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/blank` }); await sleep(600);
  await ev(`localStorage.clear();localStorage.setItem('habits-v1',${JSON.stringify(JSON.stringify(v1))})`);
  await go();
  const m = await ev(`({v:S.v,meds:S.meds.length,rt:S.routines[0].n,w:S.water['2026-12-10'],sex:S.body.sex,n:Object.keys(S.body.parts).length,hips:S.body.parts.hips,unread:localStorage.getItem('habits-v1-unreadable')})`);
  console.log("  migrated:", JSON.stringify(m), "parts:", await ev(`JSON.stringify(S.body.parts)`));
  ok(m.v >= 3 && m.meds === 1 && m.rt === "Mine" && m.w === 3, "v1 save migrates to v2 and keeps meds, routines, water");
  ok(m.sex === "m" && m.n === 14 && m.hips.every === 2 && m.hips.last === null, "body rotation added with 14 parts (0.15.0 added hands and feet) and default frequencies");
  ok(m.unread === null, "migrated save not set aside as unreadable");
  ok(m.hips.sts && m.hips.sts.length === 3 && m.hips.sts[0].n === "Kneeling hip-flexor stretch" && m.hips.sts[0].s === 30 && !("st" in m.hips), "v1 save gets the three starter stretches (0.15.0 replaced the single baseline)");

  // 1b. A v2 save (from 0.11.0) migrates to v3: dates and frequencies kept, each part gets its baseline stretch
  const v2 = Object.assign({}, v1, { v: 2, body: { sex: "f", parts: { neck: { every: 5, last: "2026-12-16", prev: null } } } });
  await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/blank` }); await sleep(600);
  await ev(`localStorage.clear();localStorage.setItem('habits-v1',${JSON.stringify(JSON.stringify(v2))})`);
  await go();
  const m2 = await ev(`({v:S.v,sex:S.body.sex,neck:S.body.parts.neck,calves:S.body.parts.calves})`); console.log("  v2:", JSON.stringify(m2));
  ok(m2.v >= 3 && m2.sex === "f" && m2.neck.every === 5 && m2.neck.last === "2026-12-16", "v2 save migrates to v3 and keeps sex, frequency and last date");
  ok(m2.neck.sts[0].n === "Side tilt" && m2.calves.sts[0].n === "Wall calf stretch" && m2.calves.sts[0].s === 30, "v2 save gets the starter stretches");
  await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/blank` }); await sleep(600);
  await ev(`localStorage.clear();localStorage.setItem('habits-v1',${JSON.stringify(JSON.stringify(v1))})`);
  await go();

  // 2. Due states on set dates
  const st = await ev(`(()=>{const d=n=>iso(new Date(Date.now()-n*864e5)),P=S.body.parts;
    P.neck.last=d(0);P.shoulders.last=d(1);P.hips.last=d(2);P.hamstrings.last=d(4);P.chest.last=null;P.arms.last=d(5);
    return {neck:partState('neck'),shoulders:partState('shoulders'),hips:partState('hips'),ham:partState('hamstrings'),chest:partState('chest'),arms:partState('arms'),order:dueParts().slice(0,2)}})()`);
  ok(st.neck === "done", "stretched today shows done");
  ok(st.shoulders === "ok", "1 day after, every 2 days: not due");
  ok(st.hips === "due", "2 days after, every 2 days: due");
  ok(st.ham === "over", "4 days after, every 2 days: overdue");
  ok(st.chest === "due", "never stretched: due");
  ok(st.arms === "due", "5 days after, every 4 days: due (overdue only from 6)");
  ok(st.order[0] === "hamstrings", "overdue parts come first in the chips: " + st.order.join(","));

  // 3. Move tab: tap a part on the map, mark done, undo
  await ev(`S.set.welcome=0;save();flush();goTab('move')`); await sleep(400);
  ok(await ev(`document.querySelectorAll('#app .bm .bp').length`) === 20, "map draws 10 front + 10 back parts (hands and feet on both)");
  await ev(`document.querySelector('#app .bm .bp[data-k="hips"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(200);
  ok(await ev(`BPK==='hips'&&!!document.querySelector('.bpp')&&document.querySelector('.bpp b').textContent`) === "Hips & hip flexors", "tapping the hips opens its panel");
  const fills = await ev(`(()=>{const f=k=>getComputedStyle(document.querySelector('#app .bp[data-k="'+k+'"]')).fill;return {sel:f('hips'),due:f('chest'),over:f('hamstrings'),done:f('neck'),ok:f('shoulders'),sel2:[...document.querySelectorAll('#app .bp.sel')].length}})()`);
  console.log("  fills:", JSON.stringify(fills));
  ok(/^rgb\(10[67], 27, 154\)$/.test(fills.sel), "selected part is filled solid deep purple (light)");
  ok(new Set([fills.sel, fills.due, fills.over, fills.done, fills.ok]).size === 5, "purple is not used by any other state");
  ok(await ev(`!!document.querySelector('#app .dsum')&&!document.querySelector('#app .chips')&&document.querySelector('#app .dsum span').textContent`) === "12 due: Hamstrings, Chest, Upper back...", "due parts start folded into one summary row");
  await shot("move-panel-light");
  await ev(`document.querySelector('[data-a="dueShow"]').click()`); await sleep(200);
  ok(await ev(`document.querySelectorAll('#app .chips button[data-k]').length`) === await ev(`dueParts().length`), "Show opens a chip per due part");
  await shot("move-chips-open-light");
  await ev(`document.querySelector('.chips [data-a="dueShow"]').click()`); await sleep(200);
  ok(await ev(`!!document.querySelector('#app .dsum')`), "Hide folds them again");
  await ev(`DUEOPEN=true;R()`);
  // Up next stretch: shows name, dose and how-to; edits save; an empty name is refused (0.15.0: edits live in the stretch list)
  ok(await ev(`document.querySelector('.bst b').textContent`) === "Kneeling hip-flexor stretch", "panel shows the hips' Up next stretch");
  await ev(`{const x=S.body.parts.hips.sts[0];ACT.stEdit({k:'hips',id:x.id})}`); await sleep(200);
  await ev(`{const i=document.querySelector('[data-a="stEd"][data-f="s"]');i.value='45';i.dispatchEvent(new Event('change',{bubbles:true}))}`); await sleep(200);
  await ev(`{const i=document.querySelector('[data-a="stEd"][data-f="n"]');i.value='  ';i.dispatchEvent(new Event('change',{bubbles:true}))}`); await sleep(200);
  await ev(`{const i=document.querySelector('[data-a="stEd"][data-f="how"]');i.value='Lunge and lean.';i.dispatchEvent(new Event('change',{bubbles:true}))}`); await sleep(200);
  const e1 = await ev(`S.body.parts.hips.sts[0]`);
  ok(e1.s === 45 && e1.n === "Kneeling hip-flexor stretch" && e1.how === "Lunge and lean.", "editing seconds and how-to saves; an empty name keeps the old one");
  await shot("move-edit-light");
  await ev(`ACT.stEdit({k:'hips',id:S.body.parts.hips.sts[0].id})`); await sleep(200);
  // Start plays it in the player; finishing marks the part done and logs it under Recently
  const logN = await ev(`S.log.length`);
  await ev(`document.querySelector('.bpp .row [data-a="partStart"]').click()`); await sleep(300);
  ok(await ev(`!!PL&&PL.r.part==='hips'&&PL.seq.length===8&&PL.seq[1].n==='Left side, 1 of 2'&&PL.seq[1].s===45&&PL.seq[2].n==='Switch sides'&&!document.getElementById('play').hidden`), "Start opens the player: get ready, then L, switch, R, switch, L, switch, R at 45 s");
  await ev(`goStep(1)`); await sleep(200);
  ok(await ev(`document.querySelector('#play .how').textContent`) === "Lunge and lean.", "player shows the how-to under the stretch");
  await shot("player-part-light");
  ok(await ev(`partState('hips')`) === "due", "not marked done before the timer ends");
  await ev(`PL.i=PL.seq.length-1;PL.end=Date.now()-1`); await sleep(600);   // jump to the last step (a stretch is several steps since 0.15.0)
  ok(await ev(`PL.fin===1&&partState('hips')==='done'&&S.log.length===${logN}+1&&S.log[S.log.length-1].n`) === "Kneeling hip-flexor stretch", "finishing marks the hips done and logs it");
  ok(await ev(`S.routines.every(r=>!r.part)`), "the played stretch is not saved as a routine");
  await ev(`ACT.plStop()`); await sleep(300);
  ok(await ev(`[...document.querySelectorAll('#app .card h2')].some(h=>h.textContent=='Recently')&&document.querySelector('#app .card:last-child .ln span').textContent`) === "Kneeling hip-flexor stretch", "it shows under Recently");
  await ev(`ACT.partUndo({k:'hips'});S.log.pop();save();flush();R()`); await sleep(200);
  await ev(`document.querySelector('[data-a="partDone"]').click()`); await sleep(500);
  ok(await ev(`S.body.parts.hips.last===tdy()&&partState('hips')=='done'&&document.querySelector('#app .bp[data-k="hips"]').dataset.s`) === "done", "Mark done sets today and turns the hips green");
  ok(await ev(`JSON.parse(localStorage.getItem('habits-v1')).body.parts.hips.last===tdy()`), "mark done is saved");
  await ev(`document.querySelector('[data-a="partUndo"]').click()`); await sleep(200);
  ok(await ev(`partState('hips')`) === "due", "Not done today puts it back to due");
  await ev(`document.querySelector('#app .chips button[data-k="hamstrings"]').click()`); await sleep(200);
  ok(await ev(`BPK`) === "hamstrings", "a chip opens its part");
  await ev(`{const s=document.querySelector('[data-a="partEvery"]');s.value='7';s.dispatchEvent(new Event('change',{bubbles:true}))}`); await sleep(200);
  ok(await ev(`S.body.parts.hamstrings.every===7&&partState('hamstrings')`) === "ok", "changing how often to weekly makes it not due");
  ok(await ev(`navDepth()`) === 2, "an open part is one Back step");
  await ev(`navUp()`); ok(await ev(`BPK`) === "", "Back closes the open part");

  // 4. Settings switch to the female outline; screenshots light and dark
  await ev(`ACT.bodySex({v:'f'})`); ok(await ev(`S.body.sex`) === "f", "Settings switches the body map to female");
  await ev(`goTab('move')`); await sleep(300); await shot("move-f-light");
  await ev(`S.set.theme='dark';ACT.part({k:'glutes'})`); await sleep(300); await shot("move-f-dark");
  await ev(`ACT.bodySex({v:'m'});goTab('more')`); await sleep(300); await shot("settings-dark");
  await ev(`goTab('move')`); await sleep(200); await shot("move-m-320", 320);
  ok(await ev(`document.documentElement.scrollWidth<=320`), "Move tab fits a 320 px wide phone");

  console.log(fails ? `Verdict: FAIL (${fails})` : "Verdict: PASS");
  ws.close(); ed.kill(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("ERROR " + e.message); console.log("Verdict: ERROR"); process.exit(2); });
