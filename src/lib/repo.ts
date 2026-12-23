import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import { FALLBACK_PRODUCTS } from "./seed-catalog";
import { toProductDTO } from "./products";
import { calculateDeliveryUzs, generateOrderNumber } from "./format";
import type {
  CartResponseDTO,
  OrderDTO,
  PasskeyDTO,
  ProductDTO,
} from "@/types/shop";

export function isLocalSqliteAvailable(): boolean {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") return false;
  const dbUrl = process.env.DATABASE_URL;
  return Boolean(dbUrl && dbUrl.startsWith("file:"));
}

export function getActiveDatabaseMode(): "supabase" | "sqlite" | "fallback" {
  if (isSupabaseConfigured()) return "supabase";
  if (isLocalSqliteAvailable()) return "sqlite";
  return "fallback";
}

function filterAndSortFallback(
  source: ProductDTO[],
  params?: { category?: string; q?: string; sort?: string; featured?: boolean }
): ProductDTO[] {
  const category = params?.category?.trim();
  const q = params?.q?.trim().toLowerCase();
  const sort = params?.sort?.trim() || "featured";
  let items = [...source];
  if (category && category !== "Barchasi") {
    items = items.filter((p) => p.category === category);
  }
  if (params?.featured) items = items.filter((p) => p.featured);
  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }
  if (sort === "price_asc") items.sort((a, b) => a.priceUzs - b.priceUzs);
  else if (sort === "price_desc") items.sort((a, b) => b.priceUzs - a.priceUzs);
  else if (sort === "rating") items.sort((a, b) => b.rating - a.rating);
  else items.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
  return items;
}

const gMem = globalThis as unknown as {
  __fsCart?: Map<string, Map<string, number>>;
  __fsFavs?: Map<string, Set<string>>;
  __fsOrders?: Map<string, OrderDTO[]>;
};
const memCart = (gMem.__fsCart ??= new Map());
const memFavs = (gMem.__fsFavs ??= new Map());
const memOrders = (gMem.__fsOrders ??= new Map());

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

interface SbProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  price_uzs: number;
  old_price_uzs: number | null;
  badge: string | null;
  description: string;
  specs_json: Record<string, string> | string | null;
  image_url: string;
  stock: number;
  rating: number;
  review_count: number;
  accent_color: string;
  featured: boolean;
}

function mapSbProduct(row: SbProductRow): ProductDTO {
  let specs: Record<string, string> = {};
  if (row.specs_json && typeof row.specs_json === "object") {
    for (const [k, v] of Object.entries(row.specs_json)) specs[k] = String(v);
  } else if (typeof row.specs_json === "string") {
    try {
      const parsed = JSON.parse(row.specs_json) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) specs[k] = String(v);
    } catch {
      specs = {};
    }
  }
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    priceUzs: row.price_uzs,
    oldPriceUzs: row.old_price_uzs,
    badge: row.badge,
    description: row.description,
    specs,
    imageUrl: row.image_url,
    stock: row.stock,
    rating: row.rating,
    reviewCount: row.review_count,
    accentColor: row.accent_color,
    featured: row.featured,
  };
}

