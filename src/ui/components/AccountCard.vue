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
        <div
          v-if="account.data.localRoot === 'tabs'"
          class="profile-tabs">
          <v-icon
            size="26"
            color="primary"
            aria-hidden="true">
            mdi-tab-multiple
          </v-icon>
        </div>
        <div
          v-else
          class="profile-folder"
          aria-hidden="true">
          <span />
        </div>
        <div class="account-card__main">
          <h2 :title="folderName">
            {{ folderName }}
          </h2>
          <div
            class="account-card__label"
            :title="profileLabel">
            {{ profileLabel }}
          </div>
        </div>
        <span
          class="account-card__status"
          :class="'status--' + status"
          role="status">
          <v-icon
            size="15"
            :class="{ rotating: status === 'syncing' }"
            aria-hidden="true">
            {{ statusIcon }}
          </v-icon>
          {{ statusLabel }}
        </span>
      </div>

      <div :class="['status-detail', 'status-detail--' + statusType]">
        <div class="status-summary">
          <v-icon
            v-if="showLastSync"
            size="16"
            aria-hidden="true">
            mdi-clock-outline
          </v-icon>
          <span>{{ statusDetail }}</span>
          <span
            v-if="showLastSync"
            class="profile-strategy">
            <v-icon
              size="16"
              aria-hidden="true">
              {{ strategyIcons[account.data.strategy] }}
            </v-icon>
            {{ strategyLabels[account.data.strategy] }}
          </span>
        </div>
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
            :to="settingsRoute"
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
          :to="settingsRoute">
          <v-icon
            size="17"
            left
            aria-hidden="true">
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
            <v-icon
              size="19"
              aria-hidden="true">
              mdi-tray-arrow-down
            </v-icon>
          </v-btn>
          <v-btn
            icon
            small
            :disabled="account.data.syncing || account.data.scheduled"
            :title="t('LabelSyncUpOnce')"
            :aria-label="t('LabelSyncUpOnce')"
            @click="onTriggerSyncUp">
            <v-icon
              size="19"
              aria-hidden="true">
              mdi-tray-arrow-up
            </v-icon>
          </v-btn>
          <v-btn
            v-if="!account.data.syncing"
            height="36"
            color="primary"
            class="account-card__sync"
            :disabled="account.data.scheduled"
            :title="t('LabelSyncnow')"
            :aria-label="t('LabelSyncnow')"
            @click="onTriggerSync">
            <v-icon
              size="18"
              left
              aria-hidden="true">
              mdi-sync
            </v-icon>
            {{ t('LabelSyncnow') }}
          </v-btn>
          <v-btn
            v-else
            height="36"
            color="error"
            class="account-card__sync"
            :title="t('LabelCancelsync')"
            :aria-label="t('LabelCancelsync')"
            @click="onCancelSync">
            <v-icon
              size="18"
              left
              aria-hidden="true">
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
import { profileTitle, serviceName } from '../profileDisplay'
import humanizeDuration from 'humanize-duration'
import { actions } from '../store/definitions'
import { routes } from '../router'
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
      statusIcons: {
        disabled: 'mdi-sync-off',
        ok: 'mdi-check-circle',
        error: 'mdi-sync-alert',
        authorize: 'mdi-login-variant',
        syncing: 'mdi-sync',
        scheduled: 'mdi-clock-outline',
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
        default: 'mdi-swap-horizontal',
      },
      strategyLabels: {
        slave: this.t('LabelSyncDown'),
        overwrite: this.t('LabelSyncUp'),
        default: this.t('LabelSyncNormal'),
      },
    }
  },
  computed: {
    folderName() {
      return profileTitle(this.account)
    },
    profileLabel() {
      const name = serviceName(this.account.data.type)
      const label = this.account.label || ''
      return label.toLowerCase().includes(name.toLowerCase())
        ? label
        : [name, label].filter(Boolean).join(' · ')
    },
    settingsRoute() {
      return { name: routes.ACCOUNT_OPTIONS, params: { accountId: this.account.id } }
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
    showLastSync() {
      return this.status === 'ok' || this.status === 'disabled'
    },
    lastSync() {
      if (!this.account.data.lastSync) return this.t('StatusNeversynced')
      const elapsed = Date.now() - this.account.data.lastSync
      if (elapsed < 60000) return this.t('LabelJustSynced')
      const duration = humanizeDuration(elapsed, {
        largest: 1,
        round: true,
        language: 'zh_CN',
      })
      return this.t('StatusLastsynced', [duration])
    },
    statusDetail() {
      if (this.needsAuthorization) {
        return this.t('DescriptionAuthorizationneeded')
      }
      if (this.account.data.error) {
        return this.account.data.error + ' · ' + this.lastSync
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
      return this.lastSync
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
  },
  methods: {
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
  overflow: hidden;
  border-radius: var(--card-radius) !important;
  corner-shape: var(--corner);
  box-shadow: var(--card-shadow) !important;
}

.account-card__body {
  padding: 19px 18px 15px;
}

.account-card__header,
.account-card__footer,
.account-card__actions,
.account-card__status,
.status-summary,
.profile-strategy {
  display: flex;
  align-items: center;
}

.account-card__header {
  gap: 12px;
}

.profile-tabs,
.profile-folder {
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 13px;
  background-color: #edf3ff;
}

.profile-folder {
  position: relative;
  background: linear-gradient(#87caff, #347ef6);
  height: 34px;
  margin-top: 4px;
  border-radius: 6px 7px 8px 8px;
  box-shadow: 0 4px 8px #215ae523;
}

.profile-folder::before,
.profile-folder::after,
.profile-folder span {
  content: "";
  position: absolute;
}

.profile-folder::before {
  left: 0;
  top: -4px;
  width: 22px;
  height: 10px;
  background: #87caff;
  border-radius: 6px 6px 0 0;
}

.profile-folder span {
  inset: 4px 4px 0;
  background: #fff;
  border-radius: 4px;
}

.profile-folder::after {
  inset: 7px 0 0;
  background: linear-gradient(155deg, #65b9ff, #0b73f1 90%);
  border-radius: 5px 5px 8px 8px;
  box-shadow: inset 0 1px 0 #ffffff45;
}

.profile-folder span::after {
  content: "";
  position: absolute;
  top: 3px;
  right: 4px;
  width: 8px;
  height: 13px;
  background: #fff;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%);
  z-index: 1;
}

.account-card__main {
  flex: 1;
  min-width: 0;
}

.account-card h2,
.account-card__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-card h2 {
  font-size: 18px;
  font-weight: 650;
  line-height: 25px;
}

.account-card__label {
  margin-top: 3px;
  color: var(--muted);
  font-size: 13px;
}

.account-card__status {
  gap: 4px;
  padding: 4px 9px;
  border-radius: 16px;
  font-size: 12px;
  font-weight: 550;
  background: #eaf1ff;
  color: var(--brand);
}

.account-card__status .v-icon,
.status-summary .v-icon {
  color: inherit;
}

.status--ok {
  background: #e6f8f1;
  color: #087c58;
}

.status--disabled {
  background: #eef1f6;
  color: var(--muted);
}

.status--error,
.status-detail--error {
  background: #fff1f0;
  color: #b42318;
}

.status--authorize,
.status--pending,
.status-detail--warning {
  background: #fff6df;
  color: #975308;
}

.status-detail {
  line-height: 20px;
  font-size: 13px;
  margin: 15px 0;
  overflow-wrap: anywhere;
}

.status-detail--info {
  color: var(--muted);
}

.status-detail--error,
.status-detail--warning {
  padding: 10px 12px;
  border-radius: 10px;
}

.status-summary,
.profile-strategy {
  gap: 6px;
}

.profile-strategy {
  white-space: nowrap;
  margin-left: auto;
}

.account-card__footer {
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

#app .account-card__option {
  font-size: 13px;
  color: var(--muted);
  margin-left: -8px;
}

.account-card__actions {
  gap: 5px;
}

.account-card__actions .v-btn--icon {
  width: 33px;
  height: 33px;
}

.account-card__sync {
  margin-left: 7px;
}

@media (max-width: 359px) {
  .account-card__body {
    padding-inline: 12px;
  }

  .account-card__actions {
    gap: 0;
  }

  .account-card__sync {
    padding: 0 9px !important;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .rotating {
    animation: rotating 1.5s linear infinite;
  }
}

@keyframes rotating {
  to { transform: rotate(360deg); }
}
</style>
