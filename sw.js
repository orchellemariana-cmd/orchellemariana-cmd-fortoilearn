/* Fortoi Learn service worker: keeps the app shell available offline */
const CACHE='fortoi-v1';
const SHELL=['/index.html','/manifest.webmanifest','/icon-192.png','/icon-512.png','/supabase-2.45.4.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.pathname.includes('/functions/v1/')||u.hostname.includes('supabase'))return; /* never cache API calls */
 if(r.mode==='navigate'){const app=u.origin===location.origin&&(u.pathname==='/'||u.pathname==='/index.html'); /* only the app itself may be saved as the offline app page */
  e.respondWith(fetch(r).then(res=>{if(app&&res.ok){const cp=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put('/index.html',cp)))}return res}).catch(()=>caches.match('/index.html')));return}
 if(u.origin===location.origin||u.hostname==='i.ytimg.com'||u.hostname.includes('fonts.g')){
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})))}});
self.addEventListener('message',e=>{const d=e.data||{},port=e.ports&&e.ports[0];const reply=v=>port&&port.postMessage(v);
 caches.open(CACHE).then(async c=>{try{
  if(d.type==='precache'&&!(await c.match('/index.html'))){await c.addAll(SHELL).catch(()=>{});}
  if(d.type==='cache'&&Array.isArray(d.urls)){for(const u of d.urls){try{const res=await fetch(u,{mode:'no-cors'});await c.put(u,res)}catch(_){}}}
  const shell=!!(await c.match('/index.html')||await c.match('/'));reply({shell});
 }catch(err){reply({shell:false,error:String(err)})}})});
/* a new payment receipt for the owner, sent by the pay-alert server function; works while the app is closed */
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){}
 e.waitUntil(self.registration.showNotification(String(d.title||'Fortoi Learn'),{body:String(d.body||''),icon:'/icon-192.png',data:{url:d.url==='/?pay=1'?d.url:'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data||{}).url||'/';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l[0];if(!c)return self.clients.openWindow(url);if(url!=='/')c.postMessage({type:'payadm'});return c.focus()}))});
