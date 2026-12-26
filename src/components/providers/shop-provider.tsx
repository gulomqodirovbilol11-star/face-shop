"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import type { CartResponseDTO, ProductDTO, SessionUserDTO } from "@/types/shop";

interface SavedDemoProfile {
  name: string;
  email: string;
}

interface ShopContextValue {
  cart: CartResponseDTO;
  favoriteIds: string[];
  user: SessionUserDTO | null;
  savedDemoProfiles: SavedDemoProfile[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedProductIndex: number;
  setSelectedProductIndex: (idx: number) => void;
  catalogProducts: ProductDTO[];
  setCatalogProducts: (products: ProductDTO[]) => void;
  isLoadingInitial: boolean;
  refreshCart: () => Promise<void>;
  refreshFavorites: () => Promise<void>;
  refreshSession: () => Promise<void>;
  addToCart: (product: ProductDTO, quantity?: number) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleFavorite: (product: ProductDTO) => Promise<void>;
  loginDemo: (name: string, email: string) => Promise<SessionUserDTO | null>;
  logout: () => Promise<void>;
  setUserDirect: (user: SessionUserDTO | null) => void;
  selectNextProduct: () => ProductDTO | null;
  selectPreviousProduct: () => ProductDTO | null;
  addSelectedProductToCart: () => Promise<void>;
  toggleSelectedProductFavorite: () => Promise<void>;
}

const EMPTY_CART: CartResponseDTO = {
  items: [],
  totalQuantity: 0,
  subtotalUzs: 0,
  deliveryUzs: 0,
  totalUzs: 0,
};

const DEMO_PROFILES_KEY = "face-shop-demo-profiles";

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartResponseDTO>(EMPTY_CART);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [user, setUser] = useState<SessionUserDTO | null>(null);
  const [savedDemoProfiles, setSavedDemoProfiles] = useState<SavedDemoProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [catalogProducts, setCatalogProducts] = useState<ProductDTO[]>([]);
  const [selectedProductIndex, setSelectedProductIndex] = useState(0);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);

  const persistLocalDemoProfile = useCallback((profile: SavedDemoProfile) => {
    setSavedDemoProfiles((prev) => {
      const next = [
        profile,
        ...prev.filter((p) => p.email.toLowerCase() !== profile.email.toLowerCase()),
      ].slice(0, 6);
      try {
        // Faqat demo ism va email saqlanadi — rasm, yuz vektori yoki biometrik ma'lumot SAQLANMAYDI!
        localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as CartResponseDTO;
        setCart(data);
      }
    } catch {
      // network retry handled silently
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    try {
      const res = await fetch("/api/favorites", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { productIds: string[] };
        setFavoriteIds(data.productIds);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: SessionUserDTO | null };
        setUser(data.user);
        if (data.user) {
          persistLocalDemoProfile({ name: data.user.name, email: data.user.email });
        }
      }
    } catch {
      // ignore
    }
  }, [persistLocalDemoProfile]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DEMO_PROFILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDemoProfile[];
        if (Array.isArray(parsed)) {
          setSavedDemoProfiles(parsed.filter((p) => p?.name && p?.email));
        }
      }
    } catch {
      // ignore
    }

    Promise.all([
      refreshCart(),
      refreshFavorites(),
      refreshSession(),
      fetch("/api/products", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { products?: ProductDTO[] } | null) => {
          if (data?.products && data.products.length > 0) {
            setCatalogProducts((prev) => (prev.length > 0 ? prev : data.products!));
          }
        })
        .catch(() => {}),
    ]).finally(() => {
      setIsLoadingInitial(false);
    });
  }, [refreshCart, refreshFavorites, refreshSession]);

  const addToCart = useCallback(async (product: ProductDTO, quantity: number = 1) => {
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Savatga qo'shib bo'lmadi");
        return;
      }
      setCart(data as CartResponseDTO);
      toast.success(`${product.name} savatga qo'shildi`);
    } catch {
      toast.error("Tarmoq xatoligi — qayta urinib ko'ring");
    }
  }, []);

  const updateCartQuantity = useCallback(async (itemId: string, quantity: number) => {
    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Soni yangilanmadi");
        return;
      }
      setCart(data as CartResponseDTO);
    } catch {
      toast.error("Tarmoq xatoligi");
    }
  }, []);

  const removeCartItem = useCallback(async (itemId: string) => {
    try {
      const res = await fetch(`/api/cart/${itemId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "O'chirib bo'lmadi");
        return;
      }
      setCart(data as CartResponseDTO);
      toast.info("Mahsulot savatdan olib tashlandi");
    } catch {
      toast.error("Tarmoq xatoligi");
    }
  }, []);

  const clearCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { method: "DELETE" });
      if (res.ok) {
        setCart((await res.json()) as CartResponseDTO);
      }
    } catch {
      toast.error("Savatni tozalab bo'lmadi");
    }
  }, []);

  const toggleFavorite = useCallback(async (product: ProductDTO) => {
    try {
      const res = await fetch("/api/favorites/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Xatolik yuz berdi");
        return;
      }
      setFavoriteIds(data.productIds as string[]);
      toast.success(
        data.active
          ? `${product.name} sevimlilarga qo'shildi`
          : `${product.name} sevimlilardan olib tashlandi`
      );
    } catch {
      toast.error("Tarmoq xatoligi");
    }
  }, []);

  const loginDemo = useCallback(
    async (name: string, email: string): Promise<SessionUserDTO | null> => {
      try {
        const res = await fetch("/api/auth/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Profilga kirib bo'lmadi");
          return null;
        }
        const loggedUser = data.user as SessionUserDTO;
        setUser(loggedUser);
        persistLocalDemoProfile({ name: loggedUser.name, email: loggedUser.email });
        await Promise.all([refreshCart(), refreshFavorites()]);
        toast.success(`Xush kelibsiz, ${loggedUser.name}!`);
        return loggedUser;
      } catch {
        toast.error("Tarmoq xatoligi");
        return null;
      }
    },
    [persistLocalDemoProfile, refreshCart, refreshFavorites]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      await Promise.all([refreshCart(), refreshFavorites()]);
      toast.info("Profildan chiqildi");
    } catch {
      toast.error("Chiqishda xatolik");
    }
  }, [refreshCart, refreshFavorites]);

  const setUserDirect = useCallback(
    (nextUser: SessionUserDTO | null) => {
      setUser(nextUser);
      if (nextUser) {
        persistLocalDemoProfile({ name: nextUser.name, email: nextUser.email });
        void Promise.all([refreshCart(), refreshFavorites()]);
      }
    },
    [persistLocalDemoProfile, refreshCart, refreshFavorites]
  );

  const selectNextProduct = useCallback((): ProductDTO | null => {
    if (catalogProducts.length === 0) return null;
    const nextIdx = (selectedProductIndex + 1) % catalogProducts.length;
    setSelectedProductIndex(nextIdx);
    const item = catalogProducts[nextIdx];
    const el = document.querySelector(`[data-product-slug="${item.slug}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    toast.message(`Tanlandi: ${item.name}`, { duration: 1500 });
    return item;
  }, [catalogProducts, selectedProductIndex]);

  const selectPreviousProduct = useCallback((): ProductDTO | null => {
    if (catalogProducts.length === 0) return null;
    const prevIdx =
      (selectedProductIndex - 1 + catalogProducts.length) % catalogProducts.length;
    setSelectedProductIndex(prevIdx);
    const item = catalogProducts[prevIdx];
    const el = document.querySelector(`[data-product-slug="${item.slug}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    toast.message(`Tanlandi: ${item.name}`, { duration: 1500 });
    return item;
  }, [catalogProducts, selectedProductIndex]);

  const addSelectedProductToCart = useCallback(async () => {
    const product = catalogProducts[selectedProductIndex];
    if (!product) {
      toast.info("Avval katalogdan mahsulot tanlang");
      return;
    }
    await addToCart(product, 1);
  }, [addToCart, catalogProducts, selectedProductIndex]);

  const toggleSelectedProductFavorite = useCallback(async () => {
    const product = catalogProducts[selectedProductIndex];
    if (!product) {
      toast.info("Avval katalogdan mahsulot tanlang");
      return;
    }
    await toggleFavorite(product);
  }, [catalogProducts, selectedProductIndex, toggleFavorite]);

  return (
    <ShopContext.Provider
      value={{
        cart,
        favoriteIds,
        user,
        savedDemoProfiles,
        searchQuery,
        setSearchQuery,
        selectedProductIndex,
        setSelectedProductIndex,
        catalogProducts,
        setCatalogProducts,
        isLoadingInitial,
        refreshCart,
        refreshFavorites,
        refreshSession,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        clearCart,
        toggleFavorite,
        loginDemo,
        logout,
        setUserDirect,
        selectNextProduct,
        selectPreviousProduct,
        addSelectedProductToCart,
        toggleSelectedProductFavorite,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop ShopProvider ichida ishlatilishi kerak");
  return ctx;
}
