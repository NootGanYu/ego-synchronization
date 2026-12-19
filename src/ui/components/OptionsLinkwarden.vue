<template>
  <OptionsLayout
    v-bind="$props"
    v-on="$listeners">
    <template #server>
      <v-text-field
        :value="url"
        :rules="[validateUrl]"
        :label="t('LabelLinkwardenurl')"
        @input="$emit('update:url', $event)" />
      <v-text-field
        :value="username"
        :label="t('LabelUsername')"
        @input="$emit('update:username', $event)" />
      <v-text-field
        :label="t('LabelAccesstoken')"
        :persistent-placeholder="isBrowser"
        :placeholder="isBrowser && password ? t('LabelStoredPassword') : ''"
        :type="showPassword ? 'text' : 'password'"
        @input="$emit('update:password', $event)">
        <template #append>
          <v-icon
            role="button"
            tabindex="0"
            :aria-label="
              showPassword ? t('LabelHidepassword') : t('LabelShowpassword')
            "
            @click="showPassword = !showPassword"
            @keydown.enter="showPassword = !showPassword"
            @keydown.space.prevent="showPassword = !showPassword">
            {{ showPassword ? 'mdi-eye' : 'mdi-eye-off' }}
          </v-icon>
        </template>
      </v-text-field>
    </template>
    <template
      v-if="isBrowser"
      #folder>
      <v-text-field
        :value="serverFolder"
        :label="t('LabelServerfolder')"
        :hint="t('DescriptionServerfolderlinkwarden')"
        persistent-hint
        @input="$emit('update:serverFolder', $event)" />
    </template>
    <template #sync>
      <div
        class="text-h6"
        role="heading"
        aria-level="3">
        {{ t('LabelSyncOrderLinkwarden') }}
      </div>
      <div class="caption">
        {{ t('DescriptionSyncOrderLinkwarden') }}
      </div>
      <v-switch
        :input-value="syncOrder"
        :aria-label="t('LabelSyncOrderLinkwarden')"
        :label="t('LabelSyncOrderLinkwarden')"
        dense
        class="mt-0 pt-0"
        @change="$emit('update:syncOrder', $event)" />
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
import OptionClientCert from './OptionClientCert'
import OptionAllowRedirects from './OptionAllowRedirects'

export default {
  name: 'OptionsLinkwarden',
  components: { OptionsLayout, OptionClientCert, OptionAllowRedirects },
  inheritAttrs: false,
  props: {
    ...commonOptionProps,
    url: { type: String, default: '' },
    username: { type: String, default: '' },
    password: { type: String, default: '' },
    serverFolder: { type: String, default: '' },
    includeCredentials: Boolean,
    allowRedirects: Boolean,
    syncOrder: Boolean,
  },
  data() {
    return {
      showPassword: false,
    }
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
  },
}
</script>
