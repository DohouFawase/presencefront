"use client";

import type { ReactNode } from "react";
import { Provider } from "react-redux";

import { Toaster } from "@/components/ui/sonner";
import { store } from "@/stores/store";

export function ReduxProvider({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <Toaster position="top-right" richColors />
      {children}
    </Provider>
  );
}
