<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        open: boolean
        onToggle: () => void
        class?: string
        py?: string
        meta?: Snippet
        children: Snippet
        panel?: Snippet
    }

    let {
        open,
        onToggle,
        class: klass = 'border-b border-rule',
        py = 'py-3',
        meta,
        children,
        panel,
    }: Props = $props();
</script>

<button
    type="button"
    aria-expanded={open}
    onclick={onToggle}
    class="flex w-full flex-wrap items-center gap-2.5 px-4 text-left transition-colors
        hover:bg-white/3 sm:px-5 {py} {klass}"
>
    {@render children()}

    <span class="ml-auto flex items-center gap-2.5">
        {#if meta}{@render meta()}{/if}
        <span class="stat-figure text-kicker text-ink-faint">{open ? '▴' : '▾'}</span>
    </span>
</button>

{#if open && panel}
    {@render panel()}
{/if}
