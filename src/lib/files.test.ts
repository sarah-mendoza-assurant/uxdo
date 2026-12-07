import { describe, expect, it } from 'vitest'
import { MAX_DOC_BYTES, checkFile, formatSize, typeOf } from './files'

const file = (name: string, type = '', size = 100) => new File([new Uint8Array(size)], name, { type })

describe('attachments', () => {
  it('accepts images, small PDFs and small Word documents', () => {
    expect(checkFile(file('a.png', 'image/png'))).toBeUndefined()
    expect(checkFile(file('a.pdf', 'application/pdf'))).toBeUndefined()
    expect(checkFile(file('a.docx'))).toBeUndefined() // type inferred from extension
  })
  it('lets large images through (they are shrunk) but not large PDFs, and says what to do instead', () => {
    expect(checkFile(file('shot.png', 'image/png', 10 * 1024 * 1024))).toBeUndefined()
    expect(checkFile(file('big.pdf', 'application/pdf', MAX_DOC_BYTES + 1))).toContain('Add it as a link instead')
  })
  it('rejects other file types with a readable reason', () => {
    expect(checkFile(file('a.exe', 'application/x-msdownload'))).toContain('not an image, PDF or Word')
  })
  it('falls back to the extension when the browser gives no type', () => {
    expect(typeOf(file('x.PDF'))).toBe('application/pdf')
  })
  it('formats sizes', () => {
    expect(formatSize(500)).toBe('1 KB')
    expect(formatSize(2 * 1024 * 1024)).toBe('2.0 MB')
  })
})
