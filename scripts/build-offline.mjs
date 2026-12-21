import { build } from 'esbuild'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const rootFile = (name) => resolve(root, name)
const mime = { '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' }
const assets = {}
for (const dir of ['films']) {
  const entries = await readdir(rootFile('public/' + dir))
  for (const file of entries.sort()) {
    const type = mime[extname(file)]
    if (!type) continue
    const key = dir + '/' + file
    assets[key] = [type, (await readFile(rootFile('public/' + key))).toString('base64')]
  }
}
const { outputFiles } = await build({
  absWorkingDir: root,
  entryPoints: ['src/main.jsx'],
  bundle: true,
  platform: 'browser',
  target: ['es2022'],
  format: 'iife',
  write: false,
  outfile: 'standalone.js',
  minify: true,
  legalComments: 'inline',
  loader: { '.woff2': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const js = outputFiles.find((v) => v.path.endsWith('.js')).text.replaceAll(/<\/script/gi, '<\\/script')
const css = outputFiles.find((v) => v.path.endsWith('.css')).text
const source = await readFile(rootFile('index.html'), 'utf8')
const slot = '<script type="module" src="/src/main.jsx"></script>'
if (!source.includes(slot)) throw Error('找不到前端入口。')
const html = source
  .replace('</head>', () => '<style>' + css + '</style>\n</head>')
  .replace(
    slot,
    () =>
      '<script>globalThis.__VIRA_MEDIA__=' + JSON.stringify(assets) + ';</script>\n<script>' + js + '</script>'
  )
const dest = 'ViraShop-离线演示.html'
await writeFile(rootFile(dest), html)
console.log(
  dest +
    ' · ' +
    Object.keys(assets).length +
    ' 个内嵌素材 · ' +
    (Buffer.byteLength(html) / 1048576).toFixed(1) +
    ' MiB'
)
