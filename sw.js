/* 4talkie service worker: keeps the app shell available offline */
const CACHE='fortoi-v1';
const SHELL=['/index.html','/manifest.webmanifest','/icon-192.png?v=2','/icon-512.png?v=2','/supabase-2.45.4.js'];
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
/* a receipt for the owner (pay-alert) or a study reminder (remind), sent by the server; works while the app is closed */
const goodUrl=u=>/^\/\?(pay=1|plan=\d{1,16})$/.test(String(u))?String(u):'/';
self.addEventListener('push',e=>{let d={};try{d=e.data.json()||{}}catch(_){}
 const o={body:String(d.body||''),icon:'/icon-192.png?v=2',data:{url:goodUrl(d.url)}};if(d.tag){o.tag=String(d.tag);o.renotify=true}
 e.waitUntil(self.registration.showNotification(String(d.title||'4talkie'),o))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=goodUrl((e.notification.data||{}).url);
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l[0];if(!c)return self.clients.openWindow(url);if(url!=='/')c.postMessage(url==='/?pay=1'?{type:'payadm'}:{type:'open',url});return c.focus()}))});
