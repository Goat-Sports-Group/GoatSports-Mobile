import type { MediaAsset, MediaPicker } from '@/application';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

export class ExpoMediaPicker implements MediaPicker {
  async captureImage(): Promise<MediaAsset | null> {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted)
      throw new Error('Cần quyền camera để chụp ảnh.');
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    return {
      uri: asset.uri,
      fileName: asset.fileName || `photo-${Date.now()}.jpg`,
      mimeType: asset.mimeType || 'image/jpeg',
      width: asset.width,
      height: asset.height,
      fileSize:
        asset.fileSize ??
        (Platform.OS === 'web'
          ? (await fetch(asset.uri).then((r) => r.blob())).size
          : new File(asset.uri).size),
    };
  }
  async pickVideo(): Promise<MediaAsset | null> {
    if (Platform.OS === 'ios' && !(await ImagePicker.requestMediaLibraryPermissionsAsync()).granted)
      throw new Error('Cần cho phép truy cập thư viện để chọn video.');
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: false,
    });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    return {
      uri: asset.uri,
      fileName: asset.fileName || `video-${Date.now()}.mp4`,
      mimeType: asset.mimeType || 'video/mp4',
      width: asset.width,
      height: asset.height,
      fileSize:
        asset.fileSize ??
        (Platform.OS === 'web'
          ? (await fetch(asset.uri).then((r) => r.blob())).size
          : new File(asset.uri).size),
    };
  }
  async pickImage(options?: { crop?: boolean }): Promise<MediaAsset | null> {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: options?.crop ?? true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    return {
      uri: asset.uri,
      fileName: asset.fileName || `avatar-${Date.now()}.jpg`,
      mimeType: asset.mimeType || 'image/jpeg',
      width: asset.width,
      height: asset.height,
      fileSize:
        asset.fileSize ??
        (Platform.OS === 'web'
          ? (await fetch(asset.uri).then((r) => r.blob())).size
          : new File(asset.uri).size),
    };
  }
}
