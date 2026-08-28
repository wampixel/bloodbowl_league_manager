<script lang="ts">
    import type { MatchOutcome } from '$lib/types/league';

    interface Props {
        form: MatchOutcome[]
        label?: string
        class?: string
    }

    let { form, label, class: klass = '' }: Props = $props();

    const TONES: Record<MatchOutcome, string> = {
        W: 'bg-positive text-cream',
        D: 'bg-ink/35 text-app',
        L: 'bg-warn/75 text-ink',
    };
</script>

<div class="flex items-center gap-1 {klass}" aria-label={label}>
    {#each form as outcome, index (index)}
        <span
            class="stat-figure flex size-3.75 items-center justify-center
                rounded-pip text-pip font-semibold {TONES[outcome]}"
        >{outcome}</span>
    {:else}
        <span class="text-note text-ink-faint">—</span>
    {/each}
</div>
