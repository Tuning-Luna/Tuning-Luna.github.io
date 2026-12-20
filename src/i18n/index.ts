import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en'
import zh from './locales/zh'

const STORAGE_KEY = 'tuning-luna-lang'

/** A saved choice always wins. On a first visit, follow the browser language
 *  (any `zh*` tag → Chinese, everything else → English); the user can still
 *  switch manually. Keep the same rule in the inline <script> in index.html,
 *  which sets <html lang> before first paint. */
function detectLanguage(): 'zh' | 'en' {
  if (typeof window === 'undefined') return 'en'
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'zh' || stored === 'en') return stored
  } catch {
    // localStorage unavailable (blocked, private mode…) — fall through to the
    // browser language.
  }
  const browser = window.navigator.language?.toLowerCase() ?? ''
  return browser.startsWith('zh') ? 'zh' : 'en'
}

const initial = detectLanguage()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    zh: { translation: zh },
  },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

// Keep <html lang> and the user's choice in sync.
document.documentElement.lang = initial
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng
  if (lng === 'zh' || lng === 'en') {
    try {
      window.localStorage.setItem(STORAGE_KEY, lng)
    } catch {
      // Storage unavailable — the choice just won't persist.
    }
  }
})

export default i18n
