<template>
  <v-app id="app">
    <v-main>
      <header
        v-if="pageTitle"
        class="page-header">
        <v-btn
          icon
          exact
          :to="{ name: 'OVERVIEW' }"
          :aria-label="t('LabelReturnOverview')">
          <v-icon aria-hidden="true">
            mdi-chevron-left
          </v-icon>
        </v-btn>
        <h1>{{ pageTitle }}</h1>
      </header>
      <router-view :key="$route.path" />
    </v-main>
    <v-dialog
      :value="locked"
      :max-width="600"
      persistent>
      <v-card>
        <v-card-title>
          <v-icon aria-hidden="true">
            mdi-lock-outline
          </v-icon>{{ t('LabelUnlock') }}
        </v-card-title>
        <v-card-text>
          <v-alert
            v-if="unlockError"
            outlined
            dense
            :icon="false"
            type="warning">
            {{ unlockError }}
          </v-alert>
          <v-text-field
            v-model="key"
            :label="t('LabelKey')"
            type="password"
            @keyup.enter="onUnlock" />
          <div class="d-flex flex-row-reverse">
            <v-btn
              class="primary"
              @click="onUnlock">
              {{ t('LabelUnlock') }}
            </v-btn>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
  </v-app>
</template>

<script>
import { actions } from './store/definitions'
import Controller from '../lib/Controller'
import { connectPopupLogin } from '../lib/browser/PopupLogin'
import browser from '../lib/browser-api'
export default {
  name: 'App',
  provide() {
    return { popupLogin: this.popupLogin }
  },
  data() {
    return {
      key: '',
      unlockError: null,
      popupLogin: { send: null, response: null },
    }
  },
  computed: {
    pageTitle() {
      if (this.$route.name === 'NEW_ACCOUNT') return this.t('LabelNewAccount')
      if (this.$route.name === 'IMPORTEXPORT') return this.t('LabelImportExport')
      return ''
    },
    locked() {
      return this.$store.state.locked
    },
  },
  async created() {
    if (window.KAGI) {
      browser.storage.local.set({ isOrion: true })
    }

    const [tab] = await Promise.all([
      browser.tabs.getCurrent(),
      this.$store.dispatch(actions.LOAD_LOCKED),
      this.$store.dispatch(actions.LOAD_ACCOUNTS),
    ])
    if (!tab) {
      document.documentElement.classList.add('toolbar-popup')
      this.popupLogin.send = connectPopupLogin(response => {
        this.popupLogin.response = response
        if (this.$route.name !== 'NEW_ACCOUNT') this.$router.replace({ name: 'NEW_ACCOUNT' })
      })
    }
    const controller = await Controller.getSingleton()
    const unregister = controller.onStatusChange(() =>
      this.$store.dispatch(actions.LOAD_ACCOUNTS)
    )
    window.addEventListener('beforeunload', unregister)
    window.addEventListener('unload', unregister)
    window.addEventListener('close', unregister)
  },
  methods: {
    async onUnlock() {
      try {
        await this.$store.dispatch(actions.UNLOCK, this.key)
      } catch (e) {
        this.unlockError = this.t('DescriptionUnlockError')
        this.key = ''
      }
    },
  },
}
</script>

<style>
[dir="rtl"] .v-application {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans Arabic", "Cairo", Roboto, Tahoma, sans-serif !important;
}

[dir="rtl"] .v-icon.mdi-arrow-left {
  transform: scaleX(-1);
}

/*
 * Extension popups are sized to their content, so the body needs a min-width
 * or the popup collapses. Apply it by default and only lift it on small touch
 * screens (mobile browsers open the popup as a full-width page): some desktop
 * browsers (e.g. Samsung Internet on Windows) don't match device-width queries
 * in popups, so the min-width must not depend on one matching.
 */
body {
  min-width: 420px;
}

@media screen and (pointer: coarse) and (max-device-width: 419px) {
  body {
    min-width: 0;
  }
}

/* The browser owns the rectangular host. Only the four corners outside
 * the curved panel pick up the surrounding light or dark browser tone. */
html.toolbar-popup {
  background: #e0e4eb;
}

@media (prefers-color-scheme: dark) {
  html.toolbar-popup {
    background: #202020;
  }
}

#app.v-application {
  --ink: #171e2e;
  --muted: #59677e;
  --line: #e1e6ef;
  --brand: #0664d9;
  --paper: #f2f4f9;
  --shell-radius: 28px;
  --card-radius: 19px;
  --card-shadow: 0 2px 5px #233d7106, 0 6px 16px #233d7105;
  background: radial-gradient(ellipse 100% 220px at 0 0, #e2ecff, transparent),
    linear-gradient(165deg, #fafbff, var(--paper) 76%);
  border-radius: var(--shell-radius);
  overflow: clip;
  color: var(--ink);
  font: 14px/1.55 -apple-system, BlinkMacSystemFont, "PingFang SC",
    "Microsoft YaHei", "Noto Sans SC", sans-serif;
}

/* Keep the circular fallback at a comparable visual size on older engines. */
@supports (corner-shape: superellipse(1.5)) {
  #app.v-application {
    --shell-radius: 38px;
    --card-radius: 25px;
    --corner: superellipse(1.5);
    corner-shape: var(--corner);
  }
}

.toolbar-popup #app .v-overlay {
  border-radius: var(--shell-radius);
  corner-shape: var(--corner);
  overflow: clip;
}

/* Size the toolbar popup to the profiles, even after returning from settings. */
#app .v-application--wrap {
  min-height: 0;
  contain: inline-size;
}

#app .v-main__wrap {
  min-width: 0;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 16px 14px 0;
}

.page-header h1 {
  font-size: 18px;
  font-weight: 650;
}

#app .v-btn {
  border-radius: 12px;
  box-shadow: none;
  font-weight: 550;
  letter-spacing: 0;
  text-transform: none;
}

#app .v-btn--icon {
  border-radius: 50%;
  color: var(--muted);
}

#app .v-btn.primary {
  border-radius: 999px;
}

#app .v-btn.primary:not(.v-btn--disabled) {
  background-image: linear-gradient(#167dfb, #0566df);
  box-shadow: 0 2px 5px #0065de26, inset 0 1px 0 #ffffff33;
}

#app .v-btn:focus-visible,
#app button:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

#app .v-dialog,
#app .v-dialog .v-card {
  border-radius: var(--card-radius);
  corner-shape: var(--corner);
}

#app .v-card {
  color: var(--ink);
}

#app .v-application--wrap .v-label,
#app .v-application--wrap .v-messages,
#app .v-application--wrap .caption {
  font-family: inherit !important;
  letter-spacing: 0 !important;
}

#app .v-application--wrap .caption,
#app .v-application--wrap .v-messages {
  color: var(--muted);
  font-size: 12px !important;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

#app .v-messages.error--text {
  color: #b42318 !important;
}

@media (min-width: 601px) {
  #app.v-application {
    max-width: 560px;
    margin: 24px auto;
    border: 1px solid var(--line);
    box-shadow: 0 12px 40px rgba(15, 23, 42, .06);
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}
</style>
