// مَثوى - عامل الخدمة: يحفظ التطبيق والقرآن والأدعية للعمل بدون إنترنت
// + التنبيهات عبر OneSignal
try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}
const VERSION = "mathwa-v2";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== "mathwa-fonts").map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // تلاوات القرآن تُشغَّل من الشبكة مباشرة (المتصفح يطلبها على أجزاء)
  if (url.hostname === "everyayah.com") return;
  // الخطوط
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(cacheFirst("mathwa-fonts", req));
    return;
  }
  // ملفات التطبيق: من الذاكرة فورًا، مع تحديثها في الخلفية
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.open(VERSION).then(c =>
        c.match(req, { ignoreSearch: true }).then(hit => {
          const net = fetch(req).then(res => {
            if (res.status === 200) c.put(req, res.clone()).catch(() => {});
            return res;
          }).catch(() => hit || c.match("/index.html"));
          return hit || net;
        })
      )
    );
  }
  // قاعدة البيانات (Supabase): من الشبكة دائمًا، والتطبيق يحفظ نسخته بنفسه
});

function cacheFirst(name, req) {
  return caches.open(name).then(c =>
    c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.status === 200) c.put(req, res.clone()).catch(() => {});
      return res;
    }))
  );
}
