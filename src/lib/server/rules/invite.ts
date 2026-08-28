export const INVITE_TTL_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export const inviteExpiry = (from: Date): Date =>
    new Date(from.getTime() + INVITE_TTL_DAYS * DAY_MS);

export const inviteExpired = (expiresAt: Date, now: Date): boolean =>
    expiresAt.getTime() <= now.getTime();
