export type ChipVariant = 'outline' | 'accent';

const BASE = 'flex-none rounded-badge border px-2.5 py-1.5 text-micro font-semibold '
    + 'whitespace-nowrap transition-colors';

const VARIANTS: Record<ChipVariant, string> = {
    outline: 'border-hairline-strong text-ink-muted hover:border-accent-edge hover:text-accent',
    accent: 'border-accent-edge bg-accent-soft text-accent-hover hover:bg-accent-soft/70',
};

export const chipClass = (variant: ChipVariant = 'outline', extra = ''): string =>
    [BASE, VARIANTS[variant], extra].join(' ');
