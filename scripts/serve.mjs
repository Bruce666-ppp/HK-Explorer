import { createServer } from 'node:http'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { spawn } from 'node:child_process'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const types = {
  html: 'text/html; charset=utf-8',
  json: 'application/json; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  png: 'image/png',
}
const files = new Map()
function register(prefix) {
  for (const entry of readdirSync(join(root, prefix), {
    withFileTypes: true,
  })) {
    const rel = prefix + entry.name
    if (entry.isDirectory()) register(rel + '/')
    if (entry.isFile() && Object.hasOwn(types, entry.name.split('.').at(-1)))
      files.set('/HK-Explorer/' + rel, join(root, rel))
  }
}
register('')
const host = '127.0.0.1'
const port = Number(process.env.HK_PORT || 4177)
const home = 'http://' + host + ':' + port + '/HK-Explorer/'
const server = createServer((req, res) => {
  if (
    req.headers.host !== host + ':' + port ||
    !['GET', 'HEAD'].includes(req.method)
  ) {
    res.writeHead(403)
    res.end()
    return
  }
  const path = req.url.split('?')[0]
  if (['/', '/HK-Explorer'].includes(path)) {
    res.writeHead(302, { Location: home })
    res.end()
    return
  }
  const file = files.get(path === '/HK-Explorer/' ? path + 'index.html' : path)
  if (!file) {
    res.writeHead(404)
    res.end('Not found')
    return
  }
  try {
    const headers = {
      'Content-Type': types[file.split('.').at(-1)],
      'Content-Length': statSync(file).size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self' https://data.weather.gov.hk http://127.0.0.1:11434; base-uri 'self'; object-src 'none'; frame-ancestors 'none'",
    }
    const body = req.method === 'HEAD' ? undefined : readFileSync(file)
    res.writeHead(200, headers)
    res.end(body)
  } catch {
    res.writeHead(503)
    res.end()
  }
})
server.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE'
      ? 'Port already in use. Check ' + home + ' or change HK_PORT.'
      : err.message,
  )
  process.exitCode = 1
})
server.listen(port, host, () => {
  console.log(
    'HK Explorer  ' + home + '\nLocal preview only. Press Ctrl+C to stop.',
  )
  if (process.platform === 'win32' && process.argv.includes('--open'))
    spawn('explorer.exe', [home], { windowsHide: true, stdio: 'ignore' })
      .on('error', () => console.log(home))
      .unref()
})