export async function listProducts(params?: {
  category?: string;
  q?: string;
  sort?: string;
  featured?: boolean;
}): Promise<ProductDTO[]> {
  const category = params?.category?.trim();
  const sort = params?.sort?.trim() || "featured";

  if (isSupabaseConfigured()) {
    try {
      const sb = getSupabaseAdmin();
      let query = sb.from("fs_products").select("*");
      if (category && category !== "Barchasi") query = query.eq("category", category);
      if (params?.featured) query = query.eq("featured", true);
      const { data, error } = await query;
      if (error) throw error;
      const mapped = ((data ?? []) as SbProductRow[]).map(mapSbProduct);
      return filterAndSortFallback(mapped, params);
    } catch (err) {
      console.error("[REPO listProducts supabase fallback]", err);
      return filterAndSortFallback(FALLBACK_PRODUCTS, params);
    }
  }

  if (!isLocalSqliteAvailable()) {
    return filterAndSortFallback(FALLBACK_PRODUCTS, params);
  }

  try {
    const where: Prisma.ProductWhereInput = {};
    if (category && category !== "Barchasi") where.category = category;
    if (params?.featured) where.featured = true;
    if (params?.q?.trim()) {
      where.OR = [
        { name: { contains: params.q.trim() } },
        { description: { contains: params.q.trim() } },
        { category: { contains: params.q.trim() } },
      ];
    }
    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { featured: "desc" },
      { rating: "desc" },
      { createdAt: "asc" },
    ];
    if (sort === "price_asc") orderBy = [{ priceUzs: "asc" }];
    else if (sort === "price_desc") orderBy = [{ priceUzs: "desc" }];
    else if (sort === "rating") orderBy = [{ rating: "desc" }, { reviewCount: "desc" }];
    const rows = await prisma.product.findMany({ where, orderBy });
    return rows.map(toProductDTO);
  } catch (err) {
    console.error("[REPO listProducts sqlite fallback]", err);
    return filterAndSortFallback(FALLBACK_PRODUCTS, params);
  }
}

export async function getProductBySlug(slug: string): Promise<{
  product: ProductDTO | null;
  related: ProductDTO[];
}> {
  if (isSupabaseConfigured()) {
    try {
      const sb = getSupabaseAdmin();
      const { data, error } = await sb
        .from("fs_products")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      if (!data) return { product: null, related: [] };
      const product = mapSbProduct(data as SbProductRow);
      const { data: relRows } = await sb
        .from("fs_products")
        .select("*")
        .eq("category", product.category)
        .neq("id", product.id)
        .limit(4);
      return {
        product,
        related: ((relRows ?? []) as SbProductRow[]).map(mapSbProduct),
      };
    } catch (err) {
      console.error("[REPO getProductBySlug supabase fallback]", err);
    }
  }

  if (!isLocalSqliteAvailable()) {
    const product = FALLBACK_PRODUCTS.find((p) => p.slug === slug) ?? null;
    if (!product) return { product: null, related: [] };
    const related = FALLBACK_PRODUCTS.filter(
      (p) => p.category === product.category && p.id !== product.id
    ).slice(0, 4);
    return { product, related };
  }

  try {
    const row = await prisma.product.findUnique({ where: { slug } });
    if (!row) return { product: null, related: [] };
    const rel = await prisma.product.findMany({
      where: { category: row.category, NOT: { id: row.id } },
      take: 4,
      orderBy: [{ featured: "desc" }, { rating: "desc" }],
    });
    return { product: toProductDTO(row), related: rel.map(toProductDTO) };
  } catch (err) {
    console.error("[REPO getProductBySlug sqlite fallback]", err);
    const product = FALLBACK_PRODUCTS.find((p) => p.slug === slug) ?? null;
    if (!product) return { product: null, related: [] };
    const related = FALLBACK_PRODUCTS.filter(
      (p) => p.category === product.category && p.id !== product.id
    ).slice(0, 4);
    return { product, related };
  }
}

export async function countProducts(): Promise<number> {
  if (isSupabaseConfigured()) {
    try {
      const sb = getSupabaseAdmin();
      const { count, error } = await sb
        .from("fs_products")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    } catch {
      return FALLBACK_PRODUCTS.length;
    }
  }
  if (!isLocalSqliteAvailable()) return FALLBACK_PRODUCTS.length;
  try {
    return await prisma.product.count();
  } catch {
    return FALLBACK_PRODUCTS.length;
  }
}

