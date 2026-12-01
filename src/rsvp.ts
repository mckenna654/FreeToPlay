import prisma from './prisma';
import { isRole, roleLimits } from './roster';

export type RsvpResult = 'saved' | 'full' | 'role_required' | 'missing';

// The one place RSVPs are saved, for the web and Discord alike. Checking the limit and saving
// share a transaction, so two people can't both take the last spot. Someone already confirmed
// keeps their spot, "maybe" and "can't make it" never need one, and a refused change leaves
// the existing RSVP exactly as it was.
export function saveRsvp(sessionId: string, userId: string, status: string, role?: string | null): Promise<RsvpResult> {
    return prisma.$transaction(async (tx): Promise<RsvpResult> => {
        const session = await tx.gameSession.findUnique({
            where: { id: sessionId },
            select: { maxPlayers: true, tankLimit: true, healerLimit: true, dpsLimit: true,
                rsvps: { where: { status: 'CONFIRMED' }, select: { userId: true, role: true } } }
        });
        if (!session) return 'missing';
        const limits = roleLimits(session);
        // Only a confirmed place in a session with role limits has a role.
        let savedRole: string | null = null;
        if (status === 'CONFIRMED') {
            const others = session.rsvps.filter(rsvp => rsvp.userId !== userId);
            if (limits) {
                if (!isRole(role)) return 'role_required';
                if (others.filter(rsvp => rsvp.role === role).length >= limits[role]) return 'full';
                savedRole = role;
            } else if (others.length === session.rsvps.length && others.length >= session.maxPlayers) {
                return 'full';
            }
        }
        await tx.rSVP.upsert({
            where: { sessionId_userId: { sessionId, userId } },
            update: { status, role: savedRole },
            create: { sessionId, userId, status, role: savedRole }
        });
        return 'saved';
    });
}
