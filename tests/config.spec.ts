import { env } from 'cloudflare:workers'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { deleteStoredLinks, fetch, fetchWithAuth, postJson, setLinkStoreD1Mode } from './utils'

const createdSlugs: string[] = []

beforeAll(async () => {
  await setLinkStoreD1Mode()
})

afterEach(async () => {
  env.NUXT_PUBLIC_LINK_PROXY_ENABLED = 'false'
  env.NUXT_PUBLIC_HOME_URL = ''
  env.NUXT_PUBLIC_SHORT_LINK_ORIGIN = ''
  await deleteStoredLinks(createdSlugs.splice(0))
})

describe('public runtime config overrides', () => {
  it('returns the public shortlink origin from REST and MCP', async () => {
    env.NUXT_PUBLIC_SHORT_LINK_ORIGIN = 'https://swifti.ng'
    const slug = `public-origin-${crypto.randomUUID()}`
    createdSlugs.push(slug)
    const response = await postJson('/api/link/create', { url: 'https://example.com', slug })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ shortLink: `https://swifti.ng/${slug}` })

    const mcp = await fetchWithAuth('/api/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Mcp-Protocol-Version': '2025-11-25',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'upsert_link', arguments: { url: 'https://example.com', slug } },
      }),
    })
    expect(mcp.status).toBe(200)
    expect(await mcp.text()).toContain(`https://swifti.ng/${slug}`)
  })

  it('keeps the homepage and stores the proxy flag by default', async () => {
    env.NUXT_PUBLIC_LINK_PROXY_ENABLED = 'false'
    env.NUXT_PUBLIC_HOME_URL = ''

    const home = await fetch('/', { redirect: 'manual' })
    expect(home.headers.get('location')).not.toBe('https://home.example.com')

    // The flag only governs request-time delivery; writes always store it.
    const slug = `cfg-default-${crypto.randomUUID()}`
    createdSlugs.push(slug)
    const created = await postJson('/api/link/create', {
      url: 'https://example.com/proxy-default',
      slug,
      proxy: true,
    })
    expect(created.status).toBe(201)
    const data = await created.json() as { link: { proxy?: boolean } }
    expect(data.link.proxy).toBe(true)
  })

  it('redirects / when NUXT_PUBLIC_HOME_URL is set', async () => {
    env.NUXT_PUBLIC_HOME_URL = 'https://home.example.com'

    const response = await fetch('/', { redirect: 'manual' })
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('https://home.example.com')
  })

  it('still honors the deprecated NUXT_HOME_URL', async () => {
    const legacyEnv = env as unknown as Record<string, string>
    legacyEnv.NUXT_HOME_URL = 'https://legacy-home.example.com'
    try {
      const response = await fetch('/', { redirect: 'manual' })
      expect(response.status).toBe(302)
      expect(response.headers.get('location')).toBe('https://legacy-home.example.com')
    }
    finally {
      delete legacyEnv.NUXT_HOME_URL
    }
  })
})
