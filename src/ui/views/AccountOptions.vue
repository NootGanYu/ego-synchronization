<template>
  <section class="profile-settings">
    <header class="settings-header">
      <v-btn
        icon
        :aria-label="t('LabelBack')"
        :disabled="saving"
        @click="goBack">
        <v-icon aria-hidden="true">
          mdi-chevron-left
        </v-icon>
      </v-btn>
      <h1>{{ t('LabelProfileSettings') }}</h1>
      <span
        v-if="account"
        class="settings-profile"
        :title="title">
        {{ title }}
      </span>
      <v-spacer v-else />
      <v-btn
        v-if="draft && account"
        color="primary"
        height="34"
        class="settings-save"
        :class="{ 'is-saved': saved && !dirty }"
        :loading="saving"
        :disabled="saved && !dirty"
        @click="onSave">
        <v-icon
          v-if="saved && !dirty"
          left
          small
          aria-hidden="true">
          mdi-check
        </v-icon>
        {{ saved && !dirty ? t('LabelSaved') : t('LabelSaveChanges') }}
      </v-btn>
    </header>

    <div
      v-if="discardPrompt"
      class="settings-message"
      role="alert">
      <span>{{ t('LabelUnsaved') }}</span>
      <v-btn
        small
        text
        color="primary"
        @click="discardPrompt = false">
        {{ t('LabelKeepEditing') }}
      </v-btn>
      <v-btn
        small
        text
        color="error"
        @click="returnToOverview">
        {{ t('LabelDiscardChanges') }}
      </v-btn>
    </div>
    <div
      v-if="error"
      class="settings-message settings-error"
      role="alert">
      {{ error }}
    </div>

    <v-form
      v-if="account && draft"
      @submit.prevent="onSave">
      <component
        :is="optionsComponent"
        v-bind.sync="draft"
        :authorize-in-tab="authorizeInTab"
        @open-login="openLogin"
        @delete="onDelete"
        @reset="onReset" />
    </v-form>
    <div
      v-else
      class="settings-message">
      <v-progress-circular
        v-if="loading"
        color="primary"
        indeterminate />
      <template v-else>
        {{ t('DescriptionAccountDeleted') }}
      </template>
    </div>
    <v-snackbar
      v-model="resetComplete"
      :timeout="2000">
      {{ t('LabelResetComplete') }}
    </v-snackbar>
  </section>
</template>

<script>
import browser from '../../lib/browser-api'
import { isOAuthAccount } from '../../lib/AccountAuthorization'
import { profileTitle, serviceName } from '../profileDisplay'
import { actions } from '../store/definitions'
import OptionsNextcloudBookmarks from '../components/OptionsNextcloudBookmarks'
import OptionsLinkwarden from '../components/OptionsLinkwarden'
import OptionsKarakeep from '../components/OptionsKarakeep'
import OptionsWebdav from '../components/OptionsWebdav'
import OptionsS3 from '../components/OptionsS3'
import OptionsFake from '../components/OptionsFake'
import OptionsGoogleDrive from '../components/OptionsGoogleDrive'
import OptionsDropbox from '../components/OptionsDropbox'
import OptionsGit from '../components/OptionsGit'

const optionsByType = {
  'nextcloud-folders': OptionsNextcloudBookmarks,
  'nextcloud-bookmarks': OptionsNextcloudBookmarks,
  linkwarden: OptionsLinkwarden,
  karakeep: OptionsKarakeep,
  webdav: OptionsWebdav,
  s3: OptionsS3,
  git: OptionsGit,
  fake: OptionsFake,
  'google-drive': OptionsGoogleDrive,
  dropbox: OptionsDropbox,
}

export default {
  name: 'AccountOptions',
  data() {
    return {
      draft: null,
      popup: false,
      original: null,
      saved: false,
      saving: false,
      discardPrompt: false,
      resetComplete: false,
      error: '',
    }
  },
  computed: {
    id() {
      return this.$route.params.accountId
    },
    account() {
      return this.$store.state.accounts[this.id]
    },
    loading() {
      return this.$store.state.loading.accounts
    },
    title() {
      return serviceName(this.account.data.type) + ' · ' + profileTitle(this.account)
    },
    authorizeInTab() {
      return this.popup && (isOAuthAccount(this.draft) || this.draft.type === 'nextcloud-bookmarks')
    },
    optionsComponent() {
      return optionsByType[this.draft.type]
    },
    changes() {
      if (!this.draft) return {}
      return Object.fromEntries(Object.entries(this.draft).filter(
        ([key, value]) => value !== this.original[key]
      ))
    },
    dirty() {
      return Object.keys(this.changes).length > 0
    },
  },
  watch: {
    account: {
      immediate: true,
      handler(account) {
        // Only initialize once. Background status updates must not replace edits.
        if (account && !this.draft) {
          this.original = account.data
          this.draft = { ...account.data }
        }
      },
    },
    dirty() {
      this.discardPrompt = false
    },
  },
  async created() {
    // A toolbar popup closes when an external login page gains focus.
    this.popup = !(await browser.tabs.getCurrent())
  },
  methods: {
    openLogin() {
      if (this.dirty || this.saving) {
        this.error = this.t('DescriptionSaveBeforeLogin')
        return
      }
      browser.tabs.create({ url: window.location.href })
    },
    goBack() {
      if (this.dirty && this.account) {
        this.discardPrompt = true
        return
      }
      this.returnToOverview()
    },
    returnToOverview() {
      this.$router.replace({ name: 'OVERVIEW' })
    },
    async onSave() {
      if (this.saving || (this.saved && !this.dirty)) return
      this.saving = true
      this.error = ''
      this.discardPrompt = false
      const snapshot = { ...this.draft }
      try {
        // Preserve sync status that arrived while the user was editing.
        await this.$store.dispatch(actions.STORE_ACCOUNT, {
          id: this.id,
          data: { ...this.account.data, ...this.changes },
        })
        this.original = snapshot
        this.saved = true
        await this.$store.dispatch(actions.LOAD_ACCOUNTS)
      } catch (e) {
        this.error = this.t('DescriptionSaveError', [e.message])
      } finally {
        this.saving = false
      }
    },
    async onDelete() {
      await this.$store.dispatch(actions.DELETE_ACCOUNT, this.id)
      this.returnToOverview()
    },
    async onReset() {
      await this.$store.dispatch(actions.RESET_ACCOUNT, this.id)
      this.resetComplete = true
    },
  },
}
</script>

<style scoped>
.profile-settings {
  display: flex;
  flex-direction: column;
  height: 491px;
}

.profile-settings .v-form {
  min-height: 0;
  flex: 1;
}

@media (min-width: 601px) {
  .profile-settings {
    height: auto;
  }
}

.settings-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 16px 13px 8px;
}

.settings-header h1 {
  font-size: 17px;
  white-space: nowrap;
  font-weight: 650;
}

.settings-profile {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--muted);
  font-size: 12px;
}

#app .settings-save {
  font-size: 13px;
  min-width: 86px;
  padding: 0 13px;
}

#app .settings-save.v-btn--disabled {
  background: #e8edf7 !important;
  color: var(--muted) !important;
}

#app .settings-save.is-saved {
  background: #e6f8f1 !important;
  color: #087c58 !important;
}

.settings-message {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  margin: 0 16px 12px;
  padding: 10px;
  border-radius: 10px;
  color: var(--muted);
  background: white;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.settings-error {
  background: #fff1f0;
  color: #b42318;
  max-height: 90px;
  overflow: auto;
}
</style>
