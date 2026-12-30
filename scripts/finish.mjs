import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
if (!readFileSync('dist/index.html', 'utf8').includes('/HK-Explorer/assets/'))
  throw Error('Wrong Pages base')
copyFileSync('dist/index.html', 'dist/404.html')
const assets = [
  './',
  'index.html',
  'mark.svg',
  'data.json',
  'harbour.jpg',
  ...readdirSync('dist/assets').map((x) => 'assets/' + x),
]
writeFileSync(
  'dist/sw.js',
  readFileSync('scripts/sw.js', 'utf8')
    .replace('__FILES__', JSON.stringify(assets))
    .replace('__BUILD__', Date.now().toString()),
)
