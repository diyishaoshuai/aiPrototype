import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import sharp from 'sharp'
import { webImage } from './prototype-images.mjs'

const root = 'src/prototypes/yunjing-banner/assets'

test('preserve small assets and already-encoded WebP bytes', async () => {
  for (const name of ['invite', 'poster-art']) {
    const bytes = await readFile(join(root, 'lanhu', name + '.webp'))
    assert.equal(await webImage(bytes), bytes)
  }
})

test('encode a full portrait and a same-aspect thumbnail without editing the source', async () => {
  const path = join(root, 'host.png')
  const source = await readFile(path)
  const full = await webImage(source)
  const small = await webImage(source, 540)
  assert(small.length < full.length && full.length < source.length)
  const [a, b, c] = await Promise.all([source, full, small].map(buffer => sharp(buffer).metadata()))
  assert.deepEqual([b.format, b.width, b.height], ['webp', a.width, a.height])
  assert.deepEqual([c.format, c.width, c.height], ['webp', 540, Math.round(540*a.height/a.width)])
  assert.deepEqual(await readFile(path), source)
})

const view = process.env.YJ_VIEW_DIR
test('every visitor asset is served under the permanent path and can be decoded', {skip: !view}, async () => {
  const config = await readFile('scripts/yunjing/https.conf', 'utf8')
  const paths = Array.from(config.matchAll(/location ~ "([^"]+)"/g), match => new RegExp(match[1]))
  const prefix = '/p/' + '0'.repeat(32) + '/'
  const allowed = path => paths.some(pattern => pattern.test(path))
  for (const path of ['/', '/dashboard', '/p/', prefix+'assets/unknown.js', prefix+'index.html.bak']) {
    assert(!allowed(path), path)
  }
  const files = new Set((await readdir(view, {recursive:true})).map(file => file.replaceAll('\\','/')))
  let thumbs = 0
  for (const file of files) {
    if (file === 'assets') continue
    assert(allowed(prefix + file), file)
    const data = await readFile(join(view, file))
    if (/\.(webp|png|jpe?g)$/i.test(file)) {
      const meta = await sharp(data).metadata()
      assert.equal(meta.format, file.split('.').pop().replace(/^jpg$/, 'jpeg'), file)
      if (file.includes('-thumb-')) thumbs++
      continue
    }
    if (!/\.(css|html)$/.test(file)) continue
    for (const [,ref] of data.toString().matchAll(/(?:src=|href=|url\()\s*["']?([^"'\s)]+)/g)) {
      if (ref.startsWith('#') || ref.startsWith('data:')) continue
      const url = new URL(ref, 'https://visitor.invalid' + prefix + file)
      assert.equal(url.origin, 'https://visitor.invalid', ref)
      assert(url.pathname.startsWith(prefix) && files.has(url.pathname.slice(prefix.length)), file + ': ' + ref)
    }
  }
  assert.equal(thumbs, 2)
  const demo = await readFile(join(view, 'demo.html'), 'utf8')
  assert.match(demo, /loading="lazy"[^>]*host-[a-f0-9]{16}\.webp/)
  for (const key of ['host', 'presenters']) {
    assert(demo.includes(key+'-thumb-'))
    const image = [...files].find(f => f.startsWith('assets/'+key+'-') && !f.includes('thumb'))
    const a = await sharp(join(root,key + '.png')).metadata()
    const b = await sharp(join(view,image)).metadata()
    assert.deepEqual([b.width,b.height], [a.width,a.height])
  }
})
