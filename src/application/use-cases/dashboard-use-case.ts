import { OwnerApplicationStatus } from '@/domain';
import type { DashboardSnapshot, DashboardTrend, DistrictBreakdownItem, VenueMapMarker } from '../dto';
import type { OwnerApplicationRepository, UserRepository, WeatherRepository } from '../ports';

function calculateWeeklyTrend<T>(items: T[], getDate: (item: T) => string | undefined): DashboardTrend {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000;
  let current = 0;
  let previous = 0;
  items.forEach((item) => {
    const timestamp = Date.parse(getDate(item) ?? '');
    if (Number.isNaN(timestamp)) return;
    if (timestamp > sevenDaysAgo) current += 1;
    else if (timestamp > fourteenDaysAgo) previous += 1;
  });
  if (!previous) return { text: current ? `+${current} mới` : '0%', positive: true };
  const percent = Math.round((current - previous) / previous * 100);
  return { text: `${percent >= 0 ? '+' : ''}${percent}%`, positive: percent >= 0 };
}

function buildDistrictBreakdown(districts: string[]): DistrictBreakdownItem[] {
  const counts = districts.reduce<Record<string, number>>((result, district) => {
    const name = district.replace(/(quận|q\.|q)/i, '').trim() || 'Khác';
    result[name] = (result[name] ?? 0) + 1;
    return result;
  }, {});
  return Object.entries(counts)
    .map(([name, count]) => ({ name: Number.isNaN(Number(name)) ? name : `Quận ${name}`, count }))
    .sort((left, right) => right.count - left.count);
}

const HCM_CENTER = { latitude: 10.776, longitude: 106.7009 };

function createVenueMarker(item: Awaited<ReturnType<OwnerApplicationRepository['getApplicationById']>>, index: number): VenueMapMarker {
  const latitude = Number(item.address?.latitude);
  const longitude = Number(item.address?.longitude);
  const hasCoordinates = item.address?.latitude != null
    && item.address?.longitude != null
    && Number.isFinite(latitude)
    && Number.isFinite(longitude)
    && latitude >= -90
    && latitude <= 90
    && longitude >= -180
    && longitude <= 180
    && !(latitude === 0 && longitude === 0);
  const position = Math.max(0, index - 1);
  const ring = Math.floor(position / 8) + 1;
  const angle = position % 8 * Math.PI * 2 / 8;
  const radius = index === 0 ? 0 : Math.min(0.03, ring * 0.006);
  return {
    applicationId: item.ownerApplicationId,
    latitude: hasCoordinates ? latitude : HCM_CENTER.latitude + Math.sin(angle) * radius,
    longitude: hasCoordinates ? longitude : HCM_CENTER.longitude + Math.cos(angle) * radius,
    businessName: item.businessName,
    ownerName: item.fullName,
    addressText: [item.address?.address, item.address?.ward, item.address?.district, item.address?.city, item.address?.province].filter(Boolean).join(', ') || 'Chưa có địa chỉ',
    status: item.status,
    isFallback: !hasCoordinates,
  };
}

export class DashboardUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly ownerApplications: OwnerApplicationRepository,
    private readonly weather: WeatherRepository,
  ) {}

  async execute(): Promise<DashboardSnapshot> {
    const [users, applications, weather] = await Promise.all([
      this.users.getUsers({ page: 0, size: 1000 }),
      this.ownerApplications.getApplications({ page: 0, size: 1000 }),
      this.weather.getCurrentWeather().catch(() => ({
        temperature: 28,
        condition: 'cloudy' as const,
        description: 'Nhiều mây ☁️',
      })),
    ]);
    const pending = applications.result.filter((item) => item.status === OwnerApplicationStatus.PENDING);
    const approved = applications.result.filter((item) => item.status === OwnerApplicationStatus.APPROVED);
    const rejected = applications.result.filter((item) => item.status === OwnerApplicationStatus.REJECTED);
    const reviewed = pending.length + approved.length + rejected.length;
    const venueMarkers = applications.result.map(createVenueMarker);
    return {
      totalUsers: users.meta?.total ?? users.result.length,
      pendingApplications: pending.length,
      approvedApplications: approved.length,
      rejectedApplications: rejected.length,
      approvalRate: reviewed ? Math.round(approved.length / reviewed * 100) : 100,
      trends: {
        totalUsers: calculateWeeklyTrend(users.result, (item) => item.createdAt),
        pendingApplications: calculateWeeklyTrend(pending, (item) => item.createdAt),
        approvedApplications: calculateWeeklyTrend(approved, (item) => item.reviewedAt ?? item.createdAt),
        rejectedApplications: calculateWeeklyTrend(rejected, (item) => item.reviewedAt ?? item.createdAt),
      },
      weather,
      districtBreakdown: buildDistrictBreakdown(applications.result.map((item) => item.address?.district?.trim() || 'Chưa xác định')),
      unlocatedVenueCount: venueMarkers.filter((marker) => marker.isFallback).length,
      venueMarkers,
      recentUsers: users.result.slice(0, 5),
      recentApplications: applications.result.slice(0, 4),
      upcomingSurveys: pending.slice(0, 3),
    };
  }
}
