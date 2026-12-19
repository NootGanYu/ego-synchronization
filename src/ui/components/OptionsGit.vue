<template>
  <OptionsLayout
    v-bind="$props"
    v-on="$listeners">
    <template #server>
      <v-text-field
        :value="url"
        :rules="[validateUrl]"
        :label="t('LabelGiturl')"
        @input="$emit('update:url', $event)" />
      <v-text-field
        :value="username"
        :label="t('LabelUsername')"
        @input="$emit('update:username', $event)" />
      <v-text-field
        :label="t('LabelPassword')"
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
      <v-text-field
        :value="branch"
        class="mb-2"
        :label="t('LabelGitbranch')"
        @input="$emit('update:branch', $event)" />
    </template>
    <template #file>
      <v-text-field
        append-icon="mdi-file-document"
        :value="bookmark_file"
        :rules="[validateBookmarksFile]"
        :label="t('LabelBookmarksfile')"
        :hint="t('DescriptionBookmarksfilegit')"
        :persistent-hint="true"
        @input="$emit('update:bookmark_file', $event)" />
      <OptionFileType
        :value="bookmark_file_type"
        @input="$emit('update:bookmark_file_type', $event)" />
    </template>
    <template #advanced>
      <OptionClientCert
        v-if="isBrowser"
        :value="includeCredentials"
        @input="$emit('update:includeCredentials', $event)" />
      <OptionAllowRedirects
        v-if="isBrowser"
        :value="allowRedirects"
        @input="$emit('update:allowRedirects', $event)" />
    </template>
  </OptionsLayout>
</template>

<script>
import { commonOptionProps, fileOptionProps } from './optionProps'
import OptionsLayout from './OptionsLayout'
import OptionClientCert from './OptionClientCert'
import OptionAllowRedirects from './OptionAllowRedirects'
import OptionFileType from './OptionFileType'

export default {
  name: 'OptionsGit',
  components: { OptionsLayout, OptionClientCert, OptionAllowRedirects, OptionFileType },
  inheritAttrs: false,
  props: {
    ...commonOptionProps,
    ...fileOptionProps,
    url: { type: String, default: '' },
    username: { type: String, default: '' },
    password: { type: String, default: '' },
    branch: { type: String, default: '' },
    includeCredentials: Boolean,
    allowRedirects: Boolean,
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
    validateBookmarksFile(path) {
      return path[0] !== '/' && path[path.length - 1] !== '/'
    },
  },
}
</script>
