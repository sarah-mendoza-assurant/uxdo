import { useEffect, useState } from 'react'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { storage } from './firebase'
import type { Attachment } from './types'

export const MAX_BYTES = 10 * 1024 * 1024
export const ACCEPT = 'image/*,application/pdf,.pdf,.doc,.docx'
export const uploadsEnabled = Boolean(storage)

const EXT_TYPES: Record<string, string> = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
}
const extOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''
/** The file's type, falling back to its extension when the browser doesn't report one. */
export const typeOf = (f: File) => f.type || EXT_TYPES[extOf(f.name)] || ''
export const isImage = (type: string) => type.startsWith('image/')
export const formatSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

/** Returns a plain-language problem with the file, or undefined if it is fine. */
export function checkFile(f: File): string | undefined {
  const t = typeOf(f)
  if (!(isImage(t) || t === EXT_TYPES.pdf || t === EXT_TYPES.doc || t === EXT_TYPES.docx)) return `“${f.name}” is not an image, PDF or Word document.`
  if (f.size > MAX_BYTES) return `“${f.name}” is larger than 10 MB.`
  return undefined
}

/** A small JPEG preview (max 480px wide) so lists load fast. Returns null if the browser can't decode the image. */
async function makeThumbnail(file: File): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 480 / bmp.width)
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.8))
  } catch { return null }
}

export async function uploadAttachment(wid: string, solutionId: string, file: File): Promise<Attachment> {
  if (!storage) throw new Error('File storage is not set up yet.')
  const id = crypto.randomUUID()
  const safe = file.name.replace(/[^\w.\- ]+/g, '_').slice(0, 80)
  const base = `workspaces/${wid}/solutions/${solutionId}/${id}`
  const type = typeOf(file)
  await uploadBytes(ref(storage, `${base}-${safe}`), file, { contentType: type })
  const att: Attachment = { id, name: file.name, type, size: file.size, path: `${base}-${safe}` }
  if (isImage(type)) {
    const thumb = await makeThumbnail(file)
    if (thumb) {
      await uploadBytes(ref(storage, `${base}-thumb.jpg`), thumb, { contentType: 'image/jpeg' })
      att.thumbPath = `${base}-thumb.jpg`
    }
  }
  return att
}

/** Best effort: a file that is already gone is not an error. */
export async function deleteAttachments(atts: Attachment[]) {
  if (!storage) return
  await Promise.all(atts.flatMap((a) => [a.path, a.thumbPath]).filter((p): p is string => Boolean(p))
    .map((p) => deleteObject(ref(storage!, p)).catch(() => {})))
}

const urlCache = new Map<string, Promise<string>>()
/** A download link for a stored file. Asked for fresh each time so the storage rules decide who can see it. */
export function useStorageUrl(path?: string) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!path || !storage) return
    let live = true
    let p = urlCache.get(path)
    if (!p) { p = getDownloadURL(ref(storage, path)); urlCache.set(path, p) }
    p.then((u) => live && setUrl(u)).catch(() => { urlCache.delete(path); live && setFailed(true) })
    return () => { live = false }
  }, [path])
  return { url, failed }
}
