import { useEffect, useState } from 'react'

const DB = 'virashop-studio-v1'
const prefix = 'vs-demo:'
export function pref(key, def) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key) ?? 'null') ?? def
  } catch {
    return def
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function usePref(key, def) {
  const [value, setValue] = useState(() => pref(key, def))
  useEffect(() => {
    save(key, value)
  }, [key, value])
  return [value, setValue]
}
let dbPromise
function connect() {
  if (!dbPromise)
    dbPromise = new Promise((res, rej) => {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => {
        req.result.createObjectStore('files')
      }
      req.onsuccess = () => res(req.result)
      req.onblocked = () => rej(new Error('本地数据库被占用'))
      req.onerror = () => rej(req.error)
    })
  return dbPromise
}
const fallback = new Map()
async function access(mode, fn) {
  const db = await connect()
  return new Promise((res, rej) => {
    const tx = db.transaction('files', mode)
    const req = fn(tx.objectStore('files'))
    tx.oncomplete = () => res(req.result)
    tx.onerror = () => rej(tx.error)
    tx.onabort = () => rej(tx.error || new Error('本次写入被取消'))
  })
}
export async function putFile(id, file) {
  try {
    await access('readwrite', (db) => db.put(file, id))
    return true
  } catch {
    fallback.set(id, file)
    return false
  }
}
export async function getFile(id) {
  return fallback.get(id) || (await access('readonly', (db) => db.get(id)).catch(() => undefined))
}
export async function removeFile(id) {
  fallback.delete(id)
  await access('readwrite', (db) => db.delete(id)).catch(() => {})
}
export function useFile(id) {
  const [src, set] = useState(null)
  useEffect(() => {
    let active = true,
      url
    if (id)
      getFile(id).then((file) => {
        if (!active) return
        if (file) url = URL.createObjectURL(file)
        set({ id, url: url || '' })
      })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  return id && id === src?.id ? src.url : null
}
export function download(url, name) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
}
export function downloadText(body, name) {
  const u = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
  download(u, name)
  setTimeout(() => URL.revokeObjectURL(u), 6000)
}
export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const el = document.createElement('textarea')
    el.value = value
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.opacity = '0'
    ;(document.querySelector('dialog[open]') || document.body).append(el)
    el.select()
    const ok = document.execCommand('copy')
    el.remove()
    return ok
  }
}
export function friendlyDate(value) {
  return new Date(value).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
