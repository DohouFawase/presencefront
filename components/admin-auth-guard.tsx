"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { fetchCurrentUser } from "@/actions/auth.actions";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { clearAuth } from "@/slice/auth.slice";
import { store } from "@/stores/store";

const subscribeToStore = (onStoreChange: () => void) =>
  store.subscribe(onStoreChange);
const getRehydratedSnapshot = () =>
  store.getState().auth._persist?.rehydrated ?? false;
const getServerSnapshot = () => false;

export function AdminAuthGuard({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const isRehydrated = useSyncExternalStore(
    subscribeToStore,
    getRehydratedSnapshot,
    getServerSnapshot,
  );
  const { user, expiresAt, status } = useAppSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    if (!isRehydrated) {
      return;
    }

    if (status === "failed" || status === "unauthenticated") {
      router.replace("/login");
      return;
    }

    if (status === "idle") {
      if (expiresAt !== null && expiresAt <= Date.now()) {
        dispatch(clearAuth());
        router.replace("/login");
        return;
      }

      void dispatch(fetchCurrentUser());
      return;
    }

    if (status !== "authenticated") {
      return;
    }

    if (user?.role !== "admin" && user?.role !== "hr") {
      if (user?.role === "employee") {
        router.replace("/employee/dashboard");
      } else {
        dispatch(clearAuth());
        router.replace("/login");
      }

      return;
    }

    if (user.role === "hr") {
      const allowed = [
        "/admin/dashboard",
        "/admin/dashboard/employees",
        "/admin/dashboard/departments",
        "/admin/dashboard/payroll",
        "/admin/dashboard/leaves",
        "/admin/dashboard/schedules",
        "/admin/dashboard/schedule-templates",
        "/admin/dashboard/profile",
        "/admin/dashboard/hr-history",
        "/admin/dashboard/hr-calendar",
      ];
      const isAllowed = allowed.some((path) =>
        path === "/admin/dashboard"
          ? window.location.pathname === path
          : window.location.pathname === path || window.location.pathname.startsWith(`${path}/`),
      );
      if (!isAllowed) {
        router.replace("/admin/dashboard");
        return;
      }
    }

    if (expiresAt === null) {
      return;
    }

    const remainingTime = expiresAt - Date.now();

    if (remainingTime <= 0) {
      dispatch(clearAuth());
      router.replace("/login");
      return;
    }

    const expiryTimer = window.setTimeout(() => {
      dispatch(clearAuth());
      router.replace("/login");
    }, remainingTime);

    return () => window.clearTimeout(expiryTimer);
  }, [
    dispatch,
    expiresAt,
    isRehydrated,
    router,
    status,
    user,
  ]);

  if (!isRehydrated || status !== "authenticated" || (user?.role !== "admin" && user?.role !== "hr")) {
    return (
      <main
        className="flex min-h-svh items-center justify-center bg-muted/40 p-6 text-sm text-muted-foreground"
        role="status"
      >
        Vérification de la session administrateur…
      </main>
    );
  }

  return children;
}
