import { Client, GatewayIntentBits, TextChannel, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, Interaction } from 'discord.js';
import prisma from './prisma';
import { saveRsvp } from './rsvp';
import { sessionArt } from './session-utils';
import { rulesetLabel } from './activities';
import { activityDetails, isRole, Role, ROLE_LABELS, roleRoster } from './roster';
import { isWowEdition, siteName } from './edition';
import type { GameSession } from '../generated/prisma/client';

export const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

const startCleanupCron = () => {
    // Run every 10 minutes to check for expired sessions
    setInterval(async () => {
        try {
            const now = new Date();
            // 6 hours ago
            const sixHoursAgo = new Date(now.getTime() - 6 * 60 * 60 * 1000);
            
            const expiredSessions = await prisma.gameSession.findMany({
                where: {
                    startTime: { lte: sixHoursAgo },
                    discordMessageId: { not: null }
                }
            });

            if (expiredSessions.length === 0) return;

            for (const session of expiredSessions) {
                // Use the channel the post went to, in case the configured channel has changed since
                const channelId = session.discordChannelId || process.env.DISCORD_CHANNEL_ID;
                if (!channelId) continue;
                const channel = await client.channels.fetch(channelId).catch(() => null) as TextChannel | null;
                if (!channel) continue;

                // 1. Delete original active message (with buttons)
                if (session.discordMessageId) {
                    try {
                        const oldMsg = await channel.messages.fetch(session.discordMessageId);
                        if (oldMsg) await oldMsg.delete();
                    } catch (e) {
                        console.error(`Could not delete old message for session ${session.id}:`, e);
                    }
                }

                // 2. Unlink message in DB so this doesn't run again for this session
                await prisma.gameSession.update({
                    where: { id: session.id },
                    data: { discordMessageId: null }
                });

                // 3. Post 'Session Over' message
                try {
                    const embed = new EmbedBuilder()
                        .setTitle(`🏁 Session Concluded: ${session.title}`)
                        .setColor(0x64748B) // Slate 500
                        .setDescription(`The session for **${session.gameTitle}** has ended. Hope you had fun!`);

                    const overMsg = await channel.send({ embeds: [embed] });

                    // 4. Delete the 'Session Over' message after 2 hours (2 * 60 * 60 * 1000 ms)
                    setTimeout(async () => {
                        try {
                            await overMsg.delete();
                        } catch (e) {
                            console.error('Could not delete session over message:', e);
                        }
                    }, 2 * 60 * 60 * 1000).unref();
                } catch (e) {
                    console.error('Could not send session over message:', e);
                }
            }
        } catch (error) {
            console.error('Cleanup cron job error:', error);
        }
    }, 10 * 60 * 1000);
};

client.once('clientReady', () => {
    console.log(`Bot logged in as ${client.user?.tag}`);
    startCleanupCron();
});

// Without a listener, a Discord connection error would be thrown and end the whole process
client.on('error', error => console.error('Discord client error:', error));

