// Arşiv başlığı: biçim işaretlerini at, resmî antet satırlarını atla.
const HEADER = /^(t\.?\s?c\.?|.*(valiliği|kaymakamlığı|müdürlüğü)|sayı\s*:.*|tarih\s*:.*|\[.*\])$/i;

export function draftTitle(text = "", fallback = "Taslak") {
  const lines = String(text).split("\n")
    .map((line) => line.replace(/<[^>]*>/g, "").replace(/[*_#>`|]/g, "").trim())
    .filter((line) => /\p{L}/u.test(line));
  const subject = lines.find((line) => /^konu\s*:\s*\S/i.test(line));
  const title = subject ? subject.replace(/^konu\s*:\s*/i, "") : lines.find((line) => !HEADER.test(line));
  return (title || fallback).slice(0, 90);
}
