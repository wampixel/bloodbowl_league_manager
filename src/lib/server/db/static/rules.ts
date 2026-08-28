import type { NewPlayerRule } from '../schema/rules';

type Item = {
    reroll_cost: number
    apothecary: boolean
    players: (
        { skills: { code: string, threshold?: number, keyword?: string }[], keywords: string[] }
        & Omit<NewPlayerRule, 'roster'>
    ) []
};

type RulesStruct = Record<string, Item>;

export const ROSTERS_RULES: RulesStruct = {
    amazons: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'eagle_warrior_linewoman', keywords: ['human', 'lineman'], quantity: 16, cost: 50000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }],
                primary: 'general', secondary: 'agility,strength',
            },
            {
                code: 'python_warrior_thrower', keywords: ['human', 'thrower'], quantity: 2, cost: 80000,
                move: 6, strength: 3, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'on_the_ball' }, { code: 'pass' }, { code: 'safe_pass' }],
                primary: 'general,passing', secondary: 'agility,strength',
            },
            {
                code: 'piranha_warrior_blitzer', keywords: ['human', 'blitzer'], quantity: 2, cost: 90000,
                move: 7, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'hit_and_run' }, { code: 'jump_up' }],
                primary: 'agility,general', secondary: 'strength',
            },
            {
                code: 'jaguar_warrior_blocker', keywords: ['human', 'blocker'], quantity: 2, cost: 110000,
                move: 6, strength: 4, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'dodge' }, { code: 'defensive' }],
                primary: 'general,strength', secondary: 'agility',
            },
        ],
    },
    black_orcs: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'goblin_bruiser', keywords: ['goblin', 'lineman'], quantity: 16, cost: 45000,
                move: 6, strength: 2, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }, { code: 'thick_skull' }],
                primary: 'agility,devious', secondary: 'general,passing,strength',
            },
            {
                code: 'black_orc', keywords: ['orc', 'blocker'], quantity: 6, cost: 90000,
                move: 4, strength: 4, agility: 4, passing: 5, armour: 10,
                skills: [{ code: 'brawler' }, { code: 'grab' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'trained_troll', keywords: ['troll', 'big_guy'], quantity: 1, cost: 115000,
                move: 4, strength: 5, agility: 5, passing: 5, armour: 10,
                skills: [{ code: 'always_hungry' }, { code: 'mighty_blow' }, { code: 'projectile_vomit' }, { code: 'really_stupid' }, { code: 'regeneration' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,passing',
            },
        ],
    },
    bretonnia: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'squire', keywords: ['human', 'lineman'], quantity: 16, cost: 50000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'wrestle' }],
                primary: 'general', secondary: 'agility,strength',
            },
            {
                code: 'knight_catcher', keywords: ['human', 'catcher'], quantity: 2, cost: 85000,
                move: 7, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'catch' }, { code: 'dauntless' }, { code: 'nerves_of_steel' }],
                primary: 'agility,general', secondary: 'strength',
            },
            {
                code: 'knight_thrower', keywords: ['human', 'thrower'], quantity: 2, cost: 80000,
                move: 6, strength: 3, agility: 3, passing: 3, armour: 9,
                skills: [{ code: 'dauntless' }, { code: 'nerves_of_steel' }, { code: 'pass' }],
                primary: 'general,passing', secondary: 'agility,strength',
            },
            {
                code: 'grail_knight', keywords: ['human', 'blitzer'], quantity: 2, cost: 95000,
                move: 7, strength: 3, agility: 3, passing: 4, armour: 10,
                skills: [{ code: 'block' }, { code: 'dauntless' }, { code: 'steady_footing' }],
                primary: 'general,strength', secondary: 'agility',
            },
        ],
    },
    chaos_dwarf: {
        reroll_cost: 70000,
        apothecary: true,
        players: [
            {
                code: 'hobgoblin_lineman', keywords: ['goblin', 'lineman'], quantity: 16, cost: 40000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [],
                primary: 'devious', secondary: 'agility,general,strength',
            },
            {
                code: 'sneaky_stabba', keywords: ['goblin', 'special'], quantity: 2, cost: 60000,
                move: 6, strength: 3, agility: 3, passing: 5, armour: 8,
                skills: [{ code: 'shadowing' }, { code: 'stab' }],
                primary: 'devious,general', secondary: 'agility,strength',
            },
            {
                code: 'chaos_dwarf_blocker', keywords: ['dwarf', 'blocker'], quantity: 4, cost: 70000,
                move: 4, strength: 3, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'block' }, { code: 'iron_hard_skin' }, { code: 'thick_skull' }],
                primary: 'general,strength', secondary: 'agility,devious,mutation',
            },
            {
                code: 'flamesmith', keywords: ['dwarf', 'special'], quantity: 2, cost: 80000,
                move: 5, strength: 3, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'brawler' }, { code: 'breath_fire' }, { code: 'disturbing_presence' }, { code: 'thick_skull' }],
                primary: 'general,strength', secondary: 'agility,devious,mutation',
            },
            {
                code: 'bull_centaur', keywords: ['dwarf', 'blitzer'], quantity: 2, cost: 130000,
                move: 6, strength: 4, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'sprint' }, { code: 'sure_feet' }, { code: 'thick_skull' }, { code: 'unsteady' }],
                primary: 'general,strength', secondary: 'agility,devious,mutation',
            },
            {
                code: 'enslaved_minotaur', keywords: ['minotaur', 'big_guy'], quantity: 1, cost: 150000,
                move: 5, strength: 5, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'frenzy' }, { code: 'horns' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'thick_skull' }, { code: 'unchannelled_fury' }],
                primary: 'mutation,strength', secondary: 'agility,general',
            },
        ],
    },
    dark_elf: {
        reroll_cost: 50000,
        apothecary: true,
        players: [
            {
                code: 'dark_elf_lineman', keywords: ['elf', 'lineman'], quantity: 16, cost: 65000,
                move: 6, strength: 3, agility: 2, passing: 3, armour: 9,
                skills: [],
                primary: 'agility,general', secondary: 'devious,strength',
            },
            {
                code: 'dark_elf_runner', keywords: ['elf', 'runner'], quantity: 2, cost: 80000,
                move: 7, strength: 3, agility: 2, passing: 3, armour: 8,
                skills: [{ code: 'dump_off' }, { code: 'punt' }],
                primary: 'agility,general,passing', secondary: 'devious,strength',
            },
            {
                code: 'dark_elf_assassin', keywords: ['elf', 'special'], quantity: 2, cost: 90000,
                move: 7, strength: 3, agility: 2, passing: 4, armour: 8,
                skills: [{ code: 'hit_and_run' }, { code: 'shadowing' }, { code: 'stab' }],
                primary: 'agility,devious', secondary: 'general,strength',
            },
            {
                code: 'dark_elf_blitzer', keywords: ['elf', 'blitzer'], quantity: 2, cost: 105000,
                move: 7, strength: 3, agility: 2, passing: 3, armour: 9,
                skills: [{ code: 'block' }],
                primary: 'agility,general', secondary: 'devious,passing,strength',
            },
            {
                code: 'witch_elf', keywords: ['elf', 'special'], quantity: 2, cost: 110000,
                move: 7, strength: 3, agility: 2, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'frenzy' }, { code: 'jump_up' }],
                primary: 'agility,general', secondary: 'devious,strength',
            },
        ],
    },
    dwarf: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'dwarf_lineman', keywords: ['dwarf', 'lineman'], quantity: 16, cost: 70000,
                move: 4, strength: 3, agility: 4, passing: 5, armour: 10,
                skills: [{ code: 'block' }, { code: 'defensive' }, { code: 'thick_skull' }],
                primary: 'devious,general', secondary: 'strength',
            },
            {
                code: 'dwarf_runner', keywords: ['dwarf', 'runner'], quantity: 2, cost: 80000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'sprint' }, { code: 'sure_hands' }, { code: 'thick_skull' }],
                primary: 'general,passing', secondary: 'strength',
            },
            {
                code: 'dwarf_blitzer', keywords: ['dwarf', 'blitzer'], quantity: 2, cost: 100000,
                move: 5, strength: 3, agility: 4, passing: 4, armour: 10,
                skills: [{ code: 'block' }, { code: 'diving_tackle' }, { code: 'tackle' }, { code: 'thick_skull' }],
                primary: 'general,strength', secondary: 'passing',
            },
            {
                code: 'troll_slayer', keywords: ['dwarf', 'special'], quantity: 2, cost: 95000,
                move: 5, strength: 3, agility: 4, passing: 5, armour: 9,
                skills: [{ code: 'block' }, { code: 'dauntless' }, { code: 'frenzy' }, { code: 'hatred', keyword: 'troll' }, { code: 'thick_skull' }],
                primary: 'general,strength', secondary: 'devious',
            },
            {
                code: 'deathroller', keywords: ['dwarf', 'big_guy', 'special'], quantity: 1, cost: 170000,
                move: 5, strength: 7, agility: 5, passing: 0, armour: 11,
                skills: [{ code: 'break_tackle' }, { code: 'dirty_player' }, { code: 'juggernaut' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'no_ball' }, { code: 'stand_firm' }, { code: 'secret_weapon' }],
                primary: 'devious,strength', secondary: 'general',
            },
        ],
    },
    elven_union: {
        reroll_cost: 50000,
        apothecary: true,
        players: [
            {
                code: 'elf_lineman', keywords: ['elf', 'lineman'], quantity: 16, cost: 65000,
                move: 6, strength: 3, agility: 2, passing: 3, armour: 8,
                skills: [{ code: 'fumblerooski' }],
                primary: 'aglity,general', secondary: 'strength',
            },
            {
                code: 'elf_thrower', keywords: ['elf', 'thrower'], quantity: 2, cost: 75000,
                move: 6, strength: 3, agility: 2, passing: 2, armour: 8,
                skills: [{ code: 'hail_mary_pass' }, { code: 'pass' }],
                primary: 'agility,general,passing', secondary: 'strength',
            },
            {
                code: 'elf_catcher', keywords: ['elf', 'catcher'], quantity: 2, cost: 100000,
                move: 8, strength: 3, agility: 2, passing: 4, armour: 8,
                skills: [{ code: 'nerves_of_steel' }, { code: 'catch' }, { code: 'diving_catch' }],
                primary: 'agility,general', secondary: 'passing,strength',
            },
            {
                code: 'elf_blitzer', keywords: ['elf', 'blitzer'], quantity: 2, cost: 115000,
                move: 7, strength: 3, agility: 2, passing: 3, armour: 9,
                skills: [{ code: 'block' }, { code: 'sidestep' }],
                primary: 'agility,general', secondary: 'passing,strength',
            },
        ],
    },
    gnomes: {
        reroll_cost: 50000,
        apothecary: true,
        players: [
            {
                code: 'gnome_lineman', keywords: ['gnome', 'lineman'], quantity: 16, cost: 40000,
                move: 5, strength: 2, agility: 3, passing: 4, armour: 7,
                skills: [{ code: 'jump_up' }, { code: 'right_stuff' }, { code: 'titchy' }, { code: 'wrestle' }],
                primary: 'agility', secondary: 'devious,general,strength',
            },
            {
                code: 'woodland_fox', keywords: ['animal', 'runner'], quantity: 2, cost: 50000,
                move: 7, strength: 2, agility: 2, passing: 0, armour: 6,
                skills: [{ code: 'dodge' }, { code: 'my_ball' }, { code: 'sidestep' }, { code: 'titchy' }],
                primary: '', secondary: 'agility',
            },
            {
                code: 'gnome_illusionist', keywords: ['gnome', 'special'], quantity: 2, cost: 50000,
                move: 5, strength: 2, agility: 3, passing: 3, armour: 7,
                skills: [{ code: 'jump_up' }, { code: 'titchy' }, { code: 'trickster' }, { code: 'wrestle' }],
                primary: 'agility,passing', secondary: 'devious,general',
            },
            {
                code: 'gnome_beastmaster', keywords: ['gnome', 'blocker'], quantity: 2, cost: 55000,
                move: 5, strength: 2, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'guard' }, { code: 'jump_up' }, { code: 'titchy' }, { code: 'wrestle' }],
                primary: 'agility', secondary: 'devious,general,strengt^w',
            },
            {
                code: 'altern_forest_treeman', keywords: ['treeman', 'big_guy'], quantity: 2, cost: 120000,
                move: 2, strength: 6, agility: 5, passing: 5, armour: 11,
                skills: [{ code: 'mighty_blow' }, { code: 'stand_firm' }, { code: 'strong_arm' }, { code: 'take_root' }, { code: 'thick_skull' }, { code: 'throw_team_mate' }, { code: 'timm_ber' }],
                primary: '', secondary: '',
            },
        ],
    },
    goblins: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'goblin_lineman', keywords: ['goblin', 'lineman'], quantity: 16, cost: 40000,
                move: 6, strength: 2, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }],
                primary: 'agility,devious', secondary: 'general,passing,strength',
            },
            {
                code: 'looney', keywords: ['goblin', 'special'], quantity: 1, cost: 40000,
                move: 6, strength: 2, agility: 3, passing: 0, armour: 8,
                skills: [{ code: 'chainsaw' }, { code: 'titchy' }, { code: 'no_ball' }, { code: 'secret_weapon' }],
                primary: 'devious', secondary: 'agility,general,strength',
            },
            {
                code: 'bomma', keywords: ['goblin', 'special'], quantity: 1, cost: 45000,
                move: 6, strength: 2, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'bombardier' }, { code: 'dodge' }, { code: 'secret_weapon' }, { code: 'titchy' }],
                primary: 'devious,passing', secondary: 'agility,general,strength',
            },
            {
                code: 'ooligan', keywords: ['goblin', 'special'], quantity: 1, cost: 60000,
                move: 6, strength: 2, agility: 3, passing: 5, armour: 8,
                skills: [{ code: 'dirty_player' }, { code: 'disturbing_presence' }, { code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }, { code: 'taunt' }],
                primary: 'agility,devious', secondary: 'general,strength',
            },
            {
                code: 'doom_diver', keywords: ['goblin', 'special'], quantity: 1, cost: 65000,
                move: 6, strength: 2, agility: 3, passing: 6, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }, { code: 'swoop' }],
                primary: 'agility', secondary: 'devious,general,strength',
            },
            {
                code: 'fanatic', keywords: ['goblin', 'special'], quantity: 1, cost: 70000,
                move: 3, strength: 7, agility: 3, passing: 0, armour: 8,
                skills: [{ code: 'ball_and_chain' }, { code: 'titchy' }, { code: 'no_ball' }, { code: 'secret_weapon' }],
                primary: 'devious,strength', secondary: 'agility,general',
            },
            {
                code: 'pogoer', keywords: ['goblin', 'special'], quantity: 1, cost: 75000,
                move: 7, strength: 2, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'titchy' }, { code: 'pogo' }],
                primary: 'agility', secondary: 'devious,general,strength',
            },
            {
                code: 'trained_troll', keywords: ['troll', 'big_guy'], quantity: 2, cost: 115000,
                move: 4, strength: 5, agility: 5, passing: 5, armour: 10,
                skills: [{ code: 'always_hungry' }, { code: 'mighty_blow' }, { code: 'really_stupid' }, { code: 'projectile_vomit' }, { code: 'regeneration' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,passing',
            },
        ],
    },
    halflings: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'halfling_hopeful', keywords: ['halfling', 'lineman'], quantity: 16, cost: 30000,
                move: 5, strength: 2, agility: 3, passing: 4, armour: 7,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }],
                primary: 'agility', secondary: 'devious,general,strength',
            },
            {
                code: 'halfling_hefty', keywords: ['halfling', 'blocker'], quantity: 2, cost: 50000,
                move: 5, strength: 2, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'fend' }, { code: 'titchy' }],
                primary: 'agility,passing', secondary: 'devious,general,strength',
            },
            {
                code: 'halfling_catcher', keywords: ['halfling', 'catcher'], quantity: 2, cost: 55000,
                move: 5, strength: 2, agility: 3, passing: 4, armour: 7,
                skills: [{ code: 'catch' }, { code: 'dodge' }, { code: 'right_stuff' }, { code: 'sprint' }, { code: 'titchy' }],
                primary: 'agility', secondary: 'devious,general,strength',
            },
            {
                code: 'altern_forest_treeman', keywords: ['treeman', 'big_guy'], quantity: 2, cost: 120000,
                move: 2, strength: 6, agility: 5, passing: 5, armour: 11,
                skills: [{ code: 'mighty_blow' }, { code: 'stand_firm' }, { code: 'strong_arm' }, { code: 'take_root' }, { code: 'thick_skull' }, { code: 'throw_team_mate' }, { code: 'timm_ber' }],
                primary: 'strength', secondary: 'agility,general,passing',
            },
        ],
    },
    human: {
        reroll_cost: 50000,
        apothecary: true,
        players: [
            {
                code: 'human_lineman', keywords: ['human', 'lineman'], quantity: 16, cost: 50000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [],
                primary: 'general', secondary: 'agility,devious,strength',
            },
            {
                code: 'halfling_hopeful', keywords: ['halfling', 'lineman'], quantity: 3, cost: 30000,
                move: 5, strength: 2, agility: 3, passing: 4, armour: 7,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }],
                primary: 'agility', secondary: 'devious,general,strength',
            },
            {
                code: 'human_catcher', keywords: ['human', 'catcher'], quantity: 2, cost: 75000,
                move: 8, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'catch' }, { code: 'dodge' }],
                primary: 'agility,general', secondary: 'devious,passing,strength',
            },
            {
                code: 'human_thrower', keywords: ['human', 'thrower'], quantity: 2, cost: 75000,
                move: 6, strength: 3, agility: 3, passing: 3, armour: 9,
                skills: [{ code: 'pass' }, { code: 'sure_hands' }],
                primary: 'general,passing', secondary: 'agility,devious,strength',
            },
            {
                code: 'human_blitzer', keywords: ['human', 'blitzer'], quantity: 2, cost: 85000,
                move: 7, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'block' }, { code: 'tackle' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'ogre', keywords: ['ogre', 'big_guy'], quantity: 1, cost: 140000,
                move: 5, strength: 5, agility: 4, passing: 5, armour: 10,
                skills: [{ code: 'bone_head' }, { code: 'loner', threshold: 3 }, { code: 'mighty_blow' }, { code: 'thick_skull' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,mutation',
            },
        ],
    },
    imperial_nobility: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'imperial_retainer_lineman', keywords: ['human', 'lineman'], quantity: 16, cost: 45000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'fend' }],
                primary: 'general', secondary: 'agility,strength',
            },
            {
                code: 'imperial_thrower', keywords: ['human', 'thrower'], quantity: 2, cost: 75000,
                move: 6, strength: 3, agility: 3, passing: 2, armour: 9,
                skills: [{ code: 'give_and_go' }, { code: 'pass' }, { code: 'pro' }],
                primary: 'general,passing', secondary: 'agility,strength',
            },
            {
                code: 'imperial_bodyguard', keywords: ['human', 'blocker'], quantity: 4, cost: 85000,
                move: 5, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'stand_firm' }, { code: 'wrestle' }],
                primary: 'general,strength', secondary: 'agility',
            },
            {
                code: 'imperial_noble_blitzer', keywords: ['human', 'blitzer'], quantity: 2, cost: 90000,
                move: 7, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'block' }, { code: 'catch' }, { code: 'pro' }],
                primary: 'agility,general', secondary: 'passing,strength',
            },
            {
                code: 'ogre', keywords: ['ogre', 'big_guy'], quantity: 1, cost: 140000,
                move: 5, strength: 5, agility: 4, passing: 5, armour: 10,
                skills: [{ code: 'bone_head' }, { code: 'loner', threshold: 3 }, { code: 'mighty_blow' }, { code: 'thick_skull' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,mutation',
            },
        ],
    },
    khorne: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'bloodborn_marauder_lineman', keywords: ['human', 'lineman'], quantity: 16, cost: 50000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'frenzy' }],
                primary: 'general,mutation', secondary: 'agility,devious,strength',
            },
            {
                code: 'khorngor', keywords: ['beastman', 'runner'], quantity: 2, cost: 70000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'horns' }, { code: 'juggernaut' }, { code: 'jump_up' }, { code: 'thick_skull' }],
                primary: 'general,mutation,strength', secondary: 'agility,devious,passing',
            },
            {
                code: 'bloodseeker', keywords: ['human', 'blocker'], quantity: 4, cost: 105000,
                move: 5, strength: 4, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'frenzy' }],
                primary: 'general,mutation,strength', secondary: 'agility,devious',
            },
            {
                code: 'bloodspawn', keywords: ['spawn', 'big_guy'], quantity: 1, cost: 160000,
                move: 5, strength: 5, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'claws' }, { code: 'frenzy' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'unchannelled_fury' }],
                primary: 'mutation,strength', secondary: 'agility,general',
            },
        ],
    },
    lizardmen: {
        reroll_cost: 70000,
        apothecary: true,
        players: [
            {
                code: 'skink_lineman', keywords: ['lizardman', 'lineman'], quantity: 16, cost: 60000,
                move: 8, strength: 2, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'titchy' }],
                primary: 'agility', secondary: 'general,devious,passing,strength',
            },
            {
                code: 'chameleon_skink', keywords: ['lizardman', 'thrower'], quantity: 2, cost: 70000,
                move: 7, strength: 2, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'on_the_ball' }, { code: 'shadowing' }, { code: 'titchy' }],
                primary: 'agility,passing', secondary: 'general,devious,strength',
            },
            {
                code: 'saurus_blocker', keywords: ['lizardman'], quantity: 6, cost: 90000,
                move: 6, strength: 4, agility: 5, passing: 6, armour: 10,
                skills: [{ code: 'juggernaut' }, { code: 'unsteady' }],
                primary: 'general,strength', secondary: 'agility',
            },
            {
                code: 'kroxigor', keywords: ['lizardman', 'big_guy'], quantity: 1, cost: 140000,
                move: 6, strength: 5, agility: 5, passing: 6, armour: 10,
                skills: [{ code: 'bone_head' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'prehensile_tail' }, { code: 'thick_skull' }],
                primary: 'strength', secondary: 'agility,general',
            },
        ],
    },
    necromantic_horrors: {
        reroll_cost: 70000,
        apothecary: false,
        players: [
            {
                code: 'zombie_lineman', keywords: ['human', 'lineman', 'undead', 'zombie'], quantity: 16, cost: 40000,
                move: 4, strength: 3, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'eye_gouge' }, { code: 'regeneration' }, { code: 'unsteady' }],
                primary: 'devious,general', secondary: 'agility,strength',
            },
            {
                code: 'ghoul_runner', keywords: ['ghoul', 'runner', 'undead'], quantity: 2, cost: 75000,
                move: 7, strength: 3, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'regeneration' }],
                primary: 'agility,general', secondary: 'devious,passing,strength',
            },
            {
                code: 'wraith', keywords: ['wraith', 'blocker', 'undead'], quantity: 2, cost: 85000,
                move: 6, strength: 3, agility: 3, passing: 0, armour: 9,
                skills: [{ code: 'block' }, { code: 'foul_appearance' }, { code: 'no_ball' }, { code: 'sidestep' }, { code: 'regeneration' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'flesh_golem', keywords: ['flesh_golem', 'blocker', 'undead'], quantity: 2, cost: 110000,
                move: 4, strength: 4, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'regeneration' }, { code: 'stand_firm' }, { code: 'thick_skull' }, { code: 'unsteady' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'werewolf', keywords: ['werewolf', 'blitzer', 'undead'], quantity: 2, cost: 120000,
                move: 8, strength: 3, agility: 3, passing: 3, armour: 9,
                skills: [{ code: 'claws' }, { code: 'frenzy' }, { code: 'regeneration' }],
                primary: 'agility,general', secondary: 'devious,passing,strength',
            },
        ],
    },
    norse: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'norse_raider_lineman', keywords: ['human', 'lineman'], quantity: 16, cost: 50000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [{ code: 'block' }, { code: 'drunkard' }, { code: 'thick_skull' }, { code: 'unsteady' }],
                primary: 'general', secondary: 'agility,passing,strength',
            },
            {
                code: 'beer_boar', keywords: ['animal', 'special'], quantity: 2, cost: 20000,
                move: 5, strength: 1, agility: 3, passing: 0, armour: 6,
                skills: [{ code: 'dodge' }, { code: 'no_ball' }, { code: 'pick_me_up' }, { code: 'titchy' }, { code: 'stunty' }],
                primary: '', secondary: 'agility',
            },
            {
                code: 'norse_berserker', keywords: ['human', 'blitzer'], quantity: 2, cost: 90000,
                move: 6, strength: 3, agility: 3, passing: 5, armour: 8,
                skills: [{ code: 'block' }, { code: 'frenzy' }, { code: 'jump_up' }],
                primary: 'general,strength', secondary: 'agility,passing',
            },
            {
                code: 'valkyrie', keywords: ['human', 'catcher', 'thrower'], quantity: 2, cost: 95000,
                move: 7, strength: 3, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'catch' }, { code: 'dauntless' }, { code: 'pass' }, { code: 'strip_ball' }],
                primary: 'agility,general,passing', secondary: 'strength',
            },
            {
                code: 'ulfwerener', keywords: ['human', 'blocker'], quantity: 2, cost: 105000,
                move: 6, strength: 4, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'frenzy' }, { code: 'unsteady' }],
                primary: 'general,strength', secondary: 'agility',
            },
            {
                code: 'yhetee', keywords: ['yhetee', 'big_guy'], quantity: 1, cost: 140000,
                move: 5, strength: 5, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'claws' }, { code: 'frenzy' }, { code: 'disturbing_presence' }, { code: 'loner', threshold: 4 }, { code: 'unchannelled_fury' }],
                primary: 'strength', secondary: 'agility,general',
            },
        ],
    },
    nurgle: {
        reroll_cost: 60000,
        apothecary: false,
        players: [
            {
                code: 'rotter', keywords: ['human', 'lineman'], quantity: 16, cost: 40000,
                move: 5, strength: 3, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'decay' }, { code: 'infected' }],
                primary: 'devious,general,mutation', secondary: 'agility,strength',
            },
            {
                code: 'pestigor', keywords: ['beastman', 'runner'], quantity: 2, cost: 70000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'horns' }, { code: 'infected' }, { code: 'regeneration' }, { code: 'steady_footing' }, { code: 'thick_skull' }],
                primary: 'general,mutation,strength', secondary: 'agility,devious,passing',
            },
            {
                code: 'bloater', keywords: ['human', 'blocker'], quantity: 4, cost: 110000,
                move: 4, strength: 4, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'disturbing_presence' }, { code: 'foul_appearance' }, { code: 'infected' }, { code: 'regeneration' }, { code: 'stand_firm' }, { code: 'unsteady' }],
                primary: 'general,mutation,strength', secondary: 'agility,devious',
            },
            {
                code: 'rotspawn', keywords: ['spawn', 'big_guy'], quantity: 1, cost: 140000,
                move: 4, strength: 5, agility: 5, passing: 6, armour: 10,
                skills: [{ code: 'disturbing_presence' }, { code: 'foul_appearance' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'infected' }, { code: 'pick_me_up' }, { code: 'really_stupid' }, { code: 'regeneration' }, { code: 'tentacles' }],
                primary: 'strength', secondary: 'devious,general,mutation',
            },
        ],
    },
    ogres: {
        reroll_cost: 70000,
        apothecary: true,
        players: [
            {
                code: 'gnoblar', keywords: ['gnoblar', 'lineman'], quantity: 16, cost: 15000,
                move: 5, strength: 1, agility: 3, passing: 4, armour: 6,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'sidestep' }, { code: 'titchy' }, { code: 'stunty' }],
                primary: 'agility,devious', secondary: 'general',
            },
            {
                code: 'ogre_blocker', keywords: ['ogre', 'blocker', 'big_guy'], quantity: 5, cost: 140000,
                move: 5, strength: 5, agility: 4, passing: 5, armour: 10,
                skills: [{ code: 'bone_head' }, { code: 'mighty_blow' }, { code: 'thick_skull' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,devious,general,passing',
            },
            {
                code: 'runt_punter', keywords: ['ogre', 'thrower', 'big_guy'], quantity: 1, cost: 145000,
                move: 5, strength: 5, agility: 4, passing: 4, armour: 10,
                skills: [{ code: 'bone_head' }, { code: 'kick_team_mate' }, { code: 'mighty_blow' }, { code: 'thick_skull' }],
                primary: 'passing,strength', secondary: 'agility,devious,general',
            },
        ],
    },
    orc: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'orc_lineman', keywords: ['orc', 'lineman'], quantity: 16, cost: 50000,
                move: 5, strength: 3, agility: 3, passing: 4, armour: 10,
                skills: [],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'goblin_lineman', keywords: ['goblin', 'lineman'], quantity: 4, cost: 40000,
                move: 6, strength: 2, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'titchy' }],
                primary: 'agility,devious', secondary: 'general,passing,strength',
            },
            {
                code: 'orc_thrower', keywords: ['orc', 'thrower'], quantity: 2, cost: 75000,
                move: 6, strength: 3, agility: 3, passing: 3, armour: 9,
                skills: [{ code: 'pass' }, { code: 'sure_hands' }],
                primary: 'general,passing', secondary: 'agility,devious,strength',
            },
            {
                code: 'orc_blitzer', keywords: ['orc', 'blitzer'], quantity: 2, cost: 85000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 10,
                skills: [{ code: 'block' }, { code: 'break_tackle' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'orc_big_un', keywords: ['orc', 'blocker'], quantity: 2, cost: 95000,
                move: 5, strength: 4, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'mighty_blow' }, { code: 'taunt' }, { code: 'thick_skull' }, { code: 'unsteady' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'untrained_troll', keywords: ['troll', 'big_guy'], quantity: 1, cost: 115000,
                move: 4, strength: 5, agility: 5, passing: 5, armour: 10,
                skills: [{ code: 'always_hungry' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'projectile_vomit' }, { code: 'really_stupid' }, { code: 'regeneration' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,passing',
            },
        ],
    },
    shambling_undead: {
        reroll_cost: 70000,
        apothecary: false,
        players: [
            {
                code: 'skeleton_lineman', keywords: ['human', 'undead', 'skeleton', 'lineman'], quantity: 16, cost: 40000,
                move: 5, strength: 3, agility: 4, passing: 6, armour: 8,
                skills: [{ code: 'regeneration' }, { code: 'thick_skull' }],
                primary: 'general', secondary: 'agility,devious,strength',
            },
            {
                code: 'zombie_lineman', keywords: ['human', 'undead', 'zombie', 'lineman'], quantity: 16, cost: 40000,
                move: 4, strength: 3, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'eye_gouge' }, { code: 'regeneration' }, { code: 'unsteady' }],
                primary: 'devious,general', secondary: 'agility,strength',
            },
            {
                code: 'ghoul_runner', keywords: ['ghoul', 'runner', 'undead'], quantity: 2, cost: 75000,
                move: 7, strength: 3, agility: 3, passing: 3, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'regeneration' }],
                primary: 'agility,general', secondary: 'devious,passing,strength',
            },
            {
                code: 'wight_blitzer', keywords: ['human', 'skeleton', 'blitzer', 'undead'], quantity: 2, cost: 95000,
                move: 6, strength: 3, agility: 3, passing: 5, armour: 9,
                skills: [{ code: 'block' }, { code: 'regeneration' }, { code: 'tackle' }, { code: 'thick_skull' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'mummy', keywords: ['human', 'undead', 'blocker', 'big_guy'], quantity: 2, cost: 125000,
                move: 3, strength: 5, agility: 5, passing: 6, armour: 10,
                skills: [{ code: 'mighty_blow' }, { code: 'regeneration' }],
                primary: 'strength', secondary: 'agility,general',
            },
        ],
    },
    skaven: {
        reroll_cost: 50000,
        apothecary: true,
        players: [
            {
                code: 'skaven_lineman', keywords: ['skaven', 'lineman'], quantity: 16, cost: 50000,
                move: 7, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [],
                primary: 'devious,general', secondary: 'agility,mutation,strength',
            },
            {
                code: 'skaven_thrower', keywords: ['skaven', 'thrower'], quantity: 2, cost: 80000,
                move: 7, strength: 3, agility: 3, passing: 2, armour: 8,
                skills: [{ code: 'pass' }, { code: 'sure_hands' }],
                primary: 'general,passing', secondary: 'agility,devious,mutation,strength',
            },
            {
                code: 'skaven_gutter_runner', keywords: ['skaven', 'runner'], quantity: 2, cost: 85000,
                move: 9, strength: 2, agility: 2, passing: 4, armour: 8,
                skills: [{ code: 'dodge' }, { code: 'stab' }],
                primary: 'agility,devious,general', secondary: 'mutation,strength',
            },
            {
                code: 'skaven_blitzer', keywords: ['skaven', 'blitzer'], quantity: 2, cost: 90000,
                move: 8, strength: 3, agility: 3, passing: 4, armour: 9,
                skills: [{ code: 'block' }, { code: 'strip_ball' }],
                primary: 'general,strength', secondary: 'agility,devious,mutation',
            },
            {
                code: 'rat_ogre', keywords: ['skaven', 'big_guy'], quantity: 1, cost: 150000,
                move: 6, strength: 5, agility: 4, passing: 6, armour: 9,
                skills: [{ code: 'animal_savagery' }, { code: 'frenzy' }, { code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'prehensile_tail' }],
                primary: 'strength', secondary: 'agility,general,mutation',
            },
        ],
    },
    snotlings: {
        reroll_cost: 70000,
        apothecary: true,
        players: [
            {
                code: 'snotling_lineman', keywords: ['snotling', 'lineman'], quantity: 16, cost: 15000,
                move: 5, strength: 1, agility: 3, passing: 4, armour: 6,
                skills: [{ code: 'dodge' }, { code: 'insignificant' }, { code: 'right_stuff' }, { code: 'sidestep' }, { code: 'titchy' }, { code: 'stunty' }],
                primary: 'agility,devious', secondary: 'general',
            },
            {
                code: 'fun_hoppa', keywords: ['snotling', 'special'], quantity: 2, cost: 20000,
                move: 6, strength: 1, agility: 3, passing: 4, armour: 6,
                skills: [{ code: 'dodge' }, { code: 'titchy' }, { code: 'pogo' }, { code: 'right_stuff' }, { code: 'sidestep' }],
                primary: 'agility,devious', secondary: 'general',
            },
            {
                code: 'stilty_runna', keywords: ['snotling', 'runner'], quantity: 2, cost: 20000,
                move: 6, strength: 1, agility: 3, passing: 4, armour: 6,
                skills: [{ code: 'dodge' }, { code: 'right_stuff' }, { code: 'sidestep' }, { code: 'sprint' }, { code: 'titchy' }],
                primary: 'agility,devious', secondary: 'general',
            },
            {
                code: 'fungus_flinga', keywords: ['snotling', 'special'], quantity: 2, cost: 30000,
                move: 5, strength: 1, agility: 3, passing: 4, armour: 6,
                skills: [{ code: 'bombardier' }, { code: 'right_stuff' }, { code: 'dodge' }, { code: 'secret_weapon' }, { code: 'sidestep' }, { code: 'titchy' }, { code: 'stunty' }],
                primary: 'agility,devious,passing', secondary: 'general',
            },
            {
                code: 'pump_wagon', keywords: ['snotling', 'big_guy', 'special'], quantity: 2, cost: 100000,
                move: 5, strength: 5, agility: 5, passing: 6, armour: 9,
                skills: [{ code: 'dirty_player' }, { code: 'juggernaut' }, { code: 'mighty_blow' }, { code: 'really_stupid' }, { code: 'stand_firm' }],
                primary: 'devious,strength', secondary: 'agility,general',
            },
            {
                code: 'trained_troll', keywords: ['troll', 'big_guy'], quantity: 1, cost: 115000,
                move: 4, strength: 5, agility: 5, passing: 5, armour: 10,
                skills: [{ code: 'always_hungry' }, { code: 'mighty_blow' }, { code: 'projectile_vomit' }, { code: 'really_stupid' }, { code: 'regeneration' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,passing',
            },
        ],
    },
    tomb_kings: {
        reroll_cost: 60000,
        apothecary: false,
        players: [
            {
                code: 'skeleton_lineman', keywords: ['human', 'skeleton', 'lineman', 'undead'], quantity: 16, cost: 40000,
                move: 5, strength: 3, agility: 4, passing: 6, armour: 8,
                skills: [{ code: 'regeneration' }, { code: 'thick_skull' }],
                primary: 'general', secondary: 'agility,devious,strength',
            },
            {
                code: 'tomb_king_thrower', keywords: ['human', 'skeleton', 'thrower', 'undead'], quantity: 2, cost: 65000,
                move: 6, strength: 3, agility: 4, passing: 3, armour: 9,
                skills: [{ code: 'pass' }, { code: 'regeneration' }, { code: 'sure_hands' }, { code: 'thick_skull' }],
                primary: 'general,passing', secondary: 'agility,devious,strength',
            },
            {
                code: 'tomb_king_blitzer', keywords: ['human', 'skeleton', 'blitzer', 'undead'], quantity: 2, cost: 85000,
                move: 6, strength: 3, agility: 4, passing: 5, armour: 9,
                skills: [{ code: 'block' }, { code: 'regeneration' }, { code: 'thick_skull' }],
                primary: 'general,strength', secondary: 'agility,devious',
            },
            {
                code: 'tomb_guardian', keywords: ['human', 'big_guy', 'blocker', 'undead'], quantity: 4, cost: 115000,
                move: 4, strength: 5, agility: 5, passing: 6, armour: 10,
                skills: [{ code: 'brawler' }, { code: 'decay' }, { code: 'regeneration' }],
                primary: 'strength', secondary: 'agility,general',
            },
        ],
    },
    vampires: {
        reroll_cost: 60000,
        apothecary: true,
        players: [
            {
                code: 'thrall_lineman', keywords: ['human', 'lineman', 'thrall'], quantity: 16, cost: 40000,
                move: 6, strength: 3, agility: 3, passing: 4, armour: 8,
                skills: [],
                primary: 'general', secondary: 'agility,strength',
            },
            {
                code: 'vampire_runner', keywords: ['vampire', 'runner', 'undead'], quantity: 2, cost: 100000,
                move: 8, strength: 3, agility: 2, passing: 3, armour: 8,
                skills: [{ code: 'blood_lust', threshold: 2 }, { code: 'hypnotic_gaze' }, { code: 'regeneration' }],
                primary: 'agility,general', secondary: 'passing,strength',
            },
            {
                code: 'vampire_thrower', keywords: ['vampire', 'thrower', 'undead'], quantity: 2, cost: 110000,
                move: 6, strength: 4, agility: 2, passing: 2, armour: 9,
                skills: [{ code: 'blood_lust', threshold: 2 }, { code: 'hypnotic_gaze' }, { code: 'pass' }, { code: 'regeneration' }],
                primary: 'agility, general, passing', secondary: 'strength',
            },
            {
                code: 'vampire_blitzer', keywords: ['vampire', 'blitzer', 'undead'], quantity: 2, cost: 110000,
                move: 6, strength: 4, agility: 2, passing: 4, armour: 9,
                skills: [{ code: 'blood_lust', threshold: 3 }, { code: 'hypnotic_gaze' }, { code: 'juggernaut' }, { code: 'regeneration' }],
                primary: 'agility,general,strength', secondary: '',
            },
            {
                code: 'vargheist', keywords: ['vampire', 'big_guy', 'undead'], quantity: 1, cost: 150000,
                move: 5, strength: 5, agility: 4, passing: 6, armour: 10,
                skills: [{ code: 'blood_lust', threshold: 3 }, { code: 'claws' }, { code: 'frenzy' }, { code: 'loner', threshold: 4 }, { code: 'regeneration' }],
                primary: 'strength', secondary: 'agility,general',
            },
        ],
    },
    wood_elf: {
        reroll_cost: 50000,
        apothecary: true,
        players: [
            {
                code: 'wood_elf_lineman', keywords: ['elf', 'lineman'], quantity: 16, cost: 65000,
                move: 7, strength: 3, agility: 2, passing: 3, armour: 8,
                skills: [],
                primary: 'agility,general', secondary: 'strength',
            },
            {
                code: 'wood_elf_thrower', keywords: ['elf', 'thrower'], quantity: 2, cost: 85000,
                move: 7, strength: 3, agility: 2, passing: 2, armour: 8,
                skills: [{ code: 'pass' }, { code: 'safe_pair_of_hands' }],
                primary: 'agility,general,passing', secondary: 'strength',
            },
            {
                code: 'wood_elf_catcher', keywords: ['elf', 'catcher'], quantity: 2, cost: 90000,
                move: 8, strength: 2, agility: 2, passing: 3, armour: 8,
                skills: [{ code: 'catch' }, { code: 'dodge' }, { code: 'sprint' }],
                primary: 'agility,general', secondary: 'passing,strength',
            },
            {
                code: 'wardancer', keywords: ['elf', 'blitzer'], quantity: 2, cost: 130000,
                move: 8, strength: 3, agility: 2, passing: 3, armour: 8,
                skills: [{ code: 'block' }, { code: 'dodge' }, { code: 'leap' }],
                primary: 'agility,general', secondary: 'passing,strength',
            },
            {
                code: 'loren_forest_treeman', keywords: ['treeman', 'big_guy'], quantity: 1, cost: 120000,
                move: 2, strength: 6, agility: 5, passing: 5, armour: 11,
                skills: [{ code: 'loner', threshold: 4 }, { code: 'mighty_blow' }, { code: 'stand_firm' }, { code: 'strong_arm' }, { code: 'take_root' }, { code: 'thick_skull' }, { code: 'throw_team_mate' }],
                primary: 'strength', secondary: 'agility,general,passing',
            },
        ],
    },
};
