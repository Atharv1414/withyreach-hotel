// GitHub Pages serves files, not routes. Every known route gets its own index.html so a deep link
// or a reload answers 200, and the app's own not-found page doubles as 404.html.
import { copyFileSync, mkdirSync } from 'node:fs'
import { rooms } from '../src/data/rooms.js'

const routes = ['rooms', 'tides', 'book', ...rooms.map((r) => `rooms/${r.slug}`)]
for (const route of routes) {
  mkdirSync(`dist/${route}`, { recursive: true })
  copyFileSync('dist/index.html', `dist/${route}/index.html`)
}
copyFileSync('dist/index.html', 'dist/404.html')
console.log(`${routes.length} routes written`)
