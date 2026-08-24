import { fail } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import { approveApproval, rejectApproval } from '$lib/server/db/query/admin';
import { requireCommissioner, requireUser } from '$lib/server/guards';

import type { ActionFailure } from '@sveltejs/kit';

export type Decision = 'approve' | 'reject';

const DECISIONS = {
    approve: {
        decide: approveApproval,
        audit: 'tAuditApproved',
        done: 'tTeamApproved',
    },
    reject: {
        decide: rejectApproval,
        audit: 'tAuditRejected',
        done: 'tTeamRejected',
    },
} as const;

export interface ApprovalMessage {
    message: string
}

export const resolveApprovalForm = async (
    decision: Decision,
    leagueUid: string,
    request: Request,
    locals: App.Locals,
): Promise<ApprovalMessage | ActionFailure<ApprovalMessage>> => {
    const user = requireUser(locals);
    await requireCommissioner(leagueUid, locals);

    const { decide, audit, done } = DECISIONS[decision];

    const form = await request.formData();
    const approval = String(form.get('approval') ?? '');

    const outcome = await decide(
        leagueUid,
        approval,
        user.uid,
        title => translate(locals.locale, audit, { actor: user.username, title }),
    );

    if (!outcome.resolved)
        return fail(404, { message: translate(locals.locale, 'tApprovalGone') });

    return { message: translate(locals.locale, done, { title: outcome.title }) };
};

interface ApprovalEvent {
    params: { league: string }
    request: Request
    locals: App.Locals
}

export const approvalActions = {
    approve: ({ params, request, locals }: ApprovalEvent) =>
        resolveApprovalForm('approve', params.league, request, locals),
    reject: ({ params, request, locals }: ApprovalEvent) =>
        resolveApprovalForm('reject', params.league, request, locals),
};
