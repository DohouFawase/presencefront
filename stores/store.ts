import {
  FLUSH,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  REHYDRATE,
  persistReducer,
  persistStore,
} from "redux-persist";
import sessionStorage from "redux-persist/lib/storage/session";
import { configureStore } from "@reduxjs/toolkit";

import { adminApi } from "@/services/admin-api";
import authReducer from "@/slice/auth.slice";

const persistedAuthReducer = persistReducer(
  {
    key: "presence-auth",
    storage: sessionStorage,
    whitelist: ["user", "expiresAt"],
  },
  authReducer,
);

export const store = configureStore({
  reducer: {
    auth: persistedAuthReducer,
    [adminApi.reducerPath]: adminApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(adminApi.middleware),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
