// Presentation only. A missing stylesheet must leave the original controls in place.
const root = document.documentElement
const key = 'ippatsu.portal.appearance.v1'
const themes = new Map([
  ['light','シンプル・ライト'], ['dark','シンプル・ダーク'],
  ['mist','朝霧の山'], ['steel','鋼と朱'], ['night','夜の稜線'], ['forest','森の当番'],
  ['atlas','山の地図帳'], ['waves','旭の波'], ['bloom','花の里'],
  ['survey','測量図'], ['tram','夕暮れの索道'], ['type','群青と白']
])
const find = s => document.querySelector(s)
function el(tag,text,cls) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (cls) node.className = cls
  return node
}
// Do not send storage events to legacy editors. They rerender pending fields on any such event.
function preference(value) {
  return new Promise((resolve,reject) => {
    const open = indexedDB.open(key,1)
    open.onupgradeneeded = () => open.result.createObjectStore('preferences')
    open.onerror = open.onblocked = () => reject()
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('preferences',value?'readwrite':'readonly')
      const store = tx.objectStore('preferences')
      const request = value ? store.put(value,'theme') : store.get('theme')
      tx.oncomplete = () => resolve(themes.has(request.result)?request.result:'light')
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}
let chosen = 'light'
let dialog, entry
function show(id) {
  root.dataset.look = id
  if (entry) entry.textContent = 'テーマを変更　›'
  for (const b of dialog?.querySelectorAll('[data-option]') || []) {
    b.setAttribute('aria-pressed', String(b.dataset.option === id))
  }
}
function menu(panel) {
  const toggle = find('#portal-menu-btn')
  entry = el('button','','portal-menu-item look-entry')
  entry.type = 'button'
  entry.setAttribute('role','menuitem')
  entry.setAttribute('aria-haspopup','dialog')
  panel.prepend(entry)
  dialog = el('dialog','','look-dialog')
  dialog.setAttribute('aria-labelledby','look-title')
  const title = el('h2','テーマを変更')
  title.id = 'look-title'
  const grid = el('div','','look-grid')
  for (const [id,label] of themes) {
    const b = el('button',label)
    b.type = 'button'
    b.dataset.option = id
    b.onclick = () => show(id)
    grid.append(b)
  }
  const cancel = el('button','取消')
  const ok = el('button','決定','look-apply')
  const footer = el('footer')
  footer.append(cancel,ok)
  dialog.append(title,el('p','ログイン不要。このブラウザで次回も同じテーマを使います。'),grid,footer)
  document.body.append(dialog)
  entry.onclick = () => {
    if (!panel.hidden) toggle.click()
    dialog.showModal()
    dialog.scrollTop = 0
  }
  dialog.onclose = () => {
    show(chosen)
    toggle.focus({preventScroll:true})
  }
  cancel.onclick = () => dialog.close()
  ok.onclick = async () => {
    chosen = root.dataset.look
    try { await preference(chosen) }
    catch { window.alert('ブラウザに保存できません。今のページだけに反映します。') }
    dialog.close()
  }
}
function navigation() {
  const body = document.body
  const form = body.hasAttribute('data-ledger-input')
  const mode = form ? 'input' : body.dataset.shareView || 'day'
  const query = new URLSearchParams(location.search)
  const config = form ? null : JSON.parse(find('#shared-ledger-config')?.textContent || 'null')
  const date = form ? query.get('date') : config?.date
  if (!/^\d{6}$/.test(date) || !find('body>header')) return
  const scope = ['input','instructions'].includes(mode)
  const cs = scope ? query.get('management_no') : ''
  const valid = /^\d+$/.test(cs)
  const base = new URL('../../../share/'+date+'/',import.meta.url)
  const bar = el('nav','','field-nav')
  bar.setAttribute('aria-label','現場のページ')
  const line = el('div','','field-line')
  const tabs = el('div','','field-tabs')
  function link(label,path,active=false) {
    const a = el('a',label)
    if (active) a.setAttribute('aria-current','page')
    else {
      a.href = new URL(path,base).href
      if (form) {
        a.target = '_blank'
        a.rel = 'noopener'
        a.setAttribute('aria-label',label+'（別タブ）')
      }
    }
    return a
  }
  const day = './'+(valid ? '#case-'+cs : '')
  const daily = 'daily/'+(valid ? '#case-'+cs : '')
  const instruction = 'instructions/?management_no='+cs
  const fromDaily = mode==='instructions' && document.referrer &&
    new URL(document.referrer).href.split(/[?#]/)[0] === new URL('daily/',base).href
  line.append(scope ? link(fromDaily?'← 離隔表に戻る':'← 日別に戻る', fromDaily?daily:day)
    : mode==='daily' ? link('← 日別に戻る',day) : el('span','日別の共有'),
    link('ポータルTOP','../../portal/'))
  const stamp = el('strong', '20'+date.slice(0,2)+'年'+Number(date.slice(2,4))+'月'+Number(date.slice(4))+'日')
  const name = el('span','','field-name')
  stamp.append(name)
  if (scope && valid) {
    tabs.append(link('指示書',instruction,mode==='instructions'))
    if (form) tabs.append(link('台帳入力','',true))
    else {
      // Reuse the existing URL, including its pinned UI version, only after the case resolves.
      const original = find('#ledger-input-top')
      if (!original) return
      const edit = link('台帳入力','',true)
      edit.removeAttribute('aria-current')
      const update = () => {
        const url = new URL(original.href,location.href)
        const ready = url.origin===location.origin && url.pathname.endsWith('/shared-ledger/input.html') &&
          url.searchParams.get('date')===date && url.searchParams.get('management_no')===cs
        if (ready) edit.href=url.href
        else edit.removeAttribute('href')
        edit.setAttribute('aria-disabled',String(!ready))
      }
      new MutationObserver(update).observe(original,{attributes:true,attributeFilter:['href']})
      update()
      tabs.append(edit)
    }
    const label = config?.cases.find(c=>c.cs===cs)?.label
    const labelNode = find('#case-label')
    const refreshName = () => {name.textContent = label || labelNode?.textContent || cs}
    if (labelNode) new MutationObserver(refreshName).observe(labelNode,{childList:true,subtree:true})
    refreshName()
    if (config?.cases.length>1) {
      const select = el('select')
      select.setAttribute('aria-label','現場を切り替える')
      for (const item of config.cases) select.add(new Option(item.label,item.cs))
      select.value = cs
      select.onchange = () => {
        if (find('[data-base-correction-pending=true]')) {
          select.value=cs
          window.alert('訂正の作業を終えてから切り替えてください。')
          return
        }
        location.assign(new URL('instructions/?management_no='+encodeURIComponent(select.value),base))
      }
      stamp.replaceChild(select,name)
    }
  } else if (!scope) {
    tabs.append(link('日別の共有',day,mode==='day'),link('日次離隔表',daily,mode==='daily'))
  } else return
  if (mode==='day') {
    // Keep the generated, versioned case links intact. Only move the existing group on screen.
    const screen = matchMedia('screen')
    for (const footer of document.querySelectorAll('article.card .note-panel > .photo-ledger-input-footer')) {
      const panel = footer.parentElement
      const actions = panel.closest('article.card').querySelector('.card-actions')
      if (!actions || footer.querySelectorAll('a[href]').length!==2) continue
      const marker = document.createComment('case actions')
      footer.before(marker)
      const place = () => screen.matches ? actions.before(footer) : marker.after(footer)
      screen.addEventListener('change',place)
      place()
    }
    line.firstChild.replaceWith(stamp)
    bar.append(line,tabs)
  } else bar.append(line,stamp,tabs)
  if (mode==='daily'||mode==='instructions') bar.append(el('small','閲覧用。台帳で保存した内容を表示します。'))
  if (form) bar.append(el('small','入力を残すため、移動先は別タブで開きます。'))
  find('body>header').before(bar)
  body.dataset.fieldNav = mode
  if (mode==='daily') {
    let first = true
    function anchors() {
      for (const item of document.querySelectorAll('.ledger-view[data-management-no]')) {
        item.id = 'case-'+item.dataset.managementNo
      }
      const target = document.getElementById(location.hash.slice(1))
      if (first && target?.matches('.ledger-view')) {
        first = false
        target.scrollIntoView()
      }
    }
    new MutationObserver(anchors).observe(find('main'),{childList:true,subtree:true})
    anchors()
  }
  if (form) {
    const saved = find('#instructions-link')
    if (saved) {
      saved.target='_blank'
      saved.rel='noopener'
    }
    // Set keyboard hints only. Range inputs still accept dashes and commas.
    const keyboard = () => {
      for (const field of document.querySelectorAll('input:not([inputmode])')) {
        if (field.matches('#designNo,[data-field="date"],[data-field="no"],[type=number][step="1"]')) field.inputMode='numeric'
        else if (field.matches('#clearanceM,[type=number][step="any"]')) field.inputMode='decimal'
      }
    }
    new MutationObserver(keyboard).observe(find('main'),{childList:true,subtree:true})
    keyboard()
  }
}
const style = el('link')
style.rel = 'stylesheet'
style.href = new URL('./portal.css?v=261215b', import.meta.url).href
style.onload = () => {
  show(chosen)
  const panel = find('#portal-menu-panel')
  if (panel && find('#portal-menu-btn')) menu(panel)
  else navigation()
  show(chosen)
  const sync = async () => {
    try {
      const id = await preference()
      if (!dialog?.open) show(chosen=id)
    } catch { /* Storage may be unavailable in private browsing. */ }
  }
  sync()
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) sync()})
  addEventListener('pageshow',e=>{if(e.persisted) sync()})
}
document.head.append(style)
