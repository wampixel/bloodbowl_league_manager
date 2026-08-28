<script lang="ts">
    interface Option {
        value: string
        label: string
        hint?: string
        tag?: string
    }

    import { useI18n } from '$lib/i18n/context';

    interface Props {
        options: Option[]
        value: string
        label: string
        onchange?: (next: string) => void
        class?: string
    }

    let {
        options,
        value = $bindable(),
        label,
        onchange,
        class: klass = '',
    }: Props = $props();

    const i18n = useI18n();

    let open = $state(false);
    let current = $derived(options.find(option => option.value === value));

    const select = (next: string) => {
        value = next;
        open = false;
        onchange?.(next);
    };
</script>

<div class="relative {klass}">
    <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onclick={() => (open = !open)}
        class="flex items-center gap-2 rounded-control border border-hairline-strong
            bg-white/3 px-3 py-2 text-body font-semibold text-ink transition-colors
            hover:border-accent-edge"
    >
        <span>{current?.label ?? label}</span>
        <span class="stat-figure text-caret text-ink-muted">{open ? '▴' : '▾'}</span>
    </button>

    {#if open}
        <button
            type="button"
            tabindex="-1"
            aria-label={i18n.t('tClose')}
            class="fixed inset-0 z-40 cursor-default"
            onclick={() => (open = false)}
        ></button>
        <div
            role="listbox"
            class="absolute top-[calc(100%+0.5rem)] left-0 z-50 min-w-52 overflow-hidden
                rounded-menu border border-hairline-strong bg-menu shadow-menu"
        >
            {#each options as option (option.value)}
                <button
                    type="button"
                    role="option"
                    aria-selected={value === option.value}
                    onclick={() => select(option.value)}
                    class="flex w-full items-center gap-2.5 border-b border-rule px-3 py-2.5
                        text-left transition-colors last:border-b-0 hover:bg-white/5"
                >
                    <span class="min-w-0 flex-1">
                        <span
                            class="block text-label font-semibold
                                {value === option.value ? 'text-accent' : 'text-ink'}"
                        >{option.label}</span>
                        {#if option.hint}
                            <span class="mt-0.5 block text-micro text-ink-muted">{option.hint}</span>
                        {/if}
                    </span>
                    {#if option.tag}
                        <span class="stat-figure text-kicker text-ink-faint">{option.tag}</span>
                    {/if}
                </button>
            {/each}
        </div>
    {/if}
</div>
