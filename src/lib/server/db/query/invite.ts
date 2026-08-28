import { randomUUID } from 'node:crypto';
import { and, desc, eq, gt } from 'drizzle-orm';

import { db } from '../index';
import { leagueInviteTable, leagueMemberTable } from '../schema';
import { writeAudit } from './audit';
import { inviteExpiry } from '$lib/server/rules/invite';

export interface InviteLink {
    token: string
    expiresAt: Date
}

export const activeInvite = async (
    leagueUid: string,
    now: Date,
): Promise<InviteLink | null> => {
    const [invite] = await db
        .select({ token: leagueInviteTable.token, expiresAt: leagueInviteTable.expires_at })
        .from(leagueInviteTable)
        .where(and(
            eq(leagueInviteTable.league, leagueUid),
            gt(leagueInviteTable.expires_at, now),
        ))
        .orderBy(desc(leagueInviteTable.created_at))
        .limit(1);

    return invite ?? null;
};

export const issueInvite = async (
    leagueUid: string,
    creator: string,
    now: Date,
): Promise<InviteLink> =>
    db.transaction(async (tx) => {
        await tx.delete(leagueInviteTable).where(eq(leagueInviteTable.league, leagueUid));

        const [invite] = await tx
            .insert(leagueInviteTable)
            .values({
                league: leagueUid,
                token: randomUUID(),
                created_by: creator,
                expires_at: inviteExpiry(now),
            })
            .returning({
                token: leagueInviteTable.token,
                expiresAt: leagueInviteTable.expires_at,
            });

        return invite;
    });

export type JoinError = 'unknown' | 'expired';

export type JoinResult
    = | { joined: true, league: string }
        | { joined: false, reason: JoinError };

export const redeemInvite = async (
    token: string,
    userUid: string,
    now: Date,
    describe: () => string,
): Promise<JoinResult> =>
    db.transaction(async (tx) => {
        const [invite] = await tx
            .select({
                league: leagueInviteTable.league,
                role: leagueInviteTable.role,
                expiresAt: leagueInviteTable.expires_at,
            })
            .from(leagueInviteTable)
            .where(eq(leagueInviteTable.token, token))
            .limit(1);

        if (!invite) return { joined: false, reason: 'unknown' };
        if (invite.expiresAt.getTime() <= now.getTime())
            return { joined: false, reason: 'expired' };

        const [member] = await tx
            .insert(leagueMemberTable)
            .values({ league: invite.league, user: userUid, role: invite.role })
            .onConflictDoNothing()
            .returning({ uid: leagueMemberTable.uid });

        if (member) await writeAudit(tx, invite.league, userUid, describe());

        return { joined: true, league: invite.league };
    });
