import type {
  AreaBounds,
  ExternalVenueRepository,
  GeoPoint,
  VenueImportRequest,
  VenueSuggestionRequest,
} from '../external-venues';
import { validCoordinates } from '../home-location';
import { ApplicationError } from '../errors';
import { decodePlusCode, parsePlusCode, recoverPlusCode } from '../plus-code';

export function validateArea(area: AreaBounds) {
  if (
    !validCoordinates({ latitude: area.south, longitude: area.west }) ||
    !validCoordinates({ latitude: area.north, longitude: area.east }) ||
    area.north <= area.south ||
    area.east <= area.west ||
    area.north - area.south > 3 ||
    area.east - area.west > 3
  )
    throw new ApplicationError(
      'Chọn khu vực hợp lệ, tối đa 3 độ mỗi chiều. Phóng to bản đồ để thu nhỏ vùng.',
    );
}
export class ExternalVenueUseCases {
  constructor(
    readonly workspace: ExternalVenueRepository,
    private readonly clientBase = '',
  ) {}
  claimUrl(id: string) {
    if (!/^https?:\/\//i.test(this.clientBase))
      throw new ApplicationError('Chưa có liên kết mời chủ sân cho môi trường này.');
    return `${this.clientBase.replace(/\/+$/, '')}/claim/${encodeURIComponent(id)}`;
  }
  search(query: AreaBounds & { sportType?: string; keyword?: string }) {
    validateArea(query);
    return this.workspace.search(query);
  }
  importArea(request: VenueImportRequest) {
    validateArea(request);
    if (!request.region.trim()) throw new ApplicationError('Nhập tên khu vực.');
    return this.workspace.importArea({ ...request, region: request.region.trim() });
  }
  suggest(request: VenueSuggestionRequest) {
    if (request.name.trim().length < 3 || !request.sportTypes.length || !validCoordinates(request))
      throw new ApplicationError('Nhập tên sân ít nhất 3 ký tự, chọn môn và vị trí sân.');
    return this.workspace.suggest({
      ...request,
      name: request.name.trim(),
      sportTypes: [...new Set(request.sportTypes)],
      address: request.address?.trim() || null,
      phone: request.phone?.trim() || null,
      note: request.note?.trim() || null,
    });
  }
  async locateAddress(query: string, reference?: GeoPoint): Promise<GeoPoint | null> {
    const plus = parsePlusCode(query);
    if (!plus) return (await this.workspace.places(query.trim()))[0] ?? null;
    if (plus.full) return decodePlusCode(plus.code);
    const place =
      plus.locality.length >= 3 ? (await this.workspace.places(plus.locality))[0] : null;
    const point = place ?? reference;
    return point ? recoverPlusCode(plus.code, point.latitude, point.longitude) : null;
  }
}
