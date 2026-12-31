// Stretch list check for Big Healthy 0.15.0+: drives the app in headless Edge. A v4 save migrates to v5 (an edited stretch
// stays first, hands and feet added), the player's step sequences, Up next rotation, Mark done and undo, playing any stretch,
// editing, adding and removing stretches, the TOS setting, hands and feet on the map, 320 px, and screenshots.
// Run: node habits/claude/check-stretches.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = 9355, WEB = 8801;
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

  const put = async save => { await send("Page.navigate", { url: `http://127.0.0.1:${WEB}/blank` }); await sleep(600); await ev(`localStorage.clear();localStorage.setItem('habits-v1',${JSON.stringify(JSON.stringify(save))})`); await go(); };
  const toastText = () => ev(`document.querySelector('#toast span')?.textContent||''`);
  const day = n => `iso(new Date(new Date(tdy()+'T00:00').getTime()-${n}*864e5))`;   // a local date n days before today, inside the page

  const P = k => `S.body.parts.${k}`;
  const click = sel => ev(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const change = (sel, v) => ev(`{const i=document.querySelector(${JSON.stringify(sel)});if(i.type=='checkbox')i.checked=${JSON.stringify(v)};else i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('change',{bubbles:true}))}`);

  // 1. A v4 save (0.14.x) migrates to v5: an edited stretch stays first, unedited ones become the starters, hands and feet join
  await go();
  const v4 = { v: 4, set: { theme: "light", since: Date.now(), water: 8, welcome: 0 }, water: {}, meds: [], taken: {}, routines: [], log: [], habits: [],
    body: { sex: "m", parts: {
      hips: { every: 5, last: "2026-12-15", prev: null, st: { n: "My lunge", s: 50, how: "Mine." } },
      neck: { every: 2, last: null, prev: null, st: { n: "Neck side tilt", s: 30, how: "Sit tall and tip one ear toward your shoulder. Switch sides halfway." } } } } };
  await put(v4);
  const m = await ev(`({v:S.v,hips:${P("hips")},neck:${P("neck")}.sts.map(x=>x.n),hands:${P("hands")},feet:${P("feet")}.sts.length,n:Object.keys(S.body.parts).length,tos:S.body.tos})`);
  console.log("  migrated hips:", JSON.stringify(m.hips.sts.map(x => [x.n, x.s, x.r, x.sd, x.m])));
  ok(m.v >= 5 && m.n === 14 && m.tos === 0, "v4 save migrates to v5 with 14 parts, TOS off");
  ok(m.hips.every === 5 && m.hips.last === "2026-12-15" && !("st" in m.hips), "hips keeps its frequency and last date; the old single stretch is gone");
  ok(m.hips.sts.length === 4 && m.hips.sts[0].n === "My lunge" && m.hips.sts[0].s === 50 && m.hips.sts[0].r === 1 && m.hips.sts[0].sd === 0 && m.hips.sts[0].how === "Mine.", "an edited stretch stays first and plays as before (one 50 s hold), then the 3 starters");
  ok(m.neck.join("|") === "Side tilt|Chin tuck|Look over your shoulder|Scalene stretch", "an unedited stretch is replaced by the starters");
  ok(m.hands.every === 3 && m.hands.sts.length === 3 && m.feet === 3, "hands and feet added, every 3 days, 3 stretches each");
  const ids1 = await ev(`JSON.stringify(S.body.parts.neck.sts.map(x=>x.id))`); await ev(`flush()`); await go();
  ok(await ev(`JSON.stringify(S.body.parts.neck.sts.map(x=>x.id))`) === ids1, "reloading a v5 save keeps the same stretches (no re-migration)");

  // 2. The step sequences the player runs
  const seq = (k, n) => ev(`(()=>{const x=${P(k)}.sts.find(y=>y.n==${JSON.stringify(n)});return stretchSeq(x,'${k}').map(s=>s.n+'/'+s.s)})()`);
  const tilt = await seq("neck", "Side tilt");
  ok(tilt.join(",") === "Left side, 1 of 2/30,Switch sides/5,Right side, 1 of 2/30,Switch sides/5,Left side, 2 of 2/30,Switch sides/5,Right side, 2 of 2/30", "static each side: L, R, L, R with a 5 s switch");
  const child = await seq("lowerBack", "Child’s pose");
  ok(child.join(",") === "Hold, 1 of 3/30,Release/4,Hold, 2 of 3/30,Release/4,Hold, 3 of 3/30", "static, both sides at once: holds with a 4 s release");
  const thumb = await seq("hands", "Thumb across palm");
  ok(thumb.length === 39 && thumb[0] === "Left side, 1 of 10/5" && thumb[1] === "Release/2" && thumb[19] === "Switch sides/5" && thumb[20] === "Right side, 1 of 10/5", "short holds each side: all 10 on the left, one switch, all 10 on the right");
  const chin = await seq("neck", "Chin tuck");
  ok(chin.length === 19 && chin[0] === "Hold, 1 of 10/5" && !chin.includes("Switch sides/5"), "short holds both at once: 10 holds, no switch");
  const glide = await seq("hands", "Tendon glide");
  ok(glide.length === 20 && glide[0] === "Hook fist (round 1 of 5)/5" && glide[3] === "Flat hand (round 1 of 5)/5" && glide[19] === "Flat hand (round 5 of 5)/5", "tendon glide calls out each hand shape, 5 rounds");
  ok((await seq("feet", "Seated toe pull-back")).filter(s => s.startsWith("Left")).length === 5, "toe pull-back: 5 holds of 10 s per foot");

  // 3. Up next rotates: never-done first, then the one done longest ago; Mark done and Start both move it on
  await ev(`T='move';BPK='neck';R()`); await sleep(300);
  const nx = () => ev(`upNext('neck').n`);
  ok(await nx() === "Side tilt" && await ev(`document.querySelector('.bst b').textContent`) === "Side tilt", "a new part's Up next is its first stretch");
  await click('[data-a="partDone"]'); await sleep(200);
  ok(await ev(`${P("neck")}.sts[0].last===tdy()&&${P("neck")}.last===tdy()`), "Mark done marks the part and its Up next stretch");
  ok(await nx() === "Chin tuck", "Up next moves on to the next stretch");
  await click('[data-a="partUndo"]'); await sleep(200);
  ok(await ev(`${P("neck")}.sts[0].last===null&&${P("neck")}.last===null`) && await nx() === "Side tilt", "Not done today undoes both");
  await ev(`(()=>{const L=${P("neck")}.sts;L[0].last=${day(2)};L[1].last=${day(5)};L[2].last=${day(1)}})()`);
  ok(await nx() === "Chin tuck", "with all done, Up next is the one done longest ago");
  await ev(`R()`); await sleep(200);
  ok(await ev(`document.querySelector('.strow.nx .nm b').textContent==='Chin tuck'&&document.querySelector('.strow.nx .nm .mu').textContent.startsWith('Up next · ')`), "the list marks the Up next row");
  // Start from the list plays that stretch, not Up next; finishing marks that one
  await ev(`document.querySelector('.bpp details').open=true`);
  await ev(`[...document.querySelectorAll('.strow')].find(r=>r.textContent.includes('Look over your shoulder')).querySelector('[data-a="partStart"]').click()`); await sleep(300);
  ok(await ev(`PL&&PL.r.n`) === "Look over your shoulder", "a stretch's own play button plays it instead of Up next");
  await ev(`goStep(1)`); await sleep(200); await shot("player-each-side-light");
  await ev(`PL.end=Date.now()-1;PL.i=PL.seq.length-1`); await sleep(600);
  ok(await ev(`${P("neck")}.sts[2].last===tdy()&&${P("neck")}.sts[1].last===${day(5)}&&partState('neck')==='done'`), "finishing marks that stretch and the part done, not the others");
  await ev(`ACT.plStop()`); await sleep(300);

  // 4. Edit, add and remove stretches
  await ev(`BPK='neck';ESK='';R()`); await sleep(200);
  await click('[data-a="stAdd"]'); await sleep(300);
  ok(await ev(`${P("neck")}.sts.length===5&&ESK===${P("neck")}.sts[4].id&&!!document.querySelector('.sted')`), "Add a stretch adds one at the end and opens it for editing");
  await change('.sted [data-f="n"]', "Ear to shoulder, lying"); await sleep(150);
  await change('.sted [data-f="r"]', "3"); await sleep(150);
  await change('.sted [data-f="sd"]', false); await sleep(150);
  await change('.sted [data-f="m"]', true); await sleep(150);
  await change('.sted [data-f="s"]', "0"); await sleep(150);
  const ad = await ev(`${P("neck")}.sts[4]`);
  ok(ad.n === "Ear to shoulder, lying" && ad.r === 3 && ad.sd === 0 && ad.m === "short" && ad.s === 30, "name, reps, each side and short holds save; 0 seconds keeps the old value");
  await shot("panel-edit-light");
  await click('.sted [data-a="stDel"]'); await sleep(200);
  ok(await ev(`${P("neck")}.sts.length`) === 4 && await toastText() === "Removed “Ear to shoulder, lying”", "Remove takes it out with an Undo toast");
  await click('#toast [data-a="undo"]'); await sleep(200);
  ok(await ev(`${P("neck")}.sts.length===5&&${P("neck")}.sts[4].n`) === "Ear to shoulder, lying", "Undo puts it back in its place");
  await ev(`(()=>{const p=${P("arms")};p.sts=[p.sts[0]];BPK='arms';ESK=p.sts[0].id;R()})()`); await sleep(200);
  await click('.sted [data-a="stDel"]'); await sleep(200);
  ok(await ev(`${P("arms")}.sts.length`) === 1 && await toastText() === "Each part keeps at least one stretch", "the last stretch of a part can't be removed");
  ok(await ev(`localStorage.getItem('habits-v1').includes('Ear to shoulder, lying')`) || (await ev(`flush(),localStorage.getItem('habits-v1').includes('Ear to shoulder, lying')`)), "edits are saved");

  // 5. TOS setting: the red-flag screen, overhead stretches hidden, TOS stretches shown, upper-body holds 20 s, the stop rule
  await ev(`goTab('more')`); await sleep(300);
  await click('[data-a="tos"][data-v="1"]'); await sleep(200);
  ok(await ev(`!document.getElementById('dlg').hidden&&/swollen/.test(document.getElementById('dlgm').textContent)&&S.body.tos`) === 0, "turning TOS on first shows the red flags; nothing changes yet");
  await shot("tos-dialog-light");
  await click('#dlg [data-a="dlgBtn"][data-i="0"]'); await sleep(200);
  ok(await ev(`S.body.tos`) === 1, "Turn on switches it on");
  const sh = await ev(`visSts('shoulders').map(x=>x.n).join('|')`);
  ok(sh === "Cross-body stretch|Seated shoulder opener|Shoulder rolls|Shoulder-blade setting", "shoulders: overhead reach hidden, rolls and setting added: " + sh);
  ok(!(await ev(`visSts('arms').some(x=>x.n=='Overhead triceps stretch')`)) && await ev(`visSts('neck').some(x=>x.n=='Scalene stretch')&&visSts('upperBack').some(x=>x.n=='Belly breathing')`), "triceps hidden; scalene stretch and belly breathing added");
  ok(await ev(`holdOf(${P("chest")}.sts[0],'chest')`) === 20 && await ev(`holdOf(${P("quads")}.sts[0],'quads')`) === 30 && await ev(`holdOf(${P("neck")}.sts[1],'neck')`) === 5, "upper-body holds stop at 20 s; legs and short holds unchanged");
  await ev(`goTab('move');BPK='chest';R()`); await sleep(300);
  ok(await ev(`!!document.querySelector('.bpp .tos')&&document.querySelector('.bst .mu').textContent.startsWith('20 s × 2')`), "the chest panel shows the stop rule and a 20 s hold");
  await shot("tos-panel-light");
  await ev(`ACT.partStart({k:'chest'})`); await sleep(300);
  ok(await ev(`PL.seq[0].how===TOS_RULE&&PL.seq[1].s===20`), "the session's Get ready step shows the stop rule");
  await ev(`ACT.plStop();BPK='quads';R()`); await sleep(200);
  ok(await ev(`!document.querySelector('.bpp .tos')`), "the stop rule is not shown on the legs");
  await ev(`ACT.tos({v:'0'})`); ok(await ev(`S.body.tos===0&&visSts('shoulders').length===3`), "Off brings the overhead reach back and hides the TOS stretches");
  await ev(`(()=>{const p=${P("arms")};p.sts=[p.sts.find(x=>x.t=='notos')||p.sts[0]];p.sts[0].t='notos';S.body.tos=1})()`);
  ok(await ev(`visSts('arms').length===1&&!!upNext('arms')`), "a part whose only stretch would be hidden still shows it");
  await ev(`S.body.tos=0;R()`);

  // 6. Hands and feet on the map: drawn on both views, tappable through big zones
  await ev(`BPK='';goTab('move')`); await sleep(400); await ev(`scrollTo(0,0)`); await sleep(200);
  ok(await ev(`document.querySelectorAll('#app .bm .bp[data-k="hands"]').length===2&&document.querySelectorAll('#app .bm .bp[data-k="feet"]').length===2`), "hands and feet drawn on the front and the back");
  const zones = await ev(`[...document.querySelectorAll('#app .bm .hit')].map(h=>{const r=h.getBoundingClientRect();return {k:h.dataset.k,w:Math.round(r.width),h:Math.round(r.height)}})`);
  console.log("  tap zones:", JSON.stringify(zones));
  // where a tap on the middle of each hand and foot lands
  // (x, y) in map units: the middle of the right hand is about (158, 240), of the right foot (114, 420); the left ones mirror at 200 - x
  const tapAt = (x, y) => ev(`(()=>{const m=document.querySelector('#app .bm').getScreenCTM(),pt=new DOMPoint(${x},${y}).matrixTransform(m),el=document.elementFromPoint(pt.x,pt.y);return el&&el.dataset.k})()`);
  const taps = [await tapAt(158, 240), await tapAt(42, 240), await tapAt(114, 420), await tapAt(86, 420), await tapAt(120, 380), await tapAt(150, 205)];
  console.log("  taps (hand R, hand L, foot R, foot L, calf, arm):", taps.join(","));
  ok(taps.join(",") === "hands,hands,feet,feet,calves,arms", "taps on the hands and feet land on them; the calf and forearm next to them still open their own parts");
  await ev(`(()=>{const h=document.querySelector('#app .bm .hit[data-k="hands"]');h.dispatchEvent(new MouseEvent('click',{bubbles:true}))})()`); await sleep(200);
  ok(await ev(`BPK`) === "hands" && await ev(`document.querySelector('.bpp b').textContent`) === "Hands & fingers", "tapping the hands opens Hands & fingers");
  await shot("move-hands-light");
  await ev(`ACT.part({k:'feet'})`); await sleep(200);
  ok(await ev(`document.querySelector('.bpp b').textContent`) === "Feet", "Feet opens its panel");
  await ev(`document.querySelector('.bpp details').open=true;S.set.theme='dark';R()`); await sleep(300); await shot("move-feet-list-dark");
  await ev(`S.set.theme='light';BPK='hands';R()`); await sleep(200);
  await ev(`ACT.partStart({k:'hands',id:${P("hands")}.sts[1].id})`); await sleep(200); await ev(`goStep(2)`); await sleep(200); await shot("player-tendon-glide-light");
  ok(await ev(`document.querySelector('#play .stp').textContent`) === "Full fist (round 1 of 5)", "the player names the hand shape");
  await ev(`ACT.plStop();BPK='feet';R()`); await sleep(200);
  await shot("move-feet-320", 320);
  ok(await ev(`document.documentElement.scrollWidth<=320`), "Move tab with an open panel fits a 320 px wide phone");

  console.log(fails ? `Verdict: FAIL (${fails})` : "Verdict: PASS");
  ws.close(); ed.kill(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("ERROR " + e.message); console.log("Verdict: ERROR"); process.exit(2); });