// Handle Button Interactions. Discord calls can fail at any point, including the very first
// reply, and a rejection escaping this handler would take the website down with the bot.
export const handleInteraction = async (interaction: Interaction) => {
    if (!interaction.isButton()) return;

    const [action, sessionId] = interaction.customId.split('_');
    
    if (['confirm', 'tentative', 'decline', 'tank', 'healer', 'dps'].includes(action)) {
        try {
            await interaction.deferReply({ ephemeral: true });

            const user = await prisma.user.upsert({
                where: { id: interaction.user.id },
                update: {
                    username: interaction.user.username,
                    avatar: interaction.user.avatar ? `https://cdn.discordapp.com/avatars/${interaction.user.id}/${interaction.user.avatar}.png` : null,
                },
                create: {
                    id: interaction.user.id,
                    username: interaction.user.username,
                    avatar: interaction.user.avatar ? `https://cdn.discordapp.com/avatars/${interaction.user.id}/${interaction.user.avatar}.png` : null,
                }
            });

            const role = isRole(action.toUpperCase()) ? action.toUpperCase() as Role : null;
            const statusMap: Record<string, string> = {
                'confirm': 'CONFIRMED',
                'tentative': 'TENTATIVE',
                'decline': 'DECLINED'
            };
            const status = role ? 'CONFIRMED' : statusMap[action];

            const result = await saveRsvp(sessionId, user.id, status, role);
            if (result === 'missing') {
                await interaction.editReply('This session no longer exists.');
                return;
            }
            if (result === 'role_required') {
                await interaction.editReply('Choose Tank, Healer or DPS to join this run.');
                await updateSessionDiscordMessage(sessionId); // Replace any out-of-date buttons
                return;
            }

            const session = await prisma.gameSession.findUnique({
                where: { id: sessionId },
                include: { rsvps: true }
            });
            const roster = session && roleRoster(session);

            if (result === 'full') {
                await interaction.editReply(role && roster
                    ? `The ${ROLE_LABELS[role]} spots are full. Your current RSVP hasn’t changed. You can still choose another role or Maybe.`
                    : 'This session is full. You can still choose Tentative.');
                return;
            }

            // Re-render and update the original Discord message
            await updateSessionDiscordMessage(sessionId);

            if (!session) {
                await interaction.editReply(`✅ Your RSVP status has been updated.`);
            } else if (roster) {
                const answer = role ? `You’re in as **${ROLE_LABELS[role]}**` : status === 'TENTATIVE' ? 'You’re down as **Maybe**, which doesn’t hold a spot,' : 'You’ve **withdrawn**';
                const counts = roster.map(r => `${r.label} ${r.filled}/${r.limit}`).join(' · ');
                await interaction.editReply(`✅ ${answer} for **${session.gameTitle}**. (${counts})`);
            } else {
                const confirmedCount = session.rsvps.filter(r => r.status === 'CONFIRMED').length;
                await interaction.editReply(`✅ You have marked yourself as **${status}** for **${session.gameTitle}**. (${confirmedCount}/${session.maxPlayers} slots filled)`);
            }

        } catch (error) {
            console.error('RSVP Error:', error);
            await interaction.editReply('❌ Failed to update your RSVP status.').catch(replyError => {
                console.error('Could not tell the user their RSVP failed:', replyError);
            });
        }
    }
};
client.on('interactionCreate', handleInteraction);

type PostedSession = GameSession & { creator: { username: string }; rsvps: { status: string; role: string | null }[] };

