const menu = document.querySelector('details')
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) menu.open = false
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') menu.open = false
})

// Measure at the CSS size so headings can grow again when the column widens.
const headings = document.querySelectorAll('section > h2')
function fitHeadings() {
  for (const heading of headings) {
    heading.style.whiteSpace = 'nowrap'
    heading.style.fontSize = ''
  }
  const range = document.createRange()
  for (let pass = 0; pass < 3; pass++) {
    const changes = []
    for (const heading of headings) {
      range.selectNodeContents(heading)
      const width = range.getBoundingClientRect().width
      const available = heading.getBoundingClientRect().width
      if (width <= available) continue
      const size = parseFloat(getComputedStyle(heading).fontSize)
      changes.push([heading, size * (available - 1) / width])
    }
    if (!changes.length) break
    for (const [heading, size] of changes) heading.style.fontSize = size + 'px'
  }
}
fitHeadings()
window.addEventListener('resize', fitHeadings)
document.fonts.addEventListener('loadingdone', fitHeadings)

// Embed standalone links in blockquotes.
for (const quote of document.querySelectorAll('.body > blockquote')) {
  const link = quote.querySelector(':scope > p:only-child > a:only-child')
  if (!link || quote.textContent.trim() !== link.textContent) continue
  if (/\.mp3$/i.test(link.pathname)) {
    const player = document.createElement('audio')
    player.controls = true
    player.preload = 'metadata'
    player.setAttribute('aria-label', link.textContent)
    player.addEventListener('error', () => player.replaceWith(link.parentElement), { once: true })
    player.src = link.href
    quote.replaceWith(player)
    continue
  }
  const video = link.href.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)
  if (video) {
    // YouTube needs an HTTP referrer, which file previews cannot provide.
    if (location.protocol === 'file:') {
      quote.replaceWith(link.parentElement)
      continue
    }
    const player = document.createElement('iframe')
    player.className = 'youtube'
    player.title = link.textContent
    player.src = 'https://www.youtube.com/embed/' + video[1]
    player.allow = 'encrypted-media; picture-in-picture'
    player.allowFullscreen = true
    quote.replaceWith(player)
    continue
  }
  if (!/^https:\/\/x\.com\/\w+\/status\/\d+$/.test(link.href)) continue
  quote.classList.add('twitter-tweet')
  quote.dataset.theme = 'light'
  quote.dataset.dnt = 'true'
  if (link.title === 'small') {
    quote.dataset.width = '350'
    quote.dataset.cards = 'hidden'
    quote.dataset.conversation = 'none'
    link.removeAttribute('title')
  }
}
if (document.querySelector('.twitter-tweet')) {
  const script = document.createElement('script')
  script.src = 'https://platform.twitter.com/widgets.js'
  document.head.append(script)
}
