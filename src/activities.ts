// The local activity catalogue: only what Blizzard has published for WoW: Forever.
// Anything else, including returning dungeons, is entered as a custom title.
// Dungeons: https://worldofwarcraft.blizzard.com/news/24301455 (20 October 2026)
// Raids:    https://worldofwarcraft.blizzard.com/news/24303009 (20 October 2026)
// Factions and rulesets: https://worldofwarcraft.blizzard.com/news/24302070 (22 October 2026)

export const ACTIVITY_TYPES = { DUNGEON: 'Dungeon', RAID: 'Raid', PVP: 'PvP', CUSTOM: 'Custom' } as const;
export type ActivityType = keyof typeof ACTIVITY_TYPES;

export const FACTIONS = ['Alliance', 'Horde'];
export const RULESETS = ['Normal', 'PvP', 'Roleplay', 'Roleplay PvP', 'Hardcore'];
// How each ruleset reads on the site and in Discord: the short names players use.
// Saved runs keep Blizzard's names above, so nothing in the database changes.
const RULESET_LABELS: Record<string, string> = { Normal: 'PvE', PvP: 'PvP', Roleplay: 'RP-PvE', 'Roleplay PvP': 'RP-PvP', Hardcore: 'Hardcore' };
export const rulesetLabel = (ruleset: string | null | undefined) => (ruleset ? (Object.hasOwn(RULESET_LABELS, ruleset) ? RULESET_LABELS[ruleset] : ruleset) : null);

// Each faction's crest, shown on the run's picture so the faction stands out at a glance.
// Linked from Blizzard's own icon host, like the activity pictures below.
const FACTION_CRESTS: Record<string, string> = {
    Alliance: 'https://render.worldofwarcraft.com/us/icons/56/ui_allianceicon.jpg',
    Horde: 'https://render.worldofwarcraft.com/us/icons/56/ui_hordeicon.jpg'
};
export const factionCrest = (faction: string | null | undefined) => (faction && Object.hasOwn(FACTION_CRESTS, faction) ? FACTION_CRESTS[faction] : null);

export interface Activity { id: string; type: ActivityType; name: string; minLevel: number; maxLevel: number; groupSize: number; image: string }

// Each picture is the first screenshot under that dungeon or raid in the Blizzard posts above.
// They are linked, not copied into this repo: Discord fetches them itself, and BASE_URL may be members-only.
const media = (path: string) => `https://bnetcmsus-a.akamaihd.net/cms/content_entry_media/${path}.png`;
const dungeon = (id: string, name: string, minLevel: number, maxLevel: number, image: string): Activity => ({ id, type: 'DUNGEON', name, minLevel, maxLevel, groupSize: 5, image: media(image) });
const raid = (id: string, name: string, groupSize: number, image: string): Activity => ({ id, type: 'RAID', name, minLevel: 60, maxLevel: 60, groupSize, image: media(image) });

export const activities: Activity[] = [
    dungeon('hall-of-thanes', 'Hall of Thanes', 13, 18, 'XRAT25OFDIIQ1792014832498'),
    dungeon('ruins-of-lordaeron', 'Ruins of Lordaeron', 15, 20, 'GTBUD9QLE3XW1792014833094'),
    dungeon('excavation-site', 'Excavation Site', 24, 29, 'TFBBUPOTALTZ1792014832338'),
    dungeon('city-of-dalaran', 'City of Dalaran', 28, 33, 'ha/HARQTHBQCYMR1792014060266'),
    dungeon('the-drowned-city', 'The Drowned City', 35, 40, 'IM7F57KLDDNN1792014830908'),
    dungeon('krol-dok-stronghold', 'Krol’dok Stronghold', 40, 45, '8K0OPATZI1MN1792014832735'),
    dungeon('alcaz-prison', 'Alcaz Prison', 48, 53, 'QBF73F8ILIWZ1792014830857'),
    dungeon('blackmaw-hold', 'Blackmaw Hold', 55, 60, 'LXIRE6TZL7KF1792014830769'),
    dungeon('shapers-terrace', 'Shaper’s Terrace', 58, 60, 'N8SVJYXN9MAU1792014833421'),
    raid('barrow-deeps', 'Barrow Deeps', 10, 'GDL98CW02PR11792099110823'),
    raid('hyjal-summit', 'Hyjal Summit', 20, 'DLD9HJ9TBB2B1792099111008'),
    raid('onyxias-lair', 'Onyxia’s Lair', 40, 'yx/YXLZY2IB88LB1792099381075')
];

// People type a plain apostrophe where Blizzard prints a curly one.
const plain = (name: string) => name.toLowerCase().replace(/’/g, "'").trim();

export const findActivity = (type: string, name: string) => activities.find(a => a.type === type && plain(a.name) === plain(name));
export const activityById = (id: string | null | undefined) => activities.find(a => a.id === id);
export const levelLabel = (a: Activity) => a.minLevel === a.maxLevel ? `Level ${a.minLevel}` : `Levels ${a.minLevel}–${a.maxLevel}`;