export async function getCart(sessionKey: string): Promise<CartResponseDTO> {
  if (isSupabaseConfigured()) {
    try {
      const sb = getSupabaseAdmin();
      const { data, error } = await sb
        .from("fs_cart_items")
        .select("id, product_id, quantity, fs_products(*)")
        .eq("session_key", sessionKey)
        .order("created_at", { ascending: true });
      if (error) throw error;

      const items = (data ?? [])
        .filter((r) => Boolean(r.fs_products))
        .map((row) => ({
          id: row.id as string,
          productId: row.product_id as string,
          quantity: row.quantity as number,
          product: mapSbProduct(row.fs_products as unknown as SbProductRow),
        }));
      const totalQuantity = items.reduce((a, b) => a + b.quantity, 0);
      const subtotalUzs = items.reduce((a, b) => a + b.product.priceUzs * b.quantity, 0);
      const deliveryUzs = calculateDeliveryUzs(subtotalUzs);
      return { items, totalQuantity, subtotalUzs, deliveryUzs, totalUzs: subtotalUzs + deliveryUzs };
    } catch (err) {
      console.error("[REPO getCart supabase fallback]", err);
    }
  }

  if (!isLocalSqliteAvailable()) {
    const map = memCart.get(sessionKey) ?? new Map<string, number>();
    const items = [...map.entries()]
      .map(([productId, quantity]) => {
        const product = FALLBACK_PRODUCTS.find((p) => p.id === productId);
        return product ? { id: `mem_${productId}`, productId, quantity, product } : null;
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);
    const totalQuantity = items.reduce((a, b) => a + b.quantity, 0);
    const subtotalUzs = items.reduce((a, b) => a + b.product.priceUzs * b.quantity, 0);
    const deliveryUzs = calculateDeliveryUzs(subtotalUzs);
    return { items, totalQuantity, subtotalUzs, deliveryUzs, totalUzs: subtotalUzs + deliveryUzs };
  }

  const rows = await prisma.cartItem.findMany({
    where: { sessionKey },
    include: { product: true },
    orderBy: { createdAt: "asc" },
  });
  const items = rows.map((row) => ({
    id: row.id,
    productId: row.productId,
    quantity: row.quantity,
    product: toProductDTO(row.product),
  }));
  const totalQuantity = items.reduce((a, b) => a + b.quantity, 0);
  const subtotalUzs = items.reduce((a, b) => a + b.product.priceUzs * b.quantity, 0);
  const deliveryUzs = calculateDeliveryUzs(subtotalUzs);
  return { items, totalQuantity, subtotalUzs, deliveryUzs, totalUzs: subtotalUzs + deliveryUzs };
}

export async function addCartItem(
  sessionKey: string,
  userId: string | null,
  productId: string,
  quantity: number
): Promise<CartResponseDTO | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: prod } = await sb
      .from("fs_products")
      .select("id, stock")
      .eq("id", productId)
      .maybeSingle();
    if (!prod) return null;

    const { data: existing } = await sb
      .from("fs_cart_items")
      .select("id, quantity")
      .eq("session_key", sessionKey)
      .eq("product_id", productId)
      .maybeSingle();

    const nextQty = Math.max(1, Math.min(prod.stock as number, (existing?.quantity ?? 0) + quantity));
    if (existing) {
      await sb
        .from("fs_cart_items")
        .update({ quantity: nextQty, user_id: userId, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
    } else {
      await sb.from("fs_cart_items").insert({
        id: newId("ci"),
        session_key: sessionKey,
        user_id: userId,
        product_id: productId,
        quantity: nextQty,
      });
    }
    return getCart(sessionKey);
  }

  if (!isLocalSqliteAvailable()) {
    const product = FALLBACK_PRODUCTS.find((p) => p.id === productId);
    if (!product) return null;
    const map = memCart.get(sessionKey) ?? new Map<string, number>();
    map.set(productId, Math.max(1, Math.min(product.stock, (map.get(productId) ?? 0) + quantity)));
    memCart.set(sessionKey, map);
    return getCart(sessionKey);
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return null;
  const existing = await prisma.cartItem.findUnique({
    where: { sessionKey_productId: { sessionKey, productId } },
  });
  const nextQty = Math.max(1, Math.min(product.stock, (existing?.quantity ?? 0) + quantity));
  await prisma.cartItem.upsert({
    where: { sessionKey_productId: { sessionKey, productId } },
    update: { quantity: nextQty, userId },
    create: { sessionKey, userId, productId, quantity: nextQty },
  });
  return getCart(sessionKey);
}

export async function updateCartItemQty(
  sessionKey: string,
  itemId: string,
  quantity: number
): Promise<CartResponseDTO | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: item } = await sb
      .from("fs_cart_items")
      .select("id, product_id, fs_products(stock)")
      .eq("id", itemId)
      .eq("session_key", sessionKey)
      .maybeSingle();
    if (!item) return null;
    if (quantity === 0) {
      await sb.from("fs_cart_items").delete().eq("id", itemId);
    } else {
      const stock = (item.fs_products as unknown as { stock?: number })?.stock ?? 20;
      await sb
        .from("fs_cart_items")
        .update({ quantity: Math.min(stock, quantity), updated_at: new Date().toISOString() })
        .eq("id", itemId);
    }
    return getCart(sessionKey);
  }

  if (!isLocalSqliteAvailable()) {
    const productId = itemId.replace(/^mem_/, "");
    const map = memCart.get(sessionKey);
    if (!map || !map.has(productId)) return null;
    if (quantity === 0) map.delete(productId);
    else {
      const prod = FALLBACK_PRODUCTS.find((p) => p.id === productId);
      map.set(productId, Math.min(prod?.stock ?? 20, quantity));
    }
    return getCart(sessionKey);
  }

  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, sessionKey },
    include: { product: true },
  });
  if (!item) return null;
  if (quantity === 0) await prisma.cartItem.delete({ where: { id: item.id } });
  else {
    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: Math.min(item.product.stock, quantity) },
    });
  }
  return getCart(sessionKey);
}

