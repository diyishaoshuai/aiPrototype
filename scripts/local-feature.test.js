import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtempSync, writeFileSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { featureHandler } from './local-feature.js'

test('仅本机同源能暂存合法主推；冲突不覆盖，不保存个人数据', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'feature-test-'))
  const file = join(dir,'featured.json')
  writeFileSync(file, JSON.stringify({id:'live-pk-link'}))
  t.after(() => { unlinkSync(file); rmdirSync(dir) })
  const handler = featureHandler(file)
  async function save(id, origin='http://localhost:4173', remoteAddress='127.0.0.1') {
    const req = Readable.from([JSON.stringify({ id, previous:'live-pk-link', searches:['abc'] })])
    req.method = 'POST'
    req.socket = { remoteAddress }
    req.headers = { 'content-type':'application/json', host:'localhost:4173', origin }
    let code
    await handler(req, { writeHead: status => { code = status }, end() {} })
    return code
  }
  assert.equal(await save('admin-overview','https://example.org'),403)
  assert.equal(await save('admin-overview',undefined,'192.0.2.2'),403)
  assert.equal(await save('unknown'),400)
  assert.equal(await save('admin-overview'),200)
  assert.equal(await save('activity-statistics'),409)
  assert.deepEqual(JSON.parse(readFileSync(file)), {id:'admin-overview'})
})
