import { describe, expect, it } from 'vitest';

import {
    keywordLabel,
    positionLabel,
    rosterLabel,
    ruleDescription,
    ruleLabel,
    skillLabel,
} from './labels';

describe('ruleLabel', () => {
    it('reads the label of the asked locale', () => {
        expect(ruleLabel('en', 'skill.accurate')).toBe('Accurate');
        expect(ruleLabel('fr', 'skill.accurate')).toBe('précision');
    });

    it('returns the key itself when no locale knows it', () => {
        expect(ruleLabel('en', 'skill.does_not_exist')).toBe('skill.does_not_exist');
    });
});

describe('ruleDescription', () => {
    it('reads the description of a skill', () => {
        expect(ruleDescription('en', 'accurate')).toContain('Pass Action');
    });

    it('returns null for a skill without a description', () => {
        expect(ruleDescription('en', 'does_not_exist')).toBeNull();
    });
});

describe('prefixed label helpers', () => {
    it('each helper prefixes the code with its own namespace', () => {
        expect(rosterLabel('en', 'amazons')).toBe('Amazons');
        expect(positionLabel('en', 'beer_boar')).toBe('Beer Boar');
        expect(keywordLabel('en', 'animal')).toBe('Animal');
    });
});

describe('skillLabel', () => {
    it('returns the bare label when the skill takes no parameter', () => {
        expect(skillLabel('en', 'loner')).toBe('Loner');
    });

    it('appends the threshold of a parametered skill', () => {
        expect(skillLabel('en', 'loner', { threshold: 4 })).toBe('Loner (4+)');
    });

    it('appends the translated keyword of a keyword skill', () => {
        expect(skillLabel('en', 'loner', { keyword: 'animal' })).toBe('Loner (Animal)');
        expect(skillLabel('fr', 'loner', { keyword: 'animal' })).toBe('solitaire (animal)');
    });

    it('ignores a null threshold and a null keyword', () => {
        expect(skillLabel('en', 'loner', { threshold: null, keyword: null })).toBe('Loner');
    });

    it('prefers the threshold when both parameters are set', () => {
        expect(skillLabel('en', 'loner', { threshold: 2, keyword: 'animal' })).toBe('Loner (2+)');
    });
});
