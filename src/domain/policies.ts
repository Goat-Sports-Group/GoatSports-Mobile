export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function isStrongPassword(value: string): boolean {
  return PASSWORD_PATTERN.test(value);
}

export function passwordStrength(value: string): number {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return score;
}

export function isAdmin(userRole?: string): boolean {
  return userRole?.toUpperCase() === 'ADMIN';
}

export function isVenueOwner(userRole?: string): boolean {
  return userRole?.toUpperCase() === 'VENUE_OWNER';
}

export function isPlayer(userRole?: string): boolean {
  return userRole?.toUpperCase() === 'PLAYER';
}

export function isVerifiedStatus(status?: string): boolean {
  return status === 'ACTIVE' || status === 'ACTIVATED';
}
