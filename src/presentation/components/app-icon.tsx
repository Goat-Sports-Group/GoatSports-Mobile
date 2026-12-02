import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

export type AppIconName =
  | 'dashboard'
  | 'users'
  | 'notifications'
  | 'person'
  | 'shield'
  | 'stadium'
  | 'search'
  | 'add'
  | 'edit'
  | 'delete'
  | 'logout'
  | 'mail'
  | 'lock'
  | 'back'
  | 'refresh'
  | 'check'
  | 'close'
  | 'document'
  | 'visibility'
  | 'visibilityOff'
  | 'camera'
  | 'image'
  | 'send'
  | 'muted'
  | 'sun'
  | 'moon'
  | 'systemTheme'
  | 'lockReset'
  | 'more'
  | 'chevronRight'
  | 'verified'
  | 'filter'
  | 'phone'
  | 'location'
  | 'business'
  | 'bank'
  | 'help'
  | 'calendar'
  | 'warning'
  | 'logs'
  | 'home'
  | 'bookings'
  | 'star'
  | 'clock'
  | 'sports'
  | 'community'
  | 'chat'
  | 'trophy'
  | 'feed';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

const icons: Record<AppIconName, { ios: SFSymbol; fallback: MaterialIconName }> = {
  dashboard: { ios: 'square.grid.2x2.fill', fallback: 'dashboard' },
  users: { ios: 'person.2.fill', fallback: 'group' },
  notifications: { ios: 'bell.fill', fallback: 'notifications' },
  person: { ios: 'person.fill', fallback: 'person' },
  shield: { ios: 'shield.fill', fallback: 'shield' },
  stadium: { ios: 'sportscourt.fill', fallback: 'stadium' },
  search: { ios: 'magnifyingglass', fallback: 'search' },
  add: { ios: 'plus', fallback: 'add' },
  edit: { ios: 'pencil', fallback: 'edit' },
  delete: { ios: 'trash.fill', fallback: 'delete' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', fallback: 'logout' },
  mail: { ios: 'envelope.fill', fallback: 'mail' },
  lock: { ios: 'lock.fill', fallback: 'lock' },
  back: { ios: 'chevron.left', fallback: 'arrow-back' },
  refresh: { ios: 'arrow.clockwise', fallback: 'refresh' },
  check: { ios: 'checkmark.circle.fill', fallback: 'check-circle' },
  close: { ios: 'xmark.circle.fill', fallback: 'cancel' },
  document: { ios: 'doc.fill', fallback: 'description' },
  visibility: { ios: 'eye.fill', fallback: 'visibility' },
  visibilityOff: { ios: 'eye.slash.fill', fallback: 'visibility-off' },
  camera: { ios: 'camera.fill', fallback: 'photo-camera' },
  image: { ios: 'photo', fallback: 'image' },
  send: { ios: 'paperplane.fill', fallback: 'send' },
  muted: { ios: 'bell.slash', fallback: 'notifications-off' },
  sun: { ios: 'sun.max', fallback: 'light-mode' },
  moon: { ios: 'moon', fallback: 'dark-mode' },
  systemTheme: { ios: 'circle.lefthalf.filled', fallback: 'brightness-auto' },
  lockReset: { ios: 'lock.rotation', fallback: 'lock-reset' },
  more: { ios: 'ellipsis', fallback: 'more-horiz' },
  chevronRight: { ios: 'chevron.right', fallback: 'chevron-right' },
  verified: { ios: 'checkmark.shield.fill', fallback: 'verified-user' },
  filter: { ios: 'line.3.horizontal.decrease', fallback: 'filter-list' },
  phone: { ios: 'phone.fill', fallback: 'phone' },
  location: { ios: 'location.fill', fallback: 'location-on' },
  business: { ios: 'building.2.fill', fallback: 'business' },
  bank: { ios: 'creditcard', fallback: 'credit-card' },
  help: { ios: 'questionmark.circle', fallback: 'help-outline' },
  calendar: { ios: 'calendar', fallback: 'calendar-month' },
  warning: { ios: 'exclamationmark.triangle.fill', fallback: 'warning' },
  logs: { ios: 'doc.text.magnifyingglass', fallback: 'history' },
  home: { ios: 'house.fill', fallback: 'home' },
  bookings: { ios: 'ticket.fill', fallback: 'confirmation-number' },
  star: { ios: 'star.fill', fallback: 'star' },
  clock: { ios: 'clock.fill', fallback: 'schedule' },
  sports: { ios: 'figure.run', fallback: 'sports-soccer' },
  community: { ios: 'person.3.fill', fallback: 'groups' },
  chat: { ios: 'bubble.left.and.bubble.right.fill', fallback: 'chat' },
  trophy: { ios: 'trophy.fill', fallback: 'emoji-events' },
  feed: { ios: 'rectangle.stack.fill', fallback: 'dynamic-feed' },
};

export function AppIcon({
  name,
  size = 22,
  color,
  style,
}: {
  name: AppIconName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<ViewStyle>;
}) {
  const icon = icons[name];
  const fallback = <MaterialIcons name={icon.fallback} size={size} color={color} />;

  return (
    <SymbolView name={icon.ios} size={size} tintColor={color} style={style} fallback={fallback} />
  );
}
