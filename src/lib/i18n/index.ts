import en from './en.json';
import fr from './fr.json';

export type Locale = 'fr' | 'en';
export type TranslationKey = keyof typeof en;
export type TranslationParams = Record<string, string | number>;

export const LOCALES: readonly Locale[] = ['fr', 'en'];
export const DEFAULT_LOCALE: Locale = 'fr';
export const LOCALE_COOKIE = 'locale';

const DICTIONARIES: Record<Locale, Record<string, string>> = { en, fr };

export const isLocale = (value: string | null | undefined): value is Locale =>
    value === 'fr' || value === 'en';

export const resolveLocale = (value: string | null | undefined): Locale =>
    isLocale(value) ? value : DEFAULT_LOCALE;

export const intlLocale = (locale: Locale): string => locale === 'fr' ? 'fr-FR' : 'en-GB';

export const translate = (
    locale: Locale,
    key: TranslationKey,
    params?: TranslationParams,
): string => {
    const template = DICTIONARIES[locale]?.[key] ?? en[key] ?? key;
    if (!params) return template;
    return template.replace(
        /\{(\w+)\}/g,
        (match, name: string) => name in params ? String(params[name]) : match,
    );
};

export type Translator = (key: TranslationKey, params?: TranslationParams) => string;

export const translator = (source: { locale: Locale }): Translator =>
    (key, params) => translate(source.locale, key, params);
