<script lang="ts">
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import AuthPanel from '$lib/components/authPanel.svelte';
    import Button from '$lib/components/ui/button.svelte';
    import Field from '$lib/components/ui/field.svelte';

    import type { ActionData } from './$types';

    interface Props {
        form: ActionData
    }

    let { form }: Props = $props();

    const i18n = useI18n();
</script>

<AuthPanel
    title={i18n.t('signIn')}
    subtitle={i18n.t('tSignInSub')}
    message={form?.message}
>
    {#snippet alt()}
        <a
            href={resolve('/register')}
            class="text-body font-semibold text-accent"
        >{i18n.t('tCreateAccount')}</a>
    {/snippet}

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
</AuthPanel>
