import { createHash } from 'node:crypto'
import { cp, readFile, readdir } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'
import sharp from 'sharp'

const hash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 16)
const raster = /\.(png|jpe?g)$/i
const nameOf = file => basename(file, extname(file))

export async function webImage(bytes, width) {
  if (!width && bytes.length < 16 * 1024) return bytes
  const image = sharp(bytes)
  const { pages, format } = await image.metadata()
  if (pages > 1 || !['png', 'jpeg'].includes(format)) return bytes
  // libvips can report a single page for an animated PNG.
  if (format === 'png' && bytes.subarray(0, bytes.indexOf('IDAT')).includes('acTL')) return bytes
  image.autoOrient()
  if (width) image.resize({ width, withoutEnlargement: true })
  const encoded = await image.webp({ quality: width ? 82 : 85 }).toBuffer()
  return encoded.length < bytes.length ? encoded : bytes
}

// Both builds run from the repository root. Only emitted assets change; the
// original files remain available to Vite dev and the standalone HTML export.
export function prototypeImages({ visitor = false } = {}) {
  const yj = resolve('src/prototypes/yunjing-banner')
  const byInput = new Map()
  const thumbs = new Map()
  const covers = new Map()
  return {
    name: 'prototype-images',
    apply: 'build',
    async buildStart() {
      byInput.clear()
      thumbs.clear()
      covers.clear()
      const root = visitor ? yj : resolve('src')
      for (const file of await readdir(root, { recursive: true, withFileTypes: true })) {
        if (!file.isFile() || !raster.test(file.name)) continue
        const path = join(file.parentPath, file.name)
        const bytes = await readFile(path)
        const out = await webImage(bytes)
        if (out !== bytes) byInput.set(hash(bytes), out)
        if (file.parentPath !== join(yj, 'assets')) continue
        // The presenter sprite has three columns. Preserve its grid and aspect.
        const width = { 'host.png': 540, 'presenters.png': 810 }[file.name]
        if (!width) continue
        const small = await webImage(bytes, width)
        if (small.length >= out.length) continue
        const name = nameOf(file.name)
        const fileName = 'assets/' + name + '-thumb-' + hash(small) + '.webp'
        this.emitFile({ type: 'asset', fileName, source: small })
        thumbs.set(name, (visitor ? './' : '/') + fileName)
      }
      if (visitor) return
      // The dashboard uses public URLs, not ES imports. Publish registered
      // covers once, without also shipping the archive of original JPGs.
      const catalog = await readFile('src/data/mockPrototypes.js', 'utf8')
      for (const [,url] of catalog.matchAll(/coverImage\s*:\s*['"](\/covers\/[^'"\r\n]+)['"]/g)) {
        if (covers.has(url)) continue
        if (url.split('/').includes('..') || url.includes('\\')) throw Error('Invalid cover path: ' + url)
        const bytes = await readFile('public' + url)
        const out = raster.test(url) ? await webImage(bytes) : bytes
        const fileName = 'covers/' + nameOf(url) + '-' + hash(out) + (out === bytes ? extname(url) : '.webp')
        this.emitFile({ type: 'asset', fileName, source: out })
        covers.set(url, '/' + fileName)
      }
    },
    transform(code, id) {
      if (!id.endsWith('/src/data/mockPrototypes.js') || !covers.size) return
      for (const [url, target] of covers) code = code.replaceAll(url, target)
      return code
    },
    // Name the file before Rollup resolves URLs (HTML, JS imports and CSS).
    // Hash the delivered bytes so a change of encoder also invalidates caches.
    outputOptions(options) {
      const original = options.assetFileNames
      options.assetFileNames = info => {
        if (raster.test(info.names?.[0] ?? info.name)) {
          const out = byInput.get(hash(info.source))
          if (out) return 'assets/[name]-' + hash(out) + '.webp'
        }
        return typeof original === 'function' ? original(info) : original
      }
    },
    generateBundle(_, bundle) {
      let before = 0, after = 0
      for (const entry of Object.values(bundle)) {
        if (entry.type !== 'asset' || !entry.fileName.endsWith('.webp')) continue
        const out = byInput.get(hash(entry.source))
        if (!out) continue
        before += entry.source.length
        after += out.length
        entry.source = out
      }
      this.info('WebP: ' + before + ' → ' + after + ' bytes, ' + thumbs.size + ' thumbnails')
    },
    transformIndexHtml(_, context) {
      if (context.filename.replaceAll('\\','/') !== join(yj, 'index.html').replaceAll('\\','/')) return
      // Resolve relative URLs against demo.html, not against a CSS chunk in
      // assets/. Keep the full-size rules everywhere except cards and avatars.
      const targets = {
        host: '.yt-host .j-photo.star-photo,.face.xiaoman',
        presenters: '.yt-host .j-photo:not(.star-photo),.face:not(.xiaoman,.msg-cat,.msg-berry)'
      }
      const css = Array.from(thumbs, ([key,url]) => targets[key] + '{background-image:url("' + url + '")}')
      return [{ tag: 'style', children: css.join('') }]
    },
    async writeBundle({dir}) {
      if (!visitor) await cp('public', dir, {
        recursive: true,
        filter: path => resolve(path) !== resolve('public/covers')
      })
    }
  }
}
