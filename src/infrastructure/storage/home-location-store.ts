import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  validCoordinates,
  type ChosenLocation,
  type HomeLocationStore,
} from '@/application/home-location';

const KEY = 'goat.home.location';
export class DeviceHomeLocationStore implements HomeLocationStore {
  async load(): Promise<ChosenLocation | null> {
    try {
      const raw =
        Platform.OS === 'web'
          ? globalThis.localStorage?.getItem(KEY)
          : await SecureStore.getItemAsync(KEY);
      const value = raw ? JSON.parse(raw) : null;
      return value && validCoordinates(value) && typeof value.label === 'string' ? value : null;
    } catch {
      return null;
    }
  }
  async save(location: ChosenLocation): Promise<void> {
    if (!validCoordinates(location)) return;
    try {
      const raw = JSON.stringify({
        latitude: location.latitude,
        longitude: location.longitude,
        label: location.label.slice(0, 240),
      });
      if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, raw);
      else await SecureStore.setItemAsync(KEY, raw);
    } catch {
      // Location selection still works when the device cannot persist preferences.
    }
  }
}
