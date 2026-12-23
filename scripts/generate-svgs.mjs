import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const outDir = path.join(process.cwd(), "public", "products");
mkdirSync(outDir, { recursive: true });

function wrap(title, accent, accent2, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="${title}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="72%">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="65%" stop-color="#e8eff2"/>
      <stop offset="100%" stop-color="#d5e2e6"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="42%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dark" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0b132b"/>
    </linearGradient>
    <linearGradient id="metal" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="50%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="acc" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${accent2}"/>
    </linearGradient>
    <linearGradient id="glass" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.16"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0b132b" flood-opacity="0.22"/>
    </filter>
  </defs>
  <rect width="640" height="480" fill="url(#bg)"/>
  <g opacity="0.18" stroke="#0f172a" stroke-width="1">
    <line x1="0" y1="96" x2="640" y2="96"/>
    <line x1="0" y1="192" x2="640" y2="192"/>
    <line x1="0" y1="288" x2="640" y2="288"/>
    <line x1="0" y1="384" x2="640" y2="384"/>
    <line x1="128" y1="0" x2="128" y2="480"/>
    <line x1="256" y1="0" x2="256" y2="480"/>
    <line x1="384" y1="0" x2="384" y2="480"/>
    <line x1="512" y1="0" x2="512" y2="480"/>
  </g>
  <circle cx="320" cy="235" r="195" fill="url(#glow)"/>
  <ellipse cx="320" cy="392" rx="165" ry="22" fill="#0b132b" opacity="0.14"/>
  <g filter="url(#shadow)">
    ${body}
  </g>
  <circle cx="52" cy="52" r="6" fill="url(#acc)"/>
  <rect x="68" y="48" width="42" height="8" rx="4" fill="#0b132b" opacity="0.16"/>
  <rect x="530" y="424" width="60" height="6" rx="3" fill="${accent}" opacity="0.45"/>
</svg>`;
}

const products = {
  "headphones-pro.svg": wrap(
    "Studio Quloqchin Pro",
    "#007F79",
    "#14b8a6",
    `<path d="M196 250 C196 140 252 96 320 96 C388 96 444 140 444 250" fill="none" stroke="url(#dark)" stroke-width="26" stroke-linecap="round"/>
     <path d="M214 238 C214 152 262 114 320 114 C378 114 426 152 426 238" fill="none" stroke="url(#acc)" stroke-width="6" stroke-linecap="round"/>
     <rect x="166" y="218" width="64" height="122" rx="30" fill="url(#dark)"/>
     <rect x="210" y="228" width="24" height="102" rx="12" fill="url(#metal)"/>
     <rect x="410" y="218" width="64" height="122" rx="30" fill="url(#dark)"/>
     <rect x="406" y="228" width="24" height="102" rx="12" fill="url(#metal)"/>
     <circle cx="195" cy="278" r="21" fill="none" stroke="url(#acc)" stroke-width="4"/>
     <circle cx="445" cy="278" r="21" fill="none" stroke="url(#acc)" stroke-width="4"/>
     <path d="M270 103 L370 103" stroke="#94a3b8" stroke-width="4" stroke-linecap="round" opacity="0.45"/>`
  ),

  "earbuds-air.svg": wrap(
    "TWS AirBuds Neo",
    "#007F79",
    "#06b6d4",
    `<rect x="195" y="190" width="250" height="175" rx="64" fill="url(#dark)"/>
     <rect x="205" y="200" width="230" height="155" rx="56" fill="none" stroke="url(#acc)" stroke-width="2.5" opacity="0.65"/>
     <path d="M200 245 Q320 262 440 245" fill="none" stroke="#475569" stroke-width="3"/>
     <circle cx="320" cy="285" r="7" fill="#14b8a6"/>
     <ellipse cx="268" cy="186" rx="36" ry="30" fill="#f1f5f9"/>
     <rect x="258" y="196" width="20" height="62" rx="10" fill="#e2e8f0"/>
     <ellipse cx="272" cy="182" rx="12" ry="9" fill="url(#acc)"/>
     <ellipse cx="372" cy="186" rx="36" ry="30" fill="#f1f5f9"/>
     <rect x="362" y="196" width="20" height="62" rx="10" fill="#e2e8f0"/>
     <ellipse cx="368" cy="182" rx="12" ry="9" fill="url(#acc)"/>`
  ),

  "mech-keyboard.svg": wrap(
    "Mexanik Klaviatura RGB",
    "#007F79",
    "#22d3ee",
    `<g transform="translate(86,155) skewX(-6) rotate(-4 230 90)">
       <rect x="0" y="18" width="468" height="176" rx="22" fill="#0b132b"/>
       <rect x="6" y="6" width="468" height="176" rx="22" fill="url(#dark)" stroke="#334155" stroke-width="2"/>
       <rect x="16" y="16" width="448" height="156" rx="14" fill="#0f172a"/>
       ${[0, 1, 2, 3].map((row) =>
         Array.from({ length: row === 3 ? 8 : 11 })
           .map((_, col) => {
             const w = row === 3 && col === 3 ? 118 : 32;
             const xBase = row === 3 && col > 3 ? 28 + col * 38 + 86 : 28 + col * 38;
             if (xBase + w > 452) return "";
             const isAcc = (row === 0 && col === 0) || (row === 2 && col === 10) || (row === 3 && col === 3);
             return `<rect x="${xBase}" y="${28 + row * 34}" width="${w}" height="26" rx="6" fill="${isAcc ? "url(#acc)" : "#334155"}"/>`;
           })
           .join("")
       ).join("")}
       <rect x="24" y="170" width="432" height="5" rx="2.5" fill="url(#acc)" opacity="0.85"/>
     </g>`
  ),

  "gaming-mouse.svg": wrap(
    "UltraLight Sichqoncha",
    "#007F79",
    "#0ea5e9",
    `<path d="M320 98 C242 98 206 160 208 248 C210 330 248 378 320 378 C392 378 430 330 432 248 C434 160 398 98 320 98 Z" fill="url(#dark)"/>
     <path d="M320 100 C250 100 220 156 222 222 L316 222 L316 100 Z" fill="#1e293b"/>
     <path d="M324 100 L324 222 L418 222 C420 156 390 100 324 100 Z" fill="#273449"/>
     <rect x="307" y="136" width="26" height="58" rx="13" fill="url(#acc)"/>
     <line x1="320" y1="146" x2="320" y2="184" stroke="#0b132b" stroke-width="3" stroke-linecap="round"/>
     <path d="M238 292 C258 340 382 340 402 292" fill="none" stroke="url(#acc)" stroke-width="6" stroke-linecap="round"/>
     <circle cx="320" cy="272" r="10" fill="url(#acc)" opacity="0.9"/>
     <path d="M255 152 Q278 130 302 128" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.2" stroke-linecap="round"/>`
  ),

  "desk-mat.svg": wrap(
    "Neon Desk Mat XL",
    "#007F79",
    "#10b981",
    `<g transform="translate(86,158) skewX(-10)">
       <rect x="0" y="12" width="468" height="196" rx="18" fill="#0b132b"/>
       <rect x="4" y="4" width="460" height="196" rx="16" fill="url(#dark)" stroke="url(#acc)" stroke-width="5"/>
       <path d="M38 148 Q160 40 278 122 T430 66" fill="none" stroke="url(#acc)" stroke-width="4" opacity="0.8"/>
       <path d="M38 168 Q180 78 300 150 T430 102" fill="none" stroke="#38bdf8" stroke-width="2.5" opacity="0.5"/>
       <circle cx="110" cy="70" r="18" fill="url(#acc)" opacity="0.35"/>
       <rect x="348" y="140" width="84" height="28" rx="10" fill="#1e293b" stroke="#475569"/>
     </g>`
  ),

  "monitor-4k.svg": wrap(
    "27 dyuymli 4K Monitor",
    "#007F79",
    "#38bdf8",
    `<rect x="292" y="294" width="56" height="66" rx="8" fill="url(#metal)"/>
     <rect x="224" y="352" width="192" height="18" rx="9" fill="url(#dark)"/>
     <rect x="112" y="88" width="416" height="240" rx="20" fill="url(#dark)"/>
     <rect x="128" y="104" width="384" height="202" rx="12" fill="#020617"/>
     <rect x="128" y="104" width="384" height="202" rx="12" fill="url(#glass)"/>
     <circle cx="242" cy="204" r="56" fill="url(#acc)" opacity="0.72"/>
     <circle cx="378" cy="182" r="42" fill="#38bdf8" opacity="0.52"/>
     <rect x="158" y="136" width="120" height="12" rx="6" fill="#e2e8f0" opacity="0.85"/>
     <rect x="158" y="158" width="76" height="8" rx="4" fill="#94a3b8" opacity="0.6"/>
     <rect x="330" y="232" width="150" height="44" rx="10" fill="#0f172a" stroke="#14b8a6" stroke-width="2" opacity="0.9"/>
     <circle cx="320" cy="316" r="3" fill="#14b8a6"/>`
  ),

  "webcam-4k.svg": wrap(
    "AI 4K Veb-kamera",
    "#007F79",
    "#2dd4bf",
    `<path d="M220 330 L420 330 L396 364 L244 364 Z" fill="url(#metal)"/>
     <rect x="282" y="268" width="76" height="72" rx="12" fill="url(#dark)"/>
     <rect x="148" y="148" width="344" height="134" rx="67" fill="url(#dark)" stroke="#334155" stroke-width="3"/>
     <circle cx="320" cy="215" r="50" fill="#0f172a" stroke="url(#metal)" stroke-width="10"/>
     <circle cx="320" cy="215" r="32" fill="url(#acc)" opacity="0.85"/>
     <circle cx="320" cy="215" r="16" fill="#020617"/>
     <circle cx="308" cy="202" r="7" fill="#ffffff" opacity="0.72"/>
     <circle cx="210" cy="215" r="7" fill="#10b981"/>
     <rect x="404" y="207" width="44" height="16" rx="8" fill="#334155"/>`
  ),

  "powerbank.svg": wrap(
    "PowerBank 20000mAh GaN",
    "#007F79",
    "#14b8a6",
    `<rect x="208" y="92" width="224" height="300" rx="34" fill="url(#dark)" stroke="#334155" stroke-width="3"/>
     <rect x="236" y="128" width="168" height="94" rx="16" fill="#020617" stroke="url(#acc)" stroke-width="2.5"/>
     <text x="320" y="187" text-anchor="middle" fill="#2dd4bf" font-family="ui-sans-serif, system-ui, sans-serif" font-size="42" font-weight="800">98%</text>
     <path d="M326 266 L298 312 L322 312 L314 348 L346 298 L322 298 Z" fill="url(#acc)"/>
     <rect x="256" y="92" width="38" height="12" rx="4" fill="#475569"/>
     <rect x="346" y="92" width="38" height="12" rx="4" fill="#14b8a6"/>`
  ),

  "usb-hub.svg": wrap(
    "USB-C 8-in-1 Hub",
    "#007F79",
    "#0ea5e9",
    `<path d="M168 232 C104 232 96 168 138 148" fill="none" stroke="#1e293b" stroke-width="16" stroke-linecap="round"/>
     <rect x="128" y="124" width="48" height="34" rx="8" fill="url(#acc)"/>
     <rect x="168" y="182" width="340" height="118" rx="26" fill="url(#dark)" stroke="#475569" stroke-width="3"/>
     <rect x="202" y="218" width="52" height="22" rx="6" fill="#020617" stroke="#14b8a6" stroke-width="2"/>
     <rect x="272" y="218" width="52" height="22" rx="6" fill="#020617" stroke="#38bdf8" stroke-width="2"/>
     <rect x="342" y="218" width="52" height="22" rx="6" fill="#020617" stroke="#14b8a6" stroke-width="2"/>
     <rect x="412" y="218" width="58" height="22" rx="6" fill="#020617" stroke="#94a3b8" stroke-width="2"/>
     <circle cx="212" cy="268" r="6" fill="#2dd4bf"/>
     <rect x="234" y="264" width="90" height="8" rx="4" fill="#475569"/>`
  ),

  "gan-charger.svg": wrap(
    "100W GaN Zaryadlovchi",
    "#007F79",
    "#06b6d4",
    `<rect x="190" y="176" width="32" height="128" rx="8" fill="#cbd5e1"/>
     <rect x="148" y="206" width="44" height="18" rx="9" fill="#94a3b8"/>
     <rect x="148" y="256" width="44" height="18" rx="9" fill="#94a3b8"/>
     <rect x="210" y="132" width="236" height="216" rx="34" fill="url(#dark)" stroke="#334155" stroke-width="3"/>
     <rect x="242" y="164" width="172" height="152" rx="22" fill="#1e293b"/>
     <path d="M336 196 L300 248 L328 248 L318 286 L358 232 L330 232 Z" fill="url(#acc)"/>
     <rect x="424" y="186" width="18" height="26" rx="5" fill="#14b8a6"/>
     <rect x="424" y="226" width="18" height="26" rx="5" fill="#38bdf8"/>
     <rect x="424" y="266" width="18" height="26" rx="5" fill="#14b8a6"/>`
  ),

  "smartwatch.svg": wrap(
    "Smart Watch Pulse X",
    "#007F79",
    "#2dd4bf",
    `<rect x="266" y="70" width="108" height="110" rx="26" fill="url(#metal)"/>
     <rect x="266" y="300" width="108" height="110" rx="26" fill="url(#metal)"/>
     <rect x="212" y="134" width="216" height="212" rx="58" fill="url(#dark)" stroke="#475569" stroke-width="4"/>
     <rect x="228" y="150" width="184" height="180" rx="46" fill="#020617"/>
     <circle cx="320" cy="240" r="64" fill="none" stroke="#1e293b" stroke-width="10"/>
     <path d="M320 176 A64 64 0 1 1 264 272" fill="none" stroke="url(#acc)" stroke-width="10" stroke-linecap="round"/>
     <text x="320" y="248" text-anchor="middle" fill="#f8fafc" font-family="ui-sans-serif, system-ui, sans-serif" font-size="38" font-weight="800">14:30</text>
     <rect x="428" y="206" width="14" height="44" rx="7" fill="url(#acc)"/>`
  ),

  "desk-lamp.svg": wrap(
    "Smart LED Stol Lampasi",
    "#007F79",
    "#22d3ee",
    `<ellipse cx="320" cy="368" rx="96" ry="22" fill="url(#dark)"/>
     <rect x="242" y="346" width="156" height="24" rx="12" fill="url(#metal)"/>
     <path d="M320 350 L236 226 L388 122" fill="none" stroke="url(#dark)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
     <circle cx="236" cy="226" r="14" fill="url(#acc)"/>
     <rect x="316" y="102" width="170" height="32" rx="16" transform="rotate(-12 380 120)" fill="url(#dark)"/>
     <polygon points="348,144 484,116 510,330 290,330" fill="url(#acc)" opacity="0.16"/>
     <line x1="336" y1="138" x2="478" y2="108" stroke="#5eead4" stroke-width="6" stroke-linecap="round"/>`
  ),

  "mic-studio.svg": wrap(
    "USB Studiya Mikrofoni",
    "#007F79",
    "#10b981",
    `<ellipse cx="320" cy="368" rx="88" ry="18" fill="url(#dark)"/>
     <rect x="308" y="294" width="24" height="72" rx="6" fill="url(#metal)"/>
     <path d="M238 228 C238 296 402 296 402 228" fill="none" stroke="url(#metal)" stroke-width="14" stroke-linecap="round"/>
     <rect x="266" y="96" width="108" height="176" rx="54" fill="url(#dark)" stroke="#475569" stroke-width="3"/>
     <rect x="276" y="106" width="88" height="84" rx="42" fill="#1e293b"/>
     ${[124, 140, 156, 172].map((y) => `<line x1="286" y1="${y}" x2="354" y2="${y}" stroke="#14b8a6" stroke-width="3" opacity="0.7"/>`).join("")}
     <circle cx="320" cy="226" r="14" fill="url(#acc)"/>`
  ),

  "ssd-nvme.svg": wrap(
    "Portable SSD 1TB",
    "#007F79",
    "#38bdf8",
    `<rect x="196" y="114" width="248" height="260" rx="30" fill="url(#dark)" stroke="#475569" stroke-width="3"/>
     <rect x="220" y="138" width="200" height="212" rx="20" fill="#0f172a"/>
     <rect x="242" y="164" width="156" height="86" rx="14" fill="url(#acc)" opacity="0.9"/>
     <text x="320" y="218" text-anchor="middle" fill="#ffffff" font-family="ui-sans-serif, system-ui, sans-serif" font-size="38" font-weight="900">1 TB</text>
     <rect x="246" y="278" width="148" height="10" rx="5" fill="#334155"/>
     <rect x="246" y="298" width="102" height="10" rx="5" fill="#14b8a6"/>
     <rect x="292" y="366" width="56" height="14" rx="5" fill="#cbd5e1"/>`
  ),
};

for (const [filename, content] of Object.entries(products)) {
  writeFileSync(path.join(outDir, filename), content, "utf8");
}

console.log(`Generated ${Object.keys(products).length} studio SVG assets in public/products`);
