// services/users.ts
import { api } from "@/lib/api-client";
import { goToServiceUnavailable } from "@/lib/serviceUnavailable";
import { useUserStore } from "@/store/userStore";
import { useBuyerStore } from "@/store/buyerStore";
import { SEARCH_CONVERSATION_ID_STORAGE_KEY } from "@/lib/searchConversation";
import type { User } from "@/types/user";
import type { LoginResult } from "@/types/auth";

export const usersApi = {
  // GET a single user
  getOne: async (id: string) => {
    return api.get(`/api/users/${id}`);
  },

  // POST (create / register)
  create: async (data: Record<string, unknown>) => {
    return api.post("/api/auth/register", data);
  },

  // POST (create buyer)
  createBuyer: async (data: {
    name: string;
    email: string;
    password: string;
  }) => {
    return api.post("/api/auth/register-buyer", data);
  },

  // POST (login) – vendor-only, `{ identifier, password }`. Buyers never
  // log in (see LoginResult's own comment).
  login: async (data: { identifier: string; password: string }) => {
    const result = await api.post<LoginResult>("/api/auth/login", data);
    if (result.user) useUserStore.getState().setUser(result.user);
    if (result.buyer) useBuyerStore.getState().setBuyer(result.buyer);
    return result;
  },

  logout: async () => {
    // Ends the buyer session too (see /api/auth/logout), so clear what /chat
    // would otherwise resume from: the buyer store and the open conversation
    // id — the next person on this device must not reopen the previous
    // account's thread (useAccountSignOut does the same).
    const result = await api.post("/api/auth/logout");
    useUserStore.getState().clearUser();
    useBuyerStore.getState().clearBuyer();
    try {
      localStorage.removeItem(SEARCH_CONVERSATION_ID_STORAGE_KEY);
    } catch {
      /* blocked storage — nothing was stored to leak either */
    }
    return result;
  },

  verify: async (data: Record<string, unknown>) => {
    return api.post("/api/auth/verify", data);
  },

  updateProfile: async (data: {
    services?: string[];
    businessName?: string;
    address?: string;
  }) => {
    const result = await api.put<{ user: Partial<User> }>(
      "/api/auth/profile",
      data,
    );
    useUserStore.getState().updateUser(result.user);
    return result;
  },

  // PATCH (update) – then update store
  update: async (id: string, data: Record<string, unknown>) => {
    const result = await api.patch<{ user: Partial<User> }>(
      `/api/users/${id}`,
      data,
    );
    useUserStore.getState().updateUser(result.user);
    return result;
  },

  // DELETE – then remove from store
  delete: async (id: string) => {
    await api.del(`/api/users/${id}`);
    const { user, clearUser } = useUserStore.getState();
    if (user?.id === id) clearUser();
  },

  getMe: async () => {
    const { user } = await api.get<{ user: User }>(
      "/api/auth/session?strict=vendor",
    );
    useUserStore.getState().setUser(user);
    return user;
  },

  // For public pages (e.g. the marketing Navbar) that must render fine for
  // a logged-out visitor — a plain `fetch`, not `api.get`, because api-client
  // treats any 401 as a session that needs recovering and force-redirects to
  // /auth/login, which would hijack anonymous visitors off the homepage.
  getMeSilent: async (): Promise<User | null> => {
    try {
      const res = await fetch("/api/auth/session", {
        credentials: "same-origin",
      });
      if (res.status === 503) {
        goToServiceUnavailable();
        return null;
      }
      if (!res.ok) return null;
      const data = (await res.json()) as { user?: User; vendor?: User };
      const user = data.user ?? data.vendor ?? null;
      if (user) useUserStore.getState().setUser(user);
      return user;
    } catch {
      return null;
    }
  },
};
