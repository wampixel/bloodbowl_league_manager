import { describe, expect, it } from 'vitest';

import { createI18n } from './context';
import type { Locale } from './index';

const i18n = (locale: Locale = 'en') => createI18n(() => locale);

describe('createI18n', () => {
    it('reads its locale on every call instead of capturing it', () => {
        let locale: Locale = 'en';
        const live = createI18n(() => locale);

        const before = live.t('tRound', { n: 1, total: 2 });
        locale = 'fr';

        expect([before, live.locale, live.t('tRound', { n: 1, total: 2 })])
            .toEqual(['Round 1 of 2', 'fr', 'Journée 1 sur 2']);
    });
});

describe('formatGold', () => {
    it('divides by a thousand and suffixes a k', () => {
        expect(i18n().formatGold(50_000)).toBe('50k');
    });

    it('keeps the fraction of an amount below a thousand', () => {
        expect(i18n().formatGold(500)).toBe('0.5k');
    });

    it('formats zero as zero', () => {
        expect(i18n().formatGold(0)).toBe('0k');
    });
});

describe('formatNumber', () => {
    it('groups thousands for the active locale', () => {
        expect(i18n().formatNumber(1_234_567)).toBe('1,234,567');
    });
});

describe('formatDecimal', () => {
    it('pads to one digit by default', () => {
        expect(i18n().formatDecimal(3)).toBe('3.0');
    });

    it('honours the requested digit count', () => {
        expect(i18n().formatDecimal(3.14159, 3)).toBe('3.142');
    });
});

describe('formatDate', () => {
    it('accepts a Date and an ISO string alike', () => {
        const iso = '2026-03-14T12:00:00Z';

        expect(i18n().formatDate(iso)).toBe(i18n().formatDate(new Date(iso)));
    });
});
