import { activityById, levelLabel } from './activities';

export const ROLES = ['TANK', 'HEALER', 'DPS'] as const;
export type Role = typeof ROLES[number];
export const ROLE_LABELS: Record<Role, string> = { TANK: 'Tank', HEALER: 'Healer', DPS: 'DPS' };
export const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

type Limits = { tankLimit: number | null; healerLimit: number | null; dpsLimit: number | null };

// Dungeons and raids have a limit for each role. PvP, custom and older sessions have none,
// and only use maxPlayers.
export function roleLimits(session: Limits): Record<Role, number> | null {
    const { tankLimit, healerLimit, dpsLimit } = session;
    if (tankLimit === null || healerLimit === null || dpsLimit === null) return null;
    return { TANK: tankLimit, HEALER: healerLimit, DPS: dpsLimit };
}

export function roleRoster(session: Limits & { rsvps: { status: string; role: string | null }[] }) {
    const limits = roleLimits(session);
    return limits && ROLES.map(role => {
        const filled = session.rsvps.filter(r => r.status === 'CONFIRMED' && r.role === role).length;
        return { role, label: ROLE_LABELS[role], limit: limits[role], filled, open: Math.max(0, limits[role] - filled) };
    });
}

// The level range and group size, where the catalogue knows them.
export function activityDetails(session: { activityId: string | null }) {
    const activity = activityById(session.activityId);
    return activity ? { levels: levelLabel(activity), size: `${activity.groupSize} players` } : null;
}