export async function deleteCartItem(
  sessionKey: string,
  itemId: string
): Promise<CartResponseDTO | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data } = await sb
      .from("fs_cart_items")
      .delete()
      .eq("id", itemId)
      .eq("session_key", sessionKey)
      .select("id");
    if (!data || data.length === 0) return null;
    return getCart(sessionKey);
  }
  if (!isLocalSqliteAvailable()) {
    const productId = itemId.replace(/^mem_/, "");
    const map = memCart.get(sessionKey);
    if (!map || !map.delete(productId)) return null;
    return getCart(sessionKey);
  }
  const deleted = await prisma.cartItem.deleteMany({ where: { id: itemId, sessionKey } });
  if (deleted.count === 0) return null;
  return getCart(sessionKey);
}

export async function clearCartItems(sessionKey: string): Promise<CartResponseDTO> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    await sb.from("fs_cart_items").delete().eq("session_key", sessionKey);
    return getCart(sessionKey);
  }
  if (!isLocalSqliteAvailable()) {
    memCart.delete(sessionKey);
    return getCart(sessionKey);
  }
  await prisma.cartItem.deleteMany({ where: { sessionKey } });
  return getCart(sessionKey);
}

export async function listFavorites(sessionKey: string): Promise<{
  favorites: ProductDTO[];
  productIds: string[];
}> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("fs_favorites")
      .select("product_id, fs_products(*)")
      .eq("session_key", sessionKey)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const favorites = (data ?? [])
      .filter((r) => Boolean(r.fs_products))
      .map((r) => mapSbProduct(r.fs_products as unknown as SbProductRow));
    return { favorites, productIds: favorites.map((p) => p.id) };
  }

  if (!isLocalSqliteAvailable()) {
    const set = memFavs.get(sessionKey) ?? new Set<string>();
    const favorites = FALLBACK_PRODUCTS.filter((p) => set.has(p.id));
    return { favorites, productIds: favorites.map((p) => p.id) };
  }

  const rows = await prisma.favorite.findMany({
    where: { sessionKey },
    include: { product: true },
    orderBy: { createdAt: "desc" },
  });
  return {
    favorites: rows.map((r) => toProductDTO(r.product)),
    productIds: rows.map((r) => r.productId),
  };
}

