import { onBeforeUnmount, ref, watch } from 'vue'
import { getToken } from '@/utils/userManager'

// Only attach platform credentials to same-origin API images, never third-party URLs.
export function useAuthenticatedImage(source, lazy, viewport) {
  const imageUrl = ref('')
  let cleanup = () => {}
  const stop = watch([source, lazy, viewport], ([src, deferred, element]) => {
    cleanup()
    imageUrl.value = ''
    let url
    try { url = new URL(src, window.location.href) } catch { return }
    if (!src || url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) {
      imageUrl.value = src || ''
      cleanup = () => {}
      return
    }
    const controller = new AbortController()
    let objectUrl = '', observer
    cleanup = () => {
      controller.abort()
      observer?.disconnect()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
    async function load() {
      observer?.disconnect()
      try {
        const token = getToken().trim()
        const response = await fetch(url.href, {
          headers: token ? { Authorization: /^Bearer\s/i.test(token) ? token : `Bearer ${token}` } : {},
          credentials: 'same-origin', signal: controller.signal,
          redirect: 'error',
        })
        if (!response.ok) throw new Error(`Image request failed: ${response.status}`)
        const blob = await response.blob()
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        imageUrl.value = objectUrl
      } catch {
        // Do not display an authentication error response as an image.
        if (!controller.signal.aborted) imageUrl.value = ''
      }
    }
    if (deferred && typeof IntersectionObserver === 'function') {
      if (!element) return
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) load()
      }, { rootMargin: '200px' })
      observer.observe(element)
    } else load()
  }, { immediate: true, flush: 'post' })
  onBeforeUnmount(() => { stop(); cleanup() })
  return imageUrl
}
