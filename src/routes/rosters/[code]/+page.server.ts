import { error } from '@sveltejs/kit';

import { rosterReference } from '$lib/server/db/query/rosterReference';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const roster = await rosterReference(params.code, locals.locale);
    if (!roster) error(404, 'Roster not found');

    return { roster };
};
