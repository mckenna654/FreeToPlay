// The local activity catalogue: only what Blizzard has published for WoW: Forever.
// Anything else, including returning dungeons, is entered as a custom title.
// Dungeons: https://worldofwarcraft.blizzard.com/news/24301455 (20 October 2026)
// Raids:    https://worldofwarcraft.blizzard.com/news/24303009 (20 October 2026)
// Factions and rulesets: https://worldofwarcraft.blizzard.com/news/24302070 (22 October 2026)

export const ACTIVITY_TYPES = { DUNGEON: 'Dungeon', RAID: 'Raid', PVP: 'PvP', CUSTOM: 'Custom' } as const;
export type ActivityType = keyof typeof ACTIVITY_TYPES;

export const FACTIONS = ['Alliance', 'Horde'];
export const RULESETS = ['Normal', 'PvP', 'Roleplay', 'Roleplay PvP', 'Hardcore'];

export interface Activity { id: string; type: ActivityType; name: string; minLevel: number; maxLevel: number; groupSize: number }

const dungeon = (id: string, name: string, minLevel: number, maxLevel: number): Activity => ({ id, type: 'DUNGEON', name, minLevel, maxLevel, groupSize: 5 });
const raid = (id: string, name: string, groupSize: number): Activity => ({ id, type: 'RAID', name, minLevel: 60, maxLevel: 60, groupSize });

export const activities: Activity[] = [
    dungeon('hall-of-thanes', 'Hall of Thanes', 13, 18),
    dungeon('ruins-of-lordaeron', 'Ruins of Lordaeron', 15, 20),
    dungeon('excavation-site', 'Excavation Site', 24, 29),
    dungeon('city-of-dalaran', 'City of Dalaran', 28, 33),
    dungeon('the-drowned-city', 'The Drowned City', 35, 40),
    dungeon('krol-dok-stronghold', 'Krol’dok Stronghold', 40, 45),
    dungeon('alcaz-prison', 'Alcaz Prison', 48, 53),
    dungeon('blackmaw-hold', 'Blackmaw Hold', 55, 60),
    dungeon('shapers-terrace', 'Shaper’s Terrace', 58, 60),
    raid('barrow-deeps', 'Barrow Deeps', 10),
    raid('hyjal-summit', 'Hyjal Summit', 20),
    raid('onyxias-lair', 'Onyxia’s Lair', 40)
];

// People type a plain apostrophe where Blizzard prints a curly one.
const plain = (name: string) => name.toLowerCase().replace(/’/g, "'").trim();

export const findActivity = (type: string, name: string) => activities.find(a => a.type === type && plain(a.name) === plain(name));
export const activityById = (id: string | null | undefined) => activities.find(a => a.id === id);
export const levelLabel = (a: Activity) => a.minLevel === a.maxLevel ? `Level ${a.minLevel}` : `Levels ${a.minLevel}–${a.maxLevel}`;
