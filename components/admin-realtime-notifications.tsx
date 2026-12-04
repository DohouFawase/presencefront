"use client";

import { useEffect } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { toast } from "sonner";

import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { adminApi } from "@/services/admin-api";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getNotificationMessage(notification: unknown) {
  if (!isRecord(notification)) {
    return "Une alerte de présence nécessite votre attention.";
  }

  const data = isRecord(notification.data) ? notification.data : undefined;
  const message = notification.message ?? data?.message;

  return typeof message === "string" && message.length > 0
    ? message
    : "Une alerte de présence nécessite votre attention.";
}

export function AdminRealtimeNotifications() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    if (!user || user.role !== "admin") {
      return;
    }

    const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
    const host = process.env.NEXT_PUBLIC_REVERB_HOST;
    const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME;
    const portValue = process.env.NEXT_PUBLIC_REVERB_PORT;
    const port = Number(portValue);

    if (
      !key ||
      !host ||
      (scheme !== "http" && scheme !== "https") ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      toast.warning(
        "Reverb n’est pas configuré. Les notifications seront actualisées périodiquement.",
        { id: "reverb-fallback" },
      );
      return;
    }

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
      auth: {
        headers: {
          Accept: "application/json",
        },
      },
    });

    const channel = echo.private(`App.Models.User.${user.uuid}`);
    channel.notification((notification: unknown) => {
      dispatch(
        adminApi.util.invalidateTags([{ type: "Notification", id: "LIST" }]),
      );
      toast.info(getNotificationMessage(notification));
    });
    channel.error(() => {
      toast.warning(
        "Connexion Reverb indisponible. Les notifications seront actualisées périodiquement.",
        { id: "reverb-fallback" },
      );
    });

    const stopListeningToConnection = echo.connector.onConnectionChange(
      (status) => {
        if (status === "failed") {
          toast.warning(
            "Connexion Reverb indisponible. Les notifications seront actualisées périodiquement.",
            { id: "reverb-fallback" },
          );
        }
      },
    );

    return () => {
      stopListeningToConnection();
      echo.leave(`App.Models.User.${user.uuid}`);
      echo.disconnect();
    };
  }, [dispatch, user]);

  return null;
}
