import { redirect } from '@sveltejs/kit';

import { translator } from '$lib/i18n';
import { redeemInvite } from '$lib/server/db/query/invite';

import type { PageServerLoad } from './$types';
import type { JoinError } from '$lib/server/db/query/invite';
import type { TranslationKey } from '$lib/i18n';

const JOIN_ERRORS: Record<JoinError, TranslationKey> = {
    unknown: 'tInviteUnknown',
    expired: 'tInviteExpired',
};

export const load: PageServerLoad = async ({ params, locals, url }) => {
    const user = locals.user;

    if (!user) redirect(303, `/login?next=${encodeURIComponent(url.pathname)}`);

    const t = translator(locals);

    const result = await redeemInvite(
        params.token,
        user.uid,
        new Date(),
        () => t('tAuditJoin', { actor: user.username }),
    );

    if (result.joined) redirect(303, `/leagues/${result.league}/standings`);

    return { message: JOIN_ERRORS[result.reason] };
};
