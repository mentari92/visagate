import { FileText, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { COPY } from '../core/i18n'
import { DocumentTypeSchema, type DocumentInput, type DocumentType } from '../core/schemas'

const MAX_FILE_BYTES = 4 * 1024 * 1024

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
  copy: (typeof COPY)['en']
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
        setError(`${file.name} is larger than 4 MB`)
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

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{copy.uploadTitle}</h2>
          <p className="text-xs text-slate-500">{copy.uploadHint}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() =>
              onChange([
                ...documents,
                { id: crypto.randomUUID(), type: 'other', filename: 'pasted.txt', mimeType: 'text/plain', textContent: '' },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
          >
            <Plus className="size-3.5" /> {copy.addDocument}
          </button>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
          >
            <FileText className="size-3.5" /> PDF / JPG / PNG / TXT
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.txt,text/plain,application/pdf,image/*"
            className="hidden"
            onChange={(e) => void addFiles(e.target.files)}
          />
        </div>
      </div>
      {error && <p className="mb-2 text-xs text-rose-600">{error}</p>}
      <div className="space-y-3">
        {documents.map((doc) => (
          <div key={doc.id} className="rounded-lg border border-slate-200 p-3">
            <div className="mb-2 flex items-center gap-2">
              <select
                value={doc.type}
                onChange={(e) => update(doc.id, { type: DocumentTypeSchema.parse(e.target.value) })}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              >
                {DocumentTypeSchema.options.map((t) => (
                  <option key={t} value={t}>
                    {t.replace('_', ' ')}
                  </option>
                ))}
              </select>
              <input
                value={doc.filename}
                onChange={(e) => update(doc.id, { filename: e.target.value })}
                className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 font-mono text-xs"
              />
              <button
                type="button"
                aria-label={copy.removeDocument}
                onClick={() => onChange(documents.filter((d) => d.id !== doc.id))}
                className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            {doc.base64Data && !doc.textContent ? (
              <p className="rounded bg-slate-50 px-2 py-3 text-xs text-slate-500">
                {doc.mimeType} · {Math.round((doc.base64Data.length * 3) / 4 / 1024)} KB — read by the AI extractor
                (never stored)
              </p>
            ) : (
              <textarea
                value={doc.textContent ?? ''}
                onChange={(e) => update(doc.id, { textContent: e.target.value })}
                rows={Math.min(8, Math.max(3, (doc.textContent ?? '').split('\n').length))}
                className="w-full rounded border border-slate-200 p-2 font-mono text-xs leading-relaxed"
              />
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
