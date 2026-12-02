import type { MediaAsset, PresignedUrl, StorageRepository } from '@/application';
import type { HttpClient } from '../http/http-client';

export class HttpStorageRepository implements StorageRepository {
  constructor(private readonly http: HttpClient) {}

  async getPresignedUrl(asset: MediaAsset, folder: string): Promise<PresignedUrl> {
    const result = await this.http.post<PresignedUrl[]>('/storage-service/api/v1/files/presigned-url', [
      { fileName: asset.fileName, contentType: asset.mimeType, folder },
    ]);
    return result[0];
  }

  upload(uploadUrl: string, asset: MediaAsset): Promise<void> {
    return this.http.putAsset(uploadUrl, asset.uri, asset.mimeType);
  }
}
