import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extractPacketDeterministically } from '../../src/core/local-extractor'
import { SAMPLE_PRESETS } from '../../src/core/samples'
import type { DocumentInput } from '../../src/core/schemas'
import { onRequestPost } from './extract'

type Ctx = Parameters<typeof onRequestPost>[0]

const docs = SAMPLE_PRESETS[1].documents
const validPacket = extractPacketDeterministically(docs)

const call = (env: Record<string, string>, documents: DocumentInput[] = docs) =>
  onRequestPost({
    request: new Request('http://localhost/api/extract', {
      method: 'POST',
      body: JSON.stringify({ documents, userRequest: 'audit' }),
    }),
    env,
  } as unknown as Ctx)

const openAiReply = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })

afterEach(() => vi.unstubAllGlobals())

const cacheStore = new Map<string, Response>()
beforeEach(() => {
  cacheStore.clear()
  vi.stubGlobal('caches', {
    default: {
      match: async (req: Request) => cacheStore.get(req.url)?.clone(),
      put: async (req: Request, res: Response) => void cacheStore.set(req.url, res),
    },
  })
})

describe('POST /api/extract', () => {
  it('returns 503 when no provider is configured', async () => {
    const res = await call({})
    expect(res.status).toBe(503)
  })

  it('falls through a provider that returns schema-invalid JSON to the next one', async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes('openrouter.ai')) return openAiReply('{"hotels":"nope"}')
      return openAiReply('```json\n' + JSON.stringify(validPacket) + '\n```')
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await call({ OPENROUTER_API_KEY: 'k1', OPENROUTER_MODEL: 'one/model', DEEPSEEK_API_KEY: 'k2' })
    const body = (await res.json()) as { provider: string; packet: { applicantName: string } }

    expect(res.status).toBe(200)
    expect(body.provider).toBe('deepseek:deepseek-chat')
    expect(body.packet.applicantName).toBe('Karim Haddad')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('tries each OpenRouter model in order when one is rate limited', async () => {
    const models: string[] = []
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const model = JSON.parse(String(init?.body)).model as string
      models.push(model)
      return model === 'free/one:free' ? new Response('rate limited', { status: 429 }) : openAiReply(JSON.stringify(validPacket))
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await call({ OPENROUTER_API_KEY: 'k', OPENROUTER_MODEL: 'free/one:free, paid/two' })
    const body = (await res.json()) as { provider: string }

    expect(res.status).toBe(200)
    expect(models).toEqual(['free/one:free', 'paid/two'])
    expect(body.provider).toBe('openrouter:paid/two')
  })

  it('rate limits one IP after 12 reads and leaves other IPs alone', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => openAiReply(JSON.stringify(validPacket))))
    const asIp = (ip: string) =>
      onRequestPost({
        request: new Request('http://localhost/api/extract', {
          method: 'POST',
          headers: { 'CF-Connecting-IP': ip },
          body: JSON.stringify({ documents: docs, userRequest: 'audit' }),
        }),
        env: { OPENROUTER_API_KEY: 'k', OPENROUTER_MODEL: 'one/model' },
      } as unknown as Ctx)

    for (let i = 0; i < 12; i++) expect((await asIp('1.1.1.1')).status).toBe(200)
    const blocked = await asIp('1.1.1.1')
    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0)
    const blockedBody = (await blocked.json()) as { error: string }
    expect(blockedBody.error).toMatch(/Too many AI reads/)
    expect((await asIp('2.2.2.2')).status).toBe(200)
  })

  it('never sends scans or PDFs to text-only providers', async () => {
    const fetchMock = vi.fn(async () => openAiReply('{}'))
    vi.stubGlobal('fetch', fetchMock)
    const scan: DocumentInput = {
      id: 's',
      type: 'bank_statement',
      filename: 'scan.jpg',
      mimeType: 'image/jpeg',
      base64Data: 'AAAA',
    }

    const res = await call({ DEEPSEEK_API_KEY: 'k', GROQ_API_KEY: 'k' }, [scan])

    expect(res.status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
