'use strict';
// Each project under the same github.io host keeps its own public files.
const base = self.registration.scope;
const prefix = 'snow-play:' + base + '::';
const version = '63d9dfe83a2281aa';
const cacheName = prefix + version;
const paths = ['index.html','app.webmanifest','icon-192.png','icon-512.png'];
const assets = paths.map(file => new URL(file, base).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if(event.data !== 'offline-ready' || !event.ports[0])return;
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    event.ports[0].postMessage(assets.every(url => keys.some(k => k.url === url)));
  })());
});
self.addEventListener('fetch',event=>{
  const req = event.request;
  if(req.method !== 'GET')return;
  const url = new URL(req.url);
  url.search = url.hash = '';
  const key = url.href === base ? assets[0] : url.href;
  if(!assets.includes(key))return;
  event.respondWith((async()=>{
    const cache = await caches.open(cacheName);
    const cached = await cache.match(key);
    if (req.mode === 'navigate') {
      try {
        const live = await fetch(req);
        if (live.ok || !cached) return live;
      } catch(err) { if(!cached) throw err; }
    }
    return cached || fetch(req);
  })());
});
