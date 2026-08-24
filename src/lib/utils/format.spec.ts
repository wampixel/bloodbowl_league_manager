import { describe, expect, it } from 'vitest';

import { initials, signed, toRoman } from './format';

describe('toRoman', () => {
    it('converts numbers inside the roman range', () => {
        expect([1, 4, 9, 14, 1987, 3999].map(toRoman))
            .toEqual(['I', 'IV', 'IX', 'XIV', 'MCMLXXXVII', 'MMMCMXCIX']);
    });

    it('leaves values below one as digits', () => {
        expect(toRoman(0)).toBe('0');
    });

    it('leaves values above the roman range as digits', () => {
        expect(toRoman(4000)).toBe('4000');
    });

    it('leaves non-integers as digits', () => {
        expect(toRoman(2.5)).toBe('2.5');
    });
});

describe('signed', () => {
    it('prefixes a positive value with a plus', () => {
        expect(signed(3)).toBe('+3');
    });

    it('leaves zero unsigned', () => {
        expect(signed(0)).toBe('0');
    });

    it('keeps the minus of a negative value', () => {
        expect(signed(-3)).toBe('-3');
    });
});

describe('initials', () => {
    it('takes the first letter, uppercased', () => {
        expect(initials('griff oberwald')).toBe('G');
    });

    it('ignores leading spaces', () => {
        expect(initials('  varag')).toBe('V');
    });

    it('falls back on a question mark for an empty name', () => {
        expect([initials(''), initials('   ')]).toEqual(['?', '?']);
    });
});
