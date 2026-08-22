<script lang="ts">
    import { enhance } from '$app/forms';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Field from '$lib/components/ui/field.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';

    import type { ActionData } from './$types';

    interface Props {
        form: ActionData
    }

    let { form }: Props = $props();

    const i18n = useI18n();
</script>

<section class="flex justify-center pt-2 pb-10">
    <div class="flex w-full max-w-105 flex-col gap-4.5">
        <div class="text-center">
            <PageTitle title={i18n.t('signIn')} subtitle={i18n.t('tSignInSub')} class="justify-center" />
        </div>

        <form
            method="POST"
            use:enhance
            class="flex flex-col gap-3.5 rounded-panel border border-hairline bg-card p-5"
        >
            {#if form?.message}
                <p
                    class="rounded-control border border-accent-edge bg-accent-soft px-3 py-2
                        text-body text-accent"
                    role="alert"
                >{form.message}</p>
            {/if}

            <Field
                label={i18n.t('tCoachEmail')}
                name="email"
                type="email"
                autocomplete="email"
                required
                value={form?.email ?? ''}
                placeholder="kessa@ironvale.gg"
            />

            <Field
                label={i18n.t('tPassword')}
                name="password"
                type="password"
                autocomplete="current-password"
                required
                placeholder="••••••••"
            />

            <Button type="submit">{i18n.t('signIn')}</Button>

            <div class="flex items-center gap-2.5">
                <span class="h-px flex-1 bg-white/8"></span>
                <span class="stat-figure text-caret text-ink-faint">OR</span>
                <span class="h-px flex-1 bg-white/8"></span>
            </div>

            <Button
                type="button"
                variant="secondary"
                disabled
                title={i18n.t('tMagicLinkDisabled')}
            >{i18n.t('tMagicLink')}</Button>
        </form>

        <div class="flex flex-wrap justify-between gap-2.5">
            <a href={resolve('/register')} class="text-body font-semibold text-accent">
                {i18n.t('tCreateAccount')}
            </a>
            <a href={resolve('/')} class="text-body font-semibold text-ink-muted hover:text-ink">
                {i18n.t('tContinueVisitor')}
            </a>
        </div>
    </div>
</section>
