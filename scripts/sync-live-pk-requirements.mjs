import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

const source = process.env.LIVE_PK_PRD_PATH ?? process.argv[2]
if (!source) throw new Error('Usage: node scripts/sync-live-pk-requirements.mjs <path to requirements Markdown>')
const documentPath = resolve(source)
const sourceText = readFileSync(documentPath, 'utf8').replace(/\r\n/g, '\n')
const hash = value => createHash('sha256').update(value).digest('hex')
const sha256 = hash(sourceText)
const out = new URL('../src/prototypes/live-pk-link/requirements.generated.json', import.meta.url)
const downloads = new URL('./downloads/', out)
const markdownOut = new URL('requirements.md', downloads)
const wordOut = new URL('requirements.docx', downloads)
const previous = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null
const wordExport = 'pa-png-unversioned-source-v2'
const wordIsCurrent = previous?.sha256 === sha256 && previous.wordExport === wordExport && Boolean(previous.wordSha256) &&
  existsSync(wordOut) && hash(readFileSync(wordOut)) === previous.wordSha256
if (process.argv.includes('--check')) {
  if (previous?.sha256 !== sha256 || !wordIsCurrent ||
    !existsSync(markdownOut) || hash(readFileSync(markdownOut, 'utf8').replace(/\r\n/g, '\n')) !== sha256) {
    throw new Error('The requirements snapshot or a downloadable file is stale. Regenerate them from the Markdown source.')
  }
  console.log('Requirements snapshot and both downloads match the Markdown source.')
  process.exit(0)
}
const toolDir = process.env.PA_MD_TOOL_DIR ?? join(dirname(documentPath), '..', 'tools', 'md-to-word')
const requireFromTool = createRequire(resolve(toolDir, 'package.json'))
const { marked } = requireFromTool('marked')
const puppeteer = requireFromTool('puppeteer')
const targets = [
  [/^修订版本管理$/, 'revisions'], [/^一、/, 'goals'], [/^1\.1\b/, 'terms'], [/^1\.2\b/, 'version-scope'],
  [/^二、/, 'roles'], [/^三、/, 'anchor-link'], [/^五、/, 'pk'], [/^八、/, 'feedback'], [/^九、/, 'acceptance']
]
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const slug = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '')
const headings = []
const diagramSources = []
const renderer = new marked.Renderer()
const title = sourceText.match(/^#\s+(.+)$/m)?.[1]?.trim()
if (!title) throw new Error('Missing document title')
if (/\s+v\d+\.\d+$/i.test(title)) throw new Error('The working source must not declare a separate document version')
const revision = sourceText.match(/^\| (v\d+\.\d) \| (\d{4}-\d{2}-\d{2}) \| ([^|]+) \| ([^|]+) \|$/m)
if (!revision || revision[1] !== 'v1.0') throw new Error('Missing original v1.0 revision record')
const baselineRevision = { version: revision[1], deployedOn: revision[2], author: revision[3].trim(), changes: [revision[4].trim()] }

renderer.html = escape
renderer.image = (_href, _title, alt) => escape(alt)
renderer.link = (href, title, body) => {
  // This publication renders the canonical document, never raw HTML or active URL schemes.
  if (href === '#八提示文案') href = '#feedback'
  if (!/^(#|https?:\/\/)/i.test(href)) return body
  return '<a href="' + escape(href) + '"' + (title ? ' title="' + escape(title) + '"' : '') + '>' + body + '</a>'
}
renderer.heading = (html, level, raw) => {
  if (level === 1 && raw.trim() === title) return ''
  const special = targets.find(([pattern]) => pattern.test(raw))?.[1]
  const fr = !raw.startsWith('8.') && raw.match(/FR-\d+(?=）|\))/i)?.[0]?.toLowerCase()
  const id = special || fr || slug(raw)
  if (!id || headings.some(h => h.id === id)) throw new Error('Missing or duplicate anchor: ' + raw)
  headings.push({ id, label: raw, level })
  return '<h' + level + ' id="' + id + '" tabindex="-1">' + html + '</h' + level + '>\n'
}
renderer.code = (code, lang) => {
  if (lang !== 'mermaid') return '<pre><code>' + escape(code) + '</code></pre>\n'
  const id = diagramSources.push(code) - 1
  return '<!--prd-diagram-' + id + '-->\n'
}
const renderTable = renderer.table.bind(renderer)
renderer.table = (...args) => '<div class="prd-table-wrap">' + renderTable(...args) + '</div>\n'
let html = marked.parse(sourceText, { renderer, gfm: true, mangle: false, headerIds: false })
for (const target of [...Array.from({length: 10}, (_,i) => 'fr-' + String(i+1).padStart(2,'0')), 'version-scope', 'feedback', 'acceptance']) {
  if (!headings.some(h => h.id === target)) throw new Error('Missing chapter linked by the prototype: ' + target)
}

if (diagramSources.length) {
  const bin = process.env.PUPPETEER_EXECUTABLE_PATH || [
    join(process.env.ProgramFiles ?? 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'
  ].find(existsSync)
  const browser = await puppeteer.launch({ headless: true, ...(bin ? { executablePath: bin } : {}) })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ path: join(dirname(requireFromTool.resolve('mermaid/package.json')), 'dist', 'mermaid.min.js') })
    const diagrams = await page.evaluate(async sources => {
      window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral', deterministicIds: true,
        deterministicIDSeed: 'live-pk-requirements',
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif', flowchart: { htmlLabels: false } })
      const result = []
      for (const [index, code] of sources.entries()) {
        const { svg } = await window.mermaid.render('prd-mermaid-' + index, code)
        result.push(svg)
      }
      return result
    }, diagramSources)
    for (const [index, svg] of diagrams.entries()) {
      const caption = '流程图 ' + (index + 1)
      const width = Number(svg.match(/viewBox="[^"]+?\s([\d.]+)\s[\d.]+"/)?.[1]) || 560
      const figure = '<figure class="prd-figure"><div class="prd-diagram" tabindex="0" role="group" aria-label="' + caption +
        '" style="--diagram-width:' + Math.min(1400, Math.ceil(width)) + 'px">' + svg + '</div><figcaption>' + caption + '</figcaption></figure>'
      html = html.replace('<!--prd-diagram-' + index + '-->', () => figure)
    }
  } finally {
    await browser.close()
  }
}

function generateWord() {
  if (process.platform !== 'win32') throw new Error('Generate the Word download on Windows with the PA Markdown to Word tool.')
  const scratch = mkdtempSync(join(tmpdir(), 'live-pk-word-'))
  const output = join(scratch, basename(documentPath).replace(/\.md$/i, '.docx'))
  try {
    execFileSync('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', resolve(toolDir, 'md-to-word.ps1'),
      documentPath, '-DiagramFormat', 'png', '-OutputDir', scratch, '-SkipWordLayoutPolish'
    ], { stdio: 'inherit' })
    return readFileSync(output)
  } finally {
    if (existsSync(output)) unlinkSync(output)
    rmdirSync(scratch)
  }
}

const word = wordIsCurrent ? readFileSync(wordOut) : generateWord()
if (hash(readFileSync(documentPath, 'utf8').replace(/\r\n/g, '\n')) !== sha256) {
  throw new Error('The Markdown source changed during sync. Run the command again.')
}
const snapshot = { generatedFrom: title, sha256, wordExport, wordSha256: hash(word), title, baselineRevision, headings, html }
mkdirSync(downloads, { recursive: true })
writeFileSync(markdownOut, sourceText, 'utf8')
if (!wordIsCurrent) writeFileSync(wordOut, word)
writeFileSync(out, JSON.stringify(snapshot, null, 2) + '\n', 'utf8')
console.log(title + ': ' + headings.length + ' headings, ' + diagramSources.length + ' diagrams')
