import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';

import { db } from '../index';
import {
    approvalTable,
    auditEntryTable,
    keywordTable,
    playerTable,
    rosterTable,
    skillTable,
    teamPlayerSkillTable,
    teamPlayerTable,
    teamTable,
    userTable,
} from '../schema';
import { listPendingTeamsByLeague, teamValues } from './team';
import { applyMatchResult } from './matchResult';
import { writeAudit } from './audit';
import { positionLabel, rosterLabel, ruleDescription, skillLabel } from '$lib/server/rules/labels';
import {
    APOTHECARY_COST,
    ASSISTANT_COACH_COST,
    CHEERLEADER_COST,
    DEDICATED_FANS_COST,
    DEDICATED_FANS_START,
    STARTING_TREASURY,
} from '$lib/server/rules/bb2025';

import type { Approval } from '../schema';
import type { TeamCard } from './team';
import type { Locale } from '$lib/i18n';
import type { PositionSkill } from '$lib/types/league';

export interface ApprovalDetail {
    key: string
    value: string
}

export interface ApprovalPlayer {
    uid: string
    number: number
    name: string
    position: string
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
    skills: PositionSkill[]
    cost: number
}

export type StaffKey
    = | 'rerolls'
        | 'apothecary'
        | 'cheerleaders'
        | 'assistantCoaches'
        | 'dedicatedFans';

export interface ApprovalStaffLine {
    key: StaffKey
    count: number
    unit: number
    cost: number
}

export interface ApprovalSheet {
    players: ApprovalPlayer[]
    staff: ApprovalStaffLine[]
    squadCost: number
    staffCost: number
    spent: number
    budget: number
    treasury: number
    teamValue: number
}

export interface ApprovalItem {
    uid: string
    type: Approval['type']
    title: string
    summary: string | null
    submittedBy: string
    createdAt: string
    details: ApprovalDetail[]
    team: string | null
}

