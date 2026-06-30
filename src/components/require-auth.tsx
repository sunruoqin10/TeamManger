import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  if (state.status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
