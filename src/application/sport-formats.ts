import type { SportType } from './community';
export const sportFormats: Record<SportType, { value: string; label: string; size: number }[]> = {
  BADMINTON: [
    { value: 'BADMINTON_SINGLES', label: 'Đơn', size: 1 },
    { value: 'BADMINTON_DOUBLES', label: 'Đôi', size: 2 },
  ],
  TENNIS: [
    { value: 'TENNIS_SINGLES', label: 'Đơn', size: 1 },
    { value: 'TENNIS_DOUBLES', label: 'Đôi', size: 2 },
  ],
  PICKLEBALL: [
    { value: 'PICKLEBALL_SINGLES', label: 'Đơn', size: 1 },
    { value: 'PICKLEBALL_DOUBLES', label: 'Đôi', size: 2 },
  ],
  FOOTBALL: [
    { value: 'FOOTBALL_5', label: 'Sân 5', size: 5 },
    { value: 'FOOTBALL_7', label: 'Sân 7', size: 7 },
    { value: 'FOOTBALL_11', label: 'Sân 11', size: 11 },
  ],
  BASKETBALL: [
    { value: 'BASKETBALL_3X3', label: '3x3', size: 3 },
    { value: 'BASKETBALL_5X5', label: '5x5', size: 5 },
  ],
  VOLLEYBALL: [{ value: 'VOLLEYBALL_6', label: '6 người', size: 6 }],
};
