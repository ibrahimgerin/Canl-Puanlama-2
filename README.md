# Canlı Puanlama — Vercel Dağıtım Rehberi

Bu klasör, Claude ile birlikte geliştirilen canlı puanlama uygulamasının
Vercel üzerinde bağımsız olarak çalışabilecek halidir.

## Neler değişti (Claude ortamından farkı)

Claude artifact ortamındaki `window.storage` API'si sadece Claude.ai içinde
çalışır. Bu projede onun yerine:

- **Frontend** (`src/storageClient.js`) — aynı `get/set/list/delete`
  isimleriyle çalışan, ama `/api/storage` adresine gerçek bir HTTP isteği
  atan bir istemci.
- **Backend** (`api/storage.js`) — bu istekleri karşılayıp veriyi
  **Upstash Redis**'e (Vercel Marketplace üzerinden bağlanan bir
  key-value deposu) yazan bir sunucusuz fonksiyon.

`App.jsx` dosyasının geri kalanı neredeyse hiç değişmeden aynen duruyor.

## ÖNEMLİ — Deploy'dan önce/sonra mutlaka yapman gereken adım

Veritabanı, projene otomatik gelmiyor — dashboard'dan elle bağlaman lazım.
Not: Vercel eskiden buna "KV" diyordu, artık **Upstash** üzerinden
sunuyor (aynı teknoloji, sadece isim/marka değişti — Storage sekmesinde
"KV" diye bir seçenek göremeyebilirsin, normal):

1. Projeyi Vercel'e deploy et (aşağıdaki adımlar)
2. Vercel dashboard'da projenin sayfasına git
3. Üstteki **"Storage"** sekmesine tıkla
4. **"Browse Marketplace"** / **"Create Database"** de → listede
   **"Upstash"** ara → **"Upstash for Redis"** seç (bazen sadece
   "Redis" olarak da görünebilir)
5. Bir isim ver, bölge seç → oluştur
6. Oluşturduktan sonra çıkan ekranda projeni seçip **bağla (Connect)** —
   bu işlem gerekli ortam değişkenlerini otomatik olarak projene ekler
7. Projeyi **yeniden deploy et** (Deployments sekmesi → sağdaki "..." →
   "Redeploy") ki yeni ortam değişkenleri devreye girsin

Bu adım atlanırsa site açılır ama puan kaydetme/okuma çalışmaz — API
"Veritabanı bağlı değil" hatası döner.

## Kurulum (yerel geliştirme)

```bash
npm install
npx vercel login
npx vercel link        # bu klasörü bir Vercel projesine bağla
npx vercel env pull    # KV ortam değişkenlerini yerel .env.local dosyasına indir
npx vercel dev          # hem frontend'i hem API fonksiyonunu birlikte çalıştırır
```

## Canlıya alma (deploy)

**Yöntem 1 — CLI ile hızlı deploy:**
```bash
npx vercel --prod
```

**Yöntem 2 — Git üzerinden otomatik deploy (önerilen):**
1. Bu klasörü bir GitHub reposuna push et (içindekileri, klasörün
   kendisini değil — repo kökünde `package.json`, `src/`, `api/` görünmeli)
2. Vercel dashboard → "Add New..." → "Project" → GitHub reposunu seç
3. Vercel, Vite projesini otomatik tanır (`vercel.json` sayesinde build
   ayarları zaten belli) — "Deploy" de
4. Deploy bitince yukarıdaki "Storage → KV" adımını yap ve yeniden deploy et

## Şirket içi kullanım öncesi ÖNEMLİ notlar

1. **Şifreler düz metin saklanıyor.** Hakem kullanıcı adı/şifresi ve
   yönetici şifresi sadece tarayıcı tarafında kontrol ediliyor, veride
   şifrelenmemiş duruyor. Etkinlik/demo kullanımı için yeterli, gerçek
   kurumsal kullanım için sunucu taraflı kimlik doğrulama eklenmeli.
2. **`api/storage.js` şu an herkese açık.** URL'i bilen biri doğrudan
   API'ye istek atıp veriyi okuyabilir/değiştirebilir. Üretim kullanımı
   için bir doğrulama katmanı (API anahtarı, oturum kontrolü) önerilir.
3. İlk deploy sonrası mutlaka varsayılan şifreleri (`admin123`,
   `hakem1`/`1234` gibi) değiştirin.

## Klasör yapısı

```
├── index.html                # Vite giriş HTML'i
├── package.json
├── vite.config.js
├── vercel.json                # Vercel build ayarları
├── src/
│   ├── main.jsx               # React mount noktası
│   ├── App.jsx                 # Ana uygulama (Claude'da yazılan kod)
│   └── storageClient.js        # window.storage yerine geçen HTTP istemcisi
└── api/
    └── storage.js               # Upstash Redis'ye bağlanan sunucusuz fonksiyon
```
