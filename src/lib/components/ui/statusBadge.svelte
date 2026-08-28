<script lang="ts">
    import type { Tone } from '$lib/types/league';

    interface Props {
        label: string
        tone?: Tone
        class?: string
    }

    let { label, tone = 'neutral', class: klass = '' }: Props = $props();

    const TONES: Record<Tone, string> = {
        neutral: 'bg-white/6 text-ink-muted',
        positive: 'bg-positive/20 text-positive-light',
        warn: 'bg-warn/18 text-warn',
        danger: 'bg-accent-soft text-accent',
    };
</script>

<span class="kicker inline-flex items-center rounded-chip px-1.75 py-1 {TONES[tone]} {klass}">
    {label}
</span>
