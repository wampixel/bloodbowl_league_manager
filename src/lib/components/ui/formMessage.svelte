<script lang="ts">
    import type { Tone } from '$lib/types/league';

    interface Props {
        message?: string
        tone?: Tone
    }

    let { message, tone = 'neutral' }: Props = $props();

    const TONES: Record<Tone, string> = {
        neutral: 'border-hairline-strong bg-white/4 text-ink/80',
        positive: 'border-positive/40 bg-positive/12 text-positive-light',
        warn: 'border-warn/40 bg-warn/12 text-warn',
        danger: 'border-accent-edge bg-accent-soft text-accent',
    };
</script>

{#if message}
    <p
        class="rounded-control border px-3 py-2 text-body {TONES[tone]}"
        role={tone === 'danger' ? 'alert' : 'status'}
    >{message}</p>
{/if}
