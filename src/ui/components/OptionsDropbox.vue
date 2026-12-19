<template>
  <OptionsLayout
    v-bind="$props"
    v-on="$listeners">
    <template #server>
      <div>
        <template v-if="authorized || refreshToken">
          {{ username }}
          <v-icon color="success">
            mdi-check
          </v-icon>
        </template>
        <v-btn
          v-if="!authorizeInTab"
          color="primary"
          @click="authenticate">
          {{ t('LabelLogindropbox') }}
        </v-btn>
        <p class="mt-1">
          {{
            authorized || refreshToken
              ? t('DescriptionLoggedindropbox')
              : t('DescriptionLogindropbox')
          }}
        </p>
      </div>
    </template>
    <template #file>
      <v-text-field
        append-icon="mdi-file-document"
        class="mt-2"
        :value="bookmark_file"
        :rules="[validateBookmarksFile]"
        :label="t('LabelBookmarksfile')"
        :hint="t('DescriptionBookmarksfiledropbox')"
        :persistent-hint="true"
        @input="$emit('update:bookmark_file', $event)" />
    </template>
    <template #encryption>
      <OptionPassphrase
        :value="password"
        @input="$emit('update:password', $event)" />
    </template>
  </OptionsLayout>
</template>

<script>
import { commonOptionProps, fileOptionProps } from './optionProps'
import OptionsLayout from './OptionsLayout'
import OptionPassphrase from './OptionPassphrase'

export default {
  name: 'OptionsDropbox',
  components: { OptionsLayout, OptionPassphrase },
  inheritAttrs: false,
  props: {
    ...commonOptionProps,
    ...fileOptionProps,
    username: { type: String, default: '' },
    password: { type: String, default: '' },
    refreshToken: { type: String, default: '' },
  },
  data() {
    return {
      authorized: false,
    }
  },
  methods: {
    validateBookmarksFile(path) {
      return !path.includes('/')
    },
    async authenticate() {
      const DropboxAdapter = (await import('../../lib/adapters/Dropbox'))
        .default
      const { refresh_token, username } = await DropboxAdapter.authorize()
      if (refresh_token) {
        this.authorized = true
        this.$emit('update:refreshToken', refresh_token)
        this.$emit('update:username', username)
      }
    },
  },
}
</script>
