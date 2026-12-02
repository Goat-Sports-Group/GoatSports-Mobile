import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { ApplicationError, coarseAccuracyKm, validCoordinates } from '@/application';

async function withTimeout<T>(request: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Location timed out')), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function getDevicePosition() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted)
    throw new ApplicationError(
      'Bạn chưa cấp quyền vị trí. Cho phép trong cài đặt hoặc chọn địa chỉ.',
    );
  const recent = await Location.getLastKnownPositionAsync({
    maxAge: 300_000,
    requiredAccuracy: 1500,
  }).catch(() => null);
  let point = recent;
  let fromCache = !!recent;
  if (!point) {
    if (!(await Location.hasServicesEnabledAsync()))
      throw new ApplicationError('Vị trí thiết bị đang tắt. Bật vị trí hoặc chọn địa chỉ.');
    try {
      point = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Platform.OS === 'android' ? Location.Accuracy.High : Location.Accuracy.Balanced,
        }),
        12_000,
      );
    } catch {
      // A recent coarse fix is still useful, with its accuracy disclosed in the UI.
      point = await Location.getLastKnownPositionAsync({ maxAge: 300_000 }).catch(() => null);
      fromCache = !!point;
    }
  }
  if (!point || !validCoordinates(point.coords))
    throw new ApplicationError(
      'Chưa lấy được vị trí. Thử lại GPS hoặc chọn địa chỉ; bạn vẫn có thể xem sân bên dưới.',
    );
  return {
    latitude: point.coords.latitude,
    longitude: point.coords.longitude,
    label: fromCache ? 'Vị trí gần đây của thiết bị' : 'Vị trí hiện tại của bạn',
    accuracyKm: coarseAccuracyKm(point.coords.accuracy),
  };
}
