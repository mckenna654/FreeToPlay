// One codebase, two editions, chosen per install with the EDITION setting.
// Unset, it is the original FreeToPlay: any game, one player limit, open to anyone who signs in.
// EDITION=wow is the WoW: Forever run calendar: an activity list, faction and ruleset, role
// limits on dungeons and raids, and a website for members of one Discord server only.
// Sessions themselves carry what they need, so a session shows and behaves the same in both.
export const isWowEdition = () => process.env.EDITION?.trim().toLowerCase() === 'wow';
