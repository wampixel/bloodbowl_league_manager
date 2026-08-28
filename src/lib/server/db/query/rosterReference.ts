import { asc, eq } from 'drizzle-orm';

import { db } from '../index';
import {
    keywordTable,
    playerTable,
    playerToSkillTable,
    rosterTable,
    skillTable,
} from '../schema';
import { positionLabel, rosterLabel, ruleDescription, skillLabel } from '$lib/server/rules/labels';
import {
    MAX_PLAYERS,
    MIN_PLAYERS,
    REROLL_COST_MULTIPLIER_AFTER_CREATION,
    STARTING_TREASURY,
} from '$lib/server/rules/bb2025';

import type { Locale } from '$lib/i18n';

export interface ReferenceSkill {
    code: string
    label: string
    description: string | null
}

export interface ReferencePosition {
    uid: string
    label: string
    max: number
    cost: number
    move: number
    strength: number
    agility: number
    passing: number
    armour: number
    primary: string | null
    secondary: string | null
    skills: ReferenceSkill[]
}

export interface RosterReference {
    code: string
    label: string
    rerollCost: number
    rerollCostAfter: number
    apothecary: boolean
    startingTreasury: number
    minPlayers: number
    maxPlayers: number
    positions: ReferencePosition[]
}

export const rosterReference = async (
    code: string,
    locale: Locale,
): Promise<RosterReference | null> => {
    const roster = await db.query.rosterTable.findFirst({
        where: eq(rosterTable.code, code),
    });

    if (!roster) return null;

    const [positions, skills] = await Promise.all([
        db
            .select({
                uid: playerTable.uid,
                code: playerTable.code,
                quantity: playerTable.quantity,
                cost: playerTable.cost,
                move: playerTable.move,
                strength: playerTable.strength,
                agility: playerTable.agility,
                passing: playerTable.passing,
                armour: playerTable.armour,
                primary: playerTable.primary,
                secondary: playerTable.secondary,
            })
            .from(playerTable)
            .where(eq(playerTable.roster, roster.uid))
            .orderBy(asc(playerTable.cost), asc(playerTable.code)),
        db
            .select({
                position: playerToSkillTable.player,
                code: skillTable.code,
                threshold: playerToSkillTable.threshold,
                keyword: keywordTable.code,
            })
            .from(playerToSkillTable)
            .innerJoin(skillTable, eq(playerToSkillTable.skill, skillTable.uid))
            .innerJoin(playerTable, eq(playerToSkillTable.player, playerTable.uid))
            .leftJoin(keywordTable, eq(playerToSkillTable.keyword, keywordTable.uid))
            .where(eq(playerTable.roster, roster.uid)),
    ]);

    const byPosition = new Map<string, ReferenceSkill[]>();

    for (const skill of skills) {
        const entry: ReferenceSkill = {
            code: skill.code,
            label: skillLabel(locale, skill.code, {
                threshold: skill.threshold,
                keyword: skill.keyword,
            }),
            description: ruleDescription(locale, skill.code),
        };

        byPosition.set(skill.position, [...(byPosition.get(skill.position) ?? []), entry]);
    }

    return {
        code: roster.code,
        label: rosterLabel(locale, roster.code),
        rerollCost: roster.reroll_cost,
        rerollCostAfter: roster.reroll_cost * REROLL_COST_MULTIPLIER_AFTER_CREATION,
        apothecary: roster.apothecary,
        startingTreasury: STARTING_TREASURY,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        positions: positions.map(position => ({
            uid: position.uid,
            label: positionLabel(locale, position.code),
            max: position.quantity,
            cost: position.cost,
            move: position.move,
            strength: position.strength,
            agility: position.agility,
            passing: position.passing,
            armour: position.armour,
            primary: position.primary,
            secondary: position.secondary,
            skills: byPosition.get(position.uid) ?? [],
        })),
    };
};
