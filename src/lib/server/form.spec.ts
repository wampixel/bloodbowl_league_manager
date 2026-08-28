import { describe, expect, it } from 'vitest';

import { readCount, readText, safePath } from './form';

const formOf = (entries: Record<string, string>): FormData => {
    const form = new FormData();
    for (const [field, value] of Object.entries(entries)) form.append(field, value);
    return form;
};

describe('readText', () => {
    it('trims the value of the field', () => {
        expect(readText(formOf({ name: '  Reikland Reavers  ' }), 'name')).toBe('Reikland Reavers');
    });

    it('returns an empty string for a field that is not there', () => {
        expect(readText(formOf({}), 'name')).toBe('');
    });
});

describe('readCount', () => {
    it('parses a digit string', () => {
        expect(readCount('12')).toBe(12);
    });

    it('falls back when the field is absent', () => {
        expect(readCount(null, { fallback: 3 })).toBe(3);
    });

    it('rejects anything that is not digits', () => {
        expect([readCount(''), readCount('two'), readCount('-1'), readCount('1.5')])
            .toEqual([null, null, null, null]);
    });

    it('rejects a value outside the bounds', () => {
        expect([readCount('0', { min: 1, max: 9 }), readCount('10', { min: 1, max: 9 })])
            .toEqual([null, null]);
    });

    it('accepts the bounds themselves', () => {
        expect([readCount('1', { min: 1, max: 9 }), readCount('9', { min: 1, max: 9 })])
            .toEqual([1, 9]);
    });

    it('ignores the spaces around the value', () => {
        expect(readCount(' 7 ')).toBe(7);
    });
});

describe('safePath', () => {
    it('keeps a path inside the site', () => {
        expect(safePath('/join/abc')).toBe('/join/abc');
    });

    it('refuses anything that could leave the site', () => {
        expect([
            safePath(null),
            safePath(''),
            safePath('//evil.example'),
            safePath('/\\evil.example'),
            safePath('https://evil.example'),
        ]).toEqual([null, null, null, null, null]);
    });
});
