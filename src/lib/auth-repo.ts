import crypto from "crypto";
import { prisma } from "./prisma";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import type { SessionUserDTO } from "@/types/shop";

function isLocalSqliteAvailable(): boolean {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") return false;
  const dbUrl = process.env.DATABASE_URL;
  return Boolean(dbUrl && dbUrl.startsWith("file:"));
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
  passkeyCount: number;
}

export interface StoredPasskey {
  id: string;
  userId: string;
  credentialId: string;
  publicKey: string;
  counter: number;
  transportsJson: string | null;
  deviceName: string | null;
}

// In-memory preview fallback (only when neither Supabase nor local SQLite is configured)
const gAuthMem = globalThis as unknown as {
  __fsUsers?: Map<string, StoredUser>;
  __fsPasskeys?: Map<string, StoredPasskey>;
  __fsChallenges?: Map<string, { challenge: string; userId: string | null; email: string | null; type: string; expiresAt: number }>;
};
const memUsers = (gAuthMem.__fsUsers ??= new Map());
const memPasskeys = (gAuthMem.__fsPasskeys ??= new Map());
const memChallenges = (gAuthMem.__fsChallenges ??= new Map());

export async function findUserById(userId: string): Promise<StoredUser | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: u } = await sb.from("fs_users").select("*").eq("id", userId).maybeSingle();
    if (!u) return null;
    const { count } = await sb
      .from("fs_passkeys")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    return {
      id: u.id as string,
      name: u.name as string,
      email: u.email as string,
      isDemo: Boolean(u.is_demo),
      passkeyCount: count ?? 0,
    };
  }
  if (!isLocalSqliteAvailable()) {
    return memUsers.get(userId) ?? null;
  }
  const u = await prisma.user.findUnique({
    where: { id: userId },
    include: { _count: { select: { passkeys: true } } },
  });
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    isDemo: u.isDemo,
    passkeyCount: u._count.passkeys,
  };
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: u } = await sb.from("fs_users").select("*").eq("email", email).maybeSingle();
    if (!u) return null;
    const { count } = await sb
      .from("fs_passkeys")
      .select("id", { count: "exact", head: true })
      .eq("user_id", u.id as string);
    return {
      id: u.id as string,
      name: u.name as string,
      email: u.email as string,
      isDemo: Boolean(u.is_demo),
      passkeyCount: count ?? 0,
    };
  }
  if (!isLocalSqliteAvailable()) {
    return [...memUsers.values()].find((u) => u.email === email) ?? null;
  }
  const u = await prisma.user.findUnique({
    where: { email },
    include: { _count: { select: { passkeys: true } } },
  });
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    isDemo: u.isDemo,
    passkeyCount: u._count.passkeys,
  };
}

export async function upsertUserByEmail(name: string, email: string): Promise<StoredUser> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const existing = await findUserByEmail(email);
    if (existing) {
      await sb
        .from("fs_users")
        .update({ name, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      return { ...existing, name };
    }
    const id = newId("u");
    await sb.from("fs_users").insert({ id, name, email, is_demo: true });
    return { id, name, email, isDemo: true, passkeyCount: 0 };
  }
  if (!isLocalSqliteAvailable()) {
    const existing = [...memUsers.values()].find((u) => u.email === email);
    if (existing) {
      const updated = { ...existing, name };
      memUsers.set(existing.id, updated);
      return updated;
    }
    const created: StoredUser = {
      id: newId("u"),
      name,
      email,
      isDemo: true,
      passkeyCount: 0,
    };
    memUsers.set(created.id, created);
    return created;
  }

  const u = await prisma.user.upsert({
    where: { email },
    update: { name },
    create: { name, email, isDemo: true },
    include: { _count: { select: { passkeys: true } } },
  });
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    isDemo: u.isDemo,
    passkeyCount: u._count.passkeys,
  };
}

export async function listDemoProfiles(): Promise<
  { id: string; name: string; email: string; passkeyCount: number }[]
> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data } = await sb
      .from("fs_users")
      .select("id, name, email")
      .eq("is_demo", true)
      .order("updated_at", { ascending: false })
      .limit(10);
    const rows = data ?? [];
    const userIds = rows.map((u) => u.id as string);
    const counts = new Map<string, number>();
    if (userIds.length > 0) {
      const { data: pkRows } = await sb
        .from("fs_passkeys")
        .select("user_id")
        .in("user_id", userIds);
      for (const pk of pkRows ?? []) {
        const uid = pk.user_id as string;
        counts.set(uid, (counts.get(uid) ?? 0) + 1);
      }
    }
    return rows.map((u) => {
      const id = u.id as string;
      return {
        id,
        name: u.name as string,
        email: u.email as string,
        passkeyCount: counts.get(id) ?? 0,
      };
    });
  }
  if (!isLocalSqliteAvailable()) {
    return [...memUsers.values()].slice(0, 10).map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      passkeyCount: u.passkeyCount,
    }));
  }
  const users = await prisma.user.findMany({
    where: { isDemo: true },
    select: { id: true, name: true, email: true, _count: { select: { passkeys: true } } },
    orderBy: { updatedAt: "desc" },
    take: 10,
  });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    passkeyCount: u._count.passkeys,
  }));
}

export async function mergeGuestToUser(guestKey: string, userId: string): Promise<void> {
  if (!isSupabaseConfigured() && !isLocalSqliteAvailable()) return;
  const guestSessionKey = `guest:${guestKey}`;
  const userSessionKey = `user:${userId}`;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: gCart } = await sb
      .from("fs_cart_items")
      .select("id, product_id, quantity")
      .eq("session_key", guestSessionKey);
    for (const item of gCart ?? []) {
      const { data: existing } = await sb
        .from("fs_cart_items")
        .select("id, quantity")
        .eq("session_key", userSessionKey)
        .eq("product_id", item.product_id as string)
        .maybeSingle();
      if (existing) {
        await sb
          .from("fs_cart_items")
          .update({ quantity: (existing.quantity as number) + (item.quantity as number), user_id: userId })
          .eq("id", existing.id as string);
        await sb.from("fs_cart_items").delete().eq("id", item.id as string);
      } else {
        await sb
          .from("fs_cart_items")
          .update({ session_key: userSessionKey, user_id: userId })
          .eq("id", item.id as string);
      }
    }

    const { data: gFavs } = await sb
      .from("fs_favorites")
      .select("id, product_id")
      .eq("session_key", guestSessionKey);
    for (const fav of gFavs ?? []) {
      const { data: existing } = await sb
        .from("fs_favorites")
        .select("id")
        .eq("session_key", userSessionKey)
        .eq("product_id", fav.product_id as string)
        .maybeSingle();
      if (!existing) {
        await sb
          .from("fs_favorites")
          .update({ session_key: userSessionKey, user_id: userId })
          .eq("id", fav.id as string);
      } else {
        await sb.from("fs_favorites").delete().eq("id", fav.id as string);
      }
    }
    return;
  }

  const guestCart = await prisma.cartItem.findMany({
    where: { sessionKey: guestSessionKey },
    include: { product: true },
  });
  for (const item of guestCart) {
    const existing = await prisma.cartItem.findUnique({
      where: { sessionKey_productId: { sessionKey: userSessionKey, productId: item.productId } },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: Math.min(item.product.stock, existing.quantity + item.quantity), userId },
      });
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { sessionKey: userSessionKey, userId },
      });
    }
  }

  const guestFavs = await prisma.favorite.findMany({ where: { sessionKey: guestSessionKey } });
  for (const fav of guestFavs) {
    await prisma.favorite.upsert({
      where: { sessionKey_productId: { sessionKey: userSessionKey, productId: fav.productId } },
      update: { userId },
      create: { sessionKey: userSessionKey, userId, productId: fav.productId },
    });
    await prisma.favorite.delete({ where: { id: fav.id } });
  }
}

export async function listPasskeysForUser(userId: string): Promise<StoredPasskey[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data } = await sb.from("fs_passkeys").select("*").eq("user_id", userId);
    return (data ?? []).map((p) => ({
      id: p.id as string,
      userId: p.user_id as string,
      credentialId: p.credential_id as string,
      publicKey: p.public_key as string,
      counter: p.counter as number,
      transportsJson: p.transports_json ? JSON.stringify(p.transports_json) : null,
      deviceName: (p.device_name as string | null) ?? null,
    }));
  }
  if (!isLocalSqliteAvailable()) {
    return [...memPasskeys.values()].filter((p) => p.userId === userId);
  }
  const rows = await prisma.passkeyCredential.findMany({ where: { userId } });
  return rows.map((p) => ({
    id: p.id,
    userId: p.userId,
    credentialId: p.credentialId,
    publicKey: p.publicKey,
    counter: p.counter,
    transportsJson: p.transportsJson,
    deviceName: p.deviceName,
  }));
}

