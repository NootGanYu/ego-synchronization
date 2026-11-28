<template>
  <v-card
    :loading="Boolean(account.data.syncing)"
    class="account-card">
    <template #progress>
      <v-progress-linear
        v-if="account.data.syncing"
        :value="account.data.syncing * 100 || 0" />
    </template>
    <div class="account-card__body">
      <div class="account-card__header">
        <div class="account-card__main">
          <div class="account-card__type">
            {{ account.data.type }}
          </div>
          <div
            class="account-card__title"
            role="heading"
            aria-level="2">
            <v-icon
              v-if="account.data.localRoot === 'tabs'"
              color="primary"
              small
              aria-hidden="true">
              mdi-tab
            </v-icon>
            <v-icon
              v-else
              color="primary"
              small
              aria-hidden="true">
              mdi-folder
            </v-icon>
            {{ folderName }}
          </div>
          <div class="account-card__uri">
            {{ uri }}
          </div>
        </div>
        <div
          class="account-card__status"
          :style="{ color: statusColor, background: statusBackground }">
          <span
            class="account-card__dot"
            :class="{ pulsing: account.data.syncing }"
            :style="{ background: statusColor }" />
          <span>{{ statusLabel }}</span>
        </div>
      </div>

      <div :class="['status-detail', 'status-detail--' + statusType]">
        {{ statusDetail }}
        <div
          v-if="account.data.ignoredBookmarks"
          class="mt-1">
          {{ t('DescriptionIgnoredBookmarks', [String(account.data.ignoredBookmarks)]) }}
        </div>
        <template v-if="account.data.error">
          <v-btn
            text
            x-small
            :color="statusType"
            class="ms-1 mt-1"
            target="_blank"
            href="https://github.com/floccusaddon/floccus/issues">
            {{ t('LabelReportproblem') }}
          </v-btn>
          <v-btn
            text
            x-small
            :color="statusType"
            class="ms-1 mt-1"
            target="_blank"
            href="https://floccus.org/faq/">
            {{ t('LabelFaq') }}
          </v-btn>
          <v-btn
            text
            x-small
            :color="statusType"
            class="ms-1 mt-1"
            @click="onGetLogs">
            {{ t('LabelDebuglogs') }}
          </v-btn>
        </template>
        <template v-if="needsAuthorization">
          <v-btn
            text
            x-small
            :color="statusType"
            class="ms-1 mt-1"
            :to="{
              name: routes.ACCOUNT_OPTIONS,
              params: { accountId: account.id },
            }"
            target="_blank">
            {{ t('LabelAuthorize') }}
          </v-btn>
        </template>
        <template v-if="status === 'scheduled'">
          <v-btn
            text
            x-small
            :color="statusType"
            class="mt-1"
            @click="onForceSync">
            {{ t('LabelScheduledforcesync') }}
          </v-btn>
        </template>
      </div>
      <div
        v-if="legacyWarning"
        class="status-detail status-detail--warning">
        {{ legacyWarning }}
      </div>
      <div
        v-if="!account.data.failsafe"
        class="status-detail status-detail--warning">
        {{ t('StatusFailsafeoff') }}
      </div>

      <div class="account-card__footer">
        <v-btn
          text
          small
          class="account-card__option"
          :to="{
            name: routes.ACCOUNT_OPTIONS,
            params: { accountId: account.id },
          }"
          target="_blank">
          <v-icon small left aria-hidden="true">
            mdi-cog-outline
          </v-icon>
          {{ t('LabelOptions') }}
        </v-btn>
        <div class="account-card__actions">
          <v-btn
            icon
            small
            :disabled="account.data.syncing || account.data.scheduled"
            :title="t('LabelSyncDownOnce')"
            :aria-label="t('LabelSyncDownOnce')"
            @click="onTriggerSyncDown">
            <v-icon small aria-hidden="true">
              mdi-arrow-down
            </v-icon>
          </v-btn>
          <v-btn
            icon
            small
            :disabled="account.data.syncing || account.data.scheduled"
            :title="t('LabelSyncUpOnce')"
            :aria-label="t('LabelSyncUpOnce')"
            @click="onTriggerSyncUp">
            <v-icon small aria-hidden="true">
              mdi-arrow-up
            </v-icon>
          </v-btn>
          <v-btn
            v-if="!account.data.syncing"
            rounded
            small
            color="primary"
            class="account-card__sync"
            :disabled="account.data.scheduled"
            :title="t('LabelSyncnow')"
            :aria-label="t('LabelSyncnow')"
            @click="onTriggerSync">
            <v-icon small left aria-hidden="true">
              mdi-sync
            </v-icon>
            {{ t('LabelSyncnow') }}
          </v-btn>
          <v-btn
            v-else
            rounded
            small
            color="error"
            class="account-card__sync"
            :title="t('LabelCancelsync')"
            :aria-label="t('LabelCancelsync')"
            @click="onCancelSync">
            <v-icon small left aria-hidden="true">
              mdi-cancel
            </v-icon>
            {{ t('LabelCancelsync') }}
          </v-btn>
        </div>
      </div>
    </div>
  </v-card>
