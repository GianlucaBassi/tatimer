/// <reference types="vitest/config" />
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))

const VIRTUAL_ID = 'virtual:brand'
const RESOLVED_ID = '\0' + VIRTUAL_ID

interface BrandFile {
  gymName?: string
  logo?: { darkBg?: string; lightBg?: string } | null
  mark?: { darkBg?: string; lightBg?: string } | null
  sounds?: { roundStart?: string; roundEnd?: string } | null
}

/** "Tatimer - <gym>", or just "Tatimer" without branding. Keep in sync with apply-brand.mjs. */
const appName = (gymName?: string) => (gymName?.trim() ? `Tatimer - ${gymName.trim()}` : 'Tatimer')

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Exposes the gym branding in `brand/` (not committed) as the `virtual:brand` module.
 * Without `brand/brand.json` the app uses its neutral defaults.
 * Imports only the files listed in brand.json, so the APK ships exactly those.
 */
function brandPlugin(): Plugin {
  const dir = path.join(root, 'brand')
  const jsonPath = path.join(dir, 'brand.json')
  const read = (): BrandFile =>
    fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : {}

  return {
    name: 'tatimer-brand',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null
    },
    load(id) {
      if (id !== RESOLVED_ID) return null
      this.addWatchFile(jsonPath)
      const brand = read()
      const files: Record<string, string | undefined> = {
        logoDarkBg: brand.logo?.darkBg,
        logoLightBg: brand.logo?.lightBg,
        markDarkBg: brand.mark?.darkBg,
        markLightBg: brand.mark?.lightBg,
        soundRoundStart: brand.sounds?.roundStart,
        soundRoundEnd: brand.sounds?.roundEnd
      }
      const imports: string[] = []
      const entries: string[] = []
      for (const [key, file] of Object.entries(files)) {
        if (!file) {
          entries.push(`${key}: null`)
          continue
        }
        const abs = path.join(dir, file)
        if (!fs.existsSync(abs)) {
          this.error(`brand/brand.json lists "${file}", which does not exist`)
        }
        imports.push(`import ${key} from ${JSON.stringify(abs.split(path.sep).join('/'))}`)
        entries.push(key)
      }
      return [
        ...imports,
        `export const brandData = ${JSON.stringify(brand)}`,
        `export const brandAssets = { ${entries.join(', ')} }`
      ].join('\n')
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replaceAll('%APP_NAME%', escapeHtml(appName(read().gymName)))
      }
    }
  }
}

export default defineConfig({
  plugins: [react(), brandPlugin()],
  test: { environment: 'node', include: ['src/**/*.test.ts'] }
})
