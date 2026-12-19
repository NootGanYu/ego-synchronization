/* global IS_BROWSER */
import Vue from 'vue'
import Vuetify from 'vuetify/lib'
import zhHans from 'vuetify/lib/locale/zh-Hans'
import 'vuetify/dist/vuetify.min.css'

Vue.use(Vuetify)

const opts = {
  ...(IS_BROWSER && { lang: { locales: { zhHans }, current: 'zhHans' } }),
  theme: {
    // Always use the light theme: the popup is part of the browser chrome and
    // should look the same regardless of the OS color scheme.
    dark: false,
    themes: {
      light: {
        primary: '#2563eb',
        secondary: '#64748b',
        accent: '#4f46e5',
        error: '#dc2626',
        info: '#0284c7',
        success: '#16a34a',
        warning: '#d97706',
        background: '#f6f7fb',
        surface: '#ffffff',
      },
    },
  },
}

export default new Vuetify(opts)
