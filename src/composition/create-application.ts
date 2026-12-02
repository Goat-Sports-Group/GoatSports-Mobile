import {
  AuthUseCases,
  BookingUseCases,
  AuditLogUseCases,
  DashboardUseCase,
  NotificationUseCases,
  OwnerApplicationUseCases,
  PasswordSecurityService,
  RoleUseCases,
  SessionManager,
  UserUseCases,
  VenueUseCases,
  CommunityUseCases,
  ClientFeatureUseCases,
  OwnerUseCases,
  SocialUseCases,
  PlatformUseCases,
} from '@/application';
import type { ApplicationServices } from '@/application';
import { HttpClient } from '@/infrastructure/http/http-client';
import { ExpoMediaPicker } from '@/infrastructure/media/expo-media-picker';
import { HttpAuthRepository } from '@/infrastructure/repositories/auth-repository';
import { HttpAuditLogRepository } from '@/infrastructure/repositories/audit-log-repository';
import { HttpNotificationRepository } from '@/infrastructure/repositories/notification-repository';
import { HttpOwnerApplicationRepository } from '@/infrastructure/repositories/owner-application-repository';
import {
  HttpPermissionRepository,
  HttpRoleRepository,
} from '@/infrastructure/repositories/role-repository';
import { HttpStorageRepository } from '@/infrastructure/repositories/storage-repository';
import { HttpUserRepository } from '@/infrastructure/repositories/user-repository';
import { HttpBookingRepository } from '@/infrastructure/repositories/booking-repository';
import { HttpVenueRepository } from '@/infrastructure/repositories/venue-repository';
import { HttpCommunityRepository } from '@/infrastructure/repositories/community-repository';
import { HttpWeatherRepository } from '@/infrastructure/repositories/weather-repository';
import { RsaPasswordCipher } from '@/infrastructure/security/rsa-password-cipher';
import { StompNotificationStream } from '@/infrastructure/websocket/stomp-notification-stream';
import { HttpClientFeatureRepository } from '@/infrastructure/repositories/client-feature-repository';
import { BankPayloadCipher } from '@/infrastructure/security/bank-payload-cipher';
import { ExpoFileExporter } from '@/infrastructure/media/expo-file-exporter';
import { HttpOwnerRepository } from '@/infrastructure/repositories/owner-repository';
import { HttpSocialRepository } from '@/infrastructure/repositories/social-repository';
import { StompChatStream } from '@/infrastructure/websocket/stomp-chat-stream';
import { HttpPlatformRepository } from '@/infrastructure/repositories/platform-repository';
import { HttpOperationsRepository } from '@/infrastructure/repositories/operations-repository';
import { OperationsUseCases } from '@/application/use-cases/operations-use-cases';
import { DeviceHomeLocationStore } from '@/infrastructure/storage/home-location-store';
import { DevicePreferencesRepository } from '@/infrastructure/storage/preferences-repository';
import { HttpExternalVenueRepository } from '@/infrastructure/repositories/external-venue-repository';
import { ExternalVenueUseCases } from '@/application/use-cases/external-venue-use-cases';
import { environment } from '@/infrastructure/config/environment';

export function createApplication(): ApplicationServices {
  const http = new HttpClient();
  const authRepository = new HttpAuthRepository(http);
  const auditLogRepository = new HttpAuditLogRepository(http);
  const userRepository = new HttpUserRepository(http);
  const roleRepository = new HttpRoleRepository(http);
  const permissionRepository = new HttpPermissionRepository(http);
  const ownerApplicationRepository = new HttpOwnerApplicationRepository(http);
  const notificationRepository = new HttpNotificationRepository(http);
  const storageRepository = new HttpStorageRepository(http);
  const bookingRepository = new HttpBookingRepository(http);
  const venueRepository = new HttpVenueRepository(http);
  const communityRepository = new HttpCommunityRepository(http);
  const passwordSecurity = new PasswordSecurityService(authRepository, new RsaPasswordCipher());

  const auth = new AuthUseCases(authRepository, passwordSecurity);
  http.setRefreshHandler(() => authRepository.refresh());
  const session = new SessionManager(auth);
  http.setUnauthorizedHandler((reason) => {
    if (session.snapshot.user) void session.logout(reason).catch(() => undefined);
  });

  return {
    externalVenues: new ExternalVenueUseCases(
      new HttpExternalVenueRepository(http),
      environment.clientApiUrl,
    ),
    preferences: new DevicePreferencesRepository(),
    homeLocation: new DeviceHomeLocationStore(),
    operations: new OperationsUseCases(new HttpOperationsRepository(http), new ExpoFileExporter()),
    platform: new PlatformUseCases(new HttpPlatformRepository(http)),
    auth,
    auditLogs: new AuditLogUseCases(auditLogRepository),
    dashboard: new DashboardUseCase(
      userRepository,
      ownerApplicationRepository,
      new HttpWeatherRepository(),
    ),
    notifications: new NotificationUseCases(
      notificationRepository,
      new StompNotificationStream(http),
    ),
    ownerApplications: new OwnerApplicationUseCases(ownerApplicationRepository),
    roles: new RoleUseCases(roleRepository, permissionRepository),
    users: new UserUseCases(
      userRepository,
      storageRepository,
      new ExpoMediaPicker(),
      passwordSecurity,
    ),
    session,
    bookings: new BookingUseCases(bookingRepository),
    venues: new VenueUseCases(venueRepository),
    community: new CommunityUseCases(communityRepository),
    clientFeatures: new ClientFeatureUseCases(
      new HttpClientFeatureRepository(http),
      new BankPayloadCipher(),
      new ExpoFileExporter(),
      passwordSecurity,
    ),
    owner: new OwnerUseCases(
      new HttpOwnerRepository(http),
      new ExpoFileExporter(),
      new ExpoMediaPicker(),
      storageRepository,
    ),
    social: new SocialUseCases(
      new HttpSocialRepository(http),
      new StompChatStream(http),
      new ExpoMediaPicker(),
      storageRepository,
    ),
  };
}
