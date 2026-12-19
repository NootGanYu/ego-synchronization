<template>
  <div class="sync-target">
    <div>
      <div
        class="text-h6"
        role="heading"
        aria-level="3">
        {{ t('LabelLocaltarget') }}
      </div>
      <div class="caption">
        {{ t('DescriptionLocaltarget') }}
      </div>
      <v-radio-group
        v-model="mode"
        column>
        <v-radio value="folder">
          <template #label>
            {{ t('LabelLocalfolder') }}
            <v-text-field
              v-model="path"
              class="ms-2"
              readonly
              hide-details
              :aria-label="t('LabelLocalfolder')"
              @keydown.enter.prevent="onTriggerFinder"
              @keydown.space.prevent="onTriggerFinder"
              @click="onTriggerFinder">
              <template #append>
                <v-icon
                  color="blue darken-1"
                  aria-hidden="true"
                  @click="onTriggerFinder">
                  mdi-folder
                </v-icon>
              </template>
            </v-text-field>
          </template>
        </v-radio>
        <div class="caption ms-8 mb-6">
          {{ t('DescriptionLocalfolder') }}
        </div>
        <v-radio
          :label="t('LabelSyncTabs')"
          value="tabs" />
        <div
          v-if="mode === 'tabs'"
          class="caption ms-8 mb-2">
          {{ t('DescriptionSyncTabs') }}
        </div>
        <v-switch
          v-if="mode === 'tabs'"
          :input-value="ignorePinnedTabs"
          :aria-label="t('LabelIgnorePinnedTabs')"
          :label="t('LabelIgnorePinnedTabs')"
          :hint="t('DescriptionIgnorePinnedTabs')"
          :persistent-hint="true"
          dense
          class="ms-8 mt-0 mb-2"
          @change="$emit('update:ignorePinnedTabs', Boolean($event))" />
      </v-radio-group>
    </div>
    <v-dialog
      v-model="finder"
      max-width="600"
      :style="{height: '500px'}">
      <v-card>
        <v-row
          no-gutters
          class="folder-header">
          <v-col class="flex-grow-1">
            <v-card-title class="folder-title">
              {{ t('LabelLocalfolder') }}
            </v-card-title>
          </v-col>
          <v-col class="flex-grow-0">
            <v-btn
              color="primary"
              class="ma-2"
              :disabled="!activeFolders.length"
              @click="onSave">
              {{ t('LabelSelect') }}
            </v-btn>
          </v-col>
        </v-row>
        <v-treeview
          v-if="folders.length"
          class="pa-4"
          activatable
          :item-text="'title'"
          :item-key="'id'"
          :active.sync="activeFolders"
          :open.sync="openFolders"
          :items="folders"
          dense>
          <template #prepend="{ open }">
            <v-icon aria-hidden="true">
              {{ open ? 'mdi-folder-open' : 'mdi-folder' }}
            </v-icon>
          </template>
          <template #label="{item}">
            {{ item.title || t(item.parentId ? 'LabelUntitledfolder' : 'LabelRootfolder') }}
          </template>
        </v-treeview>
        <v-progress-circular
          v-else
          color="primary"
          indeterminate
          class="ma-8" />
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { isVivaldi } from '../../lib/browser/BrowserDetection'

export default {
  name: 'OptionSyncFolder',
  props: {
    value: { type: String, default: undefined },
    ignorePinnedTabs: { type: Boolean, default: false },
  },
  data() {
    return {
      activeFolders: [],
      openFolders: [],
      previousFolder: null,
      path: '',
      mode: 'folder',
      finder: false,
      folders: [],
    }
  },
  watch: {
    value() {
      this.updatePath()
    },
    finder(open) {
      if (!open && this.value === 'tabs') this.mode = 'tabs'
    },
    mode() {
      if (this.mode === 'tabs' && this.value !== 'tabs') {
        this.previousFolder = this.value
        this.$emit('input', 'tabs')
      }
      if (this.mode === 'folder' && this.value === 'tabs') {
        if (this.previousFolder) {
          this.$emit('input', this.previousFolder)
        } else {
          // Keep the current target until the user actually picks a folder.
          this.onTriggerFinder()
        }
      }
    }
  },
  created() {
    this.updatePath()
  },
  methods: {
    async updatePath() {
      if (this.value === 'tabs') {
        this.mode = 'tabs'
        this.path = this.t('LabelSelectfolder')
        return
      }
      this.mode = 'folder'
      const localRoot = this.value
      if (!localRoot) {
        this.path = this.t('LabelSelectfolder')
        return
      }
      const BrowserTree = (await import('../../lib/browser/BrowserTree')).default
      const browser = (await import('../../lib/browser-api')).default
      const path = await BrowserTree.getPathFromLocalId(localRoot)
      if (localRoot !== this.value) return
      this.path = path === browser.i18n.getMessage('LabelFolderNotFound')
        ? this.t('LabelFolderNotFound')
        : path + '/'
    },
    async onTriggerFinder() {
      if (this.finder) return
      this.activeFolders = this.value && this.value !== 'tabs' ? [this.value] : []
      this.finder = true
      const browser = (await import('../../lib/browser-api')).default
      this.folders = this.filterOutBookmarks(await isVivaldi() ? await browser.bookmarks.getSubTree('1') : await browser.bookmarks.getTree())
      this.openFolders = [this.folders[0].id]
    },
    filterOutBookmarks(children) {
      return children.filter(item => {
        if (item.children) {
          item.children = this.filterOutBookmarks(item.children)
        }
        return !item.url
      })
    },
    onSave() {
      this.finder = false
      this.$emit('input', this.activeFolders[0])
    }
  }
}
</script>

<style scoped>
.folder-header {
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 1;
  background: white;
  border-bottom: 1px solid var(--line);
}

.folder-title {
  font-size: 16px;
  font-weight: 600;
}
</style>
