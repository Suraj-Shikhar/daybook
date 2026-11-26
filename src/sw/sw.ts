/// <reference lib="webworker" />
// Daybook service worker: offline app shell + push reminder notifications.
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// Serve the app for in-app navigations, but let static pages like /privacy.html load as themselves.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/privacy/] }))

type ReminderPayload = { title?: string; body?: string; url?: string; count?: number }

self.addEventListener('push', (event) => {
  const data: ReminderPayload = event.data?.json() ?? {}
  const badge =
    typeof data.count === 'number' && 'setAppBadge' in self.navigator
      ? data.count > 0
        ? self.navigator.setAppBadge(data.count)
        : self.navigator.clearAppBadge()
      : Promise.resolve()
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title ?? 'Daybook', {
        body: data.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-64x64.png',
        tag: 'daybook-reminder',
        data: { url: data.url ?? '/' },
      }),
      badge.catch(() => {}),
    ]),
  )
})

// Tapping a notification focuses an open Daybook window, or opens one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url: string = event.notification.data?.url ?? '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows[0]
      if (!open) return self.clients.openWindow(url)
      return open.navigate(url).then(() => open.focus())
    }),
  )
})
