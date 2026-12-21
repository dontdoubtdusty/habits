// Offline helper. Always tries the internet first, so new versions you upload show up right away;
// falls back to the last saved copy when there's no connection. Your data is never touched here.
const CACHE='big-healthy-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  // Sync traffic (Firebase sign-in and database, on googleapis.com) goes straight to the network, never the cache
  const r=e.request,h=new URL(r.url).hostname;if(r.method!=='GET'||(h.endsWith('googleapis.com')&&h!=='fonts.googleapis.com'))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put(r,c))}return res})
    .catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./'):undefined))));
});

// Push notifications (sent by the notify-functions Cloud Function through Firebase Cloud Messaging)
// renotify: a new push with the same tag as one still in the tray (yesterday's, say) buzzes again instead of swapping in silently
self.addEventListener('push',e=>{
  let p={};try{p=e.data?e.data.json():{}}catch(x){}
  const d=p.data||p.notification||p;
  // A dose alert (tag 'dose-08:00') gets a Taken button; it remembers the time of day and the date it arrived
  const dose=/^dose-(\d\d:\d\d)$/.exec(d.tag||''),n=new Date(),day=new Date(n.getTime()-n.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  e.waitUntil(self.registration.showNotification(d.title||'Big Healthy',{body:d.body||'',tag:d.tag||undefined,renotify:!!d.tag,icon:'icon-192.png',badge:'badge.png',
    actions:dose?[{action:'taken',title:'Taken'}]:[],data:{url:'./',taken:dose?dose[1]:'',d:day}}));
});
// Tapping the alert opens the app; tapping Taken also logs that time's doses (a message to an open app, or a link for a new one)
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const x=e.notification.data||{},tk=e.action==='taken'&&x.taken;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c){if(tk)c.postMessage({taken:x.taken,d:x.d});return c.focus()}}
    return clients.openWindow(tk?'./?taken='+encodeURIComponent(x.taken)+'&d='+x.d:'./');
  }));
});
