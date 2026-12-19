<template>
  <div class="transfer-page">
    <section class="transfer-section">
      <h2>{{ t('LabelExport') }}</h2>
      <p>{{ t('DescriptionExport') }}</p>
      <v-checkbox
        v-for="(account, id) in accounts"
        :key="id"
        v-model="selected[id]"
        class="transfer-account"
        :aria-label="profileTitle(account)"
        hide-details>
        <template #label>
          <div>
            <strong>{{ profileTitle(account) }}</strong>
            <div class="caption">
              {{ serviceName(account.data.type) }} · {{ account.label }}
            </div>
          </div>
        </template>
      </v-checkbox>
      <v-btn
        block
        color="primary"
        :disabled="!Object.values(selected).some(Boolean)"
        @click="onTriggerExport">
        <v-icon
          left
          small
          aria-hidden="true">
          mdi-tray-arrow-down
        </v-icon>
        {{ t('LabelExport') }}
      </v-btn>
    </section>
    <section class="transfer-section">
      <h2>{{ t('LabelImport') }}</h2>
      <p>{{ t('DescriptionImport') }}</p>
      <input
        ref="filePicker"
        type="file"
        class="d-none"
        accept="application/json"
        @change="onFileSelect">
      <v-btn
        block
        outlined
        color="primary"
        @click="onTriggerFilePicker">
        <v-icon
          left
          small
          aria-hidden="true">
          mdi-tray-arrow-up
        </v-icon>
        {{ t('LabelImport') }}
      </v-btn>
    </section>
  </div>
</template>

<script>
import { profileTitle, serviceName } from '../profileDisplay'
import { needsAuthorization } from '../../lib/AccountAuthorization'

export default {
  name: 'ImportExport',
  data() {
    return {
      selected: {}
    }
  },
  computed: {
    accounts() {
      return this.$store.state.accounts
    },
  },
  watch: {
    accounts(newValue, old) {
      if (!old || !Object.keys(old).length) {
        // first time this is set
        for (const id of Object.keys(this.accounts)) {
          this.$set(this.selected, id, true)
        }
      }
    }
  },
  methods: {
    profileTitle,
    serviceName,
    async onTriggerExport() {
      try {
        const ids = Object.keys(this.selected).filter(id => Boolean(this.selected[id]))
        if (!ids.length) {
          return
        }
        await this.$store.dispatch('EXPORT_ACCOUNTS', ids)
      } catch (e) {
        alert(e.message)
      }
    },
    async onTriggerFilePicker() {
      this.$refs.filePicker.click()
      if (this.isBrowser) {
        await this.$store.dispatch('REQUEST_NETWORK_PERMISSIONS')
      }
    },
    async onFileSelect() {
      const file = this.$refs.filePicker.files[0]
      try {
        const accounts = JSON.parse(await file.text())
        const ids = await this.$store.dispatch('IMPORT_ACCOUNTS', accounts)
        const incomplete = await this.findIncompleteProfile(ids || [])
        if (incomplete) {
          alert(this.t(incomplete.description))
          this.$router.push({
            name: 'ACCOUNT_OPTIONS',
            params: { accountId: incomplete.accountId },
          })
          return
        }
        alert(this.t('LabelImportsuccessful'))
      } catch (e) {
        alert(e.message)
      }
    },

    /**
     * Imported profiles can arrive missing something only the user can supply:
     * a login, which cannot travel in the file, or a local folder, because
     * bookmark ids from another device mean nothing here. Point the user at the
     * first such profile instead of letting them find out through a failed sync.
     */
    async findIncompleteProfile(ids) {
      for (const accountId of ids) {
        const account = this.$store.state.accounts[accountId]
        if (!account) {
          continue
        }
        if (needsAuthorization(account.data)) {
          return { accountId, description: 'DescriptionImportauthorizationneeded' }
        }
        if (this.isBrowser && !(await this.hasLocalFolder(account.data))) {
          return { accountId, description: 'DescriptionImportsyncfolderneeded' }
        }
      }
      return null
    },

    async hasLocalFolder(data) {
      if (data.localRoot === 'tabs') {
        return true
      }
      const BrowserTree = (await import('../../lib/browser/BrowserTree')).default
      return BrowserTree.folderExists(data.localRoot)
    }
  }
}
</script>

<style scoped>
.transfer-page {
  display: grid;
  padding: 16px;
  gap: 14px;
}

.transfer-section {
  padding: 20px;
  background: white;
  border: 1px solid var(--line);
  border-radius: 16px;
}

h2 {
  font-size: 17px;
  margin-bottom: 4px;
}

p {
  color: var(--muted);
  font-size: 13px;
}

.transfer-account {
  margin: 0;
  border-top: 1px solid var(--line);
  padding: 10px 0;
}

.transfer-account strong {
  font-size: 14px;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.transfer-section .v-btn {
  margin-top: 10px;
}
</style>
