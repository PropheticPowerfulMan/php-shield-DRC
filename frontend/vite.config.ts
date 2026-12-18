import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const release = randomUUID()

function applicationRelease(): Plugin {
  return {
    name: 'php-shield-application-release',
    apply: 'build',
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { name: 'php-shield-release', content: release }, injectTo: 'head' }]
    },
    generateBundle(_options, bundle) {
      const assets = [
        'manifest.webmanifest',
        'assets/drc-government-emblem.png',
        'assets/app-icon.svg',
        ...Object.keys(bundle).filter(path => path.startsWith('assets/')),
      ]
      const template = readFileSync(new URL('./service-worker.js', import.meta.url), 'utf8')
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__PHP_SHIELD_RELEASE__', release)
          .replace('__PHP_SHIELD_PRECACHE__', JSON.stringify(assets)),
      })
    },
  }
}

export default defineConfig({
  base: '/php-shield-DRC/',
  plugins: [react(), applicationRelease()],
  server: { host: '0.0.0.0' },
})
