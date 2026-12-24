// مَثوى - عامل الخدمة: يحفظ التطبيق والقرآن والأدعية للعمل بدون إنترنت
// + التنبيهات عبر OneSignal
// v4: الصفحة الرئيسية تُجلب من الشبكة أولًا (عشان التحديثات توصل على طول)، والنسخة المحفوظة احتياط
try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}
const VERSION = "mathwa-v4";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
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
  if (url.origin !== self.location.origin) return; // قاعدة البيانات وغيرها: من الشبكة دائمًا

  // الصفحة نفسها: من الشبكة أولًا (مهلة ٤ ثواني)، وإذا النت ضعيف أو مقطوع فمن المحفوظ
  const isPage = req.mode === "navigate" || url.pathname === "/" || url.pathname === "/index.html";
  if (isPage) {
    e.respondWith(caches.open(VERSION).then(c => {
      const saved = () => c.match("/").then(h => h || c.match("/index.html"));
      const net = fetch(req, { cache: "no-store" }).then(res => {
        if (res.status === 200) { c.put("/", res.clone()).catch(() => {}); return res; }
        return saved().then(h => h || res); // صفحة خطأ من السيرفر؟ نعرض المحفوظة
      });
      const timeout = new Promise(r => setTimeout(r, 4000)).then(saved);
      return Promise.race([net.catch(saved), timeout.then(h => h || net)]).then(r => r || net).catch(saved);
    }));
    return;
  }

  // باقي ملفات التطبيق: من الذاكرة فورًا، مع تحديثها في الخلفية
  e.respondWith(
    caches.open(VERSION).then(c =>
      c.match(req, { ignoreSearch: true }).then(hit => {
        const net = fetch(req).then(res => {
          if (res.status === 200) c.put(req, res.clone()).catch(() => {});
          return res;
        });
        if (hit) { net.catch(() => {}); return hit; }
        return net;
      })
    )
  );
});

function cacheFirst(name, req) {
  return caches.open(name).then(c =>
    c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.status === 200) c.put(req, res.clone()).catch(() => {});
      return res;
    }))
  );
}
