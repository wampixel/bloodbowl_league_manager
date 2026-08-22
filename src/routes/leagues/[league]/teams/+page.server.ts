import { listTeamsByLeague, ownedTeamInLeague } from '$lib/server/db/query/team';
import { pendingTeamCards } from '$lib/server/db/query/admin';
import { resolveApprovalForm } from '$lib/server/approvals';
import { leagueAccess } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await leagueAccess(params.league, locals);
    const commissioner = access.role === 'commissioner';

    const [teams, pending, owned] = await Promise.all([
        listTeamsByLeague(params.league, locals.locale),
        commissioner ? pendingTeamCards(params.league, locals.locale) : [],
        locals.user ? ownedTeamInLeague(params.league, locals.user.uid) : null,
    ]);

    return {
        role: access.role,
        canCreateTeam: Boolean(locals.user)
          && !owned
          && (access.isMember || access.league.join_mode === 'open'),
        teams,
        pending,
    };
};

export const actions: Actions = {
    approve: ({ params, request, locals }) =>
        resolveApprovalForm('approve', params.league, request, locals),
    reject: ({ params, request, locals }) =>
        resolveApprovalForm('reject', params.league, request, locals),
};
