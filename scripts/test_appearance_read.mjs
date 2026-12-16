// Run with node --test scripts/test_appearance_read.mjs. No browser data used.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../portal/assets/appearance/first-paint.js', import.meta.url), 'utf8')
const settle = () => new Promise(resolve => setImmediate(resolve))
function reader(BroadcastChannel) {
  const reads = [], events = {}, seen = []
  const root = {
    dataset: { set look(value) { seen.push(value) }, get look() { return seen.at(-1) } },
    setAttribute() { this.pending = true },
    removeAttribute() { this.pending = false },
  }
  const on = (name, fn) => { events[name] = fn }
  const window = {}
  function open() {
    const get = {}
    const tx = { objectStore: () => ({ get: () => get }) }
    const request = { result: { transaction: () => tx, close() {} } }
    reads.push(async value => {
      request.onsuccess()
      get.result = value
      tx.oncomplete()
      await settle()
    })
    return request
  }
  runInNewContext(source, {
    window, BroadcastChannel, indexedDB: {open}, document: {documentElement: root, addEventListener: on},
    addEventListener: on, setTimeout(fn) { events.timeout = fn }, clearTimeout() {},
  })
  return {api: window.ippatsuLook, root, events, reads, seen}
}

test('do not paint a temporary default before a delayed choice', async () => {
  const {root, reads, seen} = reader()
  assert.equal(root.pending, true)
  assert.deepEqual(seen, [])
  await reads[0]('dark')
  assert.equal(root.pending, false)
  assert.deepEqual(seen, ['dark'])
})

test('a later visibility read and an active preview win over older reads', async () => {
  const {api, root, reads, events, seen} = reader()
  events.visibilitychange()
  await reads[1]('night')
  await reads[0]('light')
  events.visibilitychange()
  api.preview('forest')
  await reads[2]('dark')
  assert.deepEqual(seen, ['night', 'forest'])
  api.finish('night')
  events.pagehide({persisted:true})
  assert.equal(root.pending, true)
  events.pageshow({persisted:true})
  await reads[3]('steel')
  assert.equal(root.pending, false)
  assert.equal(root.dataset.look, 'steel')
})

test('unknown preferences and a stalled database release the page', async () => {
  const invalid = reader()
  await invalid.reads[0]('retired')
  assert.equal(invalid.root.dataset.look, 'light')
  const hung = reader()
  hung.events.timeout()
  assert.equal(hung.root.pending, false)
  hung.api.preview('waves')
  hung.api.finish('waves')
  await hung.reads[0]('forest')
  assert.equal(hung.root.dataset.look, 'waves')
})

test('suspend cross-tab notifications while frozen and resubscribe once on return', async () => {
  let active = 0
  class Channel {
    constructor() { active++ }
    close() { active-- }
  }
  const {events, reads, root} = reader(Channel)
  await reads[0]('forest')
  assert.equal(active, 1)
  events.pagehide({persisted:true})
  assert.equal(active, 0)
  assert.equal(root.pending, true)
  events.pageshow({persisted:true})
  assert.equal(active, 1)
  await reads[1]('night')
  assert.equal(root.pending, false)
  assert.equal(root.dataset.look, 'night')
})
