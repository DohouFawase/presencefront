import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import {
  fetchCurrentUser,
  loginUser,
  logoutAdmin,
} from "@/actions/auth.actions";
import type { AuthUser } from "@/types/auth";

export type AuthStatus =
  | "idle"
  | "loading"
  | "checking"
  | "authenticated"
  | "loggingOut"
  | "failed"
  | "unauthenticated";

export interface AuthState {
  user: AuthUser | null;
  expiresAt: number | null;
  status: AuthStatus;
  loginError: string | null;
  logoutError: string | null;
}

const initialState: AuthState = {
  user: null,
  expiresAt: null,
  status: "idle",
  loginError: null,
  logoutError: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    updateAuthUser(state, action: PayloadAction<Partial<AuthUser>>) {
      if (state.user) state.user = { ...state.user, ...action.payload };
    },
    clearAuth(state) {
      state.user = null;
      state.expiresAt = null;
      state.status = "unauthenticated";
      state.loginError = null;
      state.logoutError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.loginError = null;
        state.logoutError = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.expiresAt = action.payload.expiresAt;
        state.status = "authenticated";
        state.loginError = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.user = null;
        state.expiresAt = null;
        state.status = "failed";
        state.loginError =
          action.payload ?? "Une erreur est survenue pendant la connexion.";
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.status = "checking";
        state.loginError = null;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
        state.loginError = null;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.user = null;
        state.expiresAt = null;
        state.status = "failed";
        state.loginError =
          action.payload ?? "La session a expiré. Veuillez vous reconnecter.";
      })
      .addCase(logoutAdmin.pending, (state) => {
        state.status = "loggingOut";
        state.logoutError = null;
      })
      .addCase(logoutAdmin.fulfilled, (state) => {
        state.user = null;
        state.expiresAt = null;
        state.status = "unauthenticated";
        state.logoutError = null;
      })
      .addCase(logoutAdmin.rejected, (state, action) => {
        state.user = null;
        state.expiresAt = null;
        state.status = "unauthenticated";
        state.logoutError =
          action.payload ??
          "La session locale est fermée, mais le serveur n’a pas confirmé la déconnexion.";
      });
  },
});

export const { clearAuth, updateAuthUser } = authSlice.actions;
export default authSlice.reducer;
