export const PANTHEON_MIN_PASSWORD_LENGTH = 8;

export const PANTHEON_MAX_PASSWORD_LENGTH = 128;

export const PANTHEON_USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,24}$/;

const PANTHEON_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type PantheonAuthRegisterRequest = {
  username: string;
  email?: string;
  password: string;
  eventId: string;
};

export type PantheonAuthLoginRequest = {
  identifier: string;
  password: string;
  eventId: string;
};

export type PantheonAuthLogoutResponse = {
  message: string;
};

export const normalizePantheonUsername = (raw: string): string => raw.trim();

export const normalizePantheonEmail = (raw: string): string => raw.trim().toLowerCase();

export const isValidPantheonUsername = (username: string): boolean => {
  const normalized = normalizePantheonUsername(username);

  return PANTHEON_USERNAME_REGEX.test(normalized);
};

export const isValidPantheonEmail = (email: string): boolean => {
  const normalized = normalizePantheonEmail(email);

  if (normalized.length === 0 || normalized.length > 255) {
    return false;
  }

  return PANTHEON_EMAIL_REGEX.test(normalized);
};
