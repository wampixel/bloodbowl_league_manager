import { listTeamsByLeague } from '$lib/server/db/query/team';
import { leagueAccess } from '$lib/server/guards';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await leagueAccess(params.league, locals);

    return {
        role: access.role,
        canCreateTeam: Boolean(locals.user)
          && (access.isMember || access.league.join_mode === 'open'),
        teams: await listTeamsByLeague(params.league, locals.locale),
    };
};
