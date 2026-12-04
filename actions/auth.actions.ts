import { createAsyncThunk } from "@reduxjs/toolkit";

import { authClient, getApiErrorMessage } from "@/lib/api-client";
import type {
  AuthSession,
  AuthLoginResponse,
  AuthUser,
  LoginCredentials,
} from "@/types/auth";

export const loginUser = createAsyncThunk<
  AuthSession,
  LoginCredentials,
  { rejectValue: string }
>("auth/loginUser", async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await authClient.post<AuthLoginResponse>(
      "/login",
      credentials,
    );

    if (
      !data.user?.uuid ||
      !Number.isFinite(data.expires_in) ||
      data.expires_in <= 0
    ) {
      return rejectWithValue("La réponse de connexion du serveur est invalide.");
    }

    const session: AuthSession = {
      user: data.user,
      expiresAt: Date.now() + data.expires_in * 1000,
    };

    return session;
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "La connexion a échoué."),
    );
  }
});

export const fetchCurrentUser = createAsyncThunk<
  AuthUser,
  void,
  { rejectValue: string }
>("auth/fetchCurrentUser", async (_, { rejectWithValue }) => {
  try {
    const { data } = await authClient.get<{ user: AuthUser }>("/me");

    if (!data.user?.uuid) {
      return rejectWithValue("La réponse utilisateur du serveur est invalide.");
    }

    return data.user;
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(
        error,
        "Impossible de vérifier la session.",
      ),
    );
  }
});

export const logoutAdmin = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>("auth/logoutAdmin", async (_, { rejectWithValue }) => {
  try {
    await authClient.post("/logout");
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(
        error,
        "Le serveur n’a pas confirmé la déconnexion.",
      ),
    );
  }
});
