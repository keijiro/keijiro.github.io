const menu = document.querySelector('details')
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) menu.open = false
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') menu.open = false
})

// A resize or an embedded post can move the column break.
for (const columns of document.querySelectorAll('.sections')) {
  const sections = [...columns.children]
  if (sections.length < 2) continue
  const observer = new ResizeObserver(() => {
    const style = getComputedStyle(columns)
    const gap = parseFloat(style.getPropertyValue('--section-gap'))
    const heights = sections.map(section => section.offsetHeight + gap)
    const total = heights.reduce((a, b) => a + b)
    // Split at the section boundary closest to half the total height.
    let split = 0, left = 0, best = Infinity
    if (style.columnCount === '2') {
      for (let i = 1; i < sections.length; i++) {
        left += heights[i - 1]
        const difference = Math.abs(total - 2 * left)
        if (difference < best) {
          best = difference
          split = i
        }
      }
    }
    sections.forEach((section, i) => {
      section.classList.toggle('column-start', split > 0 && i === split)
    })
  })
  observer.observe(columns)
  for (const section of sections) observer.observe(section)
}

// Keep the original link available until X renders the post.
for (const quote of document.querySelectorAll('section > blockquote')) {
  const link = quote.querySelector(':scope > p:only-child > a:only-child')
  if (!link || quote.textContent.trim() !== link.textContent) continue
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
  quote.dataset.theme = 'dark'
  quote.dataset.dnt = 'true'
}
if (document.querySelector('.twitter-tweet')) {
  const script = document.createElement('script')
  script.src = 'https://platform.twitter.com/widgets.js'
  document.head.append(script)
}
