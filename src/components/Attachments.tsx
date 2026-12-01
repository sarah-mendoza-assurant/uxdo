import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Paperclip, X } from 'lucide-react'
import { formatSize, isImage, loadBlobUrl, useFullImage } from '../lib/files'
import type { Attachment } from '../lib/types'
import { Button, useFeedback } from './ui'

/** Full-size image in a dialog. The big image is only fetched when this opens. */
function Lightbox({ wid, noteId, att, onClose }: { wid: string; noteId: string; att: Attachment; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { url, error } = useFullImage(wid, noteId, att, true)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="dialog lightbox" aria-label={`Preview of ${att.name}`} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="lightbox-body">
        {error ? <p className="error" role="alert">{error}</p> : url ? <img src={url} alt={att.name} /> : att.thumb ? <img src={att.thumb} alt={att.name} className="blur" /> : <p className="meta">Loading…</p>}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
        <span className="meta">{att.name} · {formatSize(att.size)}</span>
        <span className="row">{url && <a className="btn sm" href={url} download={att.name}><Download />Download</a>}<Button small autoFocus onClick={onClose}>Close</Button></span>
      </div>
    </dialog>
  )
}

/** An image shows as a thumbnail (click for full size); a PDF or Word file shows as a file chip (click to open). */
export function AttachmentView({ wid, noteId, att }: { wid: string; noteId: string; att: Attachment }) {
  const [open, setOpen] = useState(false)
  const { toast } = useFeedback()
  async function openFile() {
    const w = att.type === 'application/pdf' ? window.open('', '_blank') : null // opened now so popup blockers allow it
    try {
      const url = await loadBlobUrl(wid, noteId, att)
      if (w) w.location.href = url
      else { const a = document.createElement('a'); a.href = url; a.download = att.name; a.click() }
    } catch (e) { w?.close(); toast(e instanceof Error ? e.message : 'Could not open the file', 'error') }
  }
  if (isImage(att.type)) {
    return (
      <>
        <button type="button" className="thumb" onClick={() => setOpen(true)} aria-label={`${att.name}. Open full-size preview`}>
          {att.thumb ? <img src={att.thumb} alt="" loading="lazy" /> : <span className="thumb-wait">Image</span>}
          <span className="thumb-name">{att.name}</span>
        </button>
        {open && <Lightbox wid={wid} noteId={noteId} att={att} onClose={() => setOpen(false)} />}
      </>
    )
  }
  return (
    <button type="button" className="filechip" onClick={openFile} aria-label={`${att.name}, ${formatSize(att.size)}. ${att.type === 'application/pdf' ? 'Open' : 'Download'}`}>
      <FileText aria-hidden /><span className="grow"><span className="filechip-name">{att.name}</span><span className="meta">{att.type === 'application/pdf' ? 'PDF' : 'Word document'} · {formatSize(att.size)}</span></span>
    </button>
  )
}

export function AttachmentList({ wid, noteId, items }: { wid: string; noteId: string; items: Attachment[] }) {
  if (!items.length) return null
  return <div className="attachments">{items.map((a) => <AttachmentView key={a.id} wid={wid} noteId={noteId} att={a} />)}</div>
}

/** In the note form: files already saved and files chosen but not yet saved, each with a remove button. */
export function PendingFiles({ kept, files, onRemoveKept, onRemoveFile }: {
  kept: Attachment[]; files: File[]; onRemoveKept: (id: string) => void; onRemoveFile: (i: number) => void
}) {
  if (!kept.length && !files.length) return null
  return (
    <ul className="pending">
      {kept.map((a) => <li key={a.id}>{a.thumb ? <img src={a.thumb} alt="" /> : <Paperclip aria-hidden />}<span className="grow">{a.name} <span className="meta">({formatSize(a.size)})</span></span>
        <button type="button" className="icon-btn" aria-label={`Remove ${a.name}`} onClick={() => onRemoveKept(a.id)}><X /></button></li>)}
      {files.map((f, i) => <li key={i}><Paperclip aria-hidden /><span className="grow">{f.name} <span className="meta">({formatSize(f.size)}, saved with the note)</span></span>
        <button type="button" className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => onRemoveFile(i)}><X /></button></li>)}
    </ul>
  )
}
