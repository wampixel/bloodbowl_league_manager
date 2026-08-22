<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        title?: string
        kicker?: string
        banner?: boolean
        padded?: boolean
        class?: string
        actions?: Snippet
        footer?: Snippet
        children: Snippet
    }

    let {
        title,
        kicker,
        banner = false,
        padded = true,
        class: klass = '',
        actions,
        footer,
        children,
    }: Props = $props();

    let hasHeader = $derived(Boolean(title || kicker || actions));
</script>

<section
    class="overflow-hidden rounded-card border border-hairline bg-card transition-colors {klass}"
>
    {#if banner}
        <div class="card-banner h-0.75"></div>
    {/if}

    {#if hasHeader}
        <header
            class="flex flex-wrap items-center gap-3 border-b border-rule px-4 py-3.5 sm:px-5"
        >
            <div class="min-w-0 flex-1">
                {#if kicker}
                    <p class="kicker mb-1.5">{kicker}</p>
                {/if}
                {#if title}
                    <h2 class="truncate text-panel font-semibold text-ink">{title}</h2>
                {/if}
            </div>
            {#if actions}
                <div class="flex flex-none items-center gap-2">{@render actions()}</div>
            {/if}
        </header>
    {/if}

    <div class={padded ? 'px-4 py-4 sm:px-5' : ''}>
        {@render children()}
    </div>

    {#if footer}
        <footer class="border-t border-rule px-4 py-3 text-note text-ink-muted sm:px-5">
            {@render footer()}
        </footer>
    {/if}
</section>