</template>

<script>
import PathHelper from '../../lib/PathHelper'
import humanizeDuration from 'humanize-duration'
import { actions } from '../store/definitions'
import { routes } from '../router'
import BrowserTree from '../../lib/browser/BrowserTree'
import { needsAuthorization } from '../../lib/AccountAuthorization'

export default {
  name: 'AccountCard',
  props: {
    account: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      rootPath: '',
      statusColors: {
        disabled: '#64748b',
        ok: '#15803d',
        error: '#b91c1c',
        authorize: '#b45309',
        syncing: '#2563eb',
        scheduled: '#2563eb',
        pending: '#b91c1c',
      },
      statusBackgrounds: {
        disabled: '#f1f5f9',
        ok: '#f0fdf4',
        error: '#fef2f2',
        authorize: '#fffbeb',
        syncing: '#eff6ff',
        scheduled: '#eff6ff',
        pending: '#fef2f2',
      },
      statusIcons: {
        disabled: 'mdi-sync-off',
        ok: 'mdi-check',
        error: 'mdi-sync-alert',
        authorize: 'mdi-login-variant',
        syncing: 'mdi-sync',
        scheduled: 'mdi-timer-sync-outline',
        pending: 'mdi-alert-circle-outline',
      },
      statusLabels: {
        disabled: this.t('StatusDisabled'),
        ok: this.t('StatusAllgood'),
        error: this.t('StatusError'),
        authorize: this.t('StatusAuthorizationneeded'),
        syncing: this.t('StatusSyncing'),
        scheduled: this.t('StatusScheduled'),
        pending: this.t('StatusNeedssync'),
      },
      strategyIcons: {
        slave: 'mdi-arrow-down-bold',
        overwrite: 'mdi-arrow-up-bold',
        default: 'mdi-merge',
      },
      strategyLabels: {
        slave: this.t('LabelSyncDown'),
        overwrite: this.t('LabelSyncUp'),
        default: this.t('LabelSyncNormal'),
      },
      strategyDescriptions: {
        slave: this.t('DescriptionSyncDown'),
        overwrite: this.t('DescriptionSyncUp'),
        default: this.t('DescriptionSyncNormal'),
      },
      showDetails: false,
    }
  },
  computed: {
    folderName() {
      const pathArray = PathHelper.pathToArray(
        this.rootPath || this.t('LabelRootfolder')
      )
      return pathArray[pathArray.length - 1] || this.t('LabelUntitledfolder')
    },
    localRoot() {
      return this.account.data.localRoot
    },
    uri() {
      return this.account.label
    },
    needsAuthorization() {
      return needsAuthorization(this.account.data)
    },
    status() {
      if (this.account.data.syncing) {
        return 'syncing'
      }
      if (this.account.data.scheduled) {
        return 'scheduled'
      }
      if (this.needsAuthorization) {
        return 'authorize'
      }
      if (this.account.data.error) {
        return 'error'
      }
      if (this.account.data.pendingChanges) {
        return 'pending'
      }
      if (
        !this.account.data.enabled &&
        !this.account.data.syncIntervalEnabled &&
        !this.account.data.syncOnStartupEnabled
      ) {
        return 'disabled'
      }
      return 'ok'
    },
    statusIcon() {
      return this.statusIcons[this.status]
    },
    statusColor() {
      return this.statusColors[this.status]
    },
    statusBackground() {
      return this.statusBackgrounds[this.status]
    },
    statusLabel() {
      return this.statusLabels[this.status]
    },
    statusType() {
      if (this.needsAuthorization) {
        return 'warning'
      }
      if (this.account.data.error) {
        return 'error'
      }
      if (this.status === 'pending') {
        return 'warning'
      }
      return 'info'
    },
    statusDetail() {
      if (this.needsAuthorization) {
        return this.t('DescriptionAuthorizationneeded')
      }
      if (this.account.data.error) {
        return (
          this.account.data.error +
          ' | ' +
          this.t('StatusLastsynced', [
            humanizeDuration(Date.now() - this.account.data.lastSync, {
              largest: 1,
              round: true,
              language: navigator.language.split('-')[0],
              fallbacks: navigator.languages
                .map((lang) => lang.split('-')[0])
                .concat(['en']),
            }),
          ])
        )
      }
      if (this.account.data.syncing) {
        return this.t('DescriptionSyncinprogress')
      }
      if (this.account.data.scheduled) {
        return this.t('DescriptionSyncscheduled')
      }
      if (this.status === 'pending') {
        const pending = this.account.data.pendingChanges
        return pending.initial
          ? this.t('DescriptionPendingInitialSync')
          : this.t('DescriptionPendingChanges', [String(pending.local), String(pending.server)])
      }
      if (this.account.data.lastSync) {
        return this.t('StatusLastsynced', [
          humanizeDuration(Date.now() - this.account.data.lastSync, {
            largest: 1,
            round: true,
            language: navigator.language.split('-')[0],
            fallbacks: navigator.languages
              .map((lang) => lang.split('-')[0])
              .concat(['en']),
          }),
        ])
      }
      return this.t('StatusNeversynced')
    },
    legacyWarning() {
      if (
        this.account.data.type === 'nextcloud' ||
        this.account.data.type === 'nextcloud-legacy'
      ) {
        return this.t('LegacyAdapterDeprecation')
      }
      return null
    },
    routes() {
      return routes
    },
  },
  watch: {
    async localRoot(localRoot) {
      this.rootPath = await BrowserTree.getPathFromLocalId(localRoot)
    },
  },
  async created() {
    this.rootPath = await BrowserTree.getPathFromLocalId(this.localRoot)
  },
  methods: {
    onChangeStrategy() {
      this.$store.dispatch(actions.STORE_ACCOUNT, {
        id: this.account.id,
        data: this.account.data,
      })
    },
    onTriggerSync() {
      this.$store.dispatch(actions.TRIGGER_SYNC, this.account.id)
    },
    onTriggerSyncUp() {
      this.$store.dispatch(actions.TRIGGER_SYNC_UP, this.account.id)
    },
    onTriggerSyncDown() {
      this.$store.dispatch(actions.TRIGGER_SYNC_DOWN, this.account.id)
    },
    onCancelSync() {
      this.$store.dispatch(actions.CANCEL_SYNC, this.account.id)
    },
    onToggleEnabled() {
      this.$store.dispatch(actions.STORE_ACCOUNT, {
        id: this.account.id,
        data: this.account.data,
      })
    },
    onGetLogs() {
      this.$store.dispatch(actions.DOWNLOAD_LOGS)
    },
    onForceSync() {
      if (confirm(this.t('DescriptionScheduledforcesync'))) {
        this.$store.dispatch(actions.FORCE_SYNC, this.account.id)
      }
    },
  },
}
</script>

