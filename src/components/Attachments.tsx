import { FileText, Paperclip, X } from 'lucide-react'
import { formatSize, isImage, useStorageUrl } from '../lib/storage'
import type { Attachment } from '../lib/types'

/** An image shows as a thumbnail; a PDF or Word file shows as a file chip. Clicking opens the original in a new tab. */
export function AttachmentView({ att }: { att: Attachment }) {
  const full = useStorageUrl(att.path)
  const thumb = useStorageUrl(att.thumbPath && isImage(att.type) ? att.thumbPath : undefined)
  const img = isImage(att.type)
  const src = thumb.url || (img && !att.thumbPath ? full.url : '')
  if (img) {
    return (
      <a className="thumb" href={full.url || undefined} target="_blank" rel="noopener noreferrer" aria-label={`${att.name}, image, opens in a new tab`}>
        {src ? <img src={src} alt={att.name} loading="lazy" /> : <span className="thumb-wait">{full.failed || thumb.failed ? 'Unavailable' : 'Loading…'}</span>}
        <span className="thumb-name">{att.name}</span>
      </a>
    )
  }
  return (
    <a className="filechip" href={full.url || undefined} target="_blank" rel="noopener noreferrer" aria-label={`${att.name}, ${formatSize(att.size)}, opens in a new tab`}>
      <FileText aria-hidden /><span className="grow"><span className="filechip-name">{att.name}</span><span className="meta">{att.type === 'application/pdf' ? 'PDF' : 'Word document'} · {formatSize(att.size)}</span></span>
    </a>
  )
}

export function AttachmentList({ items }: { items: Attachment[] }) {
  if (!items.length) return null
  return <div className="attachments">{items.map((a) => <AttachmentView key={a.id} att={a} />)}</div>
}

/** In the note form: files already saved and files chosen but not yet uploaded, each with a remove button. */
export function PendingFiles({ kept, files, onRemoveKept, onRemoveFile }: {
  kept: Attachment[]; files: File[]; onRemoveKept: (id: string) => void; onRemoveFile: (i: number) => void
}) {
  if (!kept.length && !files.length) return null
  return (
    <ul className="pending">
      {kept.map((a) => <li key={a.id}><Paperclip aria-hidden /><span className="grow">{a.name} <span className="meta">({formatSize(a.size)})</span></span>
        <button type="button" className="icon-btn" aria-label={`Remove ${a.name}`} onClick={() => onRemoveKept(a.id)}><X /></button></li>)}
      {files.map((f, i) => <li key={i}><Paperclip aria-hidden /><span className="grow">{f.name} <span className="meta">({formatSize(f.size)}, will upload on save)</span></span>
        <button type="button" className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => onRemoveFile(i)}><X /></button></li>)}
    </ul>
  )
}
