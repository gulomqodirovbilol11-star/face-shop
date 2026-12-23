# FACE SHOP — Bento Neo-Tech Full-Stack Texnika Do'koni

> **nF-2803 / AI Engineering & Startup Academy** — `FACE_SHOP_vazifa.pdf` (Mission 01–06) talablari asosida **full-stack senior** darajada qurilgan online texnika va aksessuarlar do'koni. Pullik API ishlatilmaydi.

## Asosiy imkoniyatlar

- **Bento Neo-Tech Showroom UI:** `#007F79` teal + deep navy rang palitrasi, Light/Dark rejim, 3D-feel product cards, custom local SVG rasmlar (`public/products/*.svg` — 14 ta mahsulot).
- **To'liq E-Commerce:**
  - `14` ta mahsulot, `5` ta kategoriya, qidiruv va saralash (tavsiya etilgan, narx, reyting)
  - Mahsulot tafsilotlari sahifasi (`/products/[slug]`) — texnik xususiyatlar, ombor soni, miqdor tanlash, o'xshash mahsulotlar
  - Savat (`/cart`) — CRUD (qo'shish, sonini o'zgartirish, o'chirish, jami narx `so'm`da, `500 000 so'm`dan bepul yetkazib berish) va alohida tasdiqlanadigan demo buyurtma
  - Sevimlilar (`/favorites`)
  - Profil va Buyurtmalar tarixi (`/profile`)
- **Kamera orqali yuz mavjudligini tekshirish (MediaPipe Face Detector):**
  - Faqat foydalanuvchi yoqqanida ishlaydi (`320×240`, `5–10 FPS`, yagona faol detektor)
  - Jonli yashil/teal ramka (`Yuz mavjud` / `Yuz mavjud emas`) + `Stop` tugmasi
  - **Maxfiylik kafolati:** hech qanday rasm, yuz vektori yoki biometrik ma'lumot saqlanmaydi; shaxsni isbotlamaydi
- **Haqiqiy Face ID / Passkey (WebAuthn):**
  - `@simplewebauthn/server` + `@simplewebauthn/browser`
  - Serverda bir martalik challenge (5 daqiqa TTL), origin/rpID va counter tekshiruvi
  - Windows Hello, Touch ID, Face ID yoki qurilma PIN orqali xavfsiz kirish
- **Qo'l ishoralari boshqaruvi (MediaPipe Hand Landmarker):**
  - `5 barmoq` (ochiq kaft) → Kamerali kirish oynasini ochish
  - `2 barmoq` → Keyingi mahsulotni tanlash
  - `Pinch` (bosh + ko'rsatkich) → Tanlangan mahsulotni savatga bir marta qo'shish
  - `Musht` → Kamera boshqaruvini pauza qilish
  - `1 soniya` barqarorlik + **neytral holatdan himoya** (takrorlanishning oldini oladi)
  - Har bir ishora uchun oddiy tugma fallback (kamera rad etilsa ham sayt to'liq ishlaydi)
  - Ishoralar hech qachon autentifikatsiya yoki to'lovni tasdiqlamaydi

## Texnologiyalar (100% bepul / open-source)

- **Frontend:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Framer Motion, Lucide Icons, Sonner
- **Backend & DB:** Next.js API Routes, Prisma ORM, SQLite (lokal dev) / Supabase PostgreSQL (production)
- **Computer Vision:** `@mediapipe/tasks-vision` (brauzerda bepul ishlaydi, pullik API yo'q)
- **Security:** `@simplewebauthn/server` & `browser`, HMAC-SHA256 HTTP-only session cookie, Zod validation
- **Tests:** Vitest (gesture state machine, landmark classification, HMAC security, UZS formatting, validation guardrails)

## Ishga tushirish (Lokal)

```bash
pnpm install
pnpm db:setup
pnpm dev
```

Brauzerda `http://localhost:3000` manzilini oching.

## Tekshiruv buyruqlari

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

## Muhit o'zgaruvchilari (`.env.example`)

- `DATABASE_URL` — Lokal SQLite (`file:./dev.db`) yoki Supabase PostgreSQL URI
- `SESSION_SECRET` — HMAC session cookie imzolash kaliti (32+ belgi)
- `WEBAUTHN_RP_NAME`, `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN` — Passkey sozlamalari

## Mission 06 Tekshiruv ro'yxati

- [x] 14 ta mahsulot ko'rinadi; qidiruv va kategoriya ishlaydi
- [x] Savatga qo'shish, sonini o'zgartirish, o'chirish va jami narx `so'm`da ishlaydi
- [x] Demo profil qayta ochilganda ism bilan salomlashadi
- [x] Kamera ruxsati rad etilsa sayt buzilmaydi (fallback tugmalar faol)
- [x] Yuz yo'qolsa holat yangilanadi; boshqa yuzni shaxs deb tanimaydi
- [x] Kaft oynani 1 marta ochadi; pinch savatga takror qo'shmaydi (1s + neytral latch)
- [x] Stop bosilganda kamera oqimi to'xtaydi
- [x] 360px ekranda gorizontal scroll yo'q (`overflow-x-clip`, responsive grid)
