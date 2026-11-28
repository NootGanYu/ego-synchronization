<template>
  <v-app
    id="app"
    :style="appStyle">
    <v-main>
      <router-view />
    </v-main>
    <v-footer
      class="app-footer"
      app>
      <v-row no-gutters>
        <v-col class="d-flex align-center">
          <span class="app-footer__version">floccus v{{ VERSION }}</span>
          <v-tooltip top>
            <template #activator="{ on, attrs }">
              <v-btn
                x-small
                text
                class="app-footer__btn"
                v-bind="attrs"
                :aria-label="t('LabelOpeninnewtab')"
                target="_blank"
                @click="openInNewTab"
                v-on="on">
                <v-icon small aria-hidden="true">
                  mdi-open-in-new
                </v-icon>
              </v-btn>
            </template>
            <span>{{ t('LabelOpeninnewtab') }}</span>
          </v-tooltip>
        </v-col>
      </v-row>
    </v-footer>
    <v-dialog
      v-model="locked"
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
import { version as VERSION } from '../../package.json'
import { actions } from './store/definitions'
import Controller from '../lib/Controller'
import browser from '../lib/browser-api'
export default {
  name: 'App',
  data() {
    return {
      VERSION,
      key: '',
      unlockError: null,
    }
  },
  computed: {
    locked() {
      return this.$store.state.locked
    },
    appStyle() {
      return {
        background: this.$vuetify.theme.dark ? '#000' : '#f6f7fb',
      }
    },
  },
  async created() {
    if (window.KAGI) {
      browser.storage.local.set({ isOrion: true })
    }

    await Promise.all([
      this.$store.dispatch(actions.LOAD_LOCKED),
      this.$store.dispatch(actions.LOAD_ACCOUNTS),
    ])
    const controller = await Controller.getSingleton()
    const unregister = controller.onStatusChange(() =>
      this.$store.dispatch(actions.LOAD_ACCOUNTS)
    )
    window.addEventListener('beforeunload', unregister)
    window.addEventListener('beforeunload', unregister)
    window.addEventListener('unload', unregister)
    window.addEventListener('close', unregister)
  },
  methods: {
    async onUnlock() {
      try {
        await this.$store.dispatch(actions.UNLOCK, this.key)
      } catch (e) {
        this.unlockError = e.message
        this.key = ''
      }
    },
    openInNewTab() {
      browser.tabs.create({ url: window.location.href })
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

/* ---- Light, modern chrome ---------------------------------------------- */

.v-application {
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans",
    "Noto Sans SC", Roboto, "Helvetica Neue", Arial, sans-serif !important;
}

.v-btn {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 500;
}

.v-card {
  border-radius: 18px !important;
}

.app-footer {
  background: #ffffff !important;
  border-top: 1px solid #eef1f6;
  min-height: 34px !important;
  padding: 2px 10px !important;
}

.app-footer__version {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #a3adbe;
  padding-inline-end: 4px;
}

.app-footer__btn {
  color: #8b95a7 !important;
  min-width: 32px !important;
}

/*
 * When the popup is opened as a full tab (options page), keep it as a compact
 * centered column instead of stretching the UI across the whole window. The
 * real toolbar popup is narrower than 600px, so it is unaffected.
 */
@media (min-width: 601px) {
  #app.v-application {
    max-width: 560px;
    margin-inline: auto;
    border-inline: 1px solid #eaeef5;
    box-shadow: 0 12px 40px rgba(15, 23, 42, 0.06);
  }

  .v-footer--fixed {
    max-width: 560px;
    margin-inline: auto;
  }
}

::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 8px;
  border: 2px solid #f6f7fb;
}

::-webkit-scrollbar-track {
  background: transparent;
}
</style>
