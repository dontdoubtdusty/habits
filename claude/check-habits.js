// Habits check for Big Healthy 0.14.0+: drives the app in headless Edge. A v3 save migrates to v4 with the two starting
// habits; the Habits card on Today counts the last 7 days, ticks and unticks, welcomes you back after a miss, adds,
// edits and deletes with Undo on the Habits tab, survives a junk habits field, fits 320px, and takes screenshots.
// Run: node habits/claude/check-habits.js <habits folder> <empty output folder for screenshots>
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path"), http = require("http");
const APP = process.argv[2], OUT = process.argv[3];
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", PORT = 9353, WEB = 8799;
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

  // 1. A v3 save (0.12.0) migrates to v4: two starting habits added, nothing else changed
  await go();
  const v3 = { v: 3, set: { theme: "light", since: Date.now(), water: 8 }, water: {}, meds: [{ id: "m1", n: "Vit D", dose: "1", times: ["08:00"] }], taken: {}, routines: [{ id: "r1", n: "Mine", k: "stretch", rounds: 1, steps: [{ id: "s1", n: "Reach", s: 30 }] }], log: [], body: { sex: "f", parts: {} } };
  await put(v3);
  const m = await ev(`({v:S.v,meds:S.meds.length,rt:S.routines[0].n,sex:S.body.sex,h:S.habits.map(h=>[h.n,h.a,h.since==tdy(),h.days.length]),unread:localStorage.getItem('habits-v1-unreadable')})`);
  console.log("  migrated:", JSON.stringify(m));
  ok(m.v >= 4 && m.meds === 1 && m.rt === "Mine" && m.sex === "f", "v3 save migrates to v4 and keeps meds, routines, body");
  ok(JSON.stringify(m.h) === JSON.stringify([["Read for 5 minutes", "my morning coffee", true, 0], ["Take a 15-minute screen break", "I eat dinner", true, 0]]), "two starting habits added, added today, nothing done");
  ok(m.unread === null, "migrated save not set aside as unreadable");

  // 2. The card on Today: two rows, 7 dots each, and a new habit counts only the days since it was added
  const c = await ev(`(()=>{const rows=[...document.querySelectorAll('.card')].find(c=>c.querySelector('h2')?.textContent.startsWith('Habits'))?.querySelectorAll('label.dose')||[];return {n:rows.length,dots:rows[0]?.querySelectorAll('.hdots i').length,old:rows[0]?.querySelectorAll('.hdots i.o').length,txt:rows[0]?.querySelector('.hwk .mu')?.textContent,after:rows[0]?.querySelector('.nm>.mu')?.textContent}})()`);
  console.log("  card:", JSON.stringify(c));
  ok(c.n === 2 && c.dots === 7 && c.old === 6, "Habits card shows 2 habits with 7 dots, 6 before the habit existed");
  ok(c.txt === "0 of 1 day so far" && c.after === "After my morning coffee", "new habit reads '0 of 1 day so far' and 'After my morning coffee'");
  await shot("1-today-new");

  // 3. Tick and untick
  const id0 = await ev(`S.habits[0].id`);
  await ev(`document.querySelector('input[data-a=habit][data-id="${id0}"]').click()`); await sleep(200);
  const t1 = await ev(`({done:S.habits[0].days.includes(tdy()),dn:document.querySelector('input[data-a=habit][data-id="${id0}"]').closest('label').classList.contains('dn')})`);
  const toast1 = await toastText();
  ok(t1.done && t1.dn && toast1 === "Done: Read for 5 minutes", "ticking marks today done, crosses it out, toasts Done (" + toast1 + ")");
  await ev(`document.querySelector('input[data-a=habit][data-id="${id0}"]').click()`); await sleep(200);
  ok(!(await ev(`S.habits[0].days.includes(tdy())`)), "unticking removes today");

  // 4. Last 7 days: since 10 days ago, done 1, 2 and 8 days ago -> 2 of the last 7 days
  await ev(`S.habits[0].since=${day(10)};S.habits[0].days=[${day(8)},${day(2)},${day(1)}].sort();R()`); await sleep(200);
  const w = await ev(`(()=>{const r=document.querySelector('input[data-a=habit][data-id="${id0}"]').closest('label');return {txt:r.querySelector('.hwk .mu').textContent,y:r.querySelectorAll('.hdots i.y').length,o:r.querySelectorAll('.hdots i.o').length,last:r.querySelector('.hdots i:last-child').className}})()`);
  console.log("  week:", JSON.stringify(w));
  ok(w.txt === "2 of the last 7 days" && w.y === 2 && w.o === 0 && w.last === "", "2 of the last 7 days, 2 filled dots, today open");

  // 5. Done yesterday: plain Done. Missed a day or more: welcome back.
  await ev(`document.querySelector('input[data-a=habit][data-id="${id0}"]').click()`); await sleep(200);
  const toast2 = await toastText();
  ok(toast2.startsWith("Done:"), "done yesterday then today: plain Done (" + toast2 + ")");
  await ev(`S.habits[0].days=[${day(3)}];R()`); await sleep(200);
  await ev(`document.querySelector('input[data-a=habit][data-id="${id0}"]').click()`); await sleep(200);
  const toast3 = await toastText();
  ok(toast3.startsWith("Welcome back"), "last done 3 days ago: welcome back (" + toast3 + ")");
  await ev(`S.habits[1].days=[];S.habits[1].since=${day(2)};R()`); await sleep(200);
  await ev(`document.querySelector('input[data-a=habit][data-id="'+S.habits[1].id+'"]').click()`); await sleep(200);
  ok((await toastText()).startsWith("Done:"), "first ever tick is a plain Done, not a welcome back");
  await shot("2-today-ticked");
  await ev(`S.set.theme='dark';R()`); await shot("3-today-dark"); await ev(`S.set.theme='light';R()`); await sleep(200);

  // 6. The Habits tab: the pencil on Today opens it; 4 weeks of history; add (a leading "After" is dropped), edit, delete with Undo
  ok(await ev(`[...document.querySelectorAll('#nav button')].map(b=>b.textContent).join(',')==='Today,Move,Meds,Habits'`), "nav has Today, Move, Meds, Habits");
  await ev(`document.querySelector('.hh [data-a=tab][data-id=habits]').click()`); await sleep(500);
  ok(await ev(`T==='habits'&&document.querySelectorAll('.hed').length===2&&!!document.getElementById('hN')`), "pencil on Today opens the Habits tab with both habits and the add form");
  const h28 = await ev(`[...document.querySelectorAll('.hhist')].map(x=>[x.querySelectorAll('i').length,x.querySelector('.mu').textContent])`);
  console.log("  history:", JSON.stringify(h28));
  ok(h28[0][0] === 28 && h28[0][1] === "2 of 11 days so far · done today", "4-week history: 28 dots, counts only days since added");
  await ev(`document.getElementById('hN').value='Walk 10 minutes';document.getElementById('hA').value='After I get home';document.querySelector('[data-a=hAdd]').click()`); await sleep(200);
  const a = await ev(`S.habits[2]&&[S.habits[2].n,S.habits[2].a,S.habits[2].since==tdy(),document.getElementById('hN').value]`);
  ok(JSON.stringify(a) === JSON.stringify(["Walk 10 minutes", "I get home", true, ""]), "Add a habit saves it with 'After' dropped and clears the box: " + JSON.stringify(a));
  await ev(`const i=document.querySelector('input[data-p="habits.0.a"]');i.value='breakfast';i.dispatchEvent(new Event('change',{bubbles:true}))`); await sleep(200);
  ok(await ev(`S.habits[0].a==='breakfast'`), "editing 'After' in place saves it");
  await shot("4-habits-tab");
  await ev(`S.set.theme='dark';R()`); await sleep(200); await shot("4b-habits-tab-dark"); await ev(`S.set.theme='light';R()`); await sleep(200);
  await ev(`document.querySelector('.hed button[data-a=del][data-p=habits][data-i="2"]').click()`); await sleep(200);
  ok(await ev(`S.habits.length===2`), "delete removes the habit");
  await ev(`document.querySelector('#toast button[data-a=undo]').click()`); await sleep(200);
  ok(await ev(`S.habits.length===3&&S.habits[2].n==='Walk 10 minutes'`), "Undo puts it back");
  await ev(`goTab('today')`); await sleep(500);
  ok(await ev(`document.querySelectorAll('input[data-a=habit]').length===3`), "Today shows all 3 habits");

  // 7. All habits deleted: Today offers Add a habit, which opens the tab
  await ev(`S.habits=[];R()`); await sleep(200);
  ok(await ev(`!!document.querySelector('.card [data-a=tab][data-id=habits]')&&!document.querySelector('input[data-a=habit]')`), "no habits: Today shows an Add a habit button");

  // 8. A v3 save whose habits field is junk still opens with the starting habits
  await put(Object.assign({}, v3, { habits: "junk" }));
  ok(await ev(`S.v>=4&&S.habits.length===2&&localStorage.getItem('habits-v1-unreadable')===null`), "junk habits field replaced by the starting habits, save kept");

  // 9. Narrow phone
  await go(); await shot("5-today-320", 320);
  ok(await ev(`document.documentElement.scrollWidth<=320`), "Today fits 320px wide with no sideways scroll");
  await ev(`goTab('habits')`); await sleep(500); await shot("6-habits-320", 320);
  ok(await ev(`document.documentElement.scrollWidth<=320`), "Habits tab fits 320px wide with no sideways scroll");

  console.log(fails ? `HABITS FAIL (${fails})` : "HABITS PASS");
  ws.close(); ed.kill(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
