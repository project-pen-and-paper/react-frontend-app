import { configureStore } from '@reduxjs/toolkit'
import themeReducer from '@/shared/slices/themeSlice';
import userReducer from '@/shared/slices/userSlice';
import { persistReducer, persistStore } from 'redux-persist'
import storage from 'redux-persist/lib/storage';

const persistConfig = {
  key: 'root',
  storage
}

const persistedUser = persistReducer(persistConfig, userReducer)
const persistedTheme = persistReducer(persistConfig, themeReducer)

export const store = configureStore({
  reducer: {
    theme: persistedTheme,
    user: persistedUser,
  },
  devTools: true,
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const persistor = persistStore(store);