// The post for a session: used both when it is first sent and every time it changes.
export const buildSessionMessage = (session: PostedSession) => {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const roster = roleRoster(session);
    const details = activityDetails(session);
    const confirmedCount = session.rsvps.filter(r => r.status === 'CONFIRMED').length;

    // Discord shows up to three inline fields side by side, so each group below makes one line.
    const time = `<t:${Math.floor(session.startTime.getTime() / 1000)}:F>`;
    const fields: { name: string; value: string; inline: boolean }[] = [];
    const add = (name: string, value: string, inline = true) => fields.push({ name, value, inline });
    if (roster) {
        add('Time', time, false);
        add('Faction', session.faction || 'Any');
        add('Ruleset', rulesetLabel(session.ruleset) || 'Any');
        add('Host', session.creator.username);
        if (details) add('Suggested', `${details.levels} · ${details.size}`, false);
        roster.forEach(r => add(r.label, `${r.filled}/${r.limit} filled · ${r.open} open`));
    } else {
        add('Time', time);
        add('Slots', `${confirmedCount} / ${session.maxPlayers} Filled`);
        add('Host', session.creator.username);
        if (session.faction) add('Faction', session.faction);
        const ruleset = rulesetLabel(session.ruleset);
        if (ruleset) add('Ruleset', ruleset);
    }

    const embed = new EmbedBuilder()
        .setTitle(`🎮 ${session.title}`)
        .setURL(`${baseUrl}/sessions/${session.id}`)
        .setColor(0x0F172A) // Slate 900
        .setDescription(`**${session.gameTitle}**\n\n${session.description}`)
        .addFields(fields);
    // The WoW edition belongs to whichever community hosts it, so its posts carry that community's
    // name (COMMUNITY_NAME, or "WoW Run Calendar") instead of the FreeToPlay logo.
    if (isWowEdition()) embed.setFooter({ text: siteName() });
    else embed.setThumbnail('https://github.com/mckenna654/FreeToPlay/raw/main/public/small-logo.png');

    const cover = sessionArt(session);
    if (cover) embed.setImage(cover);

    const button = (action: string, label: string, style: ButtonStyle) =>
        new ButtonBuilder().setCustomId(`${action}_${session.id}`).setLabel(label).setStyle(style);
    const dashboard = new ButtonBuilder().setLabel('Web Dashboard').setStyle(ButtonStyle.Link).setURL(baseUrl);
    const row = (...buttons: ButtonBuilder[]) => new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons);

    // Discord allows five buttons in a row, so the role buttons leave the link on a second one.
    const components = roster
        ? [row(button('tank', 'Tank', ButtonStyle.Primary), button('healer', 'Healer', ButtonStyle.Success), button('dps', 'DPS', ButtonStyle.Primary),
            button('tentative', 'Maybe', ButtonStyle.Secondary), button('decline', 'Withdraw', ButtonStyle.Danger)), row(dashboard)]
        : [row(button('confirm', 'Join (Confirmed)', ButtonStyle.Success), button('tentative', 'Tentative', ButtonStyle.Secondary),
            button('decline', 'Decline', ButtonStyle.Danger), dashboard)];

    return { embeds: [embed], components };
};

export const notifyNewSession = async (session: PostedSession, channelId: string) => {
    try {
        const channel = await client.channels.fetch(channelId) as TextChannel;
        if (channel) {
            const message = await channel.send(buildSessionMessage(session));
            return message.id;
        }
    } catch (error) {
        console.error('Failed to send Discord notification:', error);
        return null;
    }
};

export const updateSessionDiscordMessage = async (sessionId: string) => {
    try {
        const session = await prisma.gameSession.findUnique({
            where: { id: sessionId },
            include: { creator: true, rsvps: true }
        });

        if (!session || !session.discordChannelId || !session.discordMessageId) return;

        const channel = await client.channels.fetch(session.discordChannelId).catch(() => null) as TextChannel | null;
        if (!channel) return;

        const message = await channel.messages.fetch(session.discordMessageId).catch(() => null);
        if (!message) return;

        await message.edit(buildSessionMessage(session));
    } catch (error) {
        console.error(`Failed to update Discord message for session ${sessionId}:`, error);
    }
};

export const notifySessionCancelled = async (session: { title: string; gameTitle: string; creatorName: string }, channelId: string, messageId: string | null) => {
    try {
        const channel = await client.channels.fetch(channelId) as TextChannel;
        if (channel) {
            if (messageId) {
                try {
                    const oldMessage = await channel.messages.fetch(messageId);
                    if (oldMessage) {
                        await oldMessage.delete();
                    }
                } catch (e) {
                    console.error('Could not delete original session message:', e);
                }
            }
            
            const embed = new EmbedBuilder()
                .setTitle(`❌ Event Cancelled: ${session.title}`)
                .setColor(0xE11D48) // Rose 600
                .setDescription(`The session for **${session.gameTitle}** hosted by **${session.creatorName}** has been cancelled.`);
            
            const cancelMsg = await channel.send({ embeds: [embed] });

            // Delete the cancellation message after 2 hours
            setTimeout(async () => {
                try {
                    await cancelMsg.delete();
                } catch (e) {
                    console.error('Could not delete cancellation message:', e);
                }
            }, 2 * 60 * 60 * 1000).unref();
        }
    } catch (error) {
        console.error('Failed to send cancellation notification:', error);
    }
};
