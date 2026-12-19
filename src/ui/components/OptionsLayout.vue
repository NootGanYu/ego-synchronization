<template>
  <v-container :class="{ 'options-layout': isBrowser }">
    <div
      v-if="isBrowser"
      role="tablist"
      class="options-tabs"
      :aria-label="t('LabelProfileSettings')">
      <button
        v-for="(tab, i) in tabs"
        :id="'tab-' + tab.id"
        :key="tab.id"
        ref="tabs"
        type="button"
        role="tab"
        :aria-selected="active === i ? 'true' : 'false'"
        :aria-controls="'panel-' + tab.id"
        :tabindex="active === i ? 0 : -1"
        @click="active = i"
        @keydown.left.prevent="selectTab(i - 1)"
        @keydown.right.prevent="selectTab(i + 1)"
        @keydown.home.prevent="selectTab(0)"
        @keydown.end.prevent="selectTab(tabs.length - 1)">
        <v-icon
          size="17"
          aria-hidden="true">
          {{ tab.icon }}
        </v-icon>
        {{ t(tab.label) }}
      </button>
    </div>

    <!-- Keep fields mounted, including password editors and the folder chooser. -->
    <v-card
      v-for="(tab, i) in tabs"
      v-show="!isBrowser || active === i"
      :id="'panel-' + tab.id"
      :key="tab.id"
      :class="isBrowser ? 'options-panel profile-fields' : 'mb-4'"
      :role="isBrowser ? 'tabpanel' : undefined"
      :aria-labelledby="isBrowser ? 'tab-' + tab.id : undefined">
      <v-card-title
        v-if="!isBrowser"
        :id="tab.id"
        class="text-h5"
        role="heading"
        aria-level="2">
        <v-icon aria-hidden="true">
          {{ tab.icon }}
        </v-icon>
        {{ t(tab.label) }}
      </v-card-title>
      <v-card-text>
        <template v-if="tab.id === 'server'">
          <v-text-field
            append-icon="mdi-label-outline"
            :value="label"
            :label="t('LabelAccountlabel')"
            :hint="isBrowser ? '' : t('DescriptionAccountlabel')"
            :persistent-hint="!isBrowser"
            @input="$emit('update:label', $event)" />
          <slot name="server" />
          <v-btn
            v-if="authorizeInTab"
            class="login-in-tab"
            @click="$emit('open-login')">
            <v-icon aria-hidden="true">
              mdi-open-in-new
            </v-icon>
            {{ t('LabelLoginInTab') }}
          </v-btn>
          <template v-if="!isBrowser">
            <slot name="file" />
            <slot name="encryption" />
          </template>
        </template>
        <template v-else-if="tab.id === 'folder'">
          <slot name="folder" />
          <OptionSyncFolder
            v-if="isBrowser"
            :value="localRoot"
            :ignore-pinned-tabs="ignorePinnedTabs"
            @input="$emit('update:localRoot', $event)"
            @update:ignorePinnedTabs="$emit('update:ignorePinnedTabs', $event)" />
          <slot
            v-if="isBrowser"
            name="file" />
        </template>
        <template v-else-if="tab.id === 'mobile'">
          <OptionAllowNetwork
            :value="allowNetwork"
            @input="$emit('update:allowNetwork', $event)" />
          <OptionExportBookmarks />
        </template>
        <template v-else-if="tab.id === 'sync'">
          <OptionAutoSync
            class="compact-option"
            :value="enabled"
            @input="$emit('update:enabled', $event)" />
          <OptionSyncOnStartup
            class="compact-option"
            :value="syncOnStartupEnabled"
            @input="$emit('update:syncOnStartupEnabled', $event)" />
          <template v-if="isBrowser">
            <div class="timer-option">
              <OptionSyncIntervalEnabled
                class="compact-option"
                :value="syncIntervalEnabled"
                @input="$emit('update:syncIntervalEnabled', $event)" />
              <OptionSyncInterval
                v-if="syncIntervalEnabled"
                :value="syncInterval"
                @input="$emit('update:syncInterval', $event)" />
            </div>
            <OptionNotifyOnly
              :notify-only="notifyOnly"
              :notifications-enabled="notificationsEnabled"
              @update:notifyOnly="$emit('update:notifyOnly', $event)"
              @update:notificationsEnabled="$emit('update:notificationsEnabled', $event)" />
          </template>
          <OptionSyncStrategy
            :value="strategy"
            @input="$emit('update:strategy', $event)" />
          <slot name="sync" />
        </template>
        <template v-else-if="tab.id === 'advanced'">
          <slot name="encryption" />
          <slot name="advanced" />
          <OptionNestedSync
            :value="nestedSync"
            @input="$emit('update:nestedSync', $event)" />
          <OptionFailsafe
            :value="failsafe"
            @input="$emit('update:failsafe', $event)" />
        </template>
        <template v-else-if="tab.id === 'danger'">
          <OptionDownloadLogs />
          <slot
            v-if="!isBrowser"
            name="advanced" />
          <OptionResetCache @click="$emit('reset')" />
          <OptionFailsafe
            v-if="!isBrowser"
            :value="failsafe"
            @input="$emit('update:failsafe', $event)" />
          <OptionDeleteAccount @click="$emit('delete')" />
        </template>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script>
