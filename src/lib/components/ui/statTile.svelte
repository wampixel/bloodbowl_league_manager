<script lang="ts">
    interface Props {
        label: string
        value: string | number
        average?: string
        rank?: number
        class?: string
    }

    let { label, value, average, rank, class: klass = '' }: Props = $props();

    let highlighted = $derived(rank !== undefined && rank <= 3);
</script>

<div class="rounded-tile border border-hairline bg-card px-4 py-3 {klass}">
    <div class="flex items-start justify-between gap-2">
        <span class="stat-figure text-figure/none font-semibold">{value}</span>
        {#if rank !== undefined}
            <span
                class="kicker rounded-chip px-1.5 py-1
                    {highlighted ? 'bg-accent-soft text-accent' : 'bg-white/6 text-ink-faint'}"
            >#{rank}</span>
        {/if}
    </div>
    <div class="kicker mt-1.75">{label}</div>
    {#if average}
        <div class="stat-figure mt-1 text-note text-ink-faint">{average}</div>
    {/if}
</div>
