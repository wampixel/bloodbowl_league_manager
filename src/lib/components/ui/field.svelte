<script lang="ts">
    import type { HTMLInputAttributes } from 'svelte/elements';

    interface Props extends Omit<HTMLInputAttributes, 'class' | 'value'> {
        label: string
        value?: string | number
        error?: string
        hint?: string
        class?: string
    }

    let {
        label,
        value = $bindable(''),
        error,
        hint,
        class: klass = '',
        ...rest
    }: Props = $props();
</script>

<label class="flex flex-col gap-1.75 {klass}">
    <span class="kicker text-ink-muted">{label}</span>
    <input
        bind:value
        aria-invalid={error ? 'true' : undefined}
        class="rounded-field border bg-white/3 px-3 py-2.75 text-panel text-ink
            outline-none transition-colors placeholder:text-ink-faint focus:border-accent
            {error ? 'border-accent' : 'border-hairline-strong'}"
        {...rest}
    />
    {#if error}
        <span class="text-note text-accent">{error}</span>
    {:else if hint}
        <span class="text-note text-ink-faint">{hint}</span>
    {/if}
</label>
