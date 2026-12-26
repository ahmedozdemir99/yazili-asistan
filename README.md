# Öğretmen Asistanı

Öğretmenler için Türkçe eğitim belgesi taslakları hazırlayan React + Vite uygulaması.

## Kurulum

```bash
npm install
npm run dev
```

## Vercel ortam değişkeni

Vercel Project Settings → Environment Variables bölümüne `GEMINI_API_KEY` adında **Sensitive/Encrypted** bir değişken ekleyin. Production (tercihen Preview ve Development) ortamlarını seçin. Ardından yeniden deploy edin.

API anahtarı tarayıcıya gönderilmez; yalnızca `api/generate.js` sunucu fonksiyonunda `process.env.GEMINI_API_KEY` üzerinden okunur. Anahtarı GitHub'a veya istemci koduna eklemeyin.

## Model ve gecikme

Önce `gemini-3.8-flash`, geçici hata veya yavaşlıkta `gemini-3.5-flash-lite` denenir. İstekler Vercel fonksiyonunda zaman aşımıyla sınırlandırılır.

Taslaklar yerel tarayıcı arşivinde saklanır; kullanıcı hesabı veya cihazlar arası senkronizasyon yoktur. Öğrenci kişisel veya hassas verilerini uygulamaya girmeyin.
