// A classic head script starts the existing IndexedDB read before any screen CSS.
// No storage events, no application or case data, no dependency on the ledger API.
(() => {
  if (window.ippatsuLook) return
  const root = document.documentElement
  const section = document.currentScript?.dataset.sectionLook
  if (section) root.dataset.lookPage = section
  const key = 'ippatsu.portal.appearance.v1'
  const themes = new Map([
    ['light','シンプル・ライト'], ['dark','シンプル・ダーク'],
    ['mist','朝霧の山'], ['steel','鋼と朱'], ['night','夜の稜線'], ['forest','森の当番'],
    ['atlas','山の地図帳'], ['waves','旭の波'], ['bloom','花の里'],
    ['survey','測量図'], ['tram','夕暮れの索道'], ['type','群青と白']
  ])
  // Do not send storage events to legacy editors. They rerender pending fields on any such event.
  function preference(value) {
    return new Promise((resolve,reject) => {
      const open = indexedDB.open(key,1)
      open.onupgradeneeded = () => open.result.createObjectStore('preferences')
      let blocked = false
      open.onerror = () => reject(open.error)
      open.onblocked = () => { blocked = true; reject() }
      open.onsuccess = () => {
        const db = open.result
        if (blocked) { db.close(); return }
        let tx
        try {
          tx = db.transaction('preferences',value?'readwrite':'readonly')
        } catch (error) {
          db.close()
          reject(error)
          return
        }
        const store = tx.objectStore('preferences')
        const request = value ? store.put(value,'theme') : store.get('theme')
        tx.oncomplete = () => resolve(value || (themes.has(request.result) ? request.result : 'light'))
        tx.onabort = () => reject(tx.error)
        db.close()
      }
    })
  }
  // Defer the first visible frame only while the preference is unresolved. A
  // locked database must never prevent access to the page or lose a later edit.
  let timer
  let version = 0
  let previewing = false
  function apply(id) {
    clearTimeout(timer)
    root.dataset.look = id
    root.removeAttribute('data-look-pending')
  }
  async function refresh() {
    if (previewing) return
    const ticket = ++version
    const id = await preference().catch(() => root.dataset.look || 'light')
    if (ticket === version) apply(id)
  }
  function start() {
    if (previewing) return
    root.setAttribute('data-look-pending', '')
    clearTimeout(timer)
    timer = setTimeout(() => apply(root.dataset.look || 'light'), 900)
    refresh()
  }
  start()
  // Other tabs can pick a new look while a page is open. Exchange only an
  // invalidation signal; a preview is never persisted or sent to other tabs.
  let channel
  function listen() {
    if (channel) return
    try {
      channel = new BroadcastChannel(key)
      channel.onmessage = refresh
    } catch { /* visibilitychange and pageshow also read the saved choice. */ }
  }
  listen()
  window.ippatsuLook = {
    themes,
    preview(id) {
      ++version
      previewing = true
      apply(id)
    },
    finish(id) {
      ++version
      previewing = false
      apply(id)
    },
    async save(id) {
      await preference(id)
      channel?.postMessage('changed')
    },
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  addEventListener('pagehide', e => {
    // A message to a frozen page evicts it from the back/forward cache.
    // Release the subscription until pageshow can read the saved choice again.
    channel?.close()
    channel = undefined
    if (e.persisted && !previewing) {
      ++version
      root.setAttribute('data-look-pending', '')
    }
  })
  addEventListener('pageshow', e => {
    if (!e.persisted) return
    listen()
    start()
  })
})()
