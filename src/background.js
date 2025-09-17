// Background service worker for JAS

const DEFAULT_SETTINGS = {
  width: 1280,
  height: 720,
  saveFolder: 'JAS',
  hotkey: 'Ctrl+Shift+Z', // Used by content script custom listener
}

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    const existing = await chrome.storage.sync.get([
      'width',
      'height',
      'saveFolder',
      'hotkey',
    ])
    const toSet = {}
    if (typeof existing.width !== 'number') toSet.width = DEFAULT_SETTINGS.width
    if (typeof existing.height !== 'number')
      toSet.height = DEFAULT_SETTINGS.height
    if (typeof existing.saveFolder !== 'string')
      toSet.saveFolder = DEFAULT_SETTINGS.saveFolder
    if (typeof existing.hotkey !== 'string')
      toSet.hotkey = DEFAULT_SETTINGS.hotkey
    if (Object.keys(toSet).length) await chrome.storage.sync.set(toSet)
  } catch (err) {
    console.error('Init defaults failed', err)
  }
  await setRuntimeIcon()
})

chrome.runtime.onStartup.addListener(async () => {
  await setRuntimeIcon()
})

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'save-job') {
    await handleSaveFromActiveTab()
  }
})

chrome.action.onClicked.addListener(async () => {
  await handleSaveFromActiveTab()
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'trigger-save') {
    handleSaveFromActiveTab()
      .then(() => sendResponse({ ok: true }))
      .catch((e) => {
        console.error(e)
        sendResponse({ ok: false, error: String(e) })
      })
    return true // async
  }
  return undefined
})

async function handleSaveFromActiveTab() {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  })
  if (!activeTab || !activeTab.id) return

  const settings = await chrome.storage.sync.get([
    'width',
    'height',
    'saveFolder',
  ])
  const width = normalizeDim(settings.width, DEFAULT_SETTINGS.width)
  const height = normalizeDim(settings.height, DEFAULT_SETTINGS.height)
  const saveFolder =
    typeof settings.saveFolder === 'string' && settings.saveFolder.trim()
      ? settings.saveFolder.trim()
      : DEFAULT_SETTINGS.saveFolder
  const safeSaveFolder = sanitizePath(saveFolder)

  const dataUrl = await chrome.tabs.captureVisibleTab(activeTab.windowId, {
    format: 'png',
  })
  const resizedDataUrl = await resizeInContent(
    activeTab.id,
    dataUrl,
    width,
    height
  )

  const url = activeTab.url || 'about:blank'
  const title = activeTab.title || 'job'
  const safeTitle = sanitizeFilename(title).slice(0, 80) || 'job'
  const timestamp = new Date()
  const yyyy = String(timestamp.getFullYear())
  const mm = String(timestamp.getMonth() + 1).padStart(2, '0')
  const dd = String(timestamp.getDate()).padStart(2, '0')
  const hh = String(timestamp.getHours()).padStart(2, '0')
  const mi = String(timestamp.getMinutes()).padStart(2, '0')
  const ss = String(timestamp.getSeconds()).padStart(2, '0')
  const dateFolder = `${yyyy}-${mm}-${dd}`

  const basePath = `${safeSaveFolder}/${dateFolder}`
  const baseName = `${safeTitle} - ${Date.now()}`

  // Save screenshot
  await chrome.downloads.download({
    url: resizedDataUrl,
    filename: `${basePath}/${baseName}.png`,
    saveAs: false,
    conflictAction: 'uniquify',
  })

  // Save job info as plain text: safeTitle and URL separated by a newline
  const infoText = `${safeTitle}\n${url}\n`
  const linkDataUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(
    infoText
  )}`
  await chrome.downloads.download({
    url: linkDataUrl,
    filename: `${basePath}/${baseName}.txt`,
    saveAs: false,
    conflictAction: 'uniquify',
  })
}

function normalizeDim(value, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return fallback
  return Math.round(n)
}

function sanitizeFilename(name) {
  return name
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

function sanitizePath(path) {
  return (
    String(path || '')
      .split(/[\\/]+/)
      .map(sanitizeFilename)
      .filter(Boolean)
      .join('/') || 'JAS'
  )
}

async function resizeInContent(tabId, dataUrl, width, height) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      type: 'resize-image',
      dataUrl,
      width,
      height,
    })
    if (response && response.dataUrl) return response.dataUrl
    return dataUrl
  } catch (e) {
    console.warn('Resize via content failed; falling back to original image', e)
    return dataUrl
  }
}

async function setRuntimeIcon() {
  try {
    const sizes = [16, 24, 32]
    const imageDataMap = {}
    for (const size of sizes) {
      const off = new OffscreenCanvas(size, size)
      const ctx = off.getContext('2d')
      // Background
      ctx.fillStyle = '#1a73e8'
      ctx.fillRect(0, 0, size, size)
      // Foreground letter
      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${Math.round(
        size * 0.72
      )}px system-ui, -apple-system, Segoe UI, Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('J', size / 2, size / 2 + Math.round(size * 0.06))
      imageDataMap[size] = ctx.getImageData(0, 0, size, size)
    }
    await chrome.action.setIcon({ imageData: imageDataMap })
  } catch (e) {
    console.warn('Failed to set runtime icon', e)
  }
}
