-- FACE SHOP — Supabase PostgreSQL Schema (isolated fs_* tables)
-- Safe to run alongside existing projects in Supabase Free Tier.
-- Zero biometric data, photos, or face vectors are ever stored.

CREATE TABLE IF NOT EXISTS public.fs_products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_uzs INTEGER NOT NULL CHECK (price_uzs >= 0),
  old_price_uzs INTEGER,
  badge TEXT,
  description TEXT NOT NULL,
  specs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_url TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 12 CHECK (stock >= 0),
  rating DOUBLE PRECISION NOT NULL DEFAULT 4.8,
  review_count INTEGER NOT NULL DEFAULT 24,
  accent_color TEXT NOT NULL DEFAULT '#007F79',
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fs_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  is_demo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fs_passkeys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.fs_users(id) ON DELETE CASCADE,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0,
  transports_json JSONB,
  device_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.fs_challenges (
  id TEXT PRIMARY KEY,
  challenge TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES public.fs_users(id) ON DELETE CASCADE,
  email TEXT,
  type TEXT NOT NULL CHECK (type IN ('registration', 'authentication')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fs_cart_items (
  id TEXT PRIMARY KEY,
  session_key TEXT NOT NULL,
  user_id TEXT REFERENCES public.fs_users(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL REFERENCES public.fs_products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_key, product_id)
);

CREATE TABLE IF NOT EXISTS public.fs_favorites (
  id TEXT PRIMARY KEY,
  session_key TEXT NOT NULL,
  user_id TEXT REFERENCES public.fs_users(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL REFERENCES public.fs_products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_key, product_id)
);

CREATE TABLE IF NOT EXISTS public.fs_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  session_key TEXT NOT NULL,
  user_id TEXT REFERENCES public.fs_users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  note TEXT,
  total_uzs INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'DEMO_TASDIQLANDI',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fs_order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.fs_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.fs_products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  price_uzs INTEGER NOT NULL,
  quantity INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fs_products_category ON public.fs_products(category);
CREATE INDEX IF NOT EXISTS idx_fs_cart_session ON public.fs_cart_items(session_key);
CREATE INDEX IF NOT EXISTS idx_fs_favorites_session ON public.fs_favorites(session_key);
CREATE INDEX IF NOT EXISTS idx_fs_orders_session ON public.fs_orders(session_key);
CREATE INDEX IF NOT EXISTS idx_fs_challenges_expires ON public.fs_challenges(expires_at);

-- Enable Row Level Security (server uses service_role key; anon can only read catalog)
ALTER TABLE public.fs_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_passkeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fs_order_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'fs_products' AND policyname = 'fs_products_public_read'
  ) THEN
    CREATE POLICY fs_products_public_read ON public.fs_products FOR SELECT USING (true);
  END IF;
END $$;

-- Seed 14 FACE SHOP products
INSERT INTO public.fs_products
  (id, slug, name, category, price_uzs, old_price_uzs, badge, description, specs_json, image_url, stock, rating, review_count, accent_color, featured)
VALUES
  ('p-1', 'studio-quloqchin-pro', 'Studio Quloqchin Pro ANC', 'Audio', 549000, 699000, 'Hit', 'Faol shovqinni bekor qiluvchi (ANC) simsiz quloqchinlar. 45 soatgacha batareya, yumshoq memory-foam yostiqchalar va tiniq fazoviy ovoz.', '{"Ulanish":"Bluetooth 5.4 / AUX 3.5mm","Batareya":"45 soat (ANC bilan 32 soat)","Shovqin":"Faol ANC -42 dB","Vazn":"248 g"}'::jsonb, '/products/headphones-pro.svg', 18, 4.9, 124, '#007F79', true),
  ('p-2', 'tws-airbuds-neo', 'AirBuds Neo Wireless', 'Audio', 289000, 349000, 'Yangi', 'Ixcham va yengil TWS quloqchinlar. Past kechikish rejimi o''yinlar uchun ideal, USB-C tezkor quvvatlash g''ilofi bilan.', '{"Ulanish":"Bluetooth 5.3","Batareya":"6 soat / g''ilof bilan 30 soat","Himoya":"IPX5 suvga chidamli","Zaryad":"USB-C Fast Charge"}'::jsonb, '/products/earbuds-air.svg', 32, 4.8, 89, '#06b6d4', false),
  ('p-3', 'usb-studiya-mikrofoni', 'Pulse USB Studiya Mikrofoni', 'Audio', 429000, NULL, 'Pro', 'Podkast, dars yozish va striming uchun kardioid kondensator mikrofon. Plug & Play USB-C ulanish va sensorli mute tugmasi.', '{"Tur":"Kardioid kondensator","Namuna":"24-bit / 96 kHz","Ulanish":"USB-C / USB-A","Qo''shimcha":"Zero-latency monitoring"}'::jsonb, '/products/mic-studio.svg', 14, 4.9, 53, '#10b981', false),
  ('p-4', 'mexanik-klaviatura-rgb', 'Apex Mexanik Klaviatura RGB', 'Klaviatura va sichqoncha', 389000, 459000, 'Hit', '75% ixcham mexanik klaviatura. Issiq almashtiriladigan (hot-swap) Red switchlar, PBT tugmalar va dinamik teal RGB yoritish.', '{"Format":"75% (82 tugma)","Switch":"Linear Red (Hot-swap)","Ulanish":"Simli USB-C / 2.4GHz / BT","Yoritish":"16.8M RGB"}'::jsonb, '/products/mech-keyboard.svg', 21, 4.9, 162, '#007F79', true),
  ('p-5', 'ultralight-sichqoncha-pro', 'UltraLight Simsiz Sichqoncha', 'Klaviatura va sichqoncha', 199000, 249000, '-20%', 'Atigi 58 gramm vaznga ega ergonomik sichqoncha. 26 000 DPI optik sensor va 80 soatgacha ishlaydigan batareya.', '{"Sensor":"26 000 DPI optik","Vazn":"58 g","Ulanish":"2.4GHz / Bluetooth / USB-C","Batareya":"80 soat"}'::jsonb, '/products/gaming-mouse.svg', 27, 4.8, 94, '#0ea5e9', false),
  ('p-6', 'neon-desk-mat-xl', 'Neon Control Desk Mat XL', 'Klaviatura va sichqoncha', 129000, NULL, 'Yangi', '900x400 mm o''lchamdagi suv o''tkazmaydigan mikrofiber stol gilamchasi. Tikilgan chetlar va sirpanmaydigan kauchuk taglik.', '{"Olcham":"900 x 400 x 4 mm","Material":"Mikrofiber + rezina","Chet":"Ikki qavatli tikuv","Yuzasi":"Speed + Control"}'::jsonb, '/products/desk-mat.svg', 40, 4.7, 41, '#10b981', false),
  ('p-7', 'vision-27-4k-monitor', 'Vision 27" 4K IPS Monitor', 'Monitor va kamera', 3290000, 3690000, 'Flagship', 'Yupqa ramkali 27 dyuymli 4K IPS displey. 99% sRGB rang aniqligi, USB-C 65W quvvat uzatish va ko''zni himoya qiluvchi rejim.', '{"Diagonal":"27 dyuym IPS","Aniqlik":"3840 x 2160 (4K UHD)","Yangilanish":"75 Hz / HDR400","Portlar":"USB-C 65W, 2xHDMI, DP"}'::jsonb, '/products/monitor-4k.svg', 8, 5.0, 38, '#007F79', true),
  ('p-8', 'ai-4k-veb-kamera', 'AI Focus 4K Veb-kamera', 'Monitor va kamera', 479000, 549000, 'CV Ready', 'Computer Vision va onlayn darslar uchun yaratilgan tiniq 4K veb-kamera. Avtofokus, HDR yorug''lik balansi va maxfiylik pardasi.', '{"Video":"4K 30fps / 1080p 60fps","Fokus":"Tezkor AI Avtofokus","Korish":"90 daraja keng burchak","Xavfsizlik":"Mexanik maxfiylik pardasi"}'::jsonb, '/products/webcam-4k.svg', 15, 4.9, 77, '#2dd4bf', true),
  ('p-9', 'powerbank-20000-gan', 'VoltCore PowerBank 20 000 mAh', 'Quvvat va kabellar', 319000, 379000, 'Hit', 'Noutbuk va telefonlarni 65W PD tezkor zaryadlovchi raqamli ekranli powerbank. Bir vaqtning o''zida 3 ta qurilmani quvvatlaydi.', '{"Sigim":"20 000 mAh (74 Wh)","Quvvat":"65W USB-C Power Delivery","Ekran":"LED foiz ko''rsatkich","Portlar":"2xUSB-C, 1xUSB-A"}'::jsonb, '/products/powerbank.svg', 29, 4.8, 112, '#14b8a6', false),
  ('p-10', 'usb-c-8-in-1-hub', 'DockFlow USB-C 8-in-1 Hub', 'Quvvat va kabellar', 239000, NULL, NULL, 'Alyuminiy korpusli ko''p funksiyali adapter: 4K HDMI, Gigabit Ethernet, 3xUSB 3.2, SD/microSD va 100W PD pass-through.', '{"HDMI":"4K @ 60Hz","PD":"100W pass-through","Tarmoq":"1 Gbps RJ45 Ethernet","Korpus":"CNC alyuminiy"}'::jsonb, '/products/usb-hub.svg', 22, 4.8, 64, '#0ea5e9', false),
  ('p-11', '100w-gan-zaryadlovchi', 'NanoCharge 100W GaN Adapter', 'Quvvat va kabellar', 269000, 319000, 'Tezkor', 'GaN texnologiyasi tufayli odatiy zaryadlovchidan 45% kichik. Qizib ketishdan aqlli himoya va 3 ta tezkor port.', '{"Quvvat":"100W maksimal","Texnologiya":"GaN III","Portlar":"2xUSB-C, 1xUSB-A","Himoya":"Over-temp / Short-circuit"}'::jsonb, '/products/gan-charger.svg', 34, 4.9, 83, '#06b6d4', false),
  ('p-12', 'smart-watch-pulse-x', 'Pulse X Aqlli Soat', 'Aqlli gadjetlar', 649000, 799000, '-19%', 'AMOLED ekranli zamonaviy aqlli soat. Yurak urishi, uyqu monitoringi, 100+ sport rejimi va 12 kunlik avtonom ishlash.', '{"Ekran":"1.9 AMOLED Always-On","Batareya":"12 kungacha","Suvga":"5 ATM himoya","Sensor":"SpO2, HR, GPS"}'::jsonb, '/products/smartwatch.svg', 16, 4.8, 95, '#2dd4bf', false),
  ('p-13', 'smart-led-stol-lampasi', 'Lumen Smart LED Stol Lampasi', 'Aqlli gadjetlar', 219000, NULL, 'Yangi', 'Dasturlash va o''qish uchun miltillamaydigan (flicker-free) aqlli lampa. 3 xil rang harorati va sensorli yorqinlik boshqaruvi.', '{"Yoruglik":"2700K - 6500K sozlanuvchi","Indeks":"CRI 95+ tabiiy rang","Boshqaruv":"Sensorli panel","Quvvat":"12W USB-C"}'::jsonb, '/products/desk-lamp.svg', 25, 4.7, 47, '#22d3ee', false),
  ('p-14', 'portable-ssd-1tb', 'FlashVault Portable SSD 1TB', 'Quvvat va kabellar', 899000, 999000, 'Pro', '1050 MB/s tezlikka ega ixcham tashqi SSD. Zarbaga chidamli korpus, USB 3.2 Gen 2 interfeysi va ma''lumotlarni himoyalash.', '{"Sigim":"1 TB NVMe","Tezlik":"1050 MB/s o''qish","Interfeys":"USB-C 3.2 Gen 2","Himoya":"IP55 + zarbaga chidamli"}'::jsonb, '/products/ssd-nvme.svg', 11, 4.9, 68, '#38bdf8', false)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  price_uzs = EXCLUDED.price_uzs,
  old_price_uzs = EXCLUDED.old_price_uzs,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  specs_json = EXCLUDED.specs_json,
  image_url = EXCLUDED.image_url,
  stock = EXCLUDED.stock,
  rating = EXCLUDED.rating,
  review_count = EXCLUDED.review_count,
  accent_color = EXCLUDED.accent_color,
  featured = EXCLUDED.featured,
  updated_at = now();

INSERT INTO public.fs_users (id, name, email, is_demo)
VALUES ('u-demo-ali', 'Demo Ali', 'ali@example.com', true)
ON CONFLICT (email) DO NOTHING;
