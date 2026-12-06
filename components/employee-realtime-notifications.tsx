"use client";

import { useEffect } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { toast } from "sonner";

import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { adminApi } from "@/services/admin-api";

export function EmployeeRealtimeNotifications() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (user?.role !== "employee") return;
    const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
    const host = process.env.NEXT_PUBLIC_REVERB_HOST;
    const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME;
    const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT);
    if (!key || !host || (scheme !== "http" && scheme !== "https") || !Number.isInteger(port) || port < 1 || port > 65535) return;

    const echo = new Echo({
      broadcaster: "reverb",
      key,
      Pusher,
      wsHost: host,
      wsPort: port,
      wssPort: port,
      forceTLS: scheme === "https",
      enabledTransports: ["ws", "wss"],
      authEndpoint: "/api/backend/broadcasting/auth",
      auth: { headers: { Accept: "application/json" } },
    });
    const channelName = `App.Models.User.${user.uuid}`;
    const channel = echo.private(channelName);
    channel.notification((notification: unknown) => {
      const record = typeof notification === "object" && notification !== null ? notification as { data?: { message?: unknown }; message?: unknown } : undefined;
      const value = record?.data?.message ?? record?.message;
      const message = typeof value === "string" ? value : "Vous avez reçu une nouvelle notification.";
      dispatch(adminApi.util.invalidateTags([{ type: "Notification", id: "LIST" }]));
      toast.info(message);
    });

    return () => {
      echo.leave(channelName);
      echo.disconnect();
    };
  }, [dispatch, user]);

  return null;
}
