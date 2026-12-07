import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'
import type { Attachment } from './types'

/**
 * Files live in the free Firestore database, inside the note they belong to:
 *   workspaces/{owner}/notes/{note}/files/{file}   { data: "data:...;base64,..." }
 * Images are shrunk in the browser first. PDFs and Word files are stored as they are, so they must be small.
 * (A Firestore document can hold about 1 MB.)
 */
export const MAX_DOC_BYTES = 700 * 1024
export const MAX_IMAGE_INPUT_BYTES = 25 * 1024 * 1024
export const MAX_FILES_PER_NOTE = 8
export const ACCEPT = 'image/*,application/pdf,.pdf,.doc,.docx'

const EXT_TYPES: Record<string, string> = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
}
const extOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''
export const typeOf = (f: File) => f.type || EXT_TYPES[extOf(f.name)] || ''
export const isImage = (type: string) => type.startsWith('image/')
export const formatSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

/** A plain-language problem with the file, or undefined if it is fine. */
export function checkFile(f: File): string | undefined {
  const t = typeOf(f)
  if (isImage(t)) return f.size > MAX_IMAGE_INPUT_BYTES ? `“${f.name}” is larger than 25 MB.` : undefined
  if (t === EXT_TYPES.pdf || t === EXT_TYPES.doc || t === EXT_TYPES.docx) {
    return f.size > MAX_DOC_BYTES
      ? `“${f.name}” is larger than 700 KB, which is the limit for PDF and Word files. Add it as a link instead (OneDrive, SharePoint, Google Drive).`
      : undefined
  }
  return `“${f.name}” is not an image, PDF or Word document.`
}

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(b) })

async function drawn(bmp: ImageBitmap, maxSide: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale))
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height) // transparent PNGs become white, not black
  ctx.drawImage(bmp, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', quality))
  if (!blob) throw new Error('could not compress the image')
  return blob
}

/** Shrinks an image until it fits (max 1600px, then smaller/lighter if needed). */
export async function shrinkImage(file: File, targetBytes = MAX_DOC_BYTES): Promise<{ full: Blob; thumb: Blob }> {
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file) } catch { throw new Error(`“${file.name}” could not be read. Try a PNG or JPEG.`) }
  let side = 1600, q = 0.85, full = await drawn(bmp, side, q)
  for (let i = 0; full.size > targetBytes && i < 8; i++) { side = Math.round(side * 0.8); q = Math.max(0.5, q - 0.05); full = await drawn(bmp, side, q) }
  if (full.size > targetBytes) throw new Error(`“${file.name}” is too large to store even after shrinking.`)
  return { full, thumb: await drawn(bmp, 360, 0.7) }
}

export interface Prepared { att: Attachment; data: string }

/** Turns a chosen file into its stored form: description + file contents as a data URL. */
export async function prepareAttachment(file: File): Promise<Prepared> {
  const problem = checkFile(file)
  if (problem) throw new Error(problem)
  const id = crypto.randomUUID()
  const type = typeOf(file)
  if (isImage(type)) {
    const { full, thumb } = await shrinkImage(file)
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
    return { att: { id, name, type: 'image/jpeg', size: full.size, thumb: await toDataUrl(thumb) }, data: await toDataUrl(full) }
  }
  return { att: { id, name: file.name, type, size: file.size }, data: await toDataUrl(new File([file], file.name, { type })) }
}

/** A stored file as a blob: URL the browser can open or download (browsers refuse to open data: URLs directly). */
export async function loadBlobUrl(wid: string, noteId: string, att: Attachment): Promise<string> {
  const snap = await getDoc(doc(db!, 'workspaces', wid, 'notes', noteId, 'files', att.id))
  if (!snap.exists()) throw new Error('This file is no longer available.')
  const blob = await (await fetch(snap.data().data as string)).blob()
  return URL.createObjectURL(blob)
}

/** Loads the full image for the preview, only when it is opened. */
export function useFullImage(wid: string, noteId: string, att: Attachment, enabled: boolean) {
  const [state, setState] = useState<{ url: string; error: string }>({ url: '', error: '' })
  useEffect(() => {
    if (!enabled) return
    let url = ''
    let live = true
    loadBlobUrl(wid, noteId, att).then((u) => { url = u; if (live) setState({ url: u, error: '' }) }).catch((e) => live && setState({ url: '', error: e.message }))
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [wid, noteId, att, enabled])
  return state
}
