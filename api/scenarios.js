const INDEX = "https://odsgm.meb.gov.tr/www/konu-soru-dagilim-tablolari/kategori/150";
const KNOWN_PAGES = { "2026-2027|1": "https://odsgm.meb.gov.tr/www/1donem-konu-soru-dagilim-tablolari-2026-2027/icerik/1724", "2025-2026|1": "https://odsgm.meb.gov.tr/www/1-donem-konu-soru-dagilim-tablolari-2025-2026/icerik/1474k" };
const HOSTS = ["odsgm.meb.gov.tr", "meb.gov.tr", "meb.ai"];
function cleanText(s) { return s.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }
function absolute(href, base) { try { return new URL(href, base).href; } catch { return ""; } }
function official(u) { try { const h = new URL(u).hostname.toLowerCase(); return HOSTS.some(x => h === x || h.endsWith("." + x)); } catch { return false; } }
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
  if (req.method !== "GET") return res.status(405).json({ error: "Yalnızca GET kabul edilir." });
  const q = req.query || {};
  const year = String(q.year || "2026-2027").trim();
  const term = String(q.term || "1. dönem").trim();
  const grade = String(q.grade || "").trim();
  const branch = String(q.branch || "Matematik").trim();
  const exam = String(q.exam || "2. yazılı").trim();
  if (!/^20\d{2}-20\d{2}$/.test(year) || !grade || !branch) return res.status(400).json({ error: "Eğitim yılı, sınıf ve ders seçilmelidir." });
  const key = String(process.env.GEMINI_API_KEY || "").trim();
  if (!key) return res.status(503).json({ error: "Sunucu Gemini anahtarı ayarlanmamış." });
  try {
    const termNo = /2/.test(term) ? "2" : "1";
    let pageUrl = KNOWN_PAGES[year + "|" + termNo] || "";
    if (!pageUrl) {
      const listing = await fetch(INDEX, { headers: { "User-Agent": "YaziliAsistani/1.0" }, signal: AbortSignal.timeout(12000) });
      if (!listing.ok) throw new Error("ÖDSGM konu-soru dağılım listesine erişilemedi.");
      const html = await listing.text();
      const entries = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m => ({ url: absolute(m[1], INDEX), title: cleanText(m[2]) })).filter(x => official(x.url));
      const entry = entries.find(x => {
        const t = x.title.toLocaleLowerCase("tr");
        return t.includes(year) && (t.includes(termNo + ". dönem") || t.includes(termNo + ".donem") || t.includes(termNo + "donem"));
      });
      if (entry) pageUrl = entry.url;
    }
    if (!pageUrl) return res.status(404).json({ error: year + " " + term + " için ÖDSGM'de resmî konu-soru dağılım sayfası bulunamadı." });
    const page = await fetch(pageUrl, { headers: { "User-Agent": "Mozilla/5.0 YaziliAsistani/1.0" }, signal: AbortSignal.timeout(15000) });
    if (!page.ok) throw new Error("Resmî tablo sayfası açılamadı.");
    const pageHtml = await page.text();
    const anchors = [...pageHtml.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m => ({ url: absolute(m[1], pageUrl), title: cleanText(m[2]) })).filter(x => official(x.url));
    const wanted = branch.toLocaleLowerCase("tr").includes("matematik") && Number.parseInt(grade, 10) <= 8 ? ["ilköğretim matematik", "ilkogretim matematik"] : [branch.toLocaleLowerCase("tr")];
    const source = anchors.find(x => wanted.some(w => x.title.toLocaleLowerCase("tr").includes(w)));
    if (!source) return res.status(404).json({ error: "Resmî MEB sayfası bulundu ancak seçilen dersin dosya bağlantısı eşleştirilemedi." });
    const resolved = await fetch(source.url, { method: "GET", redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 YaziliAsistani/1.0" }, signal: AbortSignal.timeout(20000) });
    const finalUrl = resolved.url || source.url;
    if (!resolved.ok) throw new Error("MEB dosya bağlantısı açılamadı (HTTP " + resolved.status + ").");
    const modelPrompt = [
      "Bu URL, MEB/ÖDSGM'nin resmî konu-soru dağılım tablosudur: " + finalUrl,
      "URL Context ile dosyanın içeriğini incele. Sadece tabloda açıkça bulunan senaryo numaralarını çıkar.",
      "Sınıf: " + grade + ". Ders: " + branch + ". Eğitim yılı: " + year + ". Dönem: " + term + ". Sınav: " + exam + ".",
      "JSON dışında hiçbir şey yazma. Şema: { \"scenarios\": [{\"number\": \"1\", \"label\": \"Senaryo 1\", \"summary\": \"tablodaki konu ve soru dağılımının kısa özeti\"}] }.",
      "Bu sınıf/ders/sınav için tabloda bilgi yoksa boş scenarios dizisi döndür. Senaryo numarası veya dağılım uydurma."
    ].join("\n");
    const modelResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: modelPrompt }] }], tools: [{ url_context: {} }], generationConfig: { temperature: 0, responseMimeType: "application/json" } }),
      signal: AbortSignal.timeout(45000)
    });
    const md = await modelResponse.json().catch(() => ({}));
    if (!modelResponse.ok) return res.status(modelResponse.status === 429 ? 429 : 502).json({ error: md?.error?.message || "Resmî senaryo tablosu okunamadı." });
    const text = (md?.candidates?.[0]?.content?.parts || []).map(x => x.text || "").join("").trim();
    let parsed;
    try { parsed = JSON.parse(text); } catch { throw new Error("MEB tablosu okunabildi ancak senaryo listesi doğrulanabilir biçimde ayrıştırılamadı."); }
    const scenarios = Array.isArray(parsed.scenarios) ? parsed.scenarios.filter(x => /^\d{1,2}$/.test(String(x.number))).map(x => ({ number: String(x.number), label: String(x.label || "Senaryo " + x.number), summary: String(x.summary || "") })) : [];
    return res.status(200).json({ scenarios, sourceUrl: finalUrl, sourceTitle: entry.title + " · " + source.title, message: scenarios.length ? "Resmî ÖDSGM tablosundan senaryolar otomatik getirildi." : "Resmî tabloda seçilen sınav için senaryo bulunamadı; tahmin yapılmadı." });
  } catch (e) { return res.status(502).json({ error: e.message || "Resmî MEB kaynakları şu anda taranamadı." }); }
}
