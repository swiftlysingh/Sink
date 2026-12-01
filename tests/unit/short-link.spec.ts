import { describe, expect, it } from 'vitest'
import { resolveShortLinkOrigin } from '../../shared/utils/short-link'

describe('public short link origin', () => {
  it('uses the configured public host instead of the admin host', () => {
    expect(resolveShortLinkOrigin('https://swifti.ng/', 'https://links.swifti.ng')).toBe('https://swifti.ng')
  })

  it('keeps local and unconfigured instances on their request origin', () => {
    expect(resolveShortLinkOrigin('', 'http://localhost:7465')).toBe('http://localhost:7465')
  })

  it.each([
    'javascript:alert(1)',
    'https://user:password@swifti.ng',
    'https://swifti.ng/path',
    'https://swifti.ng?query=1',
    'https://swifti.ng#fragment',
  ])('rejects an invalid configured origin: %s', (origin) => {
    expect(() => resolveShortLinkOrigin(origin, 'https://links.swifti.ng')).toThrow()
  })
})
