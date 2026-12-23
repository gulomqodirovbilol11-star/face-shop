import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seedProducts = [
  {
    slug: "studio-quloqchin-pro",
    name: "Studio Quloqchin Pro ANC",
    category: "Audio",
    priceUzs: 549_000,
    oldPriceUzs: 699_000,
    badge: "Hit",
    description:
      "Faol shovqinni bekor qiluvchi (ANC) simsiz quloqchinlar. 45 soatgacha batareya, yumshoq memory-foam yostiqchalar va tiniq fazoviy ovoz.",
    specsJson: JSON.stringify({
      Ulanish: "Bluetooth 5.4 / AUX 3.5mm",
      Batareya: "45 soat (ANC bilan 32 soat)",
      Shovqin: "Faol ANC -42 dB",
      Vazn: "248 g",
    }),
    imageUrl: "/products/headphones-pro.svg",
    stock: 18,
    rating: 4.9,
    reviewCount: 124,
    accentColor: "#007F79",
    featured: true,
  },
  {
    slug: "tws-airbuds-neo",
    name: "AirBuds Neo Wireless",
    category: "Audio",
    priceUzs: 289_000,
    oldPriceUzs: 349_000,
    badge: "Yangi",
    description:
      "Ixcham va yengil TWS quloqchinlar. Past kechikish rejimi o'yinlar uchun ideal, USB-C tezkor quvvatlash g'ilofi bilan.",
    specsJson: JSON.stringify({
      Ulanish: "Bluetooth 5.3",
      Batareya: "6 soat / g'ilof bilan 30 soat",
      Himoya: "IPX5 suvga chidamli",
      Zaryad: "USB-C Fast Charge",
    }),
    imageUrl: "/products/earbuds-air.svg",
    stock: 32,
    rating: 4.8,
    reviewCount: 89,
    accentColor: "#06b6d4",
    featured: false,
  },
  {
    slug: "usb-studiya-mikrofoni",
    name: "Pulse USB Studiya Mikrofoni",
    category: "Audio",
    priceUzs: 429_000,
    oldPriceUzs: null,
    badge: "Pro",
    description:
      "Podkast, dars yozish va striming uchun kardioid kondensator mikrofon. Plug & Play USB-C ulanish va sensorli mute tugmasi.",
    specsJson: JSON.stringify({
      Tur: "Kardioid kondensator",
      Namuna: "24-bit / 96 kHz",
      Ulanish: "USB-C / USB-A",
      Qoʻshimcha: "Zero-latency monitoring",
    }),
    imageUrl: "/products/mic-studio.svg",
    stock: 14,
    rating: 4.9,
    reviewCount: 53,
    accentColor: "#10b981",
    featured: false,
  },
  {
    slug: "mexanik-klaviatura-rgb",
    name: "Apex Mexanik Klaviatura RGB",
    category: "Klaviatura va sichqoncha",
    priceUzs: 389_000,
    oldPriceUzs: 459_000,
    badge: "Hit",
    description:
      "75% ixcham mexanik klaviatura. Issiq almashtiriladigan (hot-swap) Red switchlar, PBT tugmalar va dinamik teal RGB yoritish.",
    specsJson: JSON.stringify({
      Format: "75% (82 tugma)",
      Switch: "Linear Red (Hot-swap)",
      Ulanish: "Simli USB-C / 2.4GHz / BT",
      Yoritish: "16.8M RGB",
    }),
    imageUrl: "/products/mech-keyboard.svg",
    stock: 21,
    rating: 4.9,
    reviewCount: 162,
    accentColor: "#007F79",
    featured: true,
  },
  {
    slug: "ultralight-sichqoncha-pro",
    name: "UltraLight Simsiz Sichqoncha",
    category: "Klaviatura va sichqoncha",
    priceUzs: 199_000,
    oldPriceUzs: 249_000,
    badge: "-20%",
    description:
      "Atigi 58 gramm vaznga ega ergonomik sichqoncha. 26 000 DPI optik sensor va 80 soatgacha ishlaydigan batareya.",
    specsJson: JSON.stringify({
      Sensor: "26 000 DPI optik",
      Vazn: "58 g",
      Ulanish: "2.4GHz / Bluetooth / USB-C",
      Batareya: "80 soat",
    }),
    imageUrl: "/products/gaming-mouse.svg",
    stock: 27,
    rating: 4.8,
    reviewCount: 94,
    accentColor: "#0ea5e9",
    featured: false,
  },
  {
    slug: "neon-desk-mat-xl",
    name: "Neon Control Desk Mat XL",
    category: "Klaviatura va sichqoncha",
    priceUzs: 129_000,
    oldPriceUzs: null,
    badge: "Yangi",
    description:
      "900×400 mm o'lchamdagi suv o'tkazmaydigan mikrofiber stol gilamchasi. Tikilgan chetlar va sirpanmaydigan kauchuk taglik.",
    specsJson: JSON.stringify({
      Olcham: "900 × 400 × 4 mm",
      Material: "Mikrofiber + rezina",
      Chet: "Ikki qavatli tikuv",
      Yuzasi: "Speed + Control",
    }),
    imageUrl: "/products/desk-mat.svg",
    stock: 40,
    rating: 4.7,
    reviewCount: 41,
    accentColor: "#10b981",
    featured: false,
  },
  {
    slug: "vision-27-4k-monitor",
    name: "Vision 27\" 4K IPS Monitor",
    category: "Monitor va kamera",
    priceUzs: 3_290_000,
    oldPriceUzs: 3_690_000,
    badge: "Flagship",
    description:
      "Yupqa ramkali 27 dyuymli 4K IPS displey. 99% sRGB rang aniqligi, USB-C 65W quvvat uzatish va ko'zni himoya qiluvchi rejim.",
    specsJson: JSON.stringify({
      Diagonal: "27 dyuym IPS",
      Aniqlik: "3840 × 2160 (4K UHD)",
      Yangilanish: "75 Hz / HDR400",
      Portlar: "USB-C 65W, 2×HDMI, DP",
    }),
    imageUrl: "/products/monitor-4k.svg",
    stock: 8,
    rating: 5.0,
    reviewCount: 38,
    accentColor: "#007F79",
    featured: true,
  },
  {
    slug: "ai-4k-veb-kamera",
    name: "AI Focus 4K Veb-kamera",
    category: "Monitor va kamera",
    priceUzs: 479_000,
    oldPriceUzs: 549_000,
    badge: "CV Ready",
    description:
      "Computer Vision va onlayn darslar uchun yaratilgan tiniq 4K veb-kamera. Avtofokus, HDR yorug'lik balansi va maxfiylik pardasi.",
    specsJson: JSON.stringify({
      Video: "4K 30fps / 1080p 60fps",
      Fokus: "Tezkor AI Avtofokus",
      Korish: "90° keng burchak",
      Xavfsizlik: "Mexanik maxfiylik pardasi",
    }),
    imageUrl: "/products/webcam-4k.svg",
    stock: 15,
    rating: 4.9,
    reviewCount: 77,
    accentColor: "#2dd4bf",
    featured: true,
  },
  {
    slug: "powerbank-20000-gan",
    name: "VoltCore PowerBank 20 000 mAh",
    category: "Quvvat va kabellar",
    priceUzs: 319_000,
    oldPriceUzs: 379_000,
    badge: "Hit",
    description:
      "Noutbuk va telefonlarni 65W PD tezkor zaryadlovchi raqamli ekranli powerbank. Bir vaqtning o'zida 3 ta qurilmani quvvatlaydi.",
    specsJson: JSON.stringify({
      Sigim: "20 000 mAh (74 Wh)",
      Quvvat: "65W USB-C Power Delivery",
      Ekran: "LED foiz ko'rsatkich",
      Portlar: "2×USB-C, 1×USB-A",
    }),
    imageUrl: "/products/powerbank.svg",
    stock: 29,
    rating: 4.8,
    reviewCount: 112,
    accentColor: "#14b8a6",
    featured: false,
  },
  {
    slug: "usb-c-8-in-1-hub",
    name: "DockFlow USB-C 8-in-1 Hub",
    category: "Quvvat va kabellar",
    priceUzs: 239_000,
    oldPriceUzs: null,
    badge: null,
    description:
      "Alyuminiy korpusli ko'p funksiyali adapter: 4K HDMI, Gigabit Ethernet, 3×USB 3.2, SD/microSD va 100W PD pass-through.",
    specsJson: JSON.stringify({
      HDMI: "4K @ 60Hz",
      PD: "100W pass-through",
      Tarmoq: "1 Gbps RJ45 Ethernet",
      Korpus: "CNC alyuminiy",
    }),
    imageUrl: "/products/usb-hub.svg",
    stock: 22,
    rating: 4.8,
    reviewCount: 64,
    accentColor: "#0ea5e9",
    featured: false,
  },
  {
    slug: "100w-gan-zaryadlovchi",
    name: "NanoCharge 100W GaN Adapter",
    category: "Quvvat va kabellar",
    priceUzs: 269_000,
    oldPriceUzs: 319_000,
    badge: "Tezkor",
    description:
      "GaN texnologiyasi tufayli odatiy zaryadlovchidan 45% kichik. Qizib ketishdan aqlli himoya va 3 ta tezkor port.",
    specsJson: JSON.stringify({
      Quvvat: "100W maksimal",
      Texnologiya: "GaN III",
      Portlar: "2×USB-C, 1×USB-A",
      Himoya: "Over-temp / Short-circuit",
    }),
    imageUrl: "/products/gan-charger.svg",
    stock: 34,
    rating: 4.9,
    reviewCount: 83,
    accentColor: "#06b6d4",
    featured: false,
  },
  {
    slug: "smart-watch-pulse-x",
    name: "Pulse X Aqlli Soat",
    category: "Aqlli gadjetlar",
    priceUzs: 649_000,
    oldPriceUzs: 799_000,
    badge: "-19%",
    description:
      "AMOLED ekranli zamonaviy aqlli soat. Yurak urishi, uyqu monitoringi, 100+ sport rejimi va 12 kunlik avtonom ishlash.",
    specsJson: JSON.stringify({
      Ekran: "1.9\" AMOLED Always-On",
      Batareya: "12 kungacha",
      Suvga: "5 ATM himoya",
      Sensor: "SpO2, HR, GPS",
    }),
    imageUrl: "/products/smartwatch.svg",
    stock: 16,
    rating: 4.8,
    reviewCount: 95,
    accentColor: "#2dd4bf",
    featured: false,
  },
  {
    slug: "smart-led-stol-lampasi",
    name: "Lumen Smart LED Stol Lampasi",
    category: "Aqlli gadjetlar",
    priceUzs: 219_000,
    oldPriceUzs: null,
    badge: "Yangi",
    description:
      "Dasturlash va o'qish uchun miltillamaydigan (flicker-free) aqlli lampa. 3 xil rang harorati va sensorli yorqinlik boshqaruvi.",
    specsJson: JSON.stringify({
      Yoruglik: "2700K — 6500K sozlanuvchi",
      Indeks: "CRI 95+ tabiiy rang",
      Boshqaruv: "Sensorli panel",
      Quvvat: "12W USB-C",
    }),
    imageUrl: "/products/desk-lamp.svg",
    stock: 25,
    rating: 4.7,
    reviewCount: 47,
    accentColor: "#22d3ee",
    featured: false,
  },
  {
    slug: "portable-ssd-1tb",
    name: "FlashVault Portable SSD 1TB",
    category: "Quvvat va kabellar",
    priceUzs: 899_000,
    oldPriceUzs: 999_000,
    badge: "Pro",
    description:
      "1050 MB/s tezlikka ega ixcham tashqi SSD. Zarbaga chidamli korpus, USB 3.2 Gen 2 interfeysi va ma'lumotlarni himoyalash.",
    specsJson: JSON.stringify({
      Sigim: "1 TB NVMe",
      Tezlik: "1050 MB/s o'qish",
      Interfeys: "USB-C 3.2 Gen 2",
      Himoya: "IP55 + zarbaga chidamli",
    }),
    imageUrl: "/products/ssd-nvme.svg",
    stock: 11,
    rating: 4.9,
    reviewCount: 68,
    accentColor: "#38bdf8",
    featured: false,
  },
];

async function main() {
  console.log("Seeding FACE SHOP products...");
  for (const product of seedProducts) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: product,
      create: product,
    });
  }

  // Default demo profile (no biometric data stored!)
  await prisma.user.upsert({
    where: { email: "ali@example.com" },
    update: {},
    create: {
      name: "Demo Ali",
      email: "ali@example.com",
      isDemo: true,
    },
  });

  console.log(`Seeded ${seedProducts.length} products and 1 demo user.`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
