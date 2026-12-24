import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const hash = createHash('sha256')
function all(dir) {
  return readdirSync('dist/' + dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? all(dir + d.name + '/') : [dir + d.name]
  )
}
writeFileSync('dist/notices.txt', readFileSync('CREDITS.md','utf8')+'\n'+readdirSync('licenses').map(f=>readFileSync('licenses/'+f,'utf8')).join('\n'))
const files = all('').filter((f) => f !== 'sw.js')
for (const f of files) hash.update(readFileSync('dist/' + f))
writeFileSync(
  'dist/sw.js',
  `const name='electro-'+self.registration.scope+'-${hash.digest('hex').slice(0, 14)}',files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('electro-'+self.registration.scope+'-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;const u=e.request.url.split('?')[0];const req=u===self.registration.scope?u+'index.html':u;e.respondWith(caches.open(name).then(c=>c.match(req)).then(r=>r||fetch(e.request)))})`
)
