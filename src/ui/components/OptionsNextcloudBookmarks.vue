<template>
  <OptionsLayout
    v-bind="$props"
    v-on="$listeners">
    <template #server>
      <v-text-field
        :value="url"
        :rules="[validateUrl]"
        :label="t('LabelNextcloudurl')"
        @input="$emit('update:url', $event)" />
      <NextcloudLogin
        :username="username"
        :password="password"
        :server="url"
        :hide-login="authorizeInTab"
        @update:username="$emit('update:username', $event)"
        @update:password="$emit('update:password', $event)" />
    </template>
    <template #folder>
      <div
        v-if="!isBrowser"
        class="text-h6"
        role="heading"
        aria-level="3">
        {{ t('LabelServerfolder') }}
      </div>
      <div
        v-if="!isBrowser"
        class="caption">
        {{ t('DescriptionServerfolder') }}
      </div>
      <v-text-field
        :value="serverRoot"
        :placeholder="'/'"
        :rules="[validateServerRoot]"
        :label="t('LabelServerfolder')"
        :hint="isBrowser ? t('DescriptionServerfolder') : ''"
        :persistent-hint="isBrowser"
        @input="$emit('update:serverRoot', $event)" />
    </template>
    <template #sync>
      <v-switch
        :input-value="clickCountEnabled"
        :aria-label="t('LabelClickcount')"
        :label="t('LabelClickcount')"
        :hint="t('DescriptionClickcount')"
        :persistent-hint="true"
        dense
        class="mt-0 pt-0"
        @change="
          $emit('update:clickCountEnabled', $event)
          requestHistoryPermissions()
        " />
    </template>
    <template #advanced>
      <OptionClientCert
        v-if="isBrowser"
        :value="includeCredentials"
        @input="$emit('update:includeCredentials', $event)" />
      <OptionAllowRedirects
        :value="allowRedirects"
        @input="$emit('update:allowRedirects', $event)" />
    </template>
  </OptionsLayout>
</template>

<script>
import { commonOptionProps } from './optionProps'
import OptionsLayout from './OptionsLayout'
import NextcloudLogin from './NextcloudLogin'
import OptionClientCert from './OptionClientCert'
import OptionAllowRedirects from './OptionAllowRedirects'
import { actions } from '../store/definitions'

export default {
  name: 'OptionsNextcloudBookmarks',
  components: { OptionsLayout, NextcloudLogin, OptionClientCert, OptionAllowRedirects },
  inheritAttrs: false,
  props: {
    ...commonOptionProps,
    url: { type: String, default: '' },
    username: { type: String, default: '' },
    password: { type: String, default: '' },
    includeCredentials: Boolean,
    serverRoot: { type: String, default: '' },
    allowRedirects: Boolean,
    clickCountEnabled: Boolean,
  },
  methods: {
    validateUrl(str) {
      try {
        const u = new URL(str)
        return Boolean(u) && u.protocol.startsWith('http')
      } catch (e) {
        return false
      }
    },
    validateServerRoot(path) {
      return (
        !path ||
        path === '/' ||
        (path[0] === '/' && path[path.length - 1] !== '/')
      )
    },
    requestHistoryPermissions() {
      this.$store.dispatch(actions.REQUEST_HISTORY_PERMISSIONS)
    },
  },
}
</script>
