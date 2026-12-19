import BrowserController from '../lib/browser/BrowserController'
import { listenForPopupLogin } from '../lib/browser/PopupLogin'

const controller = new BrowserController
controller.onLoad()
listenForPopupLogin()
