// Back button check for Big Healthy 0.23.0+: back restarts the current step, a second tap goes to the one before.
// Run: node habits/claude/check-back.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = Number(process.argv[4] || 9371), WEB = PORT + 1;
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

  await go(); await ev(`S.set.welcome=0;S.set.theme='light';goTab('move')`);
  // Puts the player on a step with some seconds already used, then taps the real button
  const at = (i, used) => ev(`goStep(${i});PL.end-=${used}*1000;drawPlay()`);
  const tap = async () => { await ev(`document.querySelector('[data-a="plPrev"]').click()`); return ev(`({i:PL.i,left:Math.ceil((PL.pz?PL.left:PL.end-Date.now())/1000),shown:document.querySelector('#play .rnum').textContent})`); };
  const start = `playRoutine({id:'t',n:'Intervals 30/15',k:'interval',rounds:2,steps:[{n:'Work',s:30},{n:'Rest',s:15}]})`;
  await ev(start);
  ok(await ev(`document.querySelector('[data-a="plPrev"]').disabled`), "nothing to go back to during Get ready");
  await at(3, 20); await shot("before-tap");
  let r = await tap(); await shot("after-tap");
  ok(r.i === 3 && r.left === 30, "20 s into a 30 s step: back restarts it at 30 " + JSON.stringify(r));
  r = await tap(); ok(r.i === 2 && r.left === 15, "a second tap goes to the step before, full time " + JSON.stringify(r));
  r = await tap(); ok(r.i === 1 && r.left === 30, "a third tap goes one further back " + JSON.stringify(r));
  await at(3, 2); r = await tap(); ok(r.i === 2, "2 s in still counts as the second tap");
  await at(3, 4); r = await tap(); ok(r.i === 3 && r.left === 30, "4 s in restarts");
  await at(3, 20); await ev(`ACT.plPause()`); r = await tap();
  ok(r.i === 3 && r.left === 30 && await ev(`PL.pz===1`), "paused: restarts and stays paused " + JSON.stringify(r));
  r = await tap(); ok(r.i === 2 && r.left === 15 && await ev(`PL.pz===1`), "paused: second tap goes to the step before " + JSON.stringify(r));
  await ev(`ACT.plPause()`); await sleep(1200);
  ok(await ev(`PL.i===2&&PL.end-Date.now()<14500&&PL.end-Date.now()>12000`), "resuming counts down from there");

  console.log(fails ? `Verdict: FAIL (${fails})` : "Verdict: PASS");
  ws.close(); ed.kill(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("ERROR " + e.message); console.log("Verdict: ERROR"); process.exit(2); });
