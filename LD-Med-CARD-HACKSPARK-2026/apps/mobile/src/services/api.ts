import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'mediprofile_jwt_token';
// Android emulator maps host localhost:3000 to 10.0.2.2:3000.
// Override with EXPO_PUBLIC_API_URL for physical devices on LAN.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000/api';

export const mobileApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

mobileApi.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function saveSecureToken(token: string) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getSecureToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function deleteSecureToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
