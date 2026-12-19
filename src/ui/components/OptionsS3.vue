<template>
  <OptionsLayout
    v-bind="$props"
    v-on="$listeners">
    <template #server>
      <v-text-field
        :value="url"
        :rules="[validateUrl]"
        :label="t('LabelS3endpoint')"
        :hint="t('DescriptionS3endpoint')"
        :persistent-hint="true"
        @input="$emit('update:url', $event)" />
      <v-text-field
        :value="region"
        class="mt-2"
        :label="t('LabelS3region')"
        :hint="t('DescriptionS3region')"
        :persistent-hint="true"
        @input="$emit('update:region', $event)" />
      <v-text-field
        :value="bucket"
        class="mt-2"
        :rules="[validateBucket]"
        :label="t('LabelS3bucket')"
        @input="$emit('update:bucket', $event)" />
      <v-switch
        :input-value="pathStyle"
        :label="t('LabelS3pathstyle')"
        :hint="t('DescriptionS3pathstyle')"
        :persistent-hint="true"
        dense
        class="mt-0 pt-0 mb-4"
        @change="$emit('update:pathStyle', $event)" />
      <v-text-field
        :value="username"
        :label="t('LabelS3accesskey')"
        @input="$emit('update:username', $event)" />
      <v-text-field
        :label="t('LabelS3secretkey')"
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
    <template #file>
      <v-text-field
        append-icon="mdi-file-document"
        :value="bookmark_file"
        :rules="[validateBookmarksFile]"
        :label="t('LabelBookmarksfile')"
        :hint="t('DescriptionBookmarksfiles3')"
        :persistent-hint="true"
        @input="$emit('update:bookmark_file', $event)" />
      <OptionFileType
        :value="bookmark_file_type"
        @input="$emit('update:bookmark_file_type', $event)" />
    </template>
    <template #encryption>
      <OptionPassphrase
        :value="passphrase"
        @input="$emit('update:passphrase', $event)" />
    </template>
  </OptionsLayout>
</template>

<script>
import { commonOptionProps, fileOptionProps } from './optionProps'
import OptionsLayout from './OptionsLayout'
import OptionFileType from './OptionFileType'
import OptionPassphrase from './OptionPassphrase.vue'

export default {
  name: 'OptionsS3',
  components: { OptionsLayout, OptionFileType, OptionPassphrase },
  inheritAttrs: false,
  props: {
    ...commonOptionProps,
    ...fileOptionProps,
    url: { type: String, default: '' },
    region: { type: String, default: '' },
    bucket: { type: String, default: '' },
    pathStyle: Boolean,
    username: { type: String, default: '' },
    password: { type: String, default: '' },
    passphrase: { type: String, default: '' },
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
    validateBucket(name) {
      return Boolean(name) && !name.includes('/')
    },
    validateBookmarksFile(path) {
      return path[0] !== '/' && path[path.length - 1] !== '/'
    },
  },
}
</script>
