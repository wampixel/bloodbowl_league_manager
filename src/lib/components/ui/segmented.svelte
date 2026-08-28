<script lang="ts" generics="T extends string">
    interface Props {
        options: { value: T, label: string }[]
        value: T
        label?: string
        name?: string
        onchange?: (next: T) => void
        class?: string
    }

    let {
        options,
        value = $bindable(),
        label,
        name,
        onchange,
        class: klass = '',
    }: Props = $props();

    const select = (next: T) => {
        value = next;
        onchange?.(next);
    };
</script>

<div
    role="radiogroup"
    aria-label={label}
    class="inline-flex rounded-field border border-hairline-strong bg-white/3 p-0.75 {klass}"
>
    {#each options as option (option.value)}
        <button
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onclick={() => select(option.value)}
            class="rounded-chip px-3 py-1.5 text-note font-semibold transition-colors
                {value === option.value
                    ? 'bg-accent-soft text-accent'
                    : 'text-ink-muted hover:text-ink'}"
        >{option.label}</button>
    {/each}
</div>

{#if name}
    <input type="hidden" {name} {value} />
{/if}
