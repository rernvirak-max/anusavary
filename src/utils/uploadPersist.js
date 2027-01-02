const DB_NAME = 'anusavary-uploads'
const STORE = 'sessions'
const VERSION = 1

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error || new Error('IndexedDB open failed'))
  })
}

async function withStore(mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const store = tx.objectStore(STORE)
    const result = fn(store)
    tx.oncomplete = () => resolve(result)
    tx.onerror = () =>
      reject(tx.error || new Error('IndexedDB transaction failed'))
  })
}

function plainSession(session) {
  return {
    id: String(session.id || ''),
    uploadId: String(session.uploadId || ''),
    fingerprint: String(session.fingerprint || ''),
    name: String(session.name || ''),
    size: Number(session.size) || 0,
    chunkSize: Number(session.chunkSize) || 0,
    totalChunks: Number(session.totalChunks) || 0,
    receivedChunks: Array.isArray(session.receivedChunks)
      ? session.receivedChunks.map(Number)
      : [],
    bytesSent: Number(session.bytesSent) || 0,
    progress: Number(session.progress) || 0,
    phase: String(session.phase || ''),
    albumId: session.albumId == null ? null : session.albumId,
    updatedAt: Date.now()
  }
}

export async function saveUploadSession(session) {
  if (!session?.id) return
  const record = plainSession(session)
  await withStore('readwrite', store => {
    store.put(record)
  })
}

export async function deleteUploadSession(id) {
  if (!id) return
  await withStore('readwrite', store => {
    store.delete(id)
  })
}

export async function listUploadSessions() {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const request = store.getAll()
    request.onsuccess = () => resolve(request.result || [])
    request.onerror = () =>
      reject(request.error || new Error('IndexedDB read failed'))
  })
}

export async function getUploadSession(id) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const request = store.get(id)
    request.onsuccess = () => resolve(request.result || null)
    request.onerror = () =>
      reject(request.error || new Error('IndexedDB read failed'))
  })
}
