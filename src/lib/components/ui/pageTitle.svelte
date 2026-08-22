<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        title: string
        kicker?: string
        kickerTone?: 'muted' | 'accent'
        subtitle?: string
        variant?: 'page' | 'banner'
        class?: string
        actions?: Snippet
    }

    let {
        title,
        kicker,
        kickerTone = 'muted',
        subtitle,
        variant = 'page',
        class: klass = '',
        actions,
    }: Props = $props();
</script>

<div class="flex flex-wrap items-end justify-between gap-5 {klass}">
    <div class="min-w-0">
        {#if kicker}
            <p
                class="kicker {kickerTone === 'accent'
                    ? 'mb-3.5 text-micro text-accent'
                    : 'mb-2.5'}"
            >{kicker}</p>
        {/if}
        <h1 class="varsity {variant === 'banner' ? 'varsity-banner' : 'varsity-page'} m-0">
            {title}
        </h1>
        {#if subtitle}
            <p class="mt-2.5 max-w-[52ch] text-panel leading-normal text-ink-muted">{subtitle}</p>
        {/if}
    </div>
    {#if actions}
        <div class="flex flex-none flex-wrap items-center gap-2.5">{@render actions()}</div>
    {/if}
</div>
