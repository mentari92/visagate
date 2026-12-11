import { useRef, useState } from 'react'
import type { Copy } from '../core/i18n'
import { DocumentTypeSchema, type DocumentInput, type DocumentType } from '../core/schemas'

const MAX_FILE_BYTES = 4 * 1024 * 1024

const TYPE_LABEL: Record<DocumentType, string> = {
  flight: 'Flight',
  hotel: 'Hotel',
  leave_letter: 'Leave letter',
  cover_letter: 'Cover letter',
  bank_statement: 'Bank statement',
  other: 'Other',
}

function inferType(filename: string): DocumentType {
  const n = filename.toLowerCase()
  if (/flight|pnr|ticket|tiket/.test(n)) return 'flight'
  if (/hotel|booking|akomodasi/.test(n)) return 'hotel'
  if (/leave|noc|cuti/.test(n)) return 'leave_letter'
  if (/cover/.test(n)) return 'cover_letter'
  if (/bank|statement|rekening|mutasi/.test(n)) return 'bank_statement'
  return 'other'
}

async function readBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

interface Props {
  documents: DocumentInput[]
  onChange: (docs: DocumentInput[]) => void
  copy: Copy
}

export function DocumentEditor({ documents, onChange, copy }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const update = (id: string, patch: Partial<DocumentInput>) =>
    onChange(documents.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  const addFiles = async (files: FileList | null) => {
    if (!files) return
    setError(null)
    const added: DocumentInput[] = []
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} ${copy.fileTooBig}`)
        continue
      }
      const isBinary = file.type === 'application/pdf' || file.type.startsWith('image/')
      added.push({
        id: crypto.randomUUID(),
        type: inferType(file.name),
        filename: file.name,
        mimeType: file.type || 'text/plain',
        ...(isBinary ? { base64Data: await readBase64(file) } : { textContent: await file.text() }),
      })
    }
    onChange([...documents, ...added])
    if (fileInput.current) fileInput.current.value = ''
  }

  const buttonClass =
    'min-h-10 rounded-[4px] border-[1.2px] border-ink2 px-3.5 text-[12.5px] font-bold hover:bg-ink hover:text-page'

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-ink pb-3.5">
        <h2 className="font-display text-[26px] font-extrabold">
          {copy.documentsTitle}
          {documents.length > 0 && `, ${documents.length}`}
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              onChange([
                ...documents,
                { id: crypto.randomUUID(), type: 'other', filename: 'pasted.txt', mimeType: 'text/plain', textContent: '' },
              ])
            }
          >
            {copy.addBlank}
          </button>
          <button type="button" className={buttonClass} onClick={() => fileInput.current?.click()}>
            {copy.uploadFile}
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.txt,text/plain,application/pdf,image/*"
            className="sr-only"
            tabIndex={-1}
            aria-label={copy.uploadFile}
            onChange={(e) => void addFiles(e.target.files)}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="pt-3 text-[13px] font-semibold text-flag">
          {error}
        </p>
      )}
      {documents.length === 0 && <p className="border-b border-line py-8 text-[14.5px] text-ink2">{copy.documentsEmpty}</p>}
      {documents.map((doc) => (
        <div key={doc.id} className="grid gap-x-5 gap-y-2 border-b border-line py-4 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
          <select
            aria-label="Document type"
            value={doc.type}
            onChange={(e) => update(doc.id, { type: DocumentTypeSchema.parse(e.target.value) })}
            className="h-9 self-start rounded-[4px] border border-line bg-paper px-2 text-[13px] font-bold text-ink2"
          >
            {DocumentTypeSchema.options.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
          <div className="flex min-w-0 flex-col gap-2">
            <input
              aria-label="File name"
              value={doc.filename}
              onChange={(e) => update(doc.id, { filename: e.target.value })}
              className="w-full border-b border-transparent bg-transparent text-sm font-bold hover:border-line"
            />
            {doc.base64Data && !doc.textContent ? (
              <p className="text-[13px] text-ink2">
                {doc.mimeType}, {Math.round((doc.base64Data.length * 3) / 4 / 1024)} KB. {copy.binaryNote}
              </p>
            ) : (
              <textarea
                aria-label={`${doc.filename} text`}
                value={doc.textContent ?? ''}
                onChange={(e) => update(doc.id, { textContent: e.target.value })}
                rows={Math.min(7, Math.max(2, (doc.textContent ?? '').split('\n').length))}
                className="w-full rounded-[4px] border border-line bg-paper p-2.5 text-[13px] leading-relaxed text-ink2"
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange(documents.filter((d) => d.id !== doc.id))}
            className="min-h-9 self-start rounded-[4px] px-2 text-[13px] font-semibold text-ink2 underline-offset-4 hover:text-flag hover:underline"
          >
            {copy.remove}
          </button>
        </div>
      ))}
    </div>
  )
}
