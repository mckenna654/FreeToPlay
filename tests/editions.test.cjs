// One codebase, two editions. This file runs the original edition with a Discord server set,
// which no other test file does. tests/app.test.cjs covers the original as it has always run,
// and tests/wow.test.cjs covers EDITION=wow.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startFixture } = require('./support.cjs');

let fixture;
before(async () => { fixture = await startFixture({ DISCORD_GUILD_ID: 'fixture-guild' }); });
after(async () => { if (fixture) await fixture.close(); });

const get = (url, user) => fetch(fixture.baseUrl + url, { redirect: 'manual', headers: user ? { 'x-test-user': user } : {} });
const post = (url, data, user = 'alex') => fetch(fixture.baseUrl + url, {
    method: 'POST', redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-test-user': user },
    body: new URLSearchParams(data)
});
const rsvpOf = (sessionId, userId) => fixture.prisma.rSVP.findUnique({ where: { sessionId_userId: { sessionId, userId } } });

test('the original edition keeps the game form, and WoW fields sent to it do nothing', async () => {
    const form = await (await get('/sessions/new', 'alex')).text();
    for (const expected of ['IGDB search or enter your own', 'What are we playing?', 'name="maxPlayers"', 'FreeToPlay']) assert.ok(form.includes(expected), expected);
    for (const absent of ['activity-catalogue', 'name="faction"', 'name="hostRole"', 'Bedtime Raiders']) assert.ok(!form.includes(absent), absent);

    const response = await post('/sessions', { title: 'Game night', gameTitle: 'Hall of Thanes', maxPlayers: '4', date: '2035-01-01', time: '20:00',
        startTimeIso: '2035-01-01T09:00:00.000Z', description: '', activityType: 'DUNGEON', faction: 'Horde', ruleset: 'PvP', tankLimit: '1', healerLimit: '1', dpsLimit: '3', hostRole: 'NONE' });
    assert.equal(response.status, 302);
    const saved = await fixture.prisma.gameSession.findUnique({ where: { id: response.headers.get('location').split('/').pop() }, include: { rsvps: true } });
    assert.deepEqual([saved.activityType, saved.activityId, saved.faction, saved.ruleset, saved.tankLimit, saved.healerLimit, saved.dpsLimit], [null, null, null, null, null, null, null]);
    assert.equal(saved.maxPlayers, 4);
    assert.deepEqual(saved.rsvps.map(r => [r.userId, r.status, r.role]), [['alex', 'CONFIRMED', null]]);
});

test('setting a Discord server makes the original edition members-only too', async () => {
    for (const [user, status] of [[null, 401], ['outsider', 403], ['alex', 200]]) {
        for (const url of ['/', '/sessions/bug-hunt', '/sessions/bug-hunt/calendar.ics', '/api/games/search?q=halo']) {
            assert.equal((await get(url, user)).status, status, `${user} ${url}`);
        }
    }
    assert.equal((await post('/sessions/bug-hunt/rsvp', { status: 'CONFIRMED' }, 'outsider')).status, 403);
    assert.equal(await rsvpOf('bug-hunt', 'outsider'), null);
});

test('a session with role limits behaves the same whichever edition shows it', async () => {
    const { saveRsvp } = require('../dist/src/rsvp');
    await fixture.prisma.gameSession.create({ data: { id: 'shared-run', title: 'Made in the WoW edition', gameTitle: 'Hall of Thanes', description: '',
        activityType: 'DUNGEON', activityId: 'hall-of-thanes', faction: 'Alliance', ruleset: 'Normal', maxPlayers: 5, tankLimit: 1, healerLimit: 1, dpsLimit: 3,
        creatorId: 'alex', startTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3), rsvps: { create: { userId: 'alex', status: 'CONFIRMED', role: 'TANK' } } } });
    const page = await (await get('/sessions/shared-run', 'sam')).text();
    for (const expected of ['name="role"', 'Levels 13–18', 'Alliance', 'Withdraw']) assert.ok(page.includes(expected), expected);
    assert.ok(page.includes('<img src="https://render.worldofwarcraft.com/us/icons/56/ui_allianceicon.jpg"'), 'the faction crest shows here too');
    assert.ok(!(await (await get('/sessions/bug-hunt', 'sam')).text()).includes('class="faction-badge'), 'a game session has no faction crest');
    assert.equal(await saveRsvp('shared-run', 'sam', 'CONFIRMED'), 'role_required');
    assert.equal(await saveRsvp('shared-run', 'sam', 'CONFIRMED', 'TANK'), 'full');
    assert.equal(await saveRsvp('shared-run', 'sam', 'CONFIRMED', 'DPS'), 'saved');
});

test('the original edition keeps its FreeToPlay name, wordmark, Discord logo and calendar file name', async () => {
    const { buildSessionMessage } = require('../dist/src/bot');
    const named = async () => {
        const html = await (await get('/', 'alex')).text();
        return { html, title: html.match(/<title>([^<]*)<\/title>/)[1], footer: html.match(/<footer class="site-footer"><span>([^<]*)<\/span>/)[1] };
    };
    try {
        let lobby = await named();
        assert.equal(lobby.title, 'The lobby · FreeToPlay');
        assert.equal(lobby.footer, 'FreeToPlay');
        assert.ok(lobby.html.includes('FREE<span>TO</span>PLAY'));
        assert.ok(!lobby.html.includes('WoW Run Calendar'));
        // A community name works as it did before the WoW edition was made generic.
        process.env.COMMUNITY_NAME = 'Game Night Crew';
        lobby = await named();
        assert.equal(lobby.title, 'The lobby · Game Night Crew');
        assert.equal(lobby.footer, 'Game Night Crew · FreeToPlay');
        assert.ok(lobby.html.includes('FREE<span>TO</span>PLAY'));

        const session = await fixture.prisma.gameSession.findUnique({ where: { id: 'bug-hunt' }, include: { creator: true, rsvps: true } });
        const embed = buildSessionMessage(session).embeds[0].toJSON();
        assert.equal(embed.thumbnail.url, 'https://github.com/mckenna654/FreeToPlay/raw/main/public/small-logo.png');
        assert.equal(embed.footer, undefined);
        assert.equal((await get('/sessions/bug-hunt/calendar.ics', 'alex')).headers.get('content-disposition'), 'attachment; filename="freetoplay-session.ics"');
    } finally {
        process.env.COMMUNITY_NAME = '';
    }
});
