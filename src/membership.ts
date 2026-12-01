import { REST, Routes } from 'discord.js';

import { isWowEdition } from './edition';

// Who may use the website: members of DISCORD_GUILD_ID, looked up with the bot's token.
// Discord's reference lists no privileged intent for looking up one member by ID.
export type Membership = 'member' | 'not_member' | 'unavailable';

// Kept on an object so tests can stand in for Discord.
export const discordApi = {
    async getMember(guildId: string, userId: string): Promise<unknown> {
        return new REST().setToken(process.env.DISCORD_BOT_TOKEN as string).get(Routes.guildMember(guildId, userId));
    }
};

// The WoW edition is always members-only. The original becomes members-only once a server is set.
export const membersOnly = () => isWowEdition() || !!process.env.DISCORD_GUILD_ID?.trim();

// Short, so someone who joins or leaves the server is noticed within a minute.
const cache = new Map<string, { result: Membership; expires: number }>();
export const clearMembershipCache = () => cache.clear();

export async function checkMembership(userId: string): Promise<Membership> {
    const guildId = process.env.DISCORD_GUILD_ID?.trim();
    // Without a server to check against, nobody gets in.
    if (!guildId) {
        console.error('DISCORD_GUILD_ID is not set, so the website is closed to everyone.');
        return 'unavailable';
    }
    const key = `${guildId}:${userId}`;
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) return cached.result;
    const remember = (result: Membership, milliseconds: number) => {
        cache.set(key, { result, expires: Date.now() + milliseconds });
        return result;
    };
    try {
        await discordApi.getMember(guildId, userId);
        return remember('member', 60_000);
    } catch (error) {
        // Discord's "Unknown Member" and "Unknown User". Anything else means we couldn't check.
        const code = (error as { code?: unknown }).code;
        if (code === 10007 || code === 10013) return remember('not_member', 10_000);
        console.error('Could not check Discord server membership:', error);
        return 'unavailable';
    }
}
