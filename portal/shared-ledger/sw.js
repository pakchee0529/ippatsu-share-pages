// Version the input shell independently of the shared read-only views.
const CACHE='ippatsu-shared-ledger-20261216-input-look-r1';
const ASSETS=["./construction-fields.mjs?v=20261216-input-look-r1", "./construction-fields.css?v=20261216-input-look-r1", "./daily-entrance.mjs?v=20261216-photo-basis-r1", "./correction-draft.mjs?v=20261216-photo-basis-r1", "./quantity-kinds.mjs?v=20261216-photo-basis-r1", "./correction-editor.mjs?v=20261216-photo-basis-r1", "./ledger-operations.mjs?v=20261216-photo-basis-r1", "./design-number.mjs?v=20261216-photo-basis-r1", "./input.html", "./ledger-input-screen.css?v=20261216-photo-basis-r1", "./daily-hallmark-r2.css?v=20261216-photo-basis-r1", "./daily-field-layout-r1.css?v=20261216-photo-basis-r1", "./demo-v2.css?v=20261216-photo-basis-r1", "./demo.css?v=20261216-photo-basis-r1", "./allocation.mjs?v=20261216-photo-basis-r1", "./clearance-math.mjs?v=20261216-photo-basis-r1", "./config.mjs?v=20261216-photo-basis-r1", "./daily-render.mjs?v=20261216-photo-basis-r1", "./input-bootstrap.mjs?v=20261216-input-look-r1", "./input-model.mjs?v=20261216-photo-basis-r1", "./input.mjs?v=20261216-input-look-r1", "./guard-actual.mjs?v=20261216-input-look-r1", "./ledger-model.mjs?v=20261216-photo-basis-r1", "./ledger-view-model.mjs?v=20261216-photo-basis-r1", "./ledger-view-render.mjs?v=20261216-photo-basis-r1", "./legacy-projection.mjs?v=20261216-photo-basis-r1", "./native-adapter.mjs?v=20261216-photo-basis-r1", "./offline-context.mjs?v=20261216-photo-basis-r1", "./photo-grid.mjs?v=20261216-photo-basis-r1", "./print-order.mjs?v=20261216-photo-basis-r1", "./quantity-format.mjs?v=20261216-photo-basis-r1", "./read-model.mjs?v=20261216-photo-basis-r1", "./runtime-context.mjs?v=20261216-photo-basis-r1", "./special-summary.mjs?v=20261216-photo-basis-r1", "./views.mjs?v=20261216-look-r1", "./published-basis.mjs?v=20261216-photo-basis-r1"];
// Cache only these presentation resources; a failed optional fetch must
// not prevent the document editor from installing or resuming offline.
const LOOKS=["../assets/appearance/first-paint.js?v=261216a","../assets/appearance/portal.css?v=261216a","../assets/appearance/portal.mjs?v=261216a"];
const lookUrls=new Set(LOOKS.map(x=>new URL(x,self.location.href).href));
const urls=new Set(ASSETS.map(x=>new URL(x,self.location.href).href));const paths=new Set([...urls].map(x=>new URL(x).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(async c=>{
 const request=x=>new Request(new URL(x,self.location.href),{cache:'reload',credentials:'same-origin'});
 await c.addAll(ASSETS.map(request));
 await c.addAll(LOOKS.map(request)).catch(()=>{});
 await self.skipWaiting();
})));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(lookUrls.has(u.href)){
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request)) || fetch(e.request)));
 return;
}
if(!u.pathname.startsWith(new URL('./',self.location.href).pathname))return;
const req=e.request.mode==='navigate'?new Request(new URL('./input.html',self.location.href)):e.request;if(!urls.has(req.url)){if(!paths.has(u.pathname)||!u.searchParams.has('v'))return;e.respondWith((async()=>{for(const key of await caches.keys()){if(!key.startsWith('ippatsu-shared-ledger-'))continue;const prior=await(await caches.open(key)).match(req);if(prior)return prior;}return new Response('画面の版が更新されています。通信できる状態で再読み込みしてください',{status:503})})());return;}
// A cache generation owns exact versioned static assets. Never caches API/case data.
e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;if(e.request.mode==='navigate')return fetch(req);return new Response('画面資産のキャッシュがありません。通信できる状態で再読み込みしてください',{status:503});}));});
