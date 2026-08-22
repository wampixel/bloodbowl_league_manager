import { redirect } from '@sveltejs/kit';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
    const { user, currentLeague } = await parent();

    if (currentLeague) redirect(303, `/leagues/${currentLeague.uid}/standings`);
    if (user) redirect(303, '/leagues/new');

    return {};
};
