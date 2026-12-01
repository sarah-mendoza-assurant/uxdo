import { describe, expect, it } from 'vitest'
import { MAX_BYTES, checkFile, formatSize, typeOf } from './storage'

const file = (name: string, type = '', size = 100) => new File([new Uint8Array(size)], name, { type })

describe('attachments', () => {
  it('accepts images, PDFs and Word documents', () => {
    expect(checkFile(file('a.png', 'image/png'))).toBeUndefined()
    expect(checkFile(file('a.pdf', 'application/pdf'))).toBeUndefined()
    expect(checkFile(file('a.docx'))).toBeUndefined() // type inferred from extension
  })
  it('rejects other file types and files over 10 MB, with a readable reason', () => {
    expect(checkFile(file('a.exe', 'application/x-msdownload'))).toContain('not an image, PDF or Word')
    expect(checkFile(file('big.pdf', 'application/pdf', MAX_BYTES + 1))).toContain('larger than 10 MB')
  })
  it('falls back to the extension when the browser gives no type', () => {
    expect(typeOf(file('x.PDF'))).toBe('application/pdf')
  })
  it('formats sizes', () => {
    expect(formatSize(500)).toBe('1 KB')
    expect(formatSize(2 * 1024 * 1024)).toBe('2.0 MB')
  })
})
