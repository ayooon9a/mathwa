// مَثوى: بطاقة الرابط في الواتساب لصفحة كل متوفى
const SB = "https://vpogcmmukrsdcphyfkkn.supabase.co", KEY = "sb_publishable_MRJZs3rTRFxKdpeOB2Qo4g_2trk1kM2", SITE = "https://mathwanak.com";
const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export default async req => {
  const id = (new URL(req.url).pathname.split("/")[2] || "").toLowerCase();
  let title = "مَثوى · غابوا وما غاب ذكرهم · عنك | العليوات", desc = "رحلوا عن أعيننا، ولم يغيبوا عن دعائنا", to = SITE + "/";
  if (/^[0-9a-f-]{36}$/.test(id)) {
    to = SITE + "/#d-" + id;
    try {
      const r = await fetch(`${SB}/rest/v1/deceased?id=eq.${id}&select=name,father,grandfather,family,title,gender,grave,burial_place`, { headers: { apikey: KEY } });
      const d = (await r.json())[0];
      if (d) { const f = d.gender === "f";
        title = (d.title ? d.title + " " : "") + d.name + (d.father ? (f ? " بنت " : " بن ") + d.father : "") + (d.family ? " " + d.family : "");
        desc = (f ? "رحمها الله · اقرأ لها الفاتحة" : "رحمه الله · اقرأ له الفاتحة") + (d.burial_place ? (f ? " · دُفنت في " : " · دُفن في ") + d.burial_place : (d.grave ? " · قبر رقم " + d.grave : "") + " · مقبرة عنك | العليوات"); }
    } catch (e) {}
  }
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}/icon-512.png">
<meta property="og:url" content="${esc(to)}"><meta property="og:site_name" content="مَثوى"><meta property="og:type" content="website"><meta name="twitter:card" content="summary">
<meta http-equiv="refresh" content="0;url=${esc(to)}"><script>location.replace(${JSON.stringify(to)})</script></head><body><a href="${esc(to)}">${esc(title)}</a></body></html>`;
  return new Response(req.method === "HEAD" ? null : html, { headers: { "content-type": "text/html; charset=utf-8", "x-mathwa-og": "1", "cache-control": "public, max-age=300" } });
};
export const config = { path: "/d/*" };
