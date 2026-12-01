import { CircleCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Small success message that fades out on its own. */
export function Notice({ text }: { text?: string }) {
  const [show, setShow] = useState(Boolean(text))
  useEffect(() => { if (text) { setShow(true); const t = setTimeout(() => setShow(false), 6000); return () => clearTimeout(t) } }, [text])
  if (!show || !text) return null
  return (
    <div className="notice" role="status">
      <CircleCheck aria-hidden /><span className="grow">{text}</span>
      <button className="icon-btn" aria-label="Dismiss" onClick={() => setShow(false)}><X /></button>
    </div>
  )
}
