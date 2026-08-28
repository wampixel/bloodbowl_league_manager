import { describe, expect, it } from 'vitest';

import { INVITE_TTL_DAYS, inviteExpired, inviteExpiry } from './invite';

describe('inviteExpiry', () => {
    it('gives the link a two-week life', () => {
        const issued = new Date('2026-08-28T10:00:00.000Z');

        expect(inviteExpiry(issued).toISOString()).toBe('2026-09-11T10:00:00.000Z');
        expect(INVITE_TTL_DAYS).toBe(14);
    });
});

describe('inviteExpired', () => {
    const expiry = new Date('2026-09-11T10:00:00.000Z');

    it('accepts the link up to its last second', () => {
        expect(inviteExpired(expiry, new Date('2026-09-11T09:59:59.000Z'))).toBe(false);
    });

    it('refuses the link once the deadline is reached', () => {
        expect(inviteExpired(expiry, expiry)).toBe(true);
        expect(inviteExpired(expiry, new Date('2026-09-12T00:00:00.000Z'))).toBe(true);
    });
});
