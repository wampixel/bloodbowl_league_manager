<script lang="ts">
    import { enhance } from '$app/forms';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';

    import type { Snippet } from 'svelte';

    interface Props {
        title: string
        subtitle: string
        message?: string
        alt: Snippet
        children: Snippet
    }

    let { title, subtitle, message, alt, children }: Props = $props();

    const i18n = useI18n();
</script>

<section class="flex justify-center pt-2 pb-10">
    <div class="flex w-full max-w-105 flex-col gap-4.5">
        <div class="text-center">
            <PageTitle {title} {subtitle} class="justify-center" />
        </div>

        <form
            method="POST"
            use:enhance
            class="flex flex-col gap-3.5 rounded-panel border border-hairline bg-card p-5"
        >
            <FormMessage {message} tone="danger" />
            {@render children()}
        </form>

        <div class="flex flex-wrap justify-between gap-2.5">
            {@render alt()}
            <a
                href={resolve('/')}
                class="text-body font-semibold text-ink-muted hover:text-ink"
            >{i18n.t('tContinueVisitor')}</a>
        </div>
    </div>
</section>
