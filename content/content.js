// Content script for JAS

let cachedSettings = {
  hotkey: 'Ctrl+Shift+Z',
}

init()

function init() {
  chrome.storage.sync.get(['hotkey'], (res) => {
    if (typeof res.hotkey === 'string' && res.hotkey.trim()) {
      cachedSettings.hotkey = res.hotkey.trim()
    }
  })

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.hotkey) {
      const value = changes.hotkey.newValue
      if (typeof value === 'string' && value.trim()) {
        cachedSettings.hotkey = value.trim()
      }
    }
  })

  window.addEventListener(
    'keydown',
    (e) => {
      if (matchesHotkey(e, cachedSettings.hotkey)) {
        chrome.runtime.sendMessage({ type: 'trigger-save' })
      }
    },
    true
  )
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'resize-image') {
    resizeDataUrl(message.dataUrl, message.width, message.height)
      .then((dataUrl) => sendResponse({ dataUrl }))
      .catch((e) => {
        console.error('Resize failed', e)
        sendResponse({ dataUrl: message.dataUrl })
      })
    return true
  }
  return undefined
})

function matchesHotkey(event, combo) {
  if (!combo) return false
  const expected = parseCombo(combo)
  if (!expected) return false
  const key = normalizeKey(event.key)
  if (!key) return false
  if (!!expected.ctrl !== !!event.ctrlKey) return false
  if (!!expected.shift !== !!event.shiftKey) return false
  if (!!expected.alt !== !!event.altKey) return false
  if (!!expected.meta !== !!event.metaKey) return false
  return expected.key === key
}

function parseCombo(combo) {
  const parts = combo
    .split('+')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean)
  const obj = { ctrl: false, shift: false, alt: false, meta: false, key: '' }
  for (const p of parts) {
    if (p === 'ctrl' || p === 'control') obj.ctrl = true
    else if (p === 'shift') obj.shift = true
    else if (p === 'alt' || p === 'option') obj.alt = true
    else if (p === 'cmd' || p === 'command' || p === 'meta') obj.meta = true
    else obj.key = normalizeKey(p)
  }
  return obj.key ? obj : null
}

function normalizeKey(k) {
  if (!k) return ''
  const lower = String(k).toLowerCase()
  const map = {
    arrowup: 'arrowup',
    arrowdown: 'arrowdown',
    arrowleft: 'arrowleft',
    arrowright: 'arrowright',
    escape: 'escape',
    esc: 'escape',
    enter: 'enter',
    return: 'enter',
    space: ' ',
    spacebar: ' ',
    ' ': ' ',
  }
  if (map[lower]) return map[lower]
  if (lower.length === 1) return lower
  return lower
}

function resizeDataUrl(dataUrl, width, height) {
  return new Promise((resolve, reject) => {
    try {
      const img = new Image()
      img.onload = () => {
        const w =
          Number(width) > 0 ? Math.round(Number(width)) : img.naturalWidth
        const h =
          Number(height) > 0 ? Math.round(Number(height)) : img.naturalHeight
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, w, h)
        try {
          const out = canvas.toDataURL('image/png')
          resolve(out)
        } catch (err) {
          resolve(dataUrl)
        }
      }
      img.onerror = () => resolve(dataUrl)
      img.src = dataUrl
    } catch (e) {
      resolve(dataUrl)
    }
  })
}
