import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchBootstrap } from '../lib/api';
import { FALLBACK_BOOTSTRAP } from '../lib/fallbackData';
import type { BootstrapPayload, CartItem, SiteSettings, MerchItem, Executive, MediaAlbum } from '../types/site';

interface SiteContextValue {
  data: BootstrapPayload;
  isLoading: boolean;
  isUsingFallback: boolean;
  refresh: () => Promise<void>;
  applyLocalSettings: (patch: Partial<SiteSettings>) => void;
  applyLocalCopy: (entries: Record<string, string>) => void;
  applyLocalMerch: (items: MerchItem[]) => void;
  applyLocalExecutives: (items: Executive[]) => void;
  applyLocalAlbums: (items: MediaAlbum[]) => void;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'key'>) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotalNgn: number;
}

const STORAGE_KEY = 'cfi_jamsummit_config_cache';
const SiteContext = createContext<SiteContextValue | null>(null);

function loadCachedBootstrap(): BootstrapPayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return FALLBACK_BOOTSTRAP;
    const parsed = JSON.parse(raw) as BootstrapPayload;
    if (!parsed?.settings) return FALLBACK_BOOTSTRAP;
    return parsed;
  } catch {
    return FALLBACK_BOOTSTRAP;
  }
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BootstrapPayload>(loadCachedBootstrap);
  const [isLoading, setIsLoading] = useState(true);
  const [isUsingFallback, setIsUsingFallback] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const persist = (next: BootstrapPayload) => {
    setData(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors (e.g., large preview images)
    }
  };

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const payload = await fetchBootstrap();
      if (payload?.settings) {
        persist(payload);
        setIsUsingFallback(false);
      }
    } catch {
      // Keep cached/fallback starter data when Turso is not connected locally
      setIsUsingFallback(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const bump = (updater: (prev: BootstrapPayload) => BootstrapPayload) => {
    setData((prev) => {
      const updated = updater(prev);
      const bumped: BootstrapPayload = {
        ...updated,
        configVersion: prev.configVersion + 1,
        settings: {
          ...updated.settings,
          config_version: prev.configVersion + 1,
        },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bumped));
      } catch {
        // Ignore storage quota errors
      }
      return bumped;
    });
  };

  const applyLocalSettings = (patch: Partial<SiteSettings>) =>
    bump((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));

  const applyLocalCopy = (entries: Record<string, string>) =>
    bump((prev) => ({ ...prev, copy: { ...prev.copy, ...entries } }));

  const applyLocalMerch = (merch: MerchItem[]) => bump((prev) => ({ ...prev, merch }));
  const applyLocalExecutives = (executives: Executive[]) =>
    bump((prev) => ({ ...prev, executives }));
  const applyLocalAlbums = (albums: MediaAlbum[]) => bump((prev) => ({ ...prev, albums }));

  const addToCart = (incoming: Omit<CartItem, 'key'>) => {
    const key = `${incoming.merchItemId}::${incoming.size}::${incoming.color}`;
    setCart((prev) => {
      const existing = prev.find((entry) => entry.key === key);
      if (existing) {
        return prev.map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + incoming.quantity } : entry,
        );
      }
      return [...prev, { ...incoming, key }];
    });
  };

  const updateCartQty = (key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((entry) => entry.key !== key));
      return;
    }
    setCart((prev) => prev.map((entry) => (entry.key === key ? { ...entry, quantity } : entry)));
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((entry) => entry.key !== key));
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotalNgn = cart.reduce((sum, item) => sum + item.unitPriceNgn * item.quantity, 0);

  return (
    <SiteContext.Provider
      value={{
        data,
        isLoading,
        isUsingFallback,
        refresh: load,
        applyLocalSettings,
        applyLocalCopy,
        applyLocalMerch,
        applyLocalExecutives,
        applyLocalAlbums,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotalNgn,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
