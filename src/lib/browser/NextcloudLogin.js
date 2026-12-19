import browser from '../browser-api'
import { i18n } from '../native/I18n'

export async function loginNextcloud(rootUrl, isRunning) {
  let res = await fetch(`${rootUrl}/index.php/login/v2`, {method: 'POST', headers: {'User-Agent': 'Floccus bookmarks sync'}})
  if (res.status !== 200 || !isRunning()) {
    throw new Error(i18n.getMessage('LabelLoginFlowError'))
  }
  let json = await res.json()
  const endpoint = json.poll.endpoint
  const token = json.poll.token
  await browser.tabs.create({ url: json.login })
  do {
    await new Promise(resolve => setTimeout(resolve, 1000))
    if (!isRunning()) throw new Error(i18n.getMessage('LabelLoginFlowError'))
    res = await fetch(endpoint, {
      method: 'POST',
      body: `token=${token}`,
      headers: {'Content-type': 'application/x-www-form-urlencoded'},
      redirect: 'manual'
    })
    try {
      json = await res.json()
    } catch (e) {
      res = { status: 404 }
    }
  } while (res.status === 404 && isRunning())

  if (res.status !== 200) {
    throw new Error(i18n.getMessage('LabelLoginFlowError'))
  }
  return {username: json.loginName, password: json.appPassword}
}
