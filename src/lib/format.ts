import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUzs(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${formatted} so'm`;
}

export function calculateDeliveryUzs(subtotalUzs: number): number {
  if (subtotalUzs <= 0) return 0;
  // 500 000 so'mdan yuqori buyurtmalarga yetkazib berish bepul
  return subtotalUzs >= 500_000 ? 0 : 25_000;
}

export function parseSpecsJson(specsJson: string): Record<string, string> {
  try {
    const parsed = JSON.parse(specsJson) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const result: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        result[k] = String(v);
      }
      return result;
    }
  } catch {
    // ignore malformed json
  }
  return {};
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `FS-${y}${m}${d}-${rand}`;
}
