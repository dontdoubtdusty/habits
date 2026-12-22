// Snooze on Big Healthy's dose alerts (0.21.0+, Catch Up M1): runs sw.js on its own in Node. A dose push that carries
// the server's snooze key and secret gets Taken and Snooze 15 min; without them only Taken; other pushes none.
// Snooze posts the right body to the server's snooze function and opens nothing; a failed post shows the alert again.
// Taken still works on a snoozable alert.
// Run: node habits/claude/check-snooze.js <habits folder>
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const APP = process.argv[2] || path.join(__dirname, "..");
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

(async () => {
  const H = {}, shown = [], opened = [], posts = []; let net = "ok";
  const self = { addEventListener: (t, f) => H[t] = f, registration: { showNotification: (t, o) => { shown.push(o); return Promise.resolve(); } }, skipWaiting() {}, clients: { claim() {} } };
  const clients = { matchAll: async () => [], openWindow: async u => opened.push(u) };
  const fetch = async (u, o) => { posts.push({ u, b: JSON.parse(o.body) }); if (net === "down") throw new Error("offline"); return { ok: net === "ok", status: net === "ok" ? 204 : 403 }; };
  vm.runInNewContext(fs.readFileSync(path.join(APP, "sw.js"), "utf8"), { self, clients, caches: {}, fetch, URL, Date, Promise, JSON, importScripts: () => {} });  // importScripts: sw.js loads net.js (not needed here)
  const run = async (t, e) => { let p; e.waitUntil = x => p = x; H[t](e); await p; };
  const push = d => run("push", { data: { json: () => ({ data: d }) } });
  const dose = { title: "Big Healthy", body: "Time for Iron", tag: "dose-08:00", app: "habits", uid: "U1", key: "d_0800", tok: "ab".repeat(12) };

  await push(dose);
  await push({ title: "Big Healthy", body: "Time for Iron", tag: "dose-08:00" });
  await push({ title: "Big Healthy", body: "Hi", tag: "other", uid: "U1", key: "d_0800", tok: "x" });
  const acts = n => shown[n].actions.map(a => a.action).join();
  ok(acts(0) === "taken,snooze" && shown[0].actions[1].title === "Snooze 15 min", "a dose push with a snooze key gets Taken and Snooze 15 min (" + acts(0) + ")");
  ok(acts(1) === "taken", "a dose push from the old server gets only Taken (" + acts(1) + ")");
  ok(acts(2) === "", "other pushes get no buttons");

  const note = { close() {}, data: shown[0].data };
  await run("notificationclick", { action: "snooze", notification: note });
  const b = posts[0] && posts[0].b;
  ok(posts.length === 1 && /cloudfunctions\.net\/snooze$/.test(posts[0].u) && b.u === "U1" && b.a === "habits" && b.k === "d_0800" && b.s === dose.tok && b.w === "snooze", "Snooze posts {u, a:habits, k:d_0800, s, w:snooze} " + JSON.stringify(b));
  ok(opened.length === 0 && shown.length === 3, "Snooze opens nothing and shows nothing more");

  net = "down";
  await run("notificationclick", { action: "snooze", notification: note });
  ok(shown.length === 4 && /^Couldn.t snooze/.test(shown[3].body) && shown[3].tag === "dose-08:00" && shown[3].data.taken === "08:00", "no connection: the alert comes back with a note, still a dose alert");
  net = "refused";
  await run("notificationclick", { action: "snooze", notification: note });
  ok(shown.length === 5 && /^Couldn.t snooze/.test(shown[4].body), "server refuses: the alert comes back too");

  await run("notificationclick", { action: "taken", notification: note });
  ok(opened[0] === "./?taken=08%3A00&d=" + shown[0].data.d, "Taken on a snoozable alert still opens " + opened[0]);

  console.log(fails ? `RESULT: ${fails} FAILED` : "RESULT: ALL PASS");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
