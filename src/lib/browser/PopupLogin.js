/* global chrome */
import browser from '../browser-api'
import { loginNextcloud } from './NextcloudLogin'
import { i18n } from '../native/I18n'

const PORT = 'floccus-profile-setup'

// Opening a provider's login page closes the toolbar popup. Only the login
// runs in the background. The popup still owns the form and creates the profile.
async function authorize({ adapter, server }, isRunning) {
  if (adapter === 'nextcloud-bookmarks') return loginNextcloud(server, isRunning)
  const Adapter = adapter === 'google-drive'
    ? (await import('../adapters/GoogleDrive')).default
    : (await import('../adapters/Dropbox')).default
  const result = await Adapter.authorize()
  if (!result?.refresh_token) throw new Error()
  return { username: result.username, refreshToken: result.refresh_token }
}

export function listenForPopupLogin() {
  let popup
  let pending
  let expiry
  let keepAlive

  function reset() {
    clearTimeout(expiry)
    clearInterval(keepAlive)
    pending = null
  }

  function deliver() {
    if (!popup || !pending) return
    try {
      popup.postMessage(pending)
      if (!pending.waiting) reset()
    } catch {
      // The provider may have taken focus just before the port disconnected.
      popup = null
    }
  }

  async function start({ adapter, label, server }) {
    if (!['nextcloud-bookmarks', 'google-drive', 'dropbox'].includes(adapter)) return
    reset()
    const request = { adapter, label, server, waiting: true }
    pending = request
    deliver()
    const current = () => pending === request
    // Keep a long Nextcloud poll alive while the popup is closed.
    keepAlive = setInterval(() => browser.tabs.getCurrent(), 20000)
    expiry = setTimeout(() => {
      if (popup) {
        request.waiting = false
        request.error = i18n.getMessage('DescriptionLoginFailed')
        deliver()
      }
      reset()
    }, 10 * 60 * 1000)
    try {
      const result = await authorize(request, current)
      if (current()) request.result = result
    } catch {
      if (current()) request.error = i18n.getMessage('DescriptionLoginFailed')
    }
    if (!current()) return
    clearInterval(keepAlive)
    clearTimeout(expiry)
    request.waiting = false
    // Hold the result only in memory until the popup takes it, never on disk.
    expiry = setTimeout(reset, 60000)
    deliver()
    if (!pending) return
    try {
      await (browser.action || browser.browserAction).openPopup()
    } catch {
      // Browsers requiring a gesture can resume when the toolbar icon is clicked.
    }
  }

  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== PORT || port.sender?.id !== chrome.runtime.id ||
        port.sender.tab || port.sender.url?.split('#')[0] !== chrome.runtime.getURL('dist/html/options.html')) return
    popup = port
    port.onDisconnect.addListener(() => {
      if (popup === port) popup = null
    })
    port.onMessage.addListener(message => {
      if (popup !== port) return
      if (message.cancel) reset()
      else start(message)
    })
    deliver()
  })
}

export function connectPopupLogin(receive) {
  function connect() {
    const connection = chrome.runtime.connect({ name: PORT })
    connection.onMessage.addListener(receive)
    connection.onDisconnect.addListener(() => {
      if (port === connection) port = null
    })
    return connection
  }
  let port = connect()
  return message => {
    if (!port) port = connect()
    port.postMessage(message)
  }
}
