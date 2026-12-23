export interface ProductDTO {
  id: string;
  slug: string;
  name: string;
  category: string;
  priceUzs: number;
  oldPriceUzs: number | null;
  badge: string | null;
  description: string;
  specs: Record<string, string>;
  imageUrl: string;
  stock: number;
  rating: number;
  reviewCount: number;
  accentColor: string;
  featured: boolean;
}

export interface CartItemDTO {
  id: string;
  productId: string;
  quantity: number;
  product: ProductDTO;
}

export interface CartResponseDTO {
  items: CartItemDTO[];
  totalQuantity: number;
  subtotalUzs: number;
  deliveryUzs: number;
  totalUzs: number;
}

export interface SessionUserDTO {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
  authMethod: "demo" | "passkey";
  passkeyCount: number;
}

export interface PasskeyDTO {
  id: string;
  deviceName: string | null;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface OrderItemDTO {
  id: string;
  productId: string;
  productName: string;
  priceUzs: number;
  quantity: number;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  note: string | null;
  totalUzs: number;
  status: string;
  createdAt: string;
  items: OrderItemDTO[];
}

export const CATEGORIES = [
  "Barchasi",
  "Audio",
  "Klaviatura va sichqoncha",
  "Monitor va kamera",
  "Quvvat va kabellar",
  "Aqlli gadjetlar",
] as const;

export type CategoryFilter = (typeof CATEGORIES)[number];
