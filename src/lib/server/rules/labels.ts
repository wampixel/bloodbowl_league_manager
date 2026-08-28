import en from './labels.en.json';
import fr from './labels.fr.json';

import { DEFAULT_LOCALE, type Locale } from '$lib/i18n';

const LABELS: Record<Locale, Record<string, string>> = { en, fr };

const lookup = (locale: Locale, key: string): string | undefined =>
    LABELS[locale]?.[key] ?? LABELS[DEFAULT_LOCALE]?.[key] ?? en[key as keyof typeof en];

export const ruleLabel = (locale: Locale, key: string): string =>
    lookup(locale, key) ?? key;

export const ruleDescription = (locale: Locale, skillCode: string): string | null =>
    lookup(locale, `skill.${skillCode}.description`) ?? null;

export const rosterLabel = (locale: Locale, code: string): string =>
    ruleLabel(locale, `roster.${code}`);

export const positionLabel = (locale: Locale, code: string): string =>
    ruleLabel(locale, `position.${code}`);

export const keywordLabel = (locale: Locale, code: string): string =>
    ruleLabel(locale, `keyword.${code}`);

export interface SkillParameter {
    threshold?: number | null
    keyword?: string | null
}

export const skillLabel = (
    locale: Locale,
    code: string,
    parameter: SkillParameter = {},
): string => {
    const base = ruleLabel(locale, `skill.${code}`);
    if (parameter.threshold !== null && parameter.threshold !== undefined)
        return `${base} (${parameter.threshold}+)`;
    if (parameter.keyword)
        return `${base} (${keywordLabel(locale, parameter.keyword)})`;
    return base;
};
