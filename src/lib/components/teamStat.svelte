<script lang="ts">
    interface Props {
        value: string
        label: string
        tone?: 'neutral' | 'warn'
        class?: string
    }

    let { value, label, tone = 'neutral', class: klass = '' }: Props = $props();
</script>

<div class={klass}>
    <p
        class="stat-figure text-stat font-semibold {tone === 'warn' ? 'text-warn' : 'text-ink'}"
    >{value}</p>
    <p class="kicker mt-1.25 text-pip">{label}</p>
</div>
