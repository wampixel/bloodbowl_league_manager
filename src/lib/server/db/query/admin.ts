import { and, desc, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    approvalTable,
    auditEntryTable,
    rosterTable,
    teamPlayerTable,
    teamTable,
    userTable,
} from '../schema';
import { teamValues } from './team';
import { rosterLabel } from '$lib/server/rules/labels';

import type { Approval } from '../schema';
import type { Locale } from '$lib/i18n';

export interface ApprovalDetail {
    key: string
    value: string
}

export interface ApprovalItem {
    uid: string
    type: Approval['type']
    title: string
    summary: string | null
    submittedBy: string
    createdAt: string
    details: ApprovalDetail[]
}

export interface AdminStats {
    activeTeams: number
    pending: number
    disputed: number
    draftTeams: number
}

export interface AuditItem {
    uid: string
    message: string
    actor: string | null
    createdAt: string
}

export const TEAM_APPROVAL_PREFIX = 'team:';

const teamOf = (approval: { payload: Record<string, string> | null }): string | null =>
    approval.payload?.team ?? null;

interface LeagueTeamRow {
    uid: string
    name: string
    status: string
    owner: string
    coachName: string
    treasury: number
    rerolls: number
    rosterCode: string
    players: number
    ownerName: string
}

const leagueTeams = (leagueUid: string) => db
    .select({
        uid: teamTable.uid,
        name: teamTable.name,
        status: teamTable.status,
        owner: teamTable.owner,
        coachName: teamTable.coach_name,
        treasury: teamTable.treasury,
        rerolls: teamTable.rerolls,
        rosterCode: rosterTable.code,
        ownerName: userTable.username,
        players: sql<number>`(
            SELECT COUNT(*) FROM ${teamPlayerTable}
            WHERE ${teamPlayerTable.team} = ${teamTable.uid}
        )`.mapWith(Number),
    })
    .from(teamTable)
    .innerJoin(rosterTable, eq(teamTable.roster, rosterTable.uid))
    .innerJoin(userTable, eq(teamTable.owner, userTable.uid))
    .where(eq(teamTable.league, leagueUid));

export const pendingTeamsWithoutApproval = async (leagueUid: string): Promise<string[]> => {
    const [teams, approvals] = await Promise.all([
        db
            .select({ uid: teamTable.uid })
            .from(teamTable)
            .where(and(eq(teamTable.league, leagueUid), eq(teamTable.status, 'pending'))),
        db
            .select({ payload: approvalTable.payload })
            .from(approvalTable)
            .where(and(
                eq(approvalTable.league, leagueUid),
                eq(approvalTable.type, 'roster'),
                eq(approvalTable.status, 'pending'),
            )),
    ]);

    const covered = new Set(approvals.map(teamOf).filter(Boolean));
    return teams.map(team => team.uid).filter(uid => !covered.has(uid));
};

export const listPendingApprovals = async (
    leagueUid: string,
    locale: Locale,
): Promise<ApprovalItem[]> => {
    const rows = await db
        .select({
            uid: approvalTable.uid,
            type: approvalTable.type,
            title: approvalTable.title,
            summary: approvalTable.summary,
            payload: approvalTable.payload,
            createdAt: approvalTable.created_at,
            submittedBy: userTable.username,
        })
        .from(approvalTable)
        .innerJoin(userTable, eq(approvalTable.submitted_by, userTable.uid))
        .where(and(
            eq(approvalTable.league, leagueUid),
            eq(approvalTable.status, 'pending'),
        ))
        .orderBy(desc(approvalTable.created_at));

    const orphans = await pendingTeamsWithoutApproval(leagueUid);
    const teams = await leagueTeams(leagueUid);
    const byTeam = new Map<string, LeagueTeamRow>(teams.map(team => [team.uid, team]));

    const teamUids = [
        ...rows.map(teamOf).filter((uid): uid is string => Boolean(uid)),
        ...orphans,
    ];
    const values = await teamValues(teamUids);

    const gold = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB');
    const k = (amount: number) => `${gold.format(amount / 1000)}k`;

    const detailsFor = (team: LeagueTeamRow | undefined, submittedBy: string) => {
        const details: ApprovalDetail[] = [{ key: 'submittedBy', value: submittedBy }];
        if (!team) return details;

        details.push(
            { key: 'roster', value: rosterLabel(locale, team.rosterCode) },
            { key: 'coach', value: team.coachName },
            { key: 'players', value: String(team.players) },
            { key: 'rerolls', value: String(team.rerolls) },
            { key: 'teamValue', value: k(values.get(team.uid) ?? 0) },
            { key: 'treasury', value: k(team.treasury) },
        );
        return details;
    };

    const fromApprovals: ApprovalItem[] = rows.map(row => ({
        uid: row.uid,
        type: row.type,
        title: row.title,
        summary: row.summary,
        submittedBy: row.submittedBy,
        createdAt: row.createdAt.toISOString(),
        details: detailsFor(byTeam.get(teamOf(row) ?? ''), row.submittedBy),
    }));

    const fromTeams: ApprovalItem[] = orphans
        .map(uid => byTeam.get(uid))
        .filter((team): team is LeagueTeamRow => Boolean(team))
        .map(team => ({
            uid: `${TEAM_APPROVAL_PREFIX}${team.uid}`,
            type: 'roster' as const,
            title: team.name,
            summary: `${rosterLabel(locale, team.rosterCode)} · ${team.players} · ${k(team.treasury)}`,
            submittedBy: team.ownerName,
            createdAt: new Date().toISOString(),
            details: detailsFor(team, team.ownerName),
        }));

    return [...fromApprovals, ...fromTeams];
};

