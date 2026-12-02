import { Platform } from 'react-native';

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

const defaultApiUrl = Platform.OS === 'android' ? 'http://10.0.2.2:7070' : 'http://localhost:7070';

export const environment = {
  authApiUrl: trimTrailingSlash(process.env.EXPO_PUBLIC_AUTH_API_URL || ''),
  adminApiUrl: trimTrailingSlash(process.env.EXPO_PUBLIC_ADMIN_API_URL || ''),
  clientApiUrl: trimTrailingSlash(process.env.EXPO_PUBLIC_CLIENT_API_URL || ''),
  apiUrl: trimTrailingSlash(process.env.EXPO_PUBLIC_API_URL || defaultApiUrl),
  keycloakUrl: trimTrailingSlash(process.env.EXPO_PUBLIC_KEYCLOAK_URL || ''),
  keycloakRealm: process.env.EXPO_PUBLIC_KEYCLOAK_REALM || '',
  keycloakClientId: process.env.EXPO_PUBLIC_KEYCLOAK_CLIENT_ID || '',
  backendCallbackUrl: process.env.EXPO_PUBLIC_BACKEND_CALLBACK_URL || '',
  frontendCallbackUrl: process.env.EXPO_PUBLIC_FRONTEND_CALLBACK_URL || 'goatsports://auth/callback',
};