import { commonOptionProps } from './optionProps'
import OptionAutoSync from './OptionAutoSync'
import OptionSyncOnStartup from './OptionSyncOnStartup'
import OptionSyncIntervalEnabled from './OptionSyncIntervalEnabled'
import OptionSyncInterval from './OptionSyncInterval'
import OptionNotifyOnly from './OptionNotifyOnly'
import OptionSyncStrategy from './OptionSyncStrategy'
import OptionNestedSync from './OptionNestedSync'
import OptionSyncFolder from './OptionSyncFolder'
import OptionDownloadLogs from './OptionDownloadLogs'
import OptionResetCache from './OptionResetCache'
import OptionFailsafe from './OptionFailsafe'
import OptionDeleteAccount from './OptionDeleteAccount'
import OptionAllowNetwork from './native/OptionAllowNetwork'
import OptionExportBookmarks from './OptionExportBookmarks'

const browserTabs = [
  { id: 'server', icon: 'mdi-cloud-outline', label: 'LabelTabConnection' },
  { id: 'folder', icon: 'mdi-folder-outline', label: 'LabelTabContent' },
  { id: 'sync', icon: 'mdi-sync', label: 'LabelTabSync' },
  { id: 'advanced', icon: 'mdi-tune-variant', label: 'LabelTabAdvanced' },
  { id: 'danger', icon: 'mdi-cog-outline', label: 'LabelTabManage' },
]

export default {
  name: 'OptionsLayout',
  components: {
    OptionAutoSync,
    OptionSyncOnStartup,
    OptionSyncIntervalEnabled,
    OptionSyncInterval,
    OptionNotifyOnly,
    OptionSyncStrategy,
    OptionNestedSync,
    OptionSyncFolder,
    OptionDownloadLogs,
    OptionResetCache,
    OptionFailsafe,
    OptionDeleteAccount,
    OptionAllowNetwork,
    OptionExportBookmarks,
  },
  // Adapter-specific props (including credentials) must not become DOM attributes.
  inheritAttrs: false,
  props: commonOptionProps,
  data() {
    return { active: 0 }
  },
  computed: {
    tabs() {
      if (this.isBrowser) return browserTabs
      // The native app retains a scrolling list, with a server folder for Nextcloud.
      return [
        { id: 'server', icon: 'mdi-account-box', label: 'LabelOptionsServerDetails' },
        ...(this.$scopedSlots.folder ? [{ id: 'folder', icon: 'mdi-folder-outline', label: 'LabelOptionsFolderMapping' }] : []),
        { id: 'mobile', icon: 'mdi-cellphone-settings', label: 'LabelMobilesettings' },
        { id: 'sync', icon: 'mdi-sync-circle', label: 'LabelOptionsSyncBehavior' },
        { id: 'danger', icon: 'mdi-alert-circle', label: 'LabelOptionsDangerous' },
      ]
    },
  },
  methods: {
    selectTab(index) {
      this.active = (index + this.tabs.length) % this.tabs.length
      this.$refs.tabs[this.active].focus()
    },
  },
}
</script>

