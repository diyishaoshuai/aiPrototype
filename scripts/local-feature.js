import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { mockPrototypes } from '../src/data/mockPrototypes.js'

const valid = id => mockPrototypes.some(item => item._id === id)
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

// 只在本机 Vite 进程挂载。不能执行发布、上传文件或写入其他偏好。
export function featureHandler(file) {
  return async (req, res) => {
    function reply(code, id) {
      res.writeHead(code, { 'Content-Type':'application/json', 'Cache-Control':'no-store' })
      res.end(JSON.stringify({ id }))
    }
    const host = req.headers.host
    if (!loopback.has(req.socket.remoteAddress) ||
        !/^(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(host) ||
        req.headers.origin !== (req.socket.encrypted ? 'https://' : 'http://') + host ||
        req.headers['content-type'] !== 'application/json' || req.method !== 'POST') return reply(403)
    let payload = ''
    try {
      for await (const part of req) {
        payload += part
        if (payload.length > 256) return reply(413)
      }
      const { id, previous } = JSON.parse(payload)
      if (!valid(id)) return reply(400)
      const current = JSON.parse(readFileSync(file, 'utf8')).id
      if (current === id) return reply(200, current)
      if (current !== previous) return reply(409, current)
      const tmp = file + '.' + randomUUID() + '.tmp'
      writeFileSync(tmp, '{ "id": ' + JSON.stringify(id) + ' }\n', {flag:'wx'})
      renameSync(tmp, file)
      reply(200, id)
    } catch (error) {
      reply(error instanceof SyntaxError ? 400 : 500)
    }
  }
}

export function localFeature() {
  const file = resolve('src/data/featured.json')
  function install(server) {
    server.middlewares.use('/__local/featured', featureHandler(file))
  }
  return {
    name: 'local-feature',
    buildStart() {
      if (!valid(JSON.parse(readFileSync(file, 'utf8')).id)) this.error('请检查首页主推原型 ID')
    },
    configureServer: install,
    configurePreviewServer: install
  }
}
