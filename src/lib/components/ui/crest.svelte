<script lang="ts">
    import { initials } from '$lib/utils/format';

    type Size = 'sm' | 'md' | 'lg';

    interface Props {
        name: string
        size?: Size
        class?: string
    }

    let { name, size = 'md', class: klass = '' }: Props = $props();

    const SIZES: Record<Size, string> = {
        sm: 'size-6 rounded-chip text-note',
        md: 'size-8 rounded-badge text-panel',
        lg: 'size-14 rounded-tile text-figure',
    };
</script>

<span
    aria-hidden="true"
    class="inline-flex flex-none items-center justify-center border border-hairline bg-raised
        font-extrabold text-ink/70 {SIZES[size]} {klass}"
>{initials(name)}</span>
