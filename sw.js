/* कमजोर नेटवर्कवरही पान उघडावे म्हणून. परिवाराची माहिती इथे साठवली जात नाही. */
const C='vanshaval-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
  const fixed=u.search.startsWith('?v=')||u.pathname.includes('/fonts/');
  const net=()=>fetch(q).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(q.mode==='navigate'?u.pathname:q,c))}return r});
  e.respondWith(fixed?caches.match(q).then(h=>h||net()):net().catch(()=>caches.match(q.mode==='navigate'?u.pathname:q).then(h=>h||Response.error())))});
