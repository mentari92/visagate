import type { LlmExtractor } from './agent'

const TIMEOUT_MS = 45_000

/** Calls the Cloudflare Pages Function that holds the provider API keys server-side. */
export const extractViaApi: LlmExtractor = async (documents, userRequest) => {
  const res = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documents, userRequest }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  let body: { error?: string; packet?: unknown; provider?: string } | null = null
  try {
    body = await res.json()
  } catch {
    throw new Error('AI endpoint /api/extract is not available')
  }
  if (!res.ok || !body?.packet) {
    throw new Error(body?.error ?? `AI endpoint returned HTTP ${res.status}`)
  }
  return { packet: body.packet, provider: body.provider ?? 'ai' }
}
