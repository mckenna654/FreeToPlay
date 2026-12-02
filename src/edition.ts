// One codebase, two editions, chosen per install with the EDITION setting.
// Unset, it is the original FreeToPlay: any game, one player limit, open to anyone who signs in.
// EDITION=wow is a WoW: Forever run calendar any Discord community can host: an activity list,
// faction and ruleset, role limits on dungeons and raids, and a website for members of one
// Discord server only.
// Sessions themselves carry what they need, so a session shows and behaves the same in both.
export const isWowEdition = () => process.env.EDITION?.trim().toLowerCase() === 'wow';

// The name a WoW install goes by when COMMUNITY_NAME is not set.
export const WOW_DEFAULT_NAME = 'WoW Run Calendar';

// COMMUNITY_NAME, or '' when unset.
export const communityName = () => process.env.COMMUNITY_NAME?.trim() || '';

// The product's own name: the footer credit, and the install's name when COMMUNITY_NAME is unset.
export const editionName = () => isWowEdition() ? WOW_DEFAULT_NAME : 'FreeToPlay';

// The install's name for page titles, the sidebar and Discord posts.
export const siteName = () => communityName() || editionName();

// "the Bedtime Raiders Discord server", or "our Discord server" without a name.
// A name that already starts with "The" is not given a second one.
export const communityServer = () => {
    const name = communityName();
    if (!name) return 'our Discord server';
    return `${/^the\s/i.test(name) ? name : 'the ' + name} Discord server`;
};
