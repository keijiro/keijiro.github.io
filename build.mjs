import { existsSync, readdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ linkify: true })
const renderImage = md.renderer.rules.image
md.renderer.rules.image = (tokens, i, ...args) => {
  const token = tokens[i]
  const src = token.attrGet('src')
  const sizes = [400, 800].map(h => src.replace(/\.jpg$/, '-' + h + '.jpg'))
  if (!/^images\/[\w-]+\.jpg$/.test(src) ||
      !sizes.every(file => existsSync('docs/' + file)))
    return renderImage(tokens, i, ...args)
  if (!existsSync('docs/' + src)) throw Error('Missing ' + src)
  token.attrSet('src', sizes[0])
  token.attrSet('srcset', sizes[1] + ' 2x')
  token.attrSet('height', '400')
  return `<a class="photo" href="${src}">${renderImage(tokens, i, ...args)}</a>`
}

const iso = d => d.toISOString().slice(0, 10)
function shift(day, count) {
  const date = new Date(day)
  date.setUTCDate(date.getUTCDate() + count)
  return iso(date)
}
function range(day) {
  const end = shift(day, 6)
  return (day + ' – ' + end.slice(day.slice(0,4) === end.slice(0,4) ? 5 : 0)).replaceAll('-', '.')
}

const articles = new Map()
const weeks = new Set()
for (const file of readdirSync('posts').sort().reverse()) {
  if (!file.endsWith('.md')) continue
  const day = file.slice(0, -3)
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || iso(new Date(day)) !== day) throw Error(file)
  const source = readFileSync('posts/' + file, 'utf8')
  if (/^\$/m.test(source)) throw Error(file + ' に未処理の指示があります')
  const weekday = new Date(day).getUTCDay()
  const week = shift(day, -weekday)
  const label = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][weekday]
  const sections = []
  for (const token of md.parse(source, {})) {
    if (!sections.length || (token.level === 0 && token.type === 'heading_open' && token.tag === 'h1'))
      sections.push([])
    if (token.type.startsWith('heading_'))
      token.tag = 'h' + Math.min(6, Number(token.tag[1]) + 1)
    sections.at(-1).push(token)
  }
  const html = sections.map(tokens => {
    const split = tokens.findIndex(t => t.level === 0 && t.type === 'heading_close' && t.tag === 'h2') + 1
    const heading = md.renderer.render(tokens.slice(0, split), md.options, {})
    const body = md.renderer.render(tokens.slice(split), md.options, {})
    return `<section>${heading}<div class="body">${body}</div></section>`
  }).join('\n')
  weeks.add(week)
  articles.set(day, `<article id="d${day}">
    <a class="date" href="${week}.html#d${day}"><time datetime="${day}">${day.slice(5).replace('-', '.')} <span>${label}</span></time></a>
    ${html}
  </article>`)
}

const dates = [...weeks]
const [latest] = articles.keys()
if (!latest) throw Error('No posts')

function writePage(start, name = start) {
  const period = range(start)
  const body = []
  for (let i = 6; i >= 0; i--) {
    const article = articles.get(shift(start, i))
    if (article) body.push(article)
  }
  const html = `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${period} | Keijiro’s Notes</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=M+PLUS+2:wght@300&amp;family=Montserrat:wght@300&amp;family=Noto+Serif+JP&amp;display=swap">
<link rel="stylesheet" href="style.css">
<script defer src="site.js"></script>
<header>
  <h1><a href="index.html">Keijiro’s Notes</a></h1>
  <a href="2026-12-20.html#d2026-12-24">このサイトについて</a>
  <details>
    <summary><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="4" width="16" height="14" rx="2"/><path d="M6 2v5m8-5v5M2 9h16"/></svg>${period}</summary>
    <nav aria-label="週別アーカイブ">${dates.map(d => `<a href="${d}.html"${d === name ? ' aria-current="page"' : ''}>${range(d)}</a>`).join('')}</nav>
  </details>
</header>
<main>${body.join('\n')}</main>
</html>\n`
  writeFileSync('docs/' + name + '.html', html)
}

writePage(shift(latest, -6), 'index')
for (const week of dates) writePage(week)

for (const file of readdirSync('docs'))
  if (/^\d{4}-\d\d-\d\d\.html$/.test(file) && !weeks.has(file.slice(0,-5)))
    unlinkSync('docs/' + file)
