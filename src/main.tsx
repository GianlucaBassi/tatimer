import '@fontsource/atkinson-hyperlegible-next/400.css'
import '@fontsource/atkinson-hyperlegible-next/700.css'
import { init as initSpatialNavigation } from '@noriginmedia/norigin-spatial-navigation'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { App } from './app'
import { brand } from './brand'
import { createI18n, DEFAULT_LANG, isLang } from './i18n'
import { installRemote } from './remote'
import { loadLanguage, saveLanguage } from './storage'

const saved = loadLanguage()
const lang = isLang(saved)
  ? saved
  : isLang(brand.defaultLanguage)
    ? brand.defaultLanguage
    : DEFAULT_LANG
const i18n = createI18n(lang)
document.documentElement.lang = lang
i18n.on('languageChanged', (next) => {
  document.documentElement.lang = next
  saveLanguage(next)
})

// Touch screens get on-screen controls instead of the remote key legends (see TOUCH in theme.ts).
if (navigator.maxTouchPoints > 0) document.documentElement.classList.add('touch')

const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href =
  brand.mark?.dark ??
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="${brand.primaryColor}" stroke-width="3"/></svg>`
  )}`
document.head.append(favicon)

initSpatialNavigation({
  shouldFocusDOMNode: true, // real DOM focus, so :focus styles and screen readers work
  useGetBoundingClientRect: true, // accounts for the stage scale and focus zoom
  domNodeFocusOptions: { preventScroll: true }
})
installRemote()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <App />
    </I18nextProvider>
  </StrictMode>
)