export async function findPasskeyByCredentialId(credentialId: string): Promise<(StoredPasskey & { user: StoredUser }) | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: p } = await sb
      .from("fs_passkeys")
      .select("*")
      .eq("credential_id", credentialId)
      .maybeSingle();
    if (!p) return null;
    const user = await findUserById(p.user_id as string);
    if (!user) return null;
    return {
      id: p.id as string,
      userId: p.user_id as string,
      credentialId: p.credential_id as string,
      publicKey: p.public_key as string,
      counter: p.counter as number,
      transportsJson: p.transports_json ? JSON.stringify(p.transports_json) : null,
      deviceName: (p.device_name as string | null) ?? null,
      user,
    };
  }
  if (!isLocalSqliteAvailable()) {
    const pk = [...memPasskeys.values()].find((p) => p.credentialId === credentialId);
    if (!pk) return null;
    const user = memUsers.get(pk.userId);
    if (!user) return null;
    return { ...pk, user };
  }
  const pk = await prisma.passkeyCredential.findUnique({
    where: { credentialId },
    include: { user: { include: { _count: { select: { passkeys: true } } } } },
  });
  if (!pk) return null;
  return {
    id: pk.id,
    userId: pk.userId,
    credentialId: pk.credentialId,
    publicKey: pk.publicKey,
    counter: pk.counter,
    transportsJson: pk.transportsJson,
    deviceName: pk.deviceName,
    user: {
      id: pk.user.id,
      name: pk.user.name,
      email: pk.user.email,
      isDemo: pk.user.isDemo,
      passkeyCount: pk.user._count.passkeys,
    },
  };
}

export async function upsertPasskey(params: {
  userId: string;
  credentialId: string;
  publicKey: string;
  counter: number;
  transports?: string[];
  deviceName?: string;
}): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data: existing } = await sb
      .from("fs_passkeys")
      .select("id")
      .eq("credential_id", params.credentialId)
      .maybeSingle();
    if (existing) {
      await sb
        .from("fs_passkeys")
        .update({
          public_key: params.publicKey,
          counter: params.counter,
          transports_json: params.transports ?? null,
          device_name: params.deviceName || "Qurilma Passkey",
          last_used_at: new Date().toISOString(),
        })
        .eq("id", existing.id as string);
    } else {
      await sb.from("fs_passkeys").insert({
        id: newId("pk"),
        user_id: params.userId,
        credential_id: params.credentialId,
        public_key: params.publicKey,
        counter: params.counter,
        transports_json: params.transports ?? null,
        device_name: params.deviceName || "Qurilma Passkey",
      });
    }
    return;
  }
  if (!isLocalSqliteAvailable()) {
    const id = newId("pk");
    memPasskeys.set(id, {
      id,
      userId: params.userId,
      credentialId: params.credentialId,
      publicKey: params.publicKey,
      counter: params.counter,
      transportsJson: params.transports ? JSON.stringify(params.transports) : null,
      deviceName: params.deviceName || "Qurilma Passkey",
    });
    return;
  }

  await prisma.passkeyCredential.upsert({
    where: { credentialId: params.credentialId },
    update: {
      publicKey: params.publicKey,
      counter: params.counter,
      transportsJson: params.transports ? JSON.stringify(params.transports) : null,
      deviceName: params.deviceName || "Qurilma Passkey",
      lastUsedAt: new Date(),
    },
    create: {
      userId: params.userId,
      credentialId: params.credentialId,
      publicKey: params.publicKey,
      counter: params.counter,
      transportsJson: params.transports ? JSON.stringify(params.transports) : null,
      deviceName: params.deviceName || "Qurilma Passkey",
    },
  });
}

