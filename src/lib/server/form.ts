export const NAME_MIN = 3;
export const NAME_MAX = 120;
export const COACH_NAME_MIN = 2;
export const COACH_NAME_MAX = 60;

export interface CountBounds {
    fallback?: number
    min?: number
    max?: number
}

export const readText = (form: FormData, field: string): string =>
    String(form.get(field) ?? '').trim();

export const readCount = (
    value: FormDataEntryValue | null,
    { fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER }: CountBounds = {},
): number | null => {
    const raw = String(value ?? fallback).trim();
    if (!/^\d+$/.test(raw)) return null;

    const count = Number.parseInt(raw, 10);
    return count >= min && count <= max ? count : null;
};

export const safePath = (value: string | null): string | null =>
    value !== null && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')
        ? value
        : null;
