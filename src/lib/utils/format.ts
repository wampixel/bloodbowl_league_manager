const ROMAN: readonly [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
];

export const toRoman = (value: number): string => {
    if (!Number.isInteger(value) || value < 1 || value > 3999) return String(value);
    let rest = value;
    let out = '';
    for (const [amount, numeral] of ROMAN) {
        while (rest >= amount) {
            out += numeral;
            rest -= amount;
        }
    }
    return out;
};

export const signed = (value: number): string => value > 0 ? `+${value}` : String(value);

export const initials = (name: string): string =>
    name.trim().charAt(0).toUpperCase() || '?';
