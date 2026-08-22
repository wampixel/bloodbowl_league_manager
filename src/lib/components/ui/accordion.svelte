<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        title: string
        meta?: string
        open?: boolean
        onToggle?: () => void
        summary?: Snippet
        children: Snippet
    }

    let {
        title,
        meta,
        open = $bindable(false),
        onToggle,
        summary,
        children,
    }: Props = $props();

    const toggle = () => {
        if (onToggle) onToggle();
        else open = !open;
    };
</script>

<div class="border-b border-rule last:border-b-0">
    <button
        type="button"
        aria-expanded={open}
        onclick={toggle}
        class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors
            hover:bg-white/3 sm:px-5"
    >
        <span class="min-w-0 flex-1">
            <span class="block truncate text-panel font-semibold text-ink">{title}</span>
            {#if summary}
                <span class="mt-1 block">{@render summary()}</span>
            {/if}
        </span>
        {#if meta}
            <span class="stat-figure flex-none text-note text-ink-muted">{meta}</span>
        {/if}
        <span class="stat-figure flex-none text-kicker text-ink-faint">{open ? '▴' : '▾'}</span>
    </button>

    {#if open}
        <div class="px-4 pb-4 sm:px-5">{@render children()}</div>
    {/if}
</div>