<style scoped>
.account-card {
  border: 1px solid #edf0f6 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
  overflow: hidden;
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
}

.account-card:hover {
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.07) !important;
  border-color: #e3e9f2 !important;
}

.account-card__body {
  padding: 16px 18px 14px;
}

.account-card__header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.account-card__main {
  flex: 1 1 auto;
  min-width: 0;
}

.account-card__type {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #a3adbe;
}

.account-card__title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 1.0625rem;
  font-weight: 650;
  color: #101828;
  line-height: 1.35;
}

.account-card__uri {
  margin-top: 3px;
  font-size: 0.75rem;
  color: #8b95a7;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-card__status {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}

.account-card__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.pulsing {
  animation: pulse 1.2s ease-in-out infinite;
}

.status-detail {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #f6f8fc;
  font-size: 0.75rem;
  line-height: 1.55;
  color: #5b6474;
}

.status-detail--error {
  background: #fef2f2;
}

.status-detail--warning {
  background: #fffaeb;
}

.status-detail--success {
  background: #f2fbf5;
}

.account-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
}

.account-card__option {
  color: #8b95a7 !important;
  padding-inline: 8px !important;
  font-weight: 500;
}

.account-card__actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.account-card__actions .v-btn--icon {
  color: #8b95a7 !important;
}

.account-card__sync {
  margin-inline-start: 6px;
  padding-inline: 14px !important;
  letter-spacing: 0;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}
</style>
