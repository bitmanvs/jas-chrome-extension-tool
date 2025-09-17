const DEFAULTS = {
  width: 1280,
  height: 720,
  saveFolder: 'JAS',
  hotkey: 'Ctrl+Shift+Z',
}

const els = {
  width: document.getElementById('width'),
  height: document.getElementById('height'),
  hotkey: document.getElementById('hotkey'),
  record: document.getElementById('record'),
  saveFolder: document.getElementById('saveFolder'),
  form: document.getElementById('form'),
  reset: document.getElementById('reset'),
}

init()

function init() {
  load()
  els.form.addEventListener('submit', onSave)
  els.reset.addEventListener('click', onReset)
  els.record.addEventListener('click', onRecordHotkey)
}

function load() {
  chrome.storage.sync.get(
    ['width', 'height', 'saveFolder', 'hotkey'],
    (res) => {
      els.width.value =
        Number.isFinite(res.width) && res.width > 0 ? res.width : DEFAULTS.width
      els.height.value =
        Number.isFinite(res.height) && res.height > 0
          ? res.height
          : DEFAULTS.height
      els.saveFolder.value =
        typeof res.saveFolder === 'string' && res.saveFolder.trim()
          ? res.saveFolder
          : DEFAULTS.saveFolder
      els.hotkey.value =
        typeof res.hotkey === 'string' && res.hotkey.trim()
          ? res.hotkey
          : DEFAULTS.hotkey
    }
  )
}

function onSave(e) {
  e.preventDefault()
  const width = clampInt(els.width.value, 1, 100000) || DEFAULTS.width
  const height = clampInt(els.height.value, 1, 100000) || DEFAULTS.height
  const saveFolder = sanitizePath(els.saveFolder.value) || DEFAULTS.saveFolder
  const hotkey = (els.hotkey.value || DEFAULTS.hotkey).trim()
  chrome.storage.sync.set({ width, height, saveFolder, hotkey }, () => {
    showSaved()
  })
}

function onReset() {
  chrome.storage.sync.set({ ...DEFAULTS }, () => load())
}

function onRecordHotkey() {
  els.hotkey.value = ''
  els.hotkey.focus()
  const handler = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const parts = []
    if (e.ctrlKey) parts.push('Ctrl')
    if (e.shiftKey) parts.push('Shift')
    if (e.altKey) parts.push('Alt')
    if (e.metaKey) parts.push('Command')
    const key = prettyKey(e.key)
    if (key) parts.push(key)
    els.hotkey.value = parts.join('+')
    document.removeEventListener('keydown', handler, true)
  }
  document.addEventListener('keydown', handler, true)
}

function clampInt(val, min, max) {
  const n = Math.round(Number(val))
  if (!Number.isFinite(n)) return undefined
  return Math.min(Math.max(n, min), max)
}

function sanitizePath(path) {
  if (!path) return ''
  return String(path)
    .replace(/^[\\/]+/, '')
    .replace(/\.+[\\/]/g, '')
    .replace(/[\\:*?"<>|]/g, '-')
    .trim()
}

function prettyKey(k) {
  if (!k) return ''
  const lower = String(k).toLowerCase()
  const map = {
    ' ': 'Space',
    escape: 'Esc',
    arrowup: 'ArrowUp',
    arrowdown: 'ArrowDown',
    arrowleft: 'ArrowLeft',
    arrowright: 'ArrowRight',
    enter: 'Enter',
  }
  if (map[lower]) return map[lower]
  if (lower.length === 1) return lower.toUpperCase()
  return k
}

function showSaved() {
  els.save?.classList.add('pulse')
  setTimeout(() => els.save?.classList.remove('pulse'), 600)
}
