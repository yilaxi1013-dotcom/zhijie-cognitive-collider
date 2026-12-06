self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {
        // ignore
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", () => {
  // Always pass through to network so latest UI builds render immediately
});
