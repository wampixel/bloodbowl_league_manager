<script lang="ts">
    import { chipClass, type ChipVariant } from './chipStyles';

    import type { Snippet } from 'svelte';
    import type { HTMLButtonAttributes } from 'svelte/elements';

    interface Props extends Omit<HTMLButtonAttributes, 'class'> {
        variant?: ChipVariant
        class?: string
        children: Snippet
    }

    let { variant = 'outline', class: klass = '', children, ...rest }: Props = $props();

    let classes = $derived(chipClass(variant, klass));
</script>

<button type="button" class={classes} {...rest}>{@render children()}</button>