export async function updatePasskeyCounter(id: string, counter: number): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    await sb
      .from("fs_passkeys")
      .update({ counter, last_used_at: new Date().toISOString() })
      .eq("id", id);
    return;
  }
  if (!isLocalSqliteAvailable()) {
    const existing = memPasskeys.get(id);
    if (existing) memPasskeys.set(id, { ...existing, counter });
    return;
  }
  await prisma.passkeyCredential.update({
    where: { id },
    data: { counter, lastUsedAt: new Date() },
  });
}

export async function deletePasskeyById(id: string, userId: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data } = await sb
      .from("fs_passkeys")
      .delete()
      .eq("id", id)
      .eq("user_id", userId)
      .select("id");
    return Boolean(data && data.length > 0);
  }
  if (!isLocalSqliteAvailable()) {
    const existing = memPasskeys.get(id);
    if (!existing || existing.userId !== userId) return false;
    memPasskeys.delete(id);
    return true;
  }
  const deleted = await prisma.passkeyCredential.deleteMany({ where: { id, userId } });
  return deleted.count > 0;
}

export async function saveWebAuthnChallenge(params: {
  challenge: string;
  userId: string | null;
  email: string | null;
  type: "registration" | "authentication";
}): Promise<void> {
  const expiresMs = Date.now() + 5 * 60 * 1000;
  const expiresAt = new Date(expiresMs).toISOString();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    await sb.from("fs_challenges").delete().lt("expires_at", new Date().toISOString());
    if (params.userId && params.type === "registration") {
      await sb
        .from("fs_challenges")
        .delete()
        .eq("user_id", params.userId)
        .eq("type", "registration");
    }
    await sb.from("fs_challenges").insert({
      id: newId("ch"),
      challenge: params.challenge,
      user_id: params.userId,
      email: params.email,
      type: params.type,
      expires_at: expiresAt,
    });
    return;
  }
  if (!isLocalSqliteAvailable()) {
    memChallenges.set(params.challenge, {
      challenge: params.challenge,
      userId: params.userId,
      email: params.email,
      type: params.type,
      expiresAt: expiresMs,
    });
    return;
  }

  await prisma.webAuthnChallenge.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: new Date() } },
        ...(params.userId && params.type === "registration"
          ? [{ userId: params.userId, type: "registration" }]
          : []),
      ],
    },
  });
  await prisma.webAuthnChallenge.create({
    data: {
      challenge: params.challenge,
      userId: params.userId,
      email: params.email,
      type: params.type,
      expiresAt: new Date(expiresAt),
    },
  });
}

export async function consumeWebAuthnChallenge(params: {
  type: "registration" | "authentication";
  userId?: string;
  challenge?: string;
}): Promise<string | null> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let q = sb
      .from("fs_challenges")
      .select("id, challenge")
      .eq("type", params.type)
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(1);
    if (params.challenge) q = q.eq("challenge", params.challenge);
    else if (params.userId) q = q.eq("user_id", params.userId);
    const { data } = await q.maybeSingle();
    if (!data) return null;
    await sb.from("fs_challenges").delete().eq("id", data.id as string);
    return data.challenge as string;
  }
  if (!isLocalSqliteAvailable()) {
    for (const [key, item] of memChallenges.entries()) {
      if (item.expiresAt <= now) {
        memChallenges.delete(key);
        continue;
      }
      const matchType = item.type === params.type;
      const matchVal = params.challenge
        ? item.challenge === params.challenge
        : params.userId
          ? item.userId === params.userId
          : true;
      if (matchType && matchVal) {
        memChallenges.delete(key);
        return item.challenge;
      }
    }
    return null;
  }

  const row = await prisma.webAuthnChallenge.findFirst({
    where: {
      type: params.type,
      expiresAt: { gt: new Date() },
      ...(params.challenge
        ? { challenge: params.challenge }
        : params.userId
          ? { userId: params.userId }
          : {}),
    },
    orderBy: { createdAt: "desc" },
  });
  if (!row) return null;
  await prisma.webAuthnChallenge.delete({ where: { id: row.id } });
  return row.challenge;
}

export function toSessionUserDTO(
  user: StoredUser,
  authMethod: "demo" | "passkey"
): SessionUserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isDemo: user.isDemo,
    authMethod,
    passkeyCount: user.passkeyCount,
  };
}
