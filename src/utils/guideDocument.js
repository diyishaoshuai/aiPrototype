// Local guides use headings, paragraphs and simple tables. All text is literal.
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cells = line => line.slice(1,-1).split('|').map(v => v.trim())

export function guideDocument(source, chapters, markdown) {
  const lines = source.trim().split(/\r?\n/).map(v => v.trim()).filter(Boolean)
  const title = lines.shift()?.match(/^# (.+)$/)?.[1]
  const intro = lines.shift()
  if (!title || !intro || !lines[0]?.startsWith('## ')) throw Error('Missing guide introduction')
  const headings = [], shortcuts = [], examples = {}, groups = new Map(), seen = new Set()
  let html = '', current
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const heading = line.match(/^(##|###) (.+)$/)
    if (heading) {
      const level = heading[1].length, label = heading[2]
      if (level === 2) {
        current = chapters[label]
        if (!current || !/^[a-z-]+$/.test(current.id)) throw Error('Unknown chapter: ' + label)
        const { id, group, icon, detail, example } = current
        if (!groups.has(group)) groups.set(group, [])
        groups.get(group).push(id)
        if (detail) shortcuts.push({ id, type:group, icon, label, detail })
        if (example) examples[id] = example
      }
      const id = level === 2 ? current.id : current.id + '-' + label.replace(/[^\p{L}\p{N}]+/gu, '-')
      if (seen.has(id)) throw Error('Duplicate heading: ' + label)
      seen.add(id)
      headings.push({ id, level, label })
      html += '<h' + level + ' id="' + id + '" tabindex="-1">' + escape(label) + '</h' + level + '>'
    } else if (line.startsWith('|')) {
      const columns = cells(line).length
      const row = (value, tag) => {
        const data = cells(value)
        if (data.length !== columns) throw Error('Invalid guide table')
        return '<tr>' + data.map(text => '<' + tag + '>' + escape(text) + '</' + tag + '>').join('') + '</tr>'
      }
      if (!lines[i+1]?.startsWith('| ---')) throw Error('Missing table header')
      html += '<div class="prd-table-wrap"><table><thead>' + row(line,'th') + '</thead><tbody>'
      i++
      while (lines[i+1]?.startsWith('|')) html += row(lines[++i], 'td')
      html += '</tbody></table></div>'
    } else html += '<p>' + escape(line) + '</p>'
  }
  return { title, intro, headings, html, shortcuts, examples, downloads:{ markdown },
    navigation:Array.from(groups, ([label, chapters]) => ({ label, chapters })) }
}
