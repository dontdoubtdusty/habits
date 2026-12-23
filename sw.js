// Offline helper. Tries the internet first, so new versions you upload show up right away; after 1.5 seconds with no
// answer (weak signal) or with no connection it shows the last saved copy (net.js). Your data is never touched here.
importScripts('net.js');
const CACHE='big-healthy-v1';
// The fonts are saved on install, so even the first offline open has them; a failed save never blocks the update
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./fonts/fredoka-latin.woff2','./fonts/nunito-latin.woff2'])).catch(()=>{}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  // Sync traffic (Firebase sign-in and database, on googleapis.com) goes straight to the network, never the cache
  const r=e.request,h=new URL(r.url).hostname;if(r.method!=='GET'||h.endsWith('googleapis.com'))return;
  e.respondWith(netFirst(e,CACHE));
});

// Push notifications (sent by the notify-functions Cloud Function through Firebase Cloud Messaging)
// renotify: a new push with the same tag as one still in the tray (yesterday's, say) buzzes again instead of swapping in silently
// A dose alert (tag 'dose-08:00') gets a Taken button; it remembers the time of day and the date it arrived. When the
// server sends its snooze key and secret, it also gets Snooze 15 min (Chrome shows at most two buttons), which asks the
// server to send that time's doses again, minus any taken meanwhile.
const SNOOZE_URL='https://us-central1-big-juicy-apps.cloudfunctions.net/snooze';
function show(d,day){
  const dose=/^dose-(\d\d:\d\d)$/.exec(d.tag||''),acts=dose?[{action:'taken',title:'Taken'}]:[];
  if(dose&&d.key&&d.tok&&d.uid)acts.push({action:'snooze',title:'Snooze 15 min'});
  return self.registration.showNotification(d.title||'Big Healthy',{body:d.body||'',tag:d.tag||undefined,renotify:!!d.tag,icon:'icon-192.png',badge:'badge.png',
    actions:acts,data:{url:'./',taken:dose?dose[1]:'',d:day,p:d}});
}
self.addEventListener('push',e=>{
  let p={};try{p=e.data?e.data.json():{}}catch(x){}
  const n=new Date(),day=new Date(n.getTime()-n.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  e.waitUntil(show(p.data||p.notification||p,day));
});
// Tapping the alert opens the app; tapping Taken also logs that time's doses (a message to an open app, or a link for a new one)
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const x=e.notification.data||{},tk=e.action==='taken'&&x.taken;
  // Snooze: ask the server to send it again in 15 minutes. No connection, or no answer in 10 seconds: show it again so it isn't lost.
  if(e.action==='snooze'){
    const d=x.p||{};
    e.waitUntil(fetch(SNOOZE_URL,{method:'POST',signal:typeof AbortSignal!='undefined'&&AbortSignal.timeout?AbortSignal.timeout(10000):undefined,headers:{'Content-Type':'application/json'},body:JSON.stringify({u:d.uid,a:'habits',k:d.key,s:d.tok,w:'snooze'})})
      .then(r=>{if(!r.ok)throw r.status})
      .catch(()=>show({...d,body:'Couldn\u2019t snooze (no connection?): '+(d.body||'')},x.d)));
    return;
  }
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c){if(tk)c.postMessage({taken:x.taken,d:x.d});return c.focus()}}
    return clients.openWindow(tk?'./?taken='+encodeURIComponent(x.taken)+'&d='+x.d:'./');
  }));
});
