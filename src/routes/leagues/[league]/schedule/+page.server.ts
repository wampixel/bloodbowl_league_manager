import { leagueAccess } from '$lib/server/guards';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await leagueAccess(params.league, locals);
    return { role: access.role };
};
