import { fail } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import { listTeamsForUser, removeTeam } from '$lib/server/db/query/team';
import { requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
    const user = requireUser(locals);

    return {
        coachName: user.username,
        teams: await listTeamsForUser(user.uid, locals.locale),
    };
};

export const actions: Actions = {
    delete: async ({ request, locals }) => {
        const user = requireUser(locals);

        const form = await request.formData();
        const team = String(form.get('team') ?? '');

        const result = await removeTeam(team, user.uid);

        if (result.outcome === 'missing')
            return fail(404, { message: translate(locals.locale, 'tTeamGone') });

        return {
            message: translate(
                locals.locale,
                result.outcome === 'archived' ? 'tTeamArchived' : 'tTeamDeleted',
                { name: result.name },
            ),
        };
    },
};
