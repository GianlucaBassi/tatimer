// Applies the gym branding in brand/ (or the neutral defaults) to the Android project:
// app name, launcher icons and splash (via @capacitor/assets), and the Fire TV banner (via sharp).
// The generated files are git-ignored. Usage: npm run brand   (also run by npm run android:sync)

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Light look on the Fire TV home screen: icon, banner and splash use the light-background logos.
const BG = '#ffffff'
const INK = '#16181c'

const brandDir = path.join(root, 'brand')
const brandFile = path.join(brandDir, 'brand.json')
const brand = fs.existsSync(brandFile) ? JSON.parse(fs.readFileSync(brandFile, 'utf8')) : {}
const gymName = brand.gymName?.trim()
// Same rule as appName() in vite.config.ts.
const appName = gymName ? `Tatimer - ${gymName}` : 'Tatimer'

const res = path.join(root, 'android/app/src/main/res')
if (!fs.existsSync(res)) {
  console.error('Android project not found: run "npx cap add android" first.')
  process.exit(1)
}

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeAndroidString = (s) => escapeXml(s).replace(/'/g, "\\'").replace(/"/g, '\\"')
const brandPath = (file) => (file ? path.join(brandDir, file) : null)

/** Text rendered as an image, used when the brand has no logo. */
function textImage(text, width, height, fontSize) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle"
      font-family="Helvetica, Arial, sans-serif" font-weight="500" font-size="${fontSize}" fill="${INK}">${escapeXml(text)}</text>
  </svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

// 1. App name shown under the icon.
const name = escapeAndroidString(appName)
fs.writeFileSync(
  path.join(res, 'values/brand.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${name}</string>
    <string name="title_activity_main">${name}</string>
</resources>
`
)
console.log(`✔ App name: ${appName}`)

// 2. Icons and splash: @capacitor/assets "easy mode" from a single square logo.
const workDir = path.join(root, 'node_modules/.cache/tatimer-brand-assets')
fs.rmSync(workDir, { recursive: true, force: true })
fs.mkdirSync(workDir, { recursive: true })
const markFile = brandPath(brand.mark?.lightBg ?? brand.mark?.darkBg)
const mark = markFile
  ? await sharp(markFile)
      .resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer()
  : await textImage(initials(gymName || appName), 1024, 1024, 460)
await sharp(mark).toFile(path.join(workDir, 'logo.png'))
execFileSync(
  'npx',
  [
    'capacitor-assets',
    'generate',
    '--android',
    '--assetPath',
    path.relative(root, workDir), // must be relative to the project root
    '--iconBackgroundColor',
    BG,
    '--iconBackgroundColorDark',
    BG,
    '--splashBackgroundColor',
    BG,
    '--splashBackgroundColorDark',
    BG
  ],
  { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] }
)
console.log('✔ Icons and splash screens')

// 3. Fire TV banner: 320×180, logo centered on the light background. In mipmap-xhdpi like the
// launcher icon: Fire OS 7 does not read launcher images from every resource folder.
const logoFile = brandPath(brand.logo?.lightBg ?? brand.logo?.darkBg)
const content = logoFile
  ? await sharp(logoFile).resize(296, 156, { fit: 'inside' }).png().toBuffer()
  : await textImage(appName, 300, 130, 34)
fs.rmSync(path.join(res, 'drawable-xhdpi/banner.png'), { force: true })
const bannerDir = path.join(res, 'mipmap-xhdpi')
fs.mkdirSync(bannerDir, { recursive: true })
await sharp({ create: { width: 320, height: 180, channels: 4, background: BG } })
  .composite([{ input: content, gravity: 'center' }])
  .png()
  .toFile(path.join(bannerDir, 'banner.png'))
console.log('✔ Fire TV banner')

console.log(`Brand "${appName}" applied to Android.`)
