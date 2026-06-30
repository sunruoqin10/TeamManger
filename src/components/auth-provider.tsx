import { createContext, useContext, useState, type ReactNode } from "react";

const VALID_CREDENTIALS = { userId: "admin", password: "1" } as const;

type User = { userId: string; displayName: string };

type AuthState =
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: User };

type AuthContextValue = {
  state: AuthState;
  login: (
    userId: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "auth.user";

function readPersistedUser(): AuthState {
  if (typeof window === "undefined") {
    return { status: "unauthenticated" };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { status: "unauthenticated" };
    const user = JSON.parse(raw) as User;
    if (!user || typeof user.userId !== "string") {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return { status: "unauthenticated" };
    }
    return { status: "authenticated", user };
  } catch {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return { status: "unauthenticated" };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(readPersistedUser);

  const login: AuthContextValue["login"] = async (userId, password) => {
    if (
      userId === VALID_CREDENTIALS.userId &&
      password === VALID_CREDENTIALS.password
    ) {
      const user: User = { userId, displayName: userId };
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } catch {
        // ignore quota / privacy mode errors
      }
      setState({ status: "authenticated", user });
      return { ok: true };
    }
    return { ok: false, error: "用户ID 或密码错误" };
  };

  const logout: AuthContextValue["logout"] = () => {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({ status: "unauthenticated" });
  };

  return (
    <AuthContext.Provider value={{ state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within <AuthProvider>");
  }
  return ctx;
}
