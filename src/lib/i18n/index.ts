import en from './en.json';
import fr from './fr.json';

export type Locale = 'fr' | 'en';
export type TranslationKey = keyof typeof en;
export type TranslationParams = Record<string, string | number>;
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type TranslationEntry = string | PluralForms;

export const LOCALES: readonly Locale[] = ['fr', 'en'];
export const DEFAULT_LOCALE: Locale = 'fr';
export const LOCALE_COOKIE = 'locale';

const DICTIONARIES: Record<Locale, Record<string, TranslationEntry>> = { en, fr };

export const isLocale = (value: string | null | undefined): value is Locale =>
    value === 'fr' || value === 'en';

export const resolveLocale = (value: string | null | undefined): Locale =>
    isLocale(value) ? value : DEFAULT_LOCALE;

export const intlLocale = (locale: Locale): string => locale === 'fr' ? 'fr-FR' : 'en-GB';

const PLURAL_RULES: Record<Locale, Intl.PluralRules> = {
    en: new Intl.PluralRules(intlLocale('en')),
    fr: new Intl.PluralRules(intlLocale('fr')),
};

const pluralForm = (locale: Locale, forms: PluralForms, count: number): string => {
    if (count === 0 && forms.zero !== undefined) return forms.zero;
    return forms[PLURAL_RULES[locale].select(count)] ?? forms.other;
};

export const translate = (
    locale: Locale,
    key: TranslationKey,
    params?: TranslationParams,
): string => {
    const entry = DICTIONARIES[locale]?.[key] ?? en[key] ?? key;
    const template = typeof entry === 'string'
        ? entry
        : pluralForm(locale, entry, Number(params?.count ?? 0));

    if (!params) return template;
    return template.replace(
        /\{(\w+)\}/g,
        (match, name: string) => name in params ? String(params[name]) : match,
    );
};

export type Translator = (key: TranslationKey, params?: TranslationParams) => string;

export const translator = (source: { locale: Locale }): Translator =>
    (key, params) => translate(source.locale, key, params);
