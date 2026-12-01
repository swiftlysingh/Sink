import { resolveShortLinkOrigin } from '#shared/utils/short-link'

export function useShortLinkOrigin() {
  return resolveShortLinkOrigin(useRuntimeConfig().public.shortLinkOrigin, useRequestURL().origin)
}
