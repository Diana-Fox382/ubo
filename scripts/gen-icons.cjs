// Usage: node scripts/gen-icons.cjs . (needs Playwright with Chromium; not a project dependency)
// Renders PWA PNG icons from public/favicon.svg using the pre-installed Playwright Chromium.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const root = process.argv[2]
const svg = fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8')
// Full-bleed variant (no rounded corners, content shrunk into the maskable safe zone).
const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect[^>]*\/>/, '')
// The background colour is taken from the icon's own rounded square.
const bg = svg.match(/<rect[^>]*fill="([^"]+)"/)[1]
const fullBleed = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" fill="${bg}"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${inner}</g></svg>`
const jobs = [
  ['pwa-192.png', 192, svg],
  ['pwa-512.png', 512, svg],
  ['pwa-maskable-512.png', 512, fullBleed(0.78)],
  ['apple-touch-icon.png', 180, fullBleed(0.9)],
]
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  for (const [name, size, markup] of jobs) {
    await page.setViewportSize({ width: size, height: size })
    const sized = markup.replace('<svg ', `<svg width="${size}" height="${size}" `)
    await page.setContent(`<html><body style="margin:0;background:transparent">${sized}</body></html>`)
    await page.locator('svg').screenshot({ path: path.join(root, 'public', name), omitBackground: true })
  }
  await browser.close()
})()