export const adminStats = async (leagueUid: string): Promise<AdminStats> => {
    const countTeams = async (status: 'active' | 'draft') => {
        const [row] = await db
            .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
            .from(teamTable)
            .where(and(eq(teamTable.league, leagueUid), eq(teamTable.status, status)));
        return row?.total ?? 0;
    };

    const countApprovals = async (type?: Approval['type']) => {
        const [row] = await db
            .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
            .from(approvalTable)
            .where(and(
                eq(approvalTable.league, leagueUid),
                eq(approvalTable.status, 'pending'),
                ...(type ? [eq(approvalTable.type, type)] : []),
            ));
        return row?.total ?? 0;
    };

    const [activeTeams, draftTeams, pending, disputed, orphans] = await Promise.all([
        countTeams('active'),
        countTeams('draft'),
        countApprovals(),
        countApprovals('result'),
        pendingTeamsWithoutApproval(leagueUid),
    ]);

    return { activeTeams, draftTeams, pending: pending + orphans.length, disputed };
};

export const listAuditEntries = async (
    leagueUid: string,
    limit = 12,
): Promise<AuditItem[]> => {
    const rows = await db
        .select({
            uid: auditEntryTable.uid,
            message: auditEntryTable.message,
            createdAt: auditEntryTable.created_at,
            actor: userTable.username,
        })
        .from(auditEntryTable)
        .leftJoin(userTable, eq(auditEntryTable.actor, userTable.uid))
        .where(eq(auditEntryTable.league, leagueUid))
        .orderBy(desc(auditEntryTable.created_at))
        .limit(limit);

    return rows.map(row => ({
        uid: row.uid,
        message: row.message,
        actor: row.actor,
        createdAt: row.createdAt.toISOString(),
    }));
};

export interface ResolveResult {
    resolved: boolean
    title: string
}

const resolveApproval = async (
    leagueUid: string,
    approvalUid: string,
    commissioner: string,
    approved: boolean,
    message: (title: string) => string,
): Promise<ResolveResult> =>
    db.transaction(async (tx) => {
        if (approvalUid.startsWith(TEAM_APPROVAL_PREFIX)) {
            const teamUid = approvalUid.slice(TEAM_APPROVAL_PREFIX.length);

            const [team] = await tx
                .update(teamTable)
                .set({ status: approved ? 'active' : 'draft' })
                .where(and(
                    eq(teamTable.uid, teamUid),
                    eq(teamTable.league, leagueUid),
                    eq(teamTable.status, 'pending'),
                ))
                .returning({ name: teamTable.name });

            if (!team) return { resolved: false, title: '' };

            await tx.insert(auditEntryTable).values({
                league: leagueUid,
                actor: commissioner,
                message: message(team.name).slice(0, 256),
            });

            return { resolved: true, title: team.name };
        }

        const approval = await tx.query.approvalTable.findFirst({
            where: and(
                eq(approvalTable.uid, approvalUid),
                eq(approvalTable.league, leagueUid),
                eq(approvalTable.status, 'pending'),
            ),
        });

        if (!approval) return { resolved: false, title: '' };

        await tx
            .update(approvalTable)
            .set({
                status: approved ? 'approved' : 'rejected',
                resolved_by: commissioner,
                resolved_at: new Date(),
            })
            .where(eq(approvalTable.uid, approvalUid));

        const team = teamOf(approval);
        if (approval.type === 'roster' && team)
            await tx
                .update(teamTable)
                .set({ status: approved ? 'active' : 'draft' })
                .where(and(eq(teamTable.uid, team), eq(teamTable.league, leagueUid)));

        await tx.insert(auditEntryTable).values({
            league: leagueUid,
            actor: commissioner,
            message: message(approval.title).slice(0, 256),
        });

        return { resolved: true, title: approval.title };
    });

export const approveApproval = (
    leagueUid: string,
    approvalUid: string,
    commissioner: string,
    message: (title: string) => string,
): Promise<ResolveResult> =>
    resolveApproval(leagueUid, approvalUid, commissioner, true, message);

export const rejectApproval = (
    leagueUid: string,
    approvalUid: string,
    commissioner: string,
    message: (title: string) => string,
): Promise<ResolveResult> =>
    resolveApproval(leagueUid, approvalUid, commissioner, false, message);