<style>
#app .options-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 16px 16px;
}

.options-tabs {
  display: flex;
  flex-shrink: 0;
  padding: 4px;
  background: #e5e9f2;
  border-radius: 15px;
  corner-shape: var(--corner);
  margin-bottom: 12px;
}

.options-tabs button {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 34px;
  border-radius: 11px;
  corner-shape: var(--corner);
  font-size: 13px;
  font-weight: 550;
  color: var(--muted);
}

.options-tabs .v-icon {
  color: inherit;
}

.options-tabs button:hover {
  color: var(--brand);
}

.options-tabs [aria-selected="true"] {
  background: #fff;
  color: var(--brand);
  box-shadow: 0 1px 4px #233d711c;
}

#app .options-panel {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border-radius: var(--card-radius);
  corner-shape: var(--corner);
  box-shadow: var(--card-shadow);
  overscroll-behavior: contain;
}

#app .options-panel > .v-card__text {
  padding: 15px 18px;
  color: var(--ink);
}

.options-panel .compact-option {
  padding-block: 7px;
}

.options-panel .compact-option > .caption,
.options-panel .sync-target .text-h6 + .caption,
#panel-folder .inline-options .caption {
  display: none;
}

.options-panel .timer-option {
  position: relative;
}

.options-panel .timer-option .compact-option {
  padding-top: 7px;
}

.options-panel .timer-option .sync-interval span {
  display: none;
}

.options-panel .timer-option .sync-interval {
  position: absolute;
  right: 58px;
  top: 50%;
  transform: translateY(-50%);
  padding: 0;
  font-size: 13px;
}

.options-panel .toggle-option + div:not(.toggle-option, .timer-option),
.options-panel .inline-options + .inline-options {
  margin-top: 9px;
}

#panel-sync .v-input--radio-group {
  margin-top: 5px;
}

#app #panel-advanced > .v-card__text {
  padding-bottom: 8px;
}

#panel-advanced .inline-options .v-input--radio-group {
  margin-top: 4px;
}

.options-panel .encryption-option {
  display: grid;
  grid-template-columns: 1fr auto;
  column-gap: 10px;
}

.options-panel .encryption-option > div:last-child {
  grid-area: 1 / 2 / 3;
  display: flex;
  gap: 6px;
}

.options-panel .encryption-option .caption {
  grid-column: 1;
}

#panel-danger .v-card__text > div + div {
  margin-top: 15px;
  border-top: 1px solid var(--line);
  padding-top: 13px;
}

#panel-danger .row {
  margin: 0;
  gap: 10px;
}

#panel-danger .col {
  padding: 0;
  flex-grow: 0;
}

#app .options-panel .v-btn:not(.primary, .v-btn--icon) {
  background: #edf3ff;
  color: var(--brand);
  margin-top: 8px !important;
  margin-bottom: 0 !important;
  font-size: 13px;
  border-radius: 8px;
}

#app .options-panel .encryption-option .v-btn {
  min-width: 0;
  padding: 0 9px;
  height: 30px;
  margin-top: 4px !important;
}

#app .options-panel .v-btn.red {
  background-color: #fff0ee !important;
  color: #bd2323;
}

#app .options-panel .v-btn .v-icon {
  font-size: 16px;
  margin-right: 4px;
}

@media (min-width: 601px) {
  #app .options-panel {
    flex: auto;
    min-height: 360px;
    max-height: calc(100vh - 200px);
  }
}
</style>
