/* Only for the browser version: the app opens without internet. The page itself always comes fresh when there is a connection; files with a hash in their name never change. */
const NAME = "lookahead-1", MOST = 260;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => name.startsWith("lookahead-") && name !== NAME).map((name) => caches.delete(name)))).then(() => self.clients.claim())));
async function keep(request, answer) {
  if (!answer.ok) return; const store = await caches.open(NAME); await store.put(request, answer.clone());
  const all = await store.keys(); await Promise.all(all.slice(0, Math.max(0, all.length - MOST)).map((old) => store.delete(old)));
}
self.addEventListener("fetch", (event) => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const fixed = url.pathname.includes("/assets/");
  event.respondWith((async () => {
    const kept = await caches.match(request, { ignoreSearch: !fixed }); if (kept && fixed) return kept;
    try { const answer = await fetch(request); event.waitUntil(keep(request, answer.clone())); return answer; }
    catch (error) { if (kept) return kept; throw error; }
  })());
});