export async function toggleFavoriteItem(
  sessionKey: string,
  userId: string | null,
  productId: string
): Promise<{ active: boolean; productIds: string[] } | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: prod } = await sb
      .from("fs_products")
      .select("id")
      .eq("id", productId)
      .maybeSingle();
    if (!prod) return null;

    const { data: existing } = await sb
      .from("fs_favorites")
      .select("id")
      .eq("session_key", sessionKey)
      .eq("product_id", productId)
      .maybeSingle();

    let active = false;
    if (existing) {
      await sb.from("fs_favorites").delete().eq("id", existing.id);
      active = false;
    } else {
      await sb.from("fs_favorites").insert({
        id: newId("fv"),
        session_key: sessionKey,
        user_id: userId,
        product_id: productId,
      });
      active = true;
    }
    const list = await listFavorites(sessionKey);
    return { active, productIds: list.productIds };
  }

  if (!isLocalSqliteAvailable()) {
    const exists = FALLBACK_PRODUCTS.some((p) => p.id === productId);
    if (!exists) return null;
    const set = memFavs.get(sessionKey) ?? new Set<string>();
    let active = false;
    if (set.has(productId)) {
      set.delete(productId);
      active = false;
    } else {
      set.add(productId);
      active = true;
    }
    memFavs.set(sessionKey, set);
    return { active, productIds: [...set] };
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return null;
  const existing = await prisma.favorite.findUnique({
    where: { sessionKey_productId: { sessionKey, productId } },
  });
  let active = false;
  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    active = false;
  } else {
    await prisma.favorite.create({ data: { sessionKey, userId, productId } });
    active = true;
  }
  const rows = await prisma.favorite.findMany({
    where: { sessionKey },
    select: { productId: true },
  });
  return { active, productIds: rows.map((r) => r.productId) };
}

export async function listOrders(
  sessionKey: string,
  userId: string | null
): Promise<OrderDTO[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let q = sb
      .from("fs_orders")
      .select("*, fs_order_items(*)")
      .order("created_at", { ascending: false })
      .limit(25);
    q = userId ? q.or(`user_id.eq.${userId},session_key.eq.${sessionKey}`) : q.eq("session_key", sessionKey);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((o) => ({
      id: o.id as string,
      orderNumber: o.order_number as string,
      customerName: o.customer_name as string,
      customerEmail: o.customer_email as string,
      note: (o.note as string | null) ?? null,
      totalUzs: o.total_uzs as number,
      status: o.status as string,
      createdAt: o.created_at as string,
      items: ((o.fs_order_items as Record<string, unknown>[]) ?? []).map((it) => ({
        id: it.id as string,
        productId: it.product_id as string,
        productName: it.product_name as string,
        priceUzs: it.price_uzs as number,
        quantity: it.quantity as number,
      })),
    }));
  }

  if (!isLocalSqliteAvailable()) {
    return memOrders.get(sessionKey) ?? [];
  }

  const orders = await prisma.order.findMany({
    where: userId ? { OR: [{ userId }, { sessionKey }] } : { sessionKey },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 25,
  });
  return orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    note: o.note,
    totalUzs: o.totalUzs,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((it) => ({
      id: it.id,
      productId: it.productId,
      productName: it.productName,
      priceUzs: it.priceUzs,
      quantity: it.quantity,
    })),
  }));
}

