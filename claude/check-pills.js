// Pills left and the dose alert Taken button for Big Healthy 0.20.0+: drives the app in headless Edge. A v7 save migrates to v8
// (no counts); counts go down on a tick and back on an untick; "Refill soon" at 5 days or fewer, with a one-time toast;
// an empty box stops counting; Taken from an alert ticks every open dose at that time (by message and by link) and
// refuses an old alert; sw.js adds the Taken action only to dose alerts and builds the right link; fits 320px; screenshots.
// Run: node habits/claude/check-pills.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = 9358, WEB = 8804;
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
  const size = async w => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: 1800, deviceScaleFactor: 1, mobile: true }); await sleep(300); };
  // Screenshot of just the Life Savers card
  const shot = async name => { const b = await ev(`(()=>{const c=CARD();c.scrollIntoView();const r=c.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,w:r.width,h:r.height}})()`);
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: b.x - 8, y: b.y - 8, width: b.w + 16, height: b.h + 16, scale: 2 } }); fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(r.result.data, "base64")); };
  await send("Page.enable"); await send("Runtime.enable"); await size(412);
  const go = async (q = "") => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/index.html${q}` }); await sleep(1500);
    for (let i = 0; i < 20 && !(await ev(`location.pathname=='/index.html'&&typeof S=='object'&&!!S&&!!document.querySelector('#app .card')`).catch(() => false)); i++) await sleep(250); };
  const put = async (save, q) => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/blank` }); await sleep(600); await ev(`localStorage.clear();localStorage.setItem('habits-v1',${JSON.stringify(JSON.stringify(save))})`); await go(q); };
  const toastText = () => ev(`document.querySelector('#toast span')?.textContent||''`);
  const shotOf = async (name, js, scale = 2) => { const b = await ev(`(()=>{const c=${js};c.scrollIntoView();const r=c.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,w:r.width,h:r.height}})()`);
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: Math.max(0, b.x - 8), y: b.y - 8, width: b.w + 16, height: b.h + 16, scale } }); fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(r.result.data, "base64")); };
  const MEDCARD = `[...document.querySelectorAll('#app .card')].find(c=>c.querySelector('h2')?.textContent=='Medications')`;
  const LISTCARD = `[...document.querySelectorAll('#app .card')].find(c=>c.querySelector('h2')?.textContent=='Your medications')`;
  const setPills = async (i, v, per) => { await ev(`goTab('meds')`); await sleep(200);
    await ev(`(()=>{const i=document.querySelector('input[data-a=pills][data-i="${i}"]');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(150);
    if (per != null) { await ev(`(()=>{const i=document.querySelector('input[data-a=pillsPer][data-i="${i}"]');i.value=${JSON.stringify(per)};i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(150); } };
  const tick = async k => { await ev(`goTab('today')`); await sleep(200); await ev(`document.querySelector('input[data-a=dose][data-k="${k}"]').click()`); await sleep(200); };

  // 1. A v7 save migrates to v8: no counts, per 1, nothing low; junk counts become "not counting"
  await go();
  const v7 = { v: 7, set: { theme: "light", since: Date.now(), water: 8, welcome: 0, candy: 4, coffee: 3, show: { water: 1, coffee: 0, candy: 0 } }, water: {}, candy: {}, coffee: {},
    meds: [{ id: "m1", n: "Vitamin D", dose: "1 tablet", times: ["08:00", "20:00"] }, { id: "m2", n: "Fish oil", dose: "", times: ["08:00"], left: "abc" }, { id: "m3", n: "Iron", dose: "", times: ["12:00"], left: -4, per: "x" }],
    taken: {}, routines: [], log: [], habits: [], body: { sex: "m", tos: 0, parts: {} } };
  await put(v7);
  const m = await ev(`({v:S.v,m:S.meds.map(m=>[m.left,m.per]),unread:localStorage.getItem('habits-v1-unreadable'),low:document.querySelectorAll('.plow').length})`);
  console.log("  migrated:", JSON.stringify(m));
  ok(m.v >= 8 && JSON.stringify(m.m) === "[[null,1],[null,1],[null,1]]" && m.unread === null && m.low === 0, "v7 save migrates to v8: no counts (junk ones too), 1 per dose, nothing low");

  // 2. Meds tab: 12 left at 2 doses a day reads "about 6 days", not low
  await setPills(0, "12");
  let n = await ev(`document.querySelector('.med .pnote')?.textContent`);
  ok((await ev(`S.meds[0].left`)) === 12 && n === "12 left, about 6 days", "12 pills at 2 a day: '" + n + "'");
  ok(/Saved: 12 left/.test(await toastText()), "toast confirms the count");

  // 3. Tick and untick count down and back
  await tick("m1@08:00"); ok((await ev(`S.meds[0].left`)) === 11, "ticking the 8:00 dose leaves 11");
  ok(/Time to refill/.test(await toastText()) && (await ev(`${MEDCARD}.querySelectorAll('.plow').length`)) === 1, "11 at 2 a day is 5 days: refill toast once and Refill soon on Today (first dose row only)");
  await shotOf("1-today-low", MEDCARD);
  await tick("m1@08:00"); ok((await ev(`S.meds[0].left`)) === 12, "unticking puts it back to 12");
  await tick("m1@08:00"); ok(/^Logged/.test(await toastText()) || /Time to refill/.test(await toastText()), "ticking again logs");
  await tick("m1@20:00"); ok((await ev(`S.meds[0].left`)) === 10 && /^Logged/.test(await toastText()), "second dose: 10 left, plain Logged (already low, no repeat warning)");

  // 4. Pills per dose 2, running out, and stop counting
  await setPills(0, "3", "2"); n = await ev(`document.querySelector('.med .pnote')?.textContent`);
  ok(n === "Refill soon: 3 left, not enough for a day", "3 left at 2 per dose, 2 a day: '" + n + "'");
  await ev(`delete S.taken[tdy()];R()`); await tick("m1@08:00"); ok((await ev(`S.meds[0].left`)) === 1, "a 2-pill dose takes 2");
  await tick("m1@20:00"); ok((await ev(`S.meds[0].left`)) === 0 && /last one/.test(await toastText()), "never below 0, 'that was the last one'");
  ok((await ev(`goTab('meds'),document.querySelector('.med .pnote')?.textContent`)) === "Refill soon: Out of pills", "Meds says Out of pills");
  await setPills(0, ""); ok((await ev(`S.meds[0].left`)) === null && !(await ev(`!!document.querySelector('.med .pnote')`)), "an empty box stops counting");
  await setPills(0, "30", "1");

  // 5. Taken from an alert, by message (app open): every open 8:00 dose, then Already logged; an old alert only asks
  await ev(`delete S.taken[tdy()];S.meds[1].left=20;R()`);
  await ev(`takenFromAlert('08:00',tdy())`); await sleep(200);
  ok((await ev(`Object.keys(S.taken[tdy()]).sort().join()`)) === "m1@08:00,m2@08:00" && (await ev(`[S.meds[0].left,S.meds[1].left].join()`)) === "29,19", "Taken ticks both 8:00 doses and counts both down");
  ok((await toastText()) === "Logged Vitamin D and Fish oil", "toast names both");
  ok((await ev(`JSON.parse(localStorage.getItem('habits-v1')).taken[tdy()]['m2@08:00']>0`)), "saved to storage at once");
  await ev(`takenFromAlert('08:00',tdy())`); await sleep(150); ok((await toastText()) === "Already logged", "second Taken: Already logged");
  await ev(`takenFromAlert('20:00','2026-01-02')`); await sleep(150);
  ok(!(await ev(`'m1@20:00' in S.taken[tdy()]`)) && /That alert was from/.test(await toastText()), "an alert from another day ticks nothing");
  await ev(`takenFromAlert('junk',tdy())`); ok(!(await ev(`'m1@junk' in S.taken[tdy()]`)), "a junk time is ignored");

  // 6. Taken by link (app was closed): ?taken=12:00 ticks Iron and the address is cleaned
  const saved = await ev(`JSON.parse(localStorage.getItem('habits-v1'))`);
  await put(saved, `?taken=12:00&d=${await ev(`tdy()`)}`);
  ok((await ev(`'m3@12:00' in (S.taken[tdy()]||{})`)) && (await ev(`location.search`)) === "", "a ?taken link ticks the 12:00 dose and the address is cleaned");

  // 7. Fits 320px with counts showing; dark mode; screenshots
  await ev(`S.meds[0].left=9;R();goTab('meds')`); await size(320); await sleep(250);
  const f = await ev(`(()=>{const c=${LISTCARD},r=c.getBoundingClientRect(),i=[...c.querySelectorAll('.pills input')].map(x=>x.getBoundingClientRect());return {right:r.right,sw:document.documentElement.scrollWidth,minH:Math.min(...i.map(x=>x.height)),maxR:Math.max(...i.map(x=>x.right))}})()`);
  console.log("  320:", JSON.stringify(f));
  ok(f.right <= 320 && f.sw <= 320 && f.maxR <= 320, "Meds fits 320px with the pill boxes");
  await shotOf("2-meds-320", LISTCARD);
  await size(412); await ev(`goTab('meds')`); await sleep(200); await shotOf("3-meds", LISTCARD);
  await ev(`S.set.theme='dark';R()`); await sleep(200); await shotOf("4-meds-dark", LISTCARD);
  await ev(`goTab('today')`); await sleep(200); await shotOf("5-today-dark", MEDCARD);
  await ev(`S.set.theme='light';R()`);

  // 8. sw.js on its own: a dose push gets the Taken action, other pushes do not; Taken builds the link or messages an open app
  {
    const vm = require("vm"), H = {}, shown = [], opened = [], msgs = []; let wins = [];
    const self = { addEventListener: (t, f) => H[t] = f, registration: { showNotification: (t, o) => { shown.push(o); return Promise.resolve(); } }, skipWaiting() {}, clients: { claim() {} } };
    const clients = { matchAll: async () => wins, openWindow: async u => opened.push(u) };
    vm.runInNewContext(fs.readFileSync(path.join(APP, "sw.js"), "utf8"), { self, clients, caches: {}, fetch: () => {}, URL, Date, Promise, importScripts: () => {} });  // importScripts: sw.js loads net.js (not needed here)
    const run = async (t, e) => { let p; e.waitUntil = x => p = x; H[t](e); await p; };
    await run("push", { data: { json: () => ({ data: { title: "Big Healthy", body: "Time for Iron", tag: "dose-12:00" } }) } });
    await run("push", { data: { json: () => ({ data: { title: "Big Healthy", body: "Hi", tag: "other" } }) } });
    ok(shown[0].actions.length === 1 && shown[0].actions[0].action === "taken" && shown[0].data.taken === "12:00" && /^\d{4}-\d\d-\d\d$/.test(shown[0].data.d), "sw: a dose push gets a Taken action with its time and date");
    ok(shown[1].actions.length === 0 && shown[1].data.taken === "", "sw: other pushes get no action");
    const note = { close() {}, data: shown[0].data };
    await run("notificationclick", { action: "taken", notification: note });
    ok(opened[0] === "./?taken=12%3A00&d=" + shown[0].data.d, "sw: Taken with the app closed opens " + opened[0]);
    await run("notificationclick", { action: "", notification: note });
    ok(opened[1] === "./", "sw: tapping the alert itself just opens the app");
    wins = [{ focus: async () => {}, postMessage: m => msgs.push(m) }];
    await run("notificationclick", { action: "taken", notification: note });
    ok(msgs.length === 1 && msgs[0].taken === "12:00" && opened.length === 2, "sw: Taken with the app open sends it a message instead");
  }

  console.log(fails ? `RESULT: ${fails} FAILED` : "RESULT: ALL PASS");
  ws.close(); ed.kill(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
