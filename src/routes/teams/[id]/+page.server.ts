import { error, fail } from '@sveltejs/kit';

import { translator } from '$lib/i18n';
import { PLAYER_NAME_MAX, getTeamCard, renameTeamPlayers } from '$lib/server/db/query/team';
import { teamPage } from '$lib/server/db/query/teamPage';
import { leagueAccess, requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

const NAME_FIELD = 'name:';

export const load: PageServerLoad = async ({ params, locals }) => {
    const team = await getTeamCard(params.id, locals.locale);
    if (!team) error(404, 'Team not found');

    const access = await leagueAccess(team.leagueUid, locals);
    const page = await teamPage(team.uid, team.leagueUid, locals.locale);
    const isOwner = team.owner === locals.user?.uid;

    const rosterVisible = access.role === 'commissioner'
        || access.league.opponent_rosters_visible
        || isOwner;

    return {
        team,
        page: {
            ...page,
            roster: rosterVisible ? page.roster : [],
        },
        rosterVisible,
        isOwner,
        canRecordFriendly: access.isMember,
        leagueName: access.league.name,
    };
};

export const actions: Actions = {
    rename: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        const t = translator(locals);

        const form = await request.formData();
        const names = new Map<string, string>();

        for (const [field, value] of form.entries()) {
            if (!field.startsWith(NAME_FIELD)) continue;

            const name = String(value).trim();
            if (name.length > PLAYER_NAME_MAX)
                return fail(400, { message: t('tPlayerNameTooLong', { max: PLAYER_NAME_MAX }) });

            names.set(field.slice(NAME_FIELD.length), name);
        }

        const result = await renameTeamPlayers(params.id, user.uid, names);

        if (!result.renamed)
            return fail(403, { message: t('tNotYourTeam') });

        if (result.changed === 0)
            return fail(400, { message: t('tNamesUnchanged') });

        return { message: t('tNamesSaved', { count: result.changed }) };
    },
};
