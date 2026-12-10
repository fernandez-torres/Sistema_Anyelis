import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthContext";

type FavoritesByUser = Record<string, number[]>;

interface FavoritesContextValue {
  favoriteIds: number[];
  favoriteCount: number;
  isFavorite: (productId: number) => boolean;
  toggleFavorite: (productId: number) => void;
}

const STORAGE_KEY = "angelys.favorite-products";
const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function readFavorites(): FavoritesByUser {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    const stored: unknown = JSON.parse(raw);
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) return {};
    return Object.fromEntries(
      Object.entries(stored).map(([userId, ids]) => [
        userId,
        Array.isArray(ids)
          ? [...new Set(ids.filter((id): id is number => Number.isSafeInteger(id) && id > 0))]
          : [],
      ]),
    );
  } catch {
    return {};
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [favoritesByUser, setFavoritesByUser] = useState<FavoritesByUser>(readFavorites);
  const userKey = session ? String(session.idUsuario) : "guest";
  const favoriteIds = favoritesByUser[userKey] ?? [];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favoritesByUser));
  }, [favoritesByUser]);

  const isFavorite = useCallback(
    (productId: number) => favoriteIds.includes(productId),
    [favoriteIds],
  );

  const toggleFavorite = useCallback((productId: number) => {
    setFavoritesByUser((current) => {
      const currentIds = current[userKey] ?? [];
      const nextIds = currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId];
      return { ...current, [userKey]: nextIds };
    });
  }, [userKey]);

  const value = useMemo(
    () => ({ favoriteIds, favoriteCount: favoriteIds.length, isFavorite, toggleFavorite }),
    [favoriteIds, isFavorite, toggleFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error("useFavorites debe usarse dentro de FavoritesProvider");
  return value;
}
