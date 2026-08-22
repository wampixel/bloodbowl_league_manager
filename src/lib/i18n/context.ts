import { getContext, setContext } from 'svelte';
import {
    DEFAULT_LOCALE,
    intlLocale,
    translate,
    type Locale,
    type TranslationKey,
    type TranslationParams,
} from './index';

const I18N_KEY = Symbol('i18n');

export interface I18n {
    readonly locale: Locale
    t: (key: TranslationKey, params?: TranslationParams) => string
    formatNumber: (value: number) => string
    formatDecimal: (value: number, digits?: number) => string
    formatGold: (value: number) => string
    formatDate: (value: Date | string, options?: Intl.DateTimeFormatOptions) => string
}

export const createI18n = (getLocale: () => Locale): I18n => ({
    get locale() {
        return getLocale();
    },
    t: (key, params) => translate(getLocale(), key, params),
    formatNumber: value => new Intl.NumberFormat(intlLocale(getLocale())).format(value),
    formatDecimal: (value, digits = 1) => new Intl.NumberFormat(intlLocale(getLocale()), {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    }).format(value),
    formatGold: value => `${new Intl.NumberFormat(intlLocale(getLocale())).format(value / 1000)}k`,
    formatDate: (value, options = { day: '2-digit', month: 'short' }) =>
        new Intl.DateTimeFormat(intlLocale(getLocale()), options)
            .format(typeof value === 'string' ? new Date(value) : value),
});

export const setI18n = (getLocale: () => Locale): I18n =>
    setContext(I18N_KEY, createI18n(getLocale));

export const useI18n = (): I18n =>
    getContext<I18n | undefined>(I18N_KEY) ?? createI18n(() => DEFAULT_LOCALE);
