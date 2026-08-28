import { error, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';

import { db } from './db';
import { leagueMemberTable, leagueTable, teamTable } from './db/schema';
import { ownedTeamInLeague } from './db/query/team';

import type { League, Team } from './db/schema';
import type { Role } from '$lib/types/league';

export interface AuthenticatedUser {
    uid: string
    username: string
    email: string
}

export interface LeagueAccess {
    league: League
    role: Role
    isMember: boolean
}

export const requireUser = (locals: App.Locals): AuthenticatedUser => {
    if (!locals.user) redirect(303, '/login');
    return locals.user;
};

export const leagueAccess = async (
    leagueUid: string,
    locals: App.Locals,
): Promise<LeagueAccess> => {
    const league = await db.query.leagueTable.findFirst({
        where: eq(leagueTable.uid, leagueUid),
    });
    if (!league) error(404, 'League not found');

    if (!locals.user) {
        if (league.visibility === 'private') error(403, 'This league is private');
        return { league, role: 'visitor', isMember: false };
    }

    const membership = await db.query.leagueMemberTable.findFirst({
        where: and(
            eq(leagueMemberTable.league, leagueUid),
            eq(leagueMemberTable.user, locals.user.uid),
        ),
    });

    if (!membership) {
        if (league.visibility === 'private') error(403, 'This league is private');
        return { league, role: 'visitor', isMember: false };
    }

    return { league, role: membership.role, isMember: true };
};

export const requireLeagueMember = async (
    leagueUid: string,
    locals: App.Locals,
): Promise<LeagueAccess> => {
    requireUser(locals);
    const access = await leagueAccess(leagueUid, locals);
    if (!access.isMember) redirect(303, `/leagues/${leagueUid}/standings`);
    return access;
};

export const requireLeagueEntry = async (
    leagueUid: string,
    locals: App.Locals,
): Promise<LeagueAccess> => {
    requireUser(locals);
    const access = await leagueAccess(leagueUid, locals);
    if (!access.isMember && access.league.join_mode !== 'open')
        redirect(303, `/leagues/${leagueUid}/standings`);
    return access;
};

export const requireCommissioner = async (
    leagueUid: string,
    locals: App.Locals,
): Promise<LeagueAccess> => {
    const access = await requireLeagueMember(leagueUid, locals);
    if (access.role !== 'commissioner') redirect(303, `/leagues/${leagueUid}/standings`);
    return access;
};

export type OwnedTeamAccess
    = | { owned: true, user: AuthenticatedUser, teamUid: string }
        | { owned: false };

export const ownedTeamAccess = async (
    leagueUid: string,
    locals: App.Locals,
): Promise<OwnedTeamAccess> => {
    const user = requireUser(locals);
    await requireLeagueMember(leagueUid, locals);

    const teamUid = await ownedTeamInLeague(leagueUid, user.uid);
    return teamUid ? { owned: true, user, teamUid } : { owned: false };
};

export const requireTeamOwner = async (
    teamUid: string,
    locals: App.Locals,
): Promise<Team> => {
    const user = requireUser(locals);
    const team = await db.query.teamTable.findFirst({
        where: eq(teamTable.uid, teamUid),
    });
    if (!team) error(404, 'Team not found');
    if (team.owner !== user.uid) error(403, 'This team belongs to another coach');
    return team;
};
