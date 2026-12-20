// Life Savers check for Big Healthy 0.16.0+: drives the app in headless Edge. A v5 save migrates to v6 with a limit of 4;
// the Life Savers card sits after Water on Today, counts up and down, warns once at the limit, shows "over" past it,
// takes back the last candy on a tap, saves the limit from Settings (0 allowed, junk falls back to 4), survives a junk
// candy field, fits 320px, and takes light and dark screenshots.
// Run: node habits/claude/check-candy.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = 9357, WEB = 8803;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

// Serve the app folder over http so localStorage behaves as on the real site
const srv = http.createServer((q, r) => { if (q.url.startsWith("/blank")) { r.writeHead(200, { "Content-Type": "text/html" }); r.end("<p>blank</p>"); return; } const f = path.join(APP, decodeURIComponent(q.url.split("?")[0]) === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }); r.end(b); }); }).listen(WEB);

(async () => {
  const prof = fs.mkdtempSync(path.join(OUT, "prof-"));
  const ed = cp.spawn(EDGE, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"]);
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
  const go = async () => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/index.html` }); await sleep(1500);
    for (let i = 0; i < 20 && !(await ev(`location.pathname=='/index.html'&&typeof S=='object'&&!!S&&!!document.querySelector('#app .card')`).catch(() => false)); i++) await sleep(250);
    await ev(`window.CARD=()=>[...document.querySelectorAll('.card')].find(c=>c.querySelector('h2')?.textContent=='Life Savers')`); };
  const put = async save => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/blank` }); await sleep(600); await ev(`localStorage.clear();localStorage.setItem('habits-v1',${JSON.stringify(JSON.stringify(save))})`); await go(); };
  const toastText = () => ev(`document.querySelector('#toast span')?.textContent||''`);
  const card = () => ev(`(()=>{const c=CARD();return {big:c.querySelector('.wtop b').textContent.replace(/\\s+/g,' ').trim(),tag:c.querySelector('.tag')?.textContent,ov:c.querySelector('.tag')?.classList.contains('ov'),barOv:c.querySelector('.bar').classList.contains('ov'),w:c.querySelector('.bar i').style.width,slots:c.querySelectorAll('button[data-a=candy]').length,full:c.querySelectorAll('button[data-a=candy].f').length,n:S.candy[tdy()]||0}})()`);
  const click = async sel => { await ev(`CARD().querySelector('${sel}').click()`); await sleep(150); };

  // 1. A v5 save (0.15.0) migrates to v6: limit 4, no candy yet, water and habits kept
  await go();
  const v5 = { v: 5, set: { theme: "light", since: Date.now(), water: 8, welcome: 0 }, water: { "2026-12-10": 3 }, meds: [], taken: {}, routines: [], log: [], habits: [{ id: "h1", n: "Read", a: "coffee", since: "2026-12-01", days: [] }], body: { sex: "m", tos: 0, parts: {} } };
  await put(v5);
  const m = await ev(`({v:S.v,lim:S.set.candy,c:JSON.stringify(S.candy),w:S.water['2026-12-10'],h:S.habits.length,unread:localStorage.getItem('habits-v1-unreadable')})`);
  console.log("  migrated:", JSON.stringify(m));
  ok(m.v >= 6 && m.lim === 4 && m.c === "{}" && m.w === 3 && m.h === 1 && m.unread === null, "v5 save migrates to v6: limit 4, empty candy, water and habits kept");

  // 2. The card sits right after Water on Today and starts at 0 of 4
  const order = await ev(`[...document.querySelectorAll('#app .card h2')].map(h=>h.textContent)`);
  console.log("  cards:", JSON.stringify(order));
  ok(order.indexOf("Life Savers") === order.indexOf("Water") + 1, "Life Savers card comes right after Water");
  let c = await card(); console.log("  start:", JSON.stringify(c));
  ok(c.big === "0 of 4 today" && c.tag === "4 left" && c.slots === 4 && c.full === 0 && !c.barOv, "starts at '0 of 4 today', '4 left', 4 empty candies");
  ok(await ev(`CARD().querySelector('[data-a=cSub]').disabled`), "Remove one is disabled at 0");
  await shot("1-empty");

  // 3. Count up: 3, then the 4th warns once and says At your limit
  for (let i = 0; i < 3; i++) await click("[data-a=cAdd]");
  c = await card(); ok(c.n === 3 && c.tag === "1 left" && c.full === 3 && c.w === "75%", "three taps: 3 eaten, '1 left', bar 75%");
  await click("[data-a=cAdd]");
  const t4 = await toastText(); c = await card();
  ok(c.n === 4 && c.tag === "At your limit" && t4 === "That’s your Life Savers limit for today", "4th: 'At your limit' and the limit toast (" + t4 + ")");
  await shot("2-at-limit");

  // 4. Over the limit: orange tag and bar, one more slot each time
  await click("[data-a=cAdd]");
  c = await card(); console.log("  over:", JSON.stringify(c));
  ok(c.n === 5 && c.tag === "1 over" && c.ov && c.barOv && c.w === "100%" && c.slots === 6, "5th: '1 over', orange tag and bar, 6 slots");
  await shot("3-over");

  // 5. Tapping the last eaten candy takes it back; tapping an empty one fills up to it; Remove one counts down
  await click("button[data-a=candy][data-n=\"5\"]"); ok((await card()).n === 4, "tapping the 5th (last eaten) takes it back to 4");
  await click("button[data-a=candy][data-n=\"2\"]"); ok((await card()).n === 2, "tapping the 2nd sets it to 2");
  await click("[data-a=cSub]"); ok((await card()).n === 1, "Remove one counts down to 1");
  await click("[data-a=cSub]"); ok((await card()).n === 0 && (await ev(`!(tdy() in S.candy)`)), "back at 0, today's entry removed");

  // 6. Limit from Settings: 2 saves, 0 is allowed (any candy is over), junk falls back to 4, 99 caps at 24
  const setLim = async v => { await ev(`goTab('more')`); await sleep(200); await ev(`(()=>{const i=document.querySelector('[data-a=cLimit]');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(150); return ev(`S.set.candy`); };
  ok(await setLim("2") === 2, "limit 2 saves");
  ok(await setLim("0") === 0, "limit 0 saves");
  await ev(`goTab('today')`); await sleep(200);
  c = await card(); ok(c.big === "0 of 0 today" && c.tag === "At your limit" && c.slots === 1 && c.w === "0%", "limit 0: '0 of 0', one empty slot");
  await click("[data-a=cAdd]"); c = await card(); ok(c.tag === "1 over" && c.barOv && c.w === "100%", "limit 0 and one eaten: '1 over', full orange bar");
  await click("[data-a=cSub]");
  ok(await setLim("abc") === 4, "junk limit falls back to 4");
  ok(await setLim("") === 4, "empty limit falls back to 4");
  ok(await setLim("99") === 24, "99 caps at 24");
  ok(await setLim("-3") === 4, "negative limit falls back to 4");
  await setLim("4"); await ev(`goTab('today')`); await sleep(200);

  // 7. A junk candy field and limit in a v5 save are repaired, not set aside
  await put({ ...v5, candy: [1, 2], set: { ...v5.set, candy: "lots" } });
  const j = await ev(`({c:JSON.stringify(S.candy),lim:S.set.candy,unread:localStorage.getItem('habits-v1-unreadable'),card:!!CARD()})`);
  console.log("  junk:", JSON.stringify(j));
  ok(j.c === "{}" && j.lim === 4 && j.unread === null && j.card, "junk candy list and limit repaired to {} and 4, card shows");

  // 8. Fits a 320px phone with 6 eaten (two rows), and every candy is a 48px target
  await ev(`S.candy[tdy()]=6;R()`); await size(320); await sleep(200);
  const f = await ev(`(()=>{const c=CARD(),r=c.getBoundingClientRect(),b=[...c.querySelectorAll('button[data-a=candy]')].map(x=>x.getBoundingClientRect());return {right:r.right,sw:document.documentElement.scrollWidth,minW:Math.min(...b.map(x=>x.width)),minH:Math.min(...b.map(x=>x.height))}})()`);
  console.log("  320:", JSON.stringify(f));
  ok(f.right <= 320 && f.sw <= 320 && f.minW >= 48 && f.minH >= 48, "fits 320px, candies at least 48x48");
  await shot("4-320-over");
  await size(412);
  await ev(`S.set.theme='dark';R()`); await sleep(200); await shot("5-dark-over");
  await ev(`S.candy[tdy()]=3;R()`); await sleep(200); await shot("6-dark-under");

  console.log(fails ? `RESULT: ${fails} FAILED` : "RESULT: ALL PASS");
  ws.close(); ed.kill(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
