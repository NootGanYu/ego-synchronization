// Keep the keys in sync with Account.getData(). The form uses v-bind.sync.
export const commonOptionProps = {
  authorizeInTab: Boolean,
  label: String,
  localRoot: String,
  ignorePinnedTabs: Boolean,
  allowNetwork: Boolean,
  enabled: Boolean,
  syncIntervalEnabled: Boolean,
  syncInterval: Number,
  syncOnStartupEnabled: Boolean,
  notifyOnly: Boolean,
  notificationsEnabled: Boolean,
  strategy: String,
  nestedSync: Boolean,
  failsafe: { type: Boolean, default: true },
}

export const fileOptionProps = {
  bookmark_file: String,
  bookmark_file_type: String,
}
