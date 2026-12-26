import * as XLSX from "xlsx";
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
    const branchLower = branch.toLocaleLowerCase("tr");
    const wanted = branchLower.includes("matematik") && Number.parseInt(grade, 10) <= 8 ? ["ilköğretim matematik", "ilkogretim matematik"] : [branchLower];
    const source = anchors.find(x => wanted.some(w => x.title.toLocaleLowerCase("tr").includes(w)));
    if (!source) return res.status(404).json({ error: "Resmî MEB sayfası bulundu ancak seçilen dersin dosya bağlantısı eşleştirilemedi." });
    const fileResponse = await fetch(source.url, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 YaziliAsistani/1.0" }, signal: AbortSignal.timeout(25000) });
    if (!fileResponse.ok) throw new Error("MEB dosyası indirilemedi (HTTP " + fileResponse.status + ").");
    const finalUrl = fileResponse.url || source.url;
    const contentType = (fileResponse.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) throw new Error("MEB kısa bağlantısı dosya yerine HTML sayfası döndürdü; kaynak bağlantısı doğrulanamadı.");
    const bytes = await fileResponse.arrayBuffer();
    const workbook = XLSX.read(Buffer.from(bytes), { type: "buffer" });
    const gradeToken = grade.replace(/\D/g, "");
    const isFirstWritten = /1/.test(exam) && !/2/.test(exam);
    if (isFirstWritten && /ülke geneli ortak yazılı sınav/i.test(sourceRows.join(" "))) {
      return res.status(200).json({ scenarios: [], sourceExcerpt: sourceRows.join("\n\n").slice(0, 18000), sourceUrl: pageUrl, sourceFileUrl: finalUrl, sourceTitle: year + " " + term + " · " + source.title, message: "Resmî MEB tablosuna göre 1. yazılı ülke genelinde ortak sınavdır; konu-soru dağılımı sınav öncesi kılavuzla yayımlanacaktır. Bu nedenle henüz senaryo numarası yoktur." });
    }
    const branchTokens = branchLower.includes("matematik") ? ["matematik"] : [branchLower];
    const scenarios = [];
    const sourceRows = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
      const text = rows.flat().map(v => String(v || "")).join(" ").toLocaleLowerCase("tr") + " " + sheetName.toLocaleLowerCase("tr");
      const sheetGrade = (sheetName.match(/\d+/) || [])[0] || "";
      if (sheetGrade !== gradeToken || !branchTokens.some(t => text.includes(t))) continue;
      sourceRows.push("Çalışma sayfası: " + sheetName + "\n" + rows.map(row => row.map(v => String(v || "").trim()).filter(Boolean).join(" | ")).filter(Boolean).join("\n"));
      const matches = [...text.matchAll(/senaryo\s*(?:no\.?\s*)?[:\-]?\s*(\d{1,2})/gi), ...text.matchAll(/(\d{1,2})\s*\.?\s*senaryo/gi)];
      for (const m of matches) {
        const number = String(Number(m[1]));
        if (!scenarios.some(x => x.number === number)) scenarios.push({ number, label: "Senaryo " + number, summary: "Resmî MEB konu-soru dağılım dosyasında bulundu." });
      }
    }
    scenarios.sort((a,b) => Number(a.number)-Number(b.number));
    return res.status(200).json({ scenarios, sourceExcerpt: sourceRows.join("\n\n").slice(0, 18000), sourceUrl: pageUrl, sourceFileUrl: finalUrl, sourceTitle: year + " " + term + " · " + source.title, message: scenarios.length ? "Resmî MEB dosyasından senaryolar otomatik getirildi." : "Resmî dosya indirildi ancak seçilen sınıf ve ders için senaryo başlığı bulunamadı; tahmin yapılmadı." });

  } catch (e) { return res.status(502).json({ error: e.message || "Resmî MEB kaynakları şu anda taranamadı." }); }
}