export interface TeamReview {
    teamUid: string
    name: string
    coachName: string
    ownerName: string
    roster: string
    status: string
    approvalUid: string | null
    submittedBy: string | null
    submittedAt: string | null
    sheet: ApprovalSheet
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

const teamOf = (approval: { payload: unknown }): string | null => {
    const { payload } = approval;
    if (payload === null || typeof payload !== 'object' || !('team' in payload)) return null;

    return typeof payload.team === 'string' ? payload.team : null;
};

const matchOf = (approval: { payload: unknown }): string | null => {
    const { payload } = approval;
    if (payload === null || typeof payload !== 'object' || !('match' in payload)) return null;

    return typeof payload.match === 'string' ? payload.match : null;
};

interface LeagueTeamRow {
    uid: string
    name: string
    status: string
    owner: string
    coachName: string
    treasury: number
    rerolls: number
    apothecary: boolean
    assistantCoaches: number
    cheerleaders: number
    dedicatedFans: number
    rerollCost: number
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
        apothecary: teamTable.apothecary,
        assistantCoaches: teamTable.assistant_coaches,
        cheerleaders: teamTable.cheerleaders,
        dedicatedFans: teamTable.dedicated_fans,
        rerollCost: rosterTable.reroll_cost,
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

const staffLines = (team: LeagueTeamRow): ApprovalStaffLine[] => {
    const extraFans = Math.max(0, team.dedicatedFans - DEDICATED_FANS_START);

    return [
        {
            key: 'rerolls',
            count: team.rerolls,
            unit: team.rerollCost,
            cost: team.rerolls * team.rerollCost,
        },
        {
            key: 'apothecary',
            count: team.apothecary ? 1 : 0,
            unit: APOTHECARY_COST,
            cost: team.apothecary ? APOTHECARY_COST : 0,
        },
        {
            key: 'cheerleaders',
            count: team.cheerleaders,
            unit: CHEERLEADER_COST,
            cost: team.cheerleaders * CHEERLEADER_COST,
        },
        {
            key: 'assistantCoaches',
            count: team.assistantCoaches,
            unit: ASSISTANT_COACH_COST,
            cost: team.assistantCoaches * ASSISTANT_COACH_COST,
        },
        {
            key: 'dedicatedFans',
            count: team.dedicatedFans,
            unit: DEDICATED_FANS_COST,
            cost: extraFans * DEDICATED_FANS_COST,
        },
    ];
};

const approvalSheet = async (
    team: LeagueTeamRow,
    value: number,
    locale: Locale,
): Promise<ApprovalSheet> => {
    const uids = [team.uid];

    const [players, skills] = await Promise.all([
        db
            .select({
                uid: teamPlayerTable.uid,
                team: teamPlayerTable.team,
                number: teamPlayerTable.number,
                name: teamPlayerTable.name,
                positionCode: playerTable.code,
                cost: playerTable.cost,
                move: playerTable.move,
                strength: playerTable.strength,
                agility: playerTable.agility,
                passing: playerTable.passing,
                armour: playerTable.armour,
            })
            .from(teamPlayerTable)
            .innerJoin(playerTable, eq(teamPlayerTable.position, playerTable.uid))
            .where(inArray(teamPlayerTable.team, uids))
            .orderBy(asc(teamPlayerTable.number)),
        db
            .select({
                player: teamPlayerSkillTable.team_player,
                code: skillTable.code,
                threshold: teamPlayerSkillTable.threshold,
                keyword: keywordTable.code,
            })
            .from(teamPlayerSkillTable)
            .innerJoin(skillTable, eq(teamPlayerSkillTable.skill, skillTable.uid))
            .innerJoin(teamPlayerTable, eq(teamPlayerSkillTable.team_player, teamPlayerTable.uid))
            .leftJoin(keywordTable, eq(teamPlayerSkillTable.keyword, keywordTable.uid))
            .where(inArray(teamPlayerTable.team, uids)),
    ]);

    const skillsByPlayer = new Map<string, PositionSkill[]>();
    for (const row of skills)
        skillsByPlayer.set(row.player, [...(skillsByPlayer.get(row.player) ?? []), {
            code: row.code,
            label: skillLabel(locale, row.code, {
                threshold: row.threshold,
                keyword: row.keyword,
            }),
            description: ruleDescription(locale, row.code),
        }]);

    const squad: ApprovalPlayer[] = players.map(player => ({
        uid: player.uid,
        number: player.number,
        name: player.name || `#${player.number}`,
        position: positionLabel(locale, player.positionCode),
        move: player.move,
        strength: player.strength,
        agility: player.agility,
        passing: player.passing,
        armour: player.armour,
        skills: skillsByPlayer.get(player.uid) ?? [],
        cost: player.cost,
    }));

    const staff = staffLines(team);
    const squadCost = squad.reduce((total, player) => total + player.cost, 0);
    const staffTotal = staff.reduce((total, line) => total + line.cost, 0);

    return {
        players: squad,
        staff,
        squadCost,
        staffCost: staffTotal,
        spent: squadCost + staffTotal,
        budget: STARTING_TREASURY,
        treasury: team.treasury,
        teamValue: value,
    };
};

export interface PendingTeamCard extends TeamCard {
    approvalUid: string
}

export const pendingTeamCards = async (
    leagueUid: string,
    locale: Locale,
): Promise<PendingTeamCard[]> => {
    const [teams, approvals] = await Promise.all([
        listPendingTeamsByLeague(leagueUid, locale),
        db
            .select({ uid: approvalTable.uid, payload: approvalTable.payload })
            .from(approvalTable)
            .where(and(
                eq(approvalTable.league, leagueUid),
                eq(approvalTable.type, 'roster'),
                eq(approvalTable.status, 'pending'),
            )),
    ]);

    const byTeam = new Map<string, string>();
    for (const approval of approvals) {
        const team = teamOf(approval);
        if (team) byTeam.set(team, approval.uid);
    }

    return teams.map(team => ({
        ...team,
        approvalUid: byTeam.get(team.uid) ?? `${TEAM_APPROVAL_PREFIX}${team.uid}`,
    }));
};

export const teamReview = async (
    leagueUid: string,
    teamUid: string,
    locale: Locale,
): Promise<TeamReview | null> => {
    const teams = await leagueTeams(leagueUid);
    const team = teams.find(row => row.uid === teamUid);
    if (!team) return null;

    const [approvals, values] = await Promise.all([
        db
            .select({
                uid: approvalTable.uid,
                payload: approvalTable.payload,
                createdAt: approvalTable.created_at,
                submittedBy: userTable.username,
            })
            .from(approvalTable)
            .innerJoin(userTable, eq(approvalTable.submitted_by, userTable.uid))
            .where(and(
                eq(approvalTable.league, leagueUid),
                eq(approvalTable.type, 'roster'),
                eq(approvalTable.status, 'pending'),
            ))
            .orderBy(desc(approvalTable.created_at)),
        teamValues([teamUid]),
    ]);

    const approval = approvals.find(row => teamOf(row) === teamUid) ?? null;
    const orphan = !approval && team.status === 'pending';

    return {
        teamUid: team.uid,
        name: team.name,
        coachName: team.coachName,
        ownerName: team.ownerName,
        roster: rosterLabel(locale, team.rosterCode),
        status: team.status,
        approvalUid: approval?.uid ?? (orphan ? `${TEAM_APPROVAL_PREFIX}${team.uid}` : null),
        submittedBy: approval?.submittedBy ?? (orphan ? team.ownerName : null),
        submittedAt: approval?.createdAt.toISOString() ?? null,
        sheet: await approvalSheet(team, values.get(teamUid) ?? 0, locale),
    };
};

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

    const fromApprovals: ApprovalItem[] = rows.map((row) => {
        const team = byTeam.get(teamOf(row) ?? '');

        return {
            uid: row.uid,
            type: row.type,
            title: row.title,
            summary: row.summary,
            submittedBy: row.submittedBy,
            createdAt: row.createdAt.toISOString(),
            details: detailsFor(team, row.submittedBy),
            team: row.type === 'roster' ? team?.uid ?? null : null,
        };
    });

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
            team: team.uid,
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

            await writeAudit(tx, leagueUid, commissioner, message(team.name));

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

        const match = matchOf(approval);
        if (approval.type === 'result' && match)
            await applyMatchResult(tx, match, approved);

        await writeAudit(tx, leagueUid, commissioner, message(approval.title));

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