export async function createOrderFromCart(params: {
  sessionKey: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  note?: string;
}): Promise<OrderDTO | null> {
  if (isSupabaseConfigured()) {
    const cart = await getCart(params.sessionKey);
    if (cart.items.length === 0) return null;

    const sb = getSupabaseAdmin();
    const orderId = newId("ord");
    const orderNumber = generateOrderNumber();

    const { data: created, error } = await sb
      .from("fs_orders")
      .insert({
        id: orderId,
        order_number: orderNumber,
        session_key: params.sessionKey,
        user_id: params.userId,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        note: params.note || null,
        total_uzs: cart.totalUzs,
        status: "DEMO_TASDIQLANDI",
      })
      .select("*")
      .single();
    if (error) throw error;

    const orderItems = cart.items.map((ci) => ({
      id: newId("oi"),
      order_id: orderId,
      product_id: ci.productId,
      product_name: ci.product.name,
      price_uzs: ci.product.priceUzs,
      quantity: ci.quantity,
    }));
    const { error: itemsErr } = await sb.from("fs_order_items").insert(orderItems);
    if (itemsErr) throw itemsErr;

    await sb.from("fs_cart_items").delete().eq("session_key", params.sessionKey);

    return {
      id: created.id as string,
      orderNumber: created.order_number as string,
      customerName: created.customer_name as string,
      customerEmail: created.customer_email as string,
      note: (created.note as string | null) ?? null,
      totalUzs: created.total_uzs as number,
      status: created.status as string,
      createdAt: created.created_at as string,
      items: orderItems.map((it) => ({
        id: it.id,
        productId: it.product_id,
        productName: it.product_name,
        priceUzs: it.price_uzs,
        quantity: it.quantity,
      })),
    };
  }

  if (!isLocalSqliteAvailable()) {
    const cart = await getCart(params.sessionKey);
    if (cart.items.length === 0) return null;
    const order: OrderDTO = {
      id: newId("ord"),
      orderNumber: generateOrderNumber(),
      customerName: params.customerName,
      customerEmail: params.customerEmail,
      note: params.note || null,
      totalUzs: cart.totalUzs,
      status: "DEMO_TASDIQLANDI",
      createdAt: new Date().toISOString(),
      items: cart.items.map((ci) => ({
        id: newId("oi"),
        productId: ci.productId,
        productName: ci.product.name,
        priceUzs: ci.product.priceUzs,
        quantity: ci.quantity,
      })),
    };
    const existing = memOrders.get(params.sessionKey) ?? [];
    memOrders.set(params.sessionKey, [order, ...existing].slice(0, 25));
    memCart.delete(params.sessionKey);
    return order;
  }

  const cartRows = await prisma.cartItem.findMany({
    where: { sessionKey: params.sessionKey },
    include: { product: true },
  });
  if (cartRows.length === 0) return null;
  const subtotal = cartRows.reduce((s, r) => s + r.product.priceUzs * r.quantity, 0);
  const totalUzs = subtotal + calculateDeliveryUzs(subtotal);
  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        sessionKey: params.sessionKey,
        userId: params.userId,
        customerName: params.customerName,
        customerEmail: params.customerEmail,
        note: params.note || null,
        totalUzs,
        status: "DEMO_TASDIQLANDI",
        items: {
          create: cartRows.map((r) => ({
            productId: r.productId,
            productName: r.product.name,
            priceUzs: r.product.priceUzs,
            quantity: r.quantity,
          })),
        },
      },
      include: { items: true },
    });
    await tx.cartItem.deleteMany({ where: { sessionKey: params.sessionKey } });
    return created;
  });
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    note: order.note,
    totalUzs: order.totalUzs,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    items: order.items,
  };
}

export async function listUserPasskeys(userId: string): Promise<PasskeyDTO[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("fs_passkeys")
      .select("id, device_name, created_at, last_used_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((p) => ({
      id: p.id as string,
      deviceName: (p.device_name as string | null) ?? null,
      createdAt: p.created_at as string,
      lastUsedAt: (p.last_used_at as string | null) ?? null,
    }));
  }

  if (!isLocalSqliteAvailable()) return [];

  const rows = await prisma.passkeyCredential.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((p) => ({
    id: p.id,
    deviceName: p.deviceName,
    createdAt: p.createdAt.toISOString(),
    lastUsedAt: p.lastUsedAt ? p.lastUsedAt.toISOString() : null,
  }));
}
