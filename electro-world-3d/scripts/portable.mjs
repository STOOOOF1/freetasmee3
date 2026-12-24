import { build } from 'vite'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
// This embedded edition opens under file://. It needs no CDN, local server or service worker.
const dir = 'portable'
const map = {}
for (const f of readdirSync('public')) {
  const mime = {
    mp3: 'audio/mpeg',
    webp: 'image/webp',
    glb: 'model/gltf-binary',
    png: 'image/png',
    svg: 'image/svg+xml',
  }[f.split('.').pop()]
  if (mime) map[f] = 'data:' + mime + ';base64,' + readFileSync('public/' + f).toString('base64')
}
const out = await build({
  configFile: false,
  base: './',
  publicDir: 'public',
  build: {
    write: false,
    target: 'es2022',
    assetsInlineLimit: 1000000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'embedded-assets',
      transform(code, id) {
        if (id.endsWith('/src/actors.ts'))
          return code.replace(
            /import.meta.env.BASE_URL\s*\+\s*['"]actors.glb['"]/,
            'window.embedded["actors.glb"]'
          )
        if (id.endsWith('/src/audio.ts'))
          return code.replace(
            /fetch\(\s*['"]\.\/['"]\s*\+\s*key\s*\+\s*['"].mp3['"]\s*\)/,
            'fetch(window.embedded[key+".mp3"])'
          )
        if (id.endsWith('/src/main.ts')) return code.replace('import.meta.env.PROD', 'false')
      },
    },
  ],
})
let html = readFileSync('index.html', 'utf8').replace(/<link rel="manifest"[^>]+>/, '')
const css = out.output.find((x) => x.fileName.endsWith('.css')).source
let js = out.output.find((x) => x.type === 'chunk').code
if (
  js.includes('fetch("./"+') ||
  !js.includes('window.embedded["actors.glb"]') ||
  !js.includes('window.embedded[')
)
  throw Error('Check embedded resources')
for (const f of Object.keys(map)) if (f.match(/webp|svg|png/)) js = js.replaceAll('./' + f, map[f])
html = html.replace('</head>', () => '<style>' + css + '</style></head>')
for (const f of Object.keys(map)) if (f.match(/webp|svg|png/)) html = html.replaceAll('./' + f, map[f])
const files = Object.fromEntries(Object.entries(map).filter(([k]) => /glb|mp3/.test(k)))
html = html.replace(
  /<script type="module" src="\/src\/main.ts"><\/script>/,
  () =>
    '<script type="module">window.embedded=' +
    JSON.stringify(files) +
    ';' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script>'
)
const notices = readFileSync('CREDITS.md','utf8')+'\n'+readdirSync('licenses').map(f=>readFileSync('licenses/'+f,'utf8')).join('\n')
html=html.replace('</body>',()=>'<template id="notices">'+notices.replaceAll('<','&lt;')+'</template></body>')
mkdirSync(dir, { recursive: true })
writeFileSync(dir + '/ElectroWorld.html', html)
