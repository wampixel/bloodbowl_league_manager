<script lang="ts">
    import { buttonClass, type ButtonSize, type ButtonVariant } from './buttonStyles';

    import type { Snippet } from 'svelte';
    import type { HTMLButtonAttributes } from 'svelte/elements';

    interface Props extends Omit<HTMLButtonAttributes, 'class'> {
        variant?: ButtonVariant
        size?: ButtonSize
        class?: string
        children: Snippet
    }

    let {
        variant = 'primary',
        size = 'md',
        class: klass = '',
        children,
        ...rest
    }: Props = $props();

    let classes = $derived(buttonClass(variant, size, klass));
</script>

<button class={classes} {...rest}>{@render children()}</button>
