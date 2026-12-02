import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { ApplicationError, type FileExporter } from '@/application';

export class ExpoFileExporter implements FileExporter {
  async preview(bytes: Uint8Array, name: string, mimeType: string): Promise<void> {
    if (Platform.OS !== 'web') return this.save(bytes, name, mimeType);
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async save(bytes: Uint8Array, name: string, mimeType: string): Promise<void> {
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: mimeType }));
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (!(await Sharing.isAvailableAsync()))
      throw new ApplicationError('Thiết bị này không hỗ trợ chia sẻ file.');
    const file = new File(Paths.cache, `${Date.now()}-${name}`);
    file.create();
    file.write(bytes);
    try {
      await Sharing.shareAsync(file.uri, {
        mimeType,
        dialogTitle: 'Lưu hoặc chia sẻ',
      });
    } finally {
      if (file.exists) file.delete();
    }
  }
}
