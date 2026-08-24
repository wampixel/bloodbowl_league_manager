import { describe, expect, it } from 'vitest';

import { intlLocale, isLocale, resolveLocale, translate, type TranslationKey } from './index';

const UNKNOWN_KEY = 'tNoSuchKey' as TranslationKey;

describe('translate', () => {
    it('reads the dictionary of the requested locale', () => {
        expect([translate('en', 'tRound'), translate('fr', 'tRound')])
            .toEqual(['Round {n} of {total}', 'Journée {n} sur {total}']);
    });

    it('substitutes every named param', () => {
        expect(translate('en', 'tRound', { n: 2, total: 7 })).toBe('Round 2 of 7');
    });

    it('leaves a placeholder untouched when its param is missing', () => {
        expect(translate('en', 'tRound', { n: 2 })).toBe('Round 2 of {total}');
    });

    it('returns the key itself when no dictionary has it', () => {
        expect(translate('fr', UNKNOWN_KEY)).toBe('tNoSuchKey');
    });
});

describe('resolveLocale', () => {
    it('keeps a supported locale', () => {
        expect([resolveLocale('fr'), resolveLocale('en')]).toEqual(['fr', 'en']);
    });

    it('falls back on french for anything else', () => {
        expect([resolveLocale('de'), resolveLocale(''), resolveLocale(null), resolveLocale(undefined)])
            .toEqual(['fr', 'fr', 'fr', 'fr']);
    });
});

describe('isLocale', () => {
    it('accepts only the supported locales', () => {
        expect([isLocale('fr'), isLocale('en'), isLocale('EN'), isLocale(null)])
            .toEqual([true, true, false, false]);
    });
});

describe('intlLocale', () => {
    it('maps each locale to its Intl tag', () => {
        expect([intlLocale('fr'), intlLocale('en')]).toEqual(['fr-FR', 'en-GB']);
    });
});
