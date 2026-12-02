import type {
  OwnerRepository,
  DocumentSlot,
  PreparedDocuments,
  OwnerApplicationDraft,
} from '../owner/owner-repository';
import type { FileExporter } from '../client-features';
import type { MediaPicker, StorageRepository } from '../ports';
import { ApplicationError } from '../errors';
import type { MediaAsset } from '../dto';

// The workspace exposes named owner operations through the application port.
export class OwnerUseCases {
  constructor(
    readonly workspace: OwnerRepository,
    private readonly files: FileExporter,
    private readonly picker: MediaPicker,
    private readonly storage: StorageRepository,
  ) {}
  pickImage() {
    return this.picker.pickImage({ crop: false });
  }
  async previewReport(kind: 'bookings' | 'revenue' | 'invoice', params: object, id?: string) {
    const bytes = await this.workspace.previewReport(kind, params, id);
    return this.files.preview(bytes, `goat-${kind}-preview.pdf`, 'application/pdf');
  }
  async uploadImage(asset: MediaAsset) {
    const target = await this.storage.getPresignedUrl(asset, 'venues');
    await this.storage.upload(target.uploadUrl, asset);
    return target.objectKey;
  }
  async uploadDocuments(
    assets: { slot: DocumentSlot; asset: MediaAsset; fileSize: number }[],
    key: string,
  ) {
    if (
      ['IDENTITY_FRONT', 'IDENTITY_BACK', 'BUSINESS_LICENSE', 'VENUE_PHOTO'].some(
        (slot) => !assets.some((a) => a.slot === slot),
      )
    )
      throw new ApplicationError('Cần đủ hai mặt giấy tờ, giấy phép kinh doanh và ảnh cơ sở.');
    const prepared = await this.workspace.prepareDocuments(assets, key);
    try {
      for (const doc of prepared.documents) {
        const asset = assets.find((a) => a.slot === doc.slot)?.asset;
        if (!asset) throw new ApplicationError('Thiếu tài liệu đã chuẩn bị.');
        await this.storage.upload(doc.uploadUrl, asset);
      }
      return prepared;
    } catch (error) {
      await this.workspace.cleanupDocuments(prepared).catch(() => undefined);
      throw error;
    }
  }
  async submitApplication(
    draft: OwnerApplicationDraft,
    prepared: PreparedDocuments,
    verificationId: string,
  ) {
    if (
      !draft.businessName.trim() ||
      !draft.phone.trim() ||
      !draft.address.trim() ||
      !draft.city.trim() ||
      !draft.identityNumber.trim() ||
      !draft.fullName.trim() ||
      !verificationId
    )
      throw new ApplicationError('Điền đủ thông tin và xác minh danh tính trước khi gửi.');
    return this.workspace.submitApplication(draft, prepared, verificationId);
  }
  async exportReport(kind: 'bookings' | 'revenue' | 'invoice', params: object, id?: string) {
    const bytes = await this.workspace.exportReport(kind, params, id);
    return this.files.save(
      bytes,
      `goat-${kind}.${kind === 'invoice' ? 'pdf' : 'xlsx'}`,
      kind === 'invoice'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }
}
