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

    let title = $derived(i18n.t('tCreateAccount').replace(' →', ''));
</script>

<AuthPanel
    {title}
    subtitle={i18n.t('tSignInSub')}
    message={form?.message}
>
    {#snippet alt()}
        <a href={resolve('/login')} class="text-body font-semibold text-accent">
            {i18n.t('signIn')}
        </a>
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
        label={i18n.t('tCoachName')}
        name="username"
        autocomplete="nickname"
        required
        value={form?.username ?? ''}
        placeholder="Kessa Vorn"
    />

    <Field
        label={i18n.t('tPassword')}
        name="password"
        type="password"
        autocomplete="new-password"
        required
        minlength={8}
        hint={i18n.t('tPasswordHint')}
        placeholder="••••••••"
    />

    <Button type="submit">{title}</Button>
</AuthPanel>
