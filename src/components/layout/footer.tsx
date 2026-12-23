import Link from "next/link";
import { ShieldCheck, ScanFace, Hand } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--teal)] text-white">
                <ScanFace className="h-4 w-4" />
              </div>
              <span className="font-extrabold tracking-tight">FACE SHOP</span>
            </div>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Kelajak texnika va aksessuarlar do&apos;koni. Next.js, Prisma SQLite,
              MediaPipe Computer Vision va WebAuthn/Passkey asosida qurilgan.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold">Sahifalar</h3>
            <ul className="space-y-2 text-sm text-[var(--ink-muted)]">
              <li>
                <Link href="/" className="hover:text-[var(--teal)]">
                  Katalog
                </Link>
              </li>
              <li>
                <Link href="/favorites" className="hover:text-[var(--teal)]">
                  Sevimlilar
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[var(--teal)]">
                  Savat va buyurtma
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[var(--teal)]">
                  Profil va Passkey
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold">Xavfsizlik va Maxfiylik</h3>
            <div className="space-y-2 text-xs text-[var(--ink-muted)] leading-relaxed">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" />
                <span>
                  Kamera faqat yuz mavjudligini tekshiradi. Rasm, yuz vektori yoki
                  biometrik ma&apos;lumot saqlanmaydi.
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Hand className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" />
                <span>
                  Qo&apos;l ishoralari autentifikatsiya yoki to&apos;lovni hech qachon
                  avtomatik tasdiqlamaydi.
                </span>
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold">Demo loyiha</h3>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Haqiqiy pul yechilmaydi va pullik tashqi API ishlatilmaydi. Barcha
              buyurtmalar lokal SQLite bazasida demo rejimda saqlanadi.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--teal-soft)] px-3 py-1 font-mono-tech text-[11px] font-semibold text-[var(--teal)]">
              <span className="h-2 w-2 rounded-full bg-[var(--teal)]" />
              320×240 • 5–10 FPS CV
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <span>© 2026 FACE SHOP — AI Engineering &amp; Startup Academy</span>
          <span className="font-mono-tech">nF-2803 • Full-Stack Edition</span>
        </div>
      </div>
    </footer>
  );
}
