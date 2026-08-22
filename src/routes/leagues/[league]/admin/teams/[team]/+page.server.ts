import { error } from '@sveltejs/kit';

import { teamReview } from '$lib/server/db/query/admin';
import { resolveApprovalForm } from '$lib/server/approvals';
import { requireCommissioner } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await requireCommissioner(params.league, locals);
    const review = await teamReview(params.league, params.team, locals.locale);

    if (!review) error(404, 'Team not found');

    return {
        leagueName: access.league.name,
        review,
    };
};

export const actions: Actions = {
    approve: ({ params, request, locals }) =>
        resolveApprovalForm('approve', params.league, request, locals),
    reject: ({ params, request, locals }) =>
        resolveApprovalForm('reject', params.league, request, locals),
};
