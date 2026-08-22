export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'positive';
export type ButtonSize = 'sm' | 'md';

const BASE = [
    'inline-flex items-center justify-center gap-2 rounded-field border font-semibold',
    'transition-colors disabled:cursor-not-allowed disabled:opacity-40',
].join(' ');

const VARIANTS: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-cream border-transparent hover:bg-accent-hover',
    secondary: 'bg-transparent text-ink/80 border-hairline-strong hover:border-ink/30 hover:text-ink',
    ghost: 'bg-transparent text-ink-muted border-transparent hover:text-ink',
    danger: 'bg-accent-soft text-accent border-accent-edge hover:bg-accent-soft/70',
    positive: 'bg-positive text-cream border-transparent hover:bg-positive-light',
};

const SIZES: Record<ButtonSize, string> = {
    sm: 'px-2.75 py-1.75 text-note',
    md: 'px-4 py-3 text-panel',
};

export const buttonClass = (
    variant: ButtonVariant = 'primary',
    size: ButtonSize = 'md',
    extra = '',
): string => [BASE, VARIANTS[variant], SIZES[size], extra].join(' ');
