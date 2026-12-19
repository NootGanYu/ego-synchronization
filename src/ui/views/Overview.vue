<template>
  <div class="overview">
    <header class="overview-header">
      <span class="overview-logo">
        <v-icon
          color="white"
          size="23"
          aria-hidden="true">
          mdi-cloud-check
        </v-icon>
      </span>
      <h1>{{ t('LabelSlugline') }}</h1>
      <v-btn
        v-if="accounts.length"
        class="overview-add"
        height="33"
        :to="{ name: routes.NEW_ACCOUNT }">
        <v-icon
          size="17"
          left
          aria-hidden="true">
          mdi-plus
        </v-icon>
        {{ t('LabelNewAccount') }}
      </v-btn>
    </header>

    <div
      v-if="loading && !accounts.length"
      class="overview-empty">
      <v-progress-circular
        color="primary"
        indeterminate />
    </div>
    <div
      v-else-if="accounts.length"
      class="overview-accounts">
      <AccountCard
        v-for="account in accounts"
        :key="account.id"
        :account="account" />
    </div>
    <section
      v-else
      class="overview-empty">
      <v-icon
        color="primary"
        size="38"
        aria-hidden="true">
        mdi-bookmark-multiple-outline
      </v-icon>
      <h2>{{ t('LabelNoAccount') }}</h2>
      <p>{{ t('DescriptionNoAccount') }}</p>
      <v-btn
        color="primary"
        height="38"
        :to="{ name: routes.NEW_ACCOUNT }">
        <v-icon
          left
          small
          aria-hidden="true">
          mdi-plus
        </v-icon>
        {{ t('LabelNewAccount') }}
      </v-btn>
    </section>

    <footer class="overview-tools">
      <v-btn
        small
        text
        class="overview-github"
        href="https://github.com/NootGanYu/ego-synchronization"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="t('LabelStarOnGitHub')"
        :title="'Floccus v' + version + ' · ' + t('LabelStarOnGitHub')">
        <v-icon
          size="17"
          aria-hidden="true">
          mdi-github
        </v-icon>
        GitHub Star
        <v-icon
          class="github-star"
          size="14"
          aria-hidden="true">
          mdi-star
        </v-icon>
      </v-btn>
      <v-spacer />
      <v-btn
        small
        text
        :to="{ name: routes.IMPORTEXPORT }"
        target="_blank">
        <v-icon
          left
          size="17"
          aria-hidden="true">
          mdi-swap-vertical
        </v-icon>
        {{ t('LabelImportExport') }}
      </v-btn>
      <template v-if="accounts.length">
        <span class="tools-divider" />
        <v-btn
          small
          text
          @click="clickSyncAll">
          <v-icon
            left
            size="17"
            aria-hidden="true">
            mdi-sync-circle
          </v-icon>
          {{ t('LabelSyncall') }}
        </v-btn>
      </template>
    </footer>
  </div>
</template>

<script>
import packageInfo from '../../../package.json'
import AccountCard from '../components/AccountCard'
import { routes } from '../router'
import { actions } from '../store/definitions'

export default {
  name: 'Overview',
  components: { AccountCard },
  computed: {
    accounts() {
      return Object.values(this.$store.state.accounts).sort(
        (a, b) => Number(Boolean(b.data.enabled)) - Number(Boolean(a.data.enabled))
      )
    },
    version() {
      return packageInfo.version
    },
    routes() {
      return routes
    },
    loading() {
      return this.$store.state.loading.accounts
    },
  },
  methods: {
    clickSyncAll() {
      this.$store.dispatch(actions.TRIGGER_SYNC_ALL)
    },
  },
}
</script>

<style scoped>
.overview {
  padding: 0 16px;
}

/* Keep the rounded shell and its actions visible with multiple profiles. */
.toolbar-popup .overview-accounts {
  max-height: 430px;
  margin: -6px -10px;
  padding: 6px 10px;
  overflow: auto;
  overscroll-behavior: contain;
}

@media (max-device-height: 689px) {
  .toolbar-popup .overview-accounts {
    max-height: 372px;
  }
}

.overview-header,
.overview-tools {
  display: flex;
  align-items: center;
}

.overview-header {
  padding: 19px 3px 16px;
  gap: 10px;
}

.overview-logo {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  corner-shape: var(--corner);
  background: linear-gradient(155deg, #50b1ff, #0364f3 90%);
  box-shadow: 0 3px 8px #1269dc2b, inset 0 1px 1px #ffffff52;
}

h1 {
  flex: 1;
  font-size: 19px;
  font-weight: 650;
}

#app .overview-add {
  padding: 0 12px;
  color: var(--brand);
  background: #ffffffde;
  font-size: 13px;
  border: 1px solid #fff;
  border-radius: 999px;
  box-shadow: 0 1px 5px #233d7114;
}

.overview-empty {
  background: white;
  text-align: center;
  border-radius: var(--card-radius);
  corner-shape: var(--corner);
  box-shadow: var(--card-shadow);
  padding: 30px 16px;
}

.overview-empty h2 {
  margin: 10px 0 4px;
  font-size: 17px;
}

.overview-empty p {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 20px;
}

.overview-tools {
  padding: 12px 0 15px;
  margin: 0 -4px 0 3px;
  flex-wrap: wrap;
}

#app .overview-tools .v-btn {
  color: var(--muted);
  font-size: 12px;
  padding: 0 8px;
}

#app .overview-tools .overview-github {
  padding: 0 10px;
  color: var(--ink);
  font-weight: 600;
  background: #ffffffd9;
  border-radius: 999px;
  box-shadow: 0 1px 4px #233d7112;
}

.overview-github .mdi-github {
  margin-right: 5px;
}

.overview-github .github-star {
  margin-left: 4px;
  color: #ef9c00;
}

.tools-divider {
  height: 12px;
  width: 1px;
  margin: 0 4px;
  background: #d6ddea;
}

.account-card + .account-card {
  margin-top: 12px;
}
</style>
