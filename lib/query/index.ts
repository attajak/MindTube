import { UseQueryOptions } from '@tanstack/react-query'
import { auth$ } from '@/states/auth'

const HOST = 'https://a.inks.page'

export interface MindtubeIosEntitlement {
  status: string
  productId?: string | null
  expiresAt?: string | null
  willRenew?: boolean | null
  linkedEmail?: string | null
}

export interface MindtubeEntitlement {
  plan: string
  source: 'none' | 'stripe' | 'app_store'
  email?: string | null
  ios?: MindtubeIosEntitlement | null
}

export interface PrepareIosPurchaseResponse {
  appAccountToken: string
  email: string
  entitlement: MindtubeEntitlement
}

export interface SyncIosTransactionResponse {
  entitlement: MindtubeEntitlement
}

export interface WebAuthLinkResponse {
  token?: string | null
}

const defaultEntitlement: MindtubeEntitlement = {
  plan: 'free',
  source: 'none',
}

function getErrorMessage(payload: any, fallback?: string) {
  return payload?.error?.json?.message || payload?.message || fallback || 'Request failed'
}

async function callMindtubeApi<T>(
  path: string,
  init?: RequestInit,
  authorization = auth$.accessToken.get(),
): Promise<T> {
  const headers = new Headers(init?.headers)
  if (authorization) {
    headers.set('authorization', authorization)
  }
  const method = init?.method?.toUpperCase()
  if ((init?.body || (method && method !== 'GET' && method !== 'HEAD')) && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }

  const res = await fetch(`${HOST}/api/${path}`, {
    ...init,
    headers,
  })

  const rawText = await res.text()
  const payload = (() => {
    try {
      return rawText ? JSON.parse(rawText) : null
    } catch {
      return null
    }
  })()
  if (!res.ok || payload?.error) {
    const fallback = rawText ? `HTTP ${res.status}: ${rawText.slice(0, 200)}` : `HTTP ${res.status}`
    throw new Error(getErrorMessage(payload, fallback))
  }
  return payload?.result?.data as T
}

export const getMeQuery = (options?: Partial<UseQueryOptions<MindtubeEntitlement>>) => ({
  queryKey: ['me'],
  queryFn: async () => {
    if (!auth$.accessToken.get()) {
      return defaultEntitlement
    }
    return callMindtubeApi<MindtubeEntitlement>('mindtube.me')
  },
  staleTime: 15 * 60 * 1000, // 15 minutes
  ...options,
})

export const fetchWebAuthLink = (accessToken: string) =>
  callMindtubeApi<WebAuthLinkResponse>('users.link', undefined, accessToken)

export const prepareIosPurchase = () =>
  callMindtubeApi<PrepareIosPurchaseResponse>('mindtube.prepareIosPurchase', { method: 'POST' })

export const syncIosTransaction = (signedTransactionInfo: string) =>
  callMindtubeApi<SyncIosTransactionResponse>('mindtube.syncIosTransaction', {
    method: 'POST',
    body: JSON.stringify({ signedTransactionInfo }),
  })
