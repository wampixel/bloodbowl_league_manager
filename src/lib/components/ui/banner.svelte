<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { Tone } from '$lib/types/league';

    interface Props {
        tag?: string
        tone?: Tone
        class?: string
        children: Snippet
    }

    let { tag, tone = 'positive', class: klass = '', children }: Props = $props();

    const SURFACES: Record<Tone, string> = {
        neutral: 'bg-white/4 border-hairline',
        positive: 'bg-link/10 border-link/25',
        warn: 'bg-warn/10 border-warn/25',
        danger: 'bg-accent-soft border-accent-edge',
    };

    const TAGS: Record<Tone, string> = {
        neutral: 'bg-white/8 text-ink-muted',
        positive: 'bg-link/20 text-positive-light',
        warn: 'bg-warn/20 text-warn',
        danger: 'bg-accent/20 text-accent',
    };
</script>

<div class="flex flex-wrap items-center gap-3.5 border-b px-5 py-3 {SURFACES[tone]} {klass}">
    {#if tag}
        <span class="kicker rounded-chip px-1.75 py-1 {TAGS[tone]}">{tag}</span>
    {/if}
    <span class="text-body text-ink/70">{@render children()}</span>
</div>
