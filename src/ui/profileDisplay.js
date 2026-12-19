import PathHelper from '../lib/PathHelper'
import { i18n } from '../lib/native/I18n'
import browser from '../lib/browser-api'

const services = {
  webdav: 'WebDAV',
  'nextcloud-folders': 'Nextcloud',
  'nextcloud-bookmarks': 'Nextcloud',
  'google-drive': 'Google Drive',
  dropbox: 'Dropbox',
  git: 'Git',
  linkwarden: 'Linkwarden',
  karakeep: 'Karakeep',
  s3: 'S3',
}

export function serviceName(type) {
  return services[type] || type
}

// Localize the display only. The stored browser path is also used by sync.
export function profileTitle({ data, fullPath }) {
  if (data.localRoot === 'tabs') return i18n.getMessage('LabelTabs')
  if (!data.localRoot || fullPath === browser.i18n.getMessage('LabelFolderNotFound')) {
    return i18n.getMessage('LabelFolderNotFound')
  }
  const parts = PathHelper.pathToArray(fullPath || i18n.getMessage('LabelRootfolder'))
  return parts[parts.length - 1] || i18n.getMessage('LabelUntitledfolder')
}
