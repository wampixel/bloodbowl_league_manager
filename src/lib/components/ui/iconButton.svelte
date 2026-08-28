<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { HTMLButtonAttributes } from 'svelte/elements';

    type Size = 'sm' | 'md';
    type Hover = 'accent' | 'ink';

    interface Props extends Omit<HTMLButtonAttributes, 'class'> {
        size?: Size
        hover?: Hover
        class?: string
        children: Snippet
    }

    let {
        size = 'sm',
        hover = 'accent',
        class: klass = '',
        children,
        ...rest
    }: Props = $props();

    const SIZES: Record<Size, string> = {
        sm: 'size-5.5 rounded-chip text-note',
        md: 'size-6.5 rounded-badge text-body',
    };

    const HOVERS: Record<Hover, string> = {
        accent: 'hover:border-accent-edge hover:text-accent',
        ink: 'hover:border-accent-edge hover:text-ink',
    };
</script>

<button
    type="button"
    class="stat-figure flex flex-none items-center justify-center border border-hairline-strong
        text-ink-muted transition-colors disabled:opacity-30
        disabled:hover:border-hairline-strong {SIZES[size]} {HOVERS[hover]} {klass}"
    {...rest}
>{@render children()}</button>
