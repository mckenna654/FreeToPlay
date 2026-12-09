// The WoW edition (EDITION=wow): activity catalogue, role caps, the Discord server gate,
// and sessions saved before the upgrade.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { startFixture, createDatabase } = require('./support.cjs');

let fixture, saveRsvp, handleInteraction, buildSessionMessage, discordApi;
before(async () => {
    fixture = await startFixture({ EDITION: 'wow', DISCORD_GUILD_ID: 'fixture-guild', COMMUNITY_NAME: 'Bedtime Raiders' });
    ({ saveRsvp } = require('../dist/src/rsvp'));
    ({ handleInteraction, buildSessionMessage } = require('../dist/src/bot'));
    ({ discordApi } = require('../dist/src/membership'));
});
after(async () => { if (fixture) await fixture.close(); });

const get = (url, user) => fetch(fixture.baseUrl + url, { redirect: 'manual', headers: user ? { 'x-test-user': user } : {} });
const post = (url, data, user = 'alex') => fetch(fixture.baseUrl + url, {
    method: 'POST', redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', ...(user ? { 'x-test-user': user } : {}) },
    body: new URLSearchParams(data)
});
const rsvpOf = (sessionId, userId) => fixture.prisma.rSVP.findUnique({ where: { sessionId_userId: { sessionId, userId } } });
const run = (overrides = {}) => ({
    activityType: 'DUNGEON', gameTitle: 'Hall of Thanes', title: 'Thanes tonight', description: '',
    faction: 'Alliance', ruleset: 'Normal', date: '2035-01-01', time: '20:00', startTimeIso: '2035-01-01T09:00:00.000Z',
    tankLimit: '1', healerLimit: '1', dpsLimit: '3', maxPlayers: '', hostRole: 'NONE', ...overrides
});
const create = async (overrides, user = 'alex') => {
    const response = await post('/sessions', run(overrides), user);
    assert.equal(response.status, 302, await response.clone().text());
    const id = response.headers.get('location').split('/').pop();
    return fixture.prisma.gameSession.findUnique({ where: { id }, include: { creator: true, rsvps: true } });
};
const refused = async (overrides, message) => {
    const count = await fixture.prisma.gameSession.count();
    const response = await post('/sessions', run(overrides));
    assert.equal(response.status, 400, message);
    assert.ok((await response.text()).includes(message), message);
    assert.equal(await fixture.prisma.gameSession.count(), count);
};
const click = async (customId, userId) => {
    const replies = [];
    await handleInteraction({
        isButton: () => true, customId, user: { id: userId, username: userId, avatar: null },
        deferReply: async () => {}, editReply: async message => { replies.push(message); }
    });
    return replies[0];
};

test('the catalogue holds the published dungeons and raids', () => {
    const { activities } = require('../dist/src/activities');
    assert.equal(activities.filter(a => a.type === 'DUNGEON').length, 9);
    assert.ok(activities.filter(a => a.type === 'DUNGEON').every(a => a.groupSize === 5));
    assert.deepEqual(activities.filter(a => a.type === 'RAID').map(a => [a.name, a.groupSize]), [['Barrow Deeps', 10], ['Hyjal Summit', 20], ['Onyxia’s Lair', 40]]);
});

test('the WoW edition shows the activity form, not the game search', async () => {
    const form = await (await get('/sessions/new', 'alex')).text();
    for (const expected of ['id="activity-catalogue"', 'Hall of Thanes', 'name="faction"', 'name="ruleset"', 'name="hostRole"', 'Bedtime Raiders']) assert.ok(form.includes(expected), expected);
    assert.ok(!form.includes('IGDB'));
    assert.equal((await get('/api/games/search?q=halo', null)).status, 401);
});

test('a catalogue dungeon saves its details, and the host can organise without a spot', async () => {
    const session = await create({ gameTitle: 'hall of thanes', maxPlayers: '40' });
    assert.equal(session.gameTitle, 'Hall of Thanes');
    assert.equal(session.activityId, 'hall-of-thanes');
    assert.deepEqual([session.tankLimit, session.healerLimit, session.dpsLimit, session.maxPlayers], [1, 1, 3, 5]);
    assert.deepEqual([session.faction, session.ruleset], ['Alliance', 'Normal']);
    assert.equal(session.rsvps.length, 0);
    const page = await (await get('/sessions/' + session.id, 'alex')).text();
    for (const expected of ['Alliance', 'PvE', 'Levels 13–18', 'Tank', 'Healer', 'DPS', 'Withdraw', '0 of 1', '0 of 3']) assert.ok(page.includes(expected), expected);
});

test('raid size comes from the catalogue, and custom activities are allowed', async () => {
    await refused({ activityType: 'RAID', gameTitle: 'Barrow Deeps' }, 'Barrow Deeps is a 10-player run');
    const raid = await create({ activityType: 'RAID', gameTitle: 'Barrow Deeps', tankLimit: '2', healerLimit: '3', dpsLimit: '5', hostRole: 'HEALER' });
    assert.equal(raid.maxPlayers, 10);
    assert.deepEqual(raid.rsvps.map(r => [r.userId, r.status, r.role]), [['alex', 'CONFIRMED', 'HEALER']]);

    const custom = await create({ activityType: 'DUNGEON', gameTitle: 'The Deadmines', hostRole: 'DPS' });
    assert.equal(custom.activityId, null);
    const pvp = await create({ activityType: 'PVP', gameTitle: 'World PvP night', maxPlayers: '2', hostRole: 'PLAYER' });
    assert.deepEqual([pvp.tankLimit, pvp.maxPlayers, pvp.rsvps[0].role], [null, 2, null]);
});

test('the form rejects missing faction, ruleset, role choice and impossible rosters', async () => {
    await refused({ faction: '' }, 'Choose a faction.');
    await refused({ ruleset: 'Seasonal' }, 'Choose a ruleset.');
    await refused({ hostRole: '' }, 'Choose your role');
    await refused({ activityType: 'NOPE' }, 'Choose an activity type.');
    await refused({ tankLimit: '0', hostRole: 'TANK', dpsLimit: '4' }, 'There are no Tank spots');
    await refused({ dpsLimit: '-1' }, 'whole numbers');
});

test('each role is capped on the web, and a refused switch keeps the existing spot', async () => {
    const { id } = await create({ hostRole: 'TANK' });
    const url = `/sessions/${id}/rsvp`;
    assert.equal((await post(url, { role: 'HEALER' }, 'sam')).headers.get('location'), `/sessions/${id}`);

    // Tank is taken: a newcomer is refused, and so is the healer trying to switch.
    assert.equal((await post(url, { role: 'TANK' }, 'jules')).headers.get('location'), `/sessions/${id}?error=role_full`);
    assert.equal(await rsvpOf(id, 'jules'), null);
    const beforeSwitch = await rsvpOf(id, 'sam');
    assert.equal((await post(url, { role: 'TANK' }, 'sam')).headers.get('location'), `/sessions/${id}?error=role_full`);
    assert.deepEqual(await rsvpOf(id, 'sam'), beforeSwitch);
    assert.ok((await (await get(`/sessions/${id}?error=role_full`, 'sam')).text()).includes('That role is full'));

    // The old way of confirming has no role, so it can't be used to get round the caps.
    assert.equal((await post(url, { status: 'CONFIRMED' }, 'jules')).headers.get('location'), `/sessions/${id}?error=role`);
    assert.equal(await rsvpOf(id, 'jules'), null);

    // Maybe reserves nothing, and gives up a spot already held. One RSVP per person throughout.
    await post(url, { status: 'TENTATIVE' }, 'sam');
    assert.deepEqual([(await rsvpOf(id, 'sam')).status, (await rsvpOf(id, 'sam')).role], ['TENTATIVE', null]);
    await post(url, { role: 'HEALER' }, 'jules');
    assert.equal((await rsvpOf(id, 'jules')).role, 'HEALER');
    await post(url, { role: 'DPS' }, 'jules');
    await post(url, { status: 'DECLINED' }, 'jules');
    assert.equal((await rsvpOf(id, 'jules')).status, 'DECLINED');
    assert.equal(await fixture.prisma.rSVP.count({ where: { sessionId: id, userId: 'jules' } }), 1);
});

test('web and Discord share the same limits, including a race for the last spot', async () => {
    const { id } = await create();
    const results = await Promise.all(['sam', 'jules', 'morgan'].map(user => saveRsvp(id, user, 'CONFIRMED', 'TANK')));
    assert.deepEqual([...results].sort(), ['full', 'full', 'saved']);

    const other = await create();
    await post(`/sessions/${other.id}/rsvp`, { role: 'TANK' }, 'sam');
    assert.match(await click('healer_' + other.id, 'jules'), /Healer/);
    assert.match(await click('tank_' + other.id, 'jules'), /Tank spots are full/);
    assert.equal((await rsvpOf(other.id, 'jules')).role, 'HEALER');
    assert.match(await click('confirm_' + other.id, 'morgan'), /Tank, Healer or DPS/);
    assert.equal(await rsvpOf(other.id, 'morgan'), null);
    await click('tentative_' + other.id, 'jules');
    assert.equal((await rsvpOf(other.id, 'jules')).status, 'TENTATIVE');
    await click('decline_' + other.id, 'jules');
    assert.equal((await rsvpOf(other.id, 'jules')).status, 'DECLINED');
});

test('Discord posts show role counts and the right buttons for old and new sessions', async () => {
    const labels = message => message.components.flatMap(row => row.toJSON().components.map(c => c.label));
    const session = await create({ hostRole: 'TANK' });
    const message = buildSessionMessage(session);
    assert.deepEqual(labels(message), ['Tank', 'Healer', 'DPS', 'Maybe', 'Withdraw', 'Web Dashboard']);
    assert.ok(message.components.every(row => row.toJSON().components.length <= 5));
    const fields = Object.fromEntries(message.embeds[0].toJSON().fields.map(f => [f.name, f.value]));
    assert.equal(fields.Tank, '1/1 filled · 0 open');
    assert.equal(fields.DPS, '0/3 filled · 3 open');
    assert.equal(fields.Faction, 'Alliance');
    assert.equal(fields.Ruleset, 'PvE', 'the ruleset by its short name');

    const old = await fixture.prisma.gameSession.findUnique({ where: { id: 'bug-hunt' }, include: { creator: true, rsvps: true } });
    assert.deepEqual(labels(buildSessionMessage(old)), ['Join (Confirmed)', 'Tentative', 'Decline', 'Web Dashboard']);
});

test('listed dungeons and raids show Blizzard\'s picture of them; custom runs and other hosts get none', async () => {
    const { activities } = require('../dist/src/activities');
    assert.ok(activities.every(a => /^https:\/\/bnetcmsus-a\.akamaihd\.net\/cms\/content_entry_media\/[\w/]+\.png$/.test(a.image)), 'every entry has a Blizzard picture');
    assert.equal(new Set(activities.map(a => a.image)).size, activities.length, 'no two entries share a picture');
    const image = message => message.embeds[0].toJSON().image?.url;
    const thanes = activities.find(a => a.id === 'hall-of-thanes').image;

    // A posted picture from another host is still dropped; the catalogue picks the picture.
    const dungeon = await create({ imageUrl: 'https://evil.example/x.png' });
    assert.equal(dungeon.gameCoverUrl, null);
    assert.equal(image(buildSessionMessage(dungeon)), thanes);
    const page = await (await get('/sessions/' + dungeon.id, 'alex')).text();
    assert.ok(page.includes(`src="${thanes}"`));
    assert.ok(!page.includes('evil.example'));
    assert.ok((await (await get('/', 'alex')).text()).includes(`src="${thanes}"`), 'the lobby ticket shows it too');

    const raid = await create({ activityType: 'RAID', gameTitle: 'Onyxia’s Lair', tankLimit: '2', healerLimit: '10', dpsLimit: '28' });
    assert.equal(image(buildSessionMessage(raid)), activities.find(a => a.id === 'onyxias-lair').image);

    const custom = await create({ gameTitle: 'The Deadmines' });
    assert.equal(image(buildSessionMessage(custom)), undefined);
    assert.ok(!(await (await get('/sessions/' + custom.id, 'alex')).text()).includes('akamaihd'));

    // Sessions from the original edition keep their IGDB cover.
    const cover = 'https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg';
    const old = await fixture.prisma.gameSession.update({ where: { id: 'bug-hunt' }, data: { gameCoverUrl: cover }, include: { creator: true, rsvps: true } });
    assert.equal(image(buildSessionMessage(old)), cover.replace('t_cover_big', 't_1080p'));
    await fixture.prisma.gameSession.update({ where: { id: 'bug-hunt' }, data: { gameCoverUrl: null } });
    assert.ok((await (await get('/sessions/new', 'alex')).text()).includes('"image":"' + thanes + '"'), 'the form preview knows the pictures');
});

test('each run shows its faction\'s crest and ruleset on its picture, in the lobby, on its page and in the form preview', async () => {
    const crests = { Alliance: 'https://render.worldofwarcraft.com/us/icons/56/ui_allianceicon.jpg', Horde: 'https://render.worldofwarcraft.com/us/icons/56/ui_hordeicon.jpg' };
    const badge = (faction, ruleset) => `<span class="faction-badge is-${faction.toLowerCase()}"><img src="${crests[faction]}" alt="" width="28" height="28">${faction}<span class="badge-ruleset">${ruleset}</span></span>`;
    // A day before the other new runs, so it makes the lobby's next four.
    const horde = await create({ date: '2034-12-31', startTimeIso: '2034-12-31T09:00:00.000Z', activityType: 'RAID', gameTitle: 'Hyjal Summit', title: 'Hyjal for the Horde', faction: 'Horde', ruleset: 'Roleplay PvP', tankLimit: '2', healerLimit: '5', dpsLimit: '13' });
    const alliance = await create({ faction: 'Alliance' });
    const custom = await create({ gameTitle: 'The Deadmines', faction: 'Horde', ruleset: 'Hardcore' });
    assert.equal(horde.ruleset, 'Roleplay PvP', 'runs still save Blizzard\'s name for the ruleset');

    const hordePage = await (await get('/sessions/' + horde.id, 'alex')).text();
    assert.ok(hordePage.includes(badge('Horde', 'RP-PvP')), 'the Horde crest and RP-PvP on the event page');
    assert.ok(hordePage.includes('<span>RP-PvP</span>') && !hordePage.includes('Roleplay PvP'), 'the tags use the short name too');
    assert.ok(!hordePage.includes(crests.Alliance));
    const alliancePage = await (await get('/sessions/' + alliance.id, 'alex')).text();
    assert.ok(alliancePage.includes(badge('Alliance', 'PvE')), 'a Normal run reads as PvE');
    assert.ok(!alliancePage.includes(crests.Horde));
    assert.ok((await (await get('/sessions/' + custom.id, 'alex')).text()).includes(badge('Horde', 'Hardcore')), 'a custom run with no picture still shows its crest');

    assert.ok((await (await get('/', 'alex')).text()).includes(badge('Horde', 'RP-PvP')), 'the crest and ruleset on the lobby ticket');

    // Runs saved before the WoW edition have no faction, so no crest.
    const old = await (await get('/sessions/bug-hunt', 'alex')).text();
    assert.ok(!old.includes('class="faction-badge'));

    const form = await (await get('/sessions/new', 'alex')).text();
    for (const faction of ['Alliance', 'Horde']) assert.ok(form.includes(`value="${faction}" data-crest="${crests[faction]}"`), `the form preview knows the ${faction} crest`);
    assert.ok(form.includes('id="preview-faction" hidden'));
    assert.ok(form.includes('id="preview-ruleset" hidden'));
    for (const [value, label] of [['Normal', 'PvE'], ['PvP', 'PvP'], ['Roleplay', 'RP-PvE'], ['Roleplay PvP', 'RP-PvP'], ['Hardcore', 'Hardcore']]) {
        assert.match(form, new RegExp(`<option value="${value}" *>${label}</option>`), `the ${value} option reads ${label}`);
    }

    const { factionCrest, rulesetLabel } = require('../dist/src/activities');
    for (const value of [null, undefined, '']) assert.equal(rulesetLabel(value), null, String(value));
    assert.equal(rulesetLabel('Seasonal'), 'Seasonal', 'an unknown ruleset keeps its own name');
    assert.equal(rulesetLabel('__proto__'), '__proto__');
    for (const value of [null, undefined, '', 'horde', 'Scourge', 'constructor', '__proto__']) assert.equal(factionCrest(value), null, String(value));
});

test('only members of the Discord server can see or change anything', async () => {
    const { id } = await create();
    const urls = ['/', '/sessions/new', `/sessions/${id}`, `/sessions/${id}/calendar.ics`];
    for (const [user, status] of [[null, 401], ['outsider', 403]]) {
        for (const url of urls) {
            const response = await get(url, user);
            assert.equal(response.status, status, `${user} ${url}`);
            const body = await response.text();
            assert.ok(!body.includes('Thanes tonight') && !body.includes('Friday night bug hunt'), `${user} ${url}`);
        }
    }
    const count = await fixture.prisma.gameSession.count();
    assert.equal((await post('/sessions', run(), 'outsider')).status, 403);
    assert.equal((await post(`/sessions/${id}/rsvp`, { role: 'TANK' }, 'outsider')).status, 403);
    assert.equal((await post('/sessions/bug-hunt/delete', {}, 'outsider')).status, 403);
    assert.equal((await post(`/sessions/${id}/rsvp`, { role: 'TANK' }, null)).headers.get('location'), '/auth/discord');
    assert.equal(await fixture.prisma.gameSession.count(), count);
    assert.equal(await rsvpOf(id, 'outsider'), null);
    assert.equal((await post('/logout', {}, 'outsider')).status, 302);
});

test('the gate stays shut when membership cannot be checked or is not configured', async () => {
    const { clearMembershipCache } = require('../dist/src/membership');
    const working = discordApi.getMember;
    const log = console.error;
    console.error = () => {};
    try {
        clearMembershipCache();
        discordApi.getMember = async () => { throw new Error('Discord is down'); };
        assert.equal((await get('/', 'alex')).status, 503);
        discordApi.getMember = working;
        assert.equal((await get('/', 'alex')).status, 200);
        const guild = process.env.DISCORD_GUILD_ID;
        process.env.DISCORD_GUILD_ID = '';
        try { assert.equal((await get('/', 'alex')).status, 503); } finally { process.env.DISCORD_GUILD_ID = guild; }
    } finally {
        discordApi.getMember = working;
        console.error = log;
    }
});

test('sessions saved before the upgrade survive the migration unchanged', () => {
    const Database = require('better-sqlite3');
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'freetoplay-upgrade-')), 'prod.db');
    const old = createDatabase(file, name => name < '20261201');
    old.exec(`INSERT INTO User (id, username) VALUES ('alex', 'Alex');
        INSERT INTO GameSession (id, gameTitle, title, description, startTime, maxPlayers, discordChannelId, discordMessageId, creatorId)
        VALUES ('old', 'Helldivers 2', 'Before the upgrade', 'notes', '2035-01-01T09:00:00.000+00:00', 4, 'channel', 'message', 'alex');
        INSERT INTO RSVP (id, sessionId, userId, status) VALUES ('r1', 'old', 'alex', 'CONFIRMED');`);
    const session = old.prepare('SELECT * FROM GameSession').get();
    const rsvp = old.prepare('SELECT * FROM RSVP').get();
    old.close();

    // What the container runs on start-up, including the history of migrations already applied.
    const env = { ...process.env, DATABASE_URL: 'file:' + file };
    const prismaCli = (...args) => execFileSync(path.resolve(__dirname, '../node_modules/.bin/prisma'), args, { cwd: path.resolve(__dirname, '..'), env, stdio: 'pipe' });
    for (const name of ['20260730120621_v2_modern_overhaul', '20260730124822_add_discord_message_id']) prismaCli('migrate', 'resolve', '--applied', name);
    prismaCli('migrate', 'deploy');

    const db = new Database(file);
    const upgraded = db.prepare('SELECT * FROM GameSession').get();
    for (const [column, value] of Object.entries(session)) assert.equal(upgraded[column], value, column);
    for (const column of ['activityType', 'activityId', 'faction', 'ruleset', 'tankLimit', 'healerLimit', 'dpsLimit']) assert.equal(upgraded[column], null, column);
    assert.deepEqual(db.prepare('SELECT * FROM RSVP').get(), { ...rsvp, role: null });
    db.close();
});

test('an older session keeps the original RSVP flow', async () => {
    const page = await (await get('/sessions/bug-hunt', 'morgan')).text();
    for (const expected of ['Count me in', 'Maybe, keep me posted', 'Can’t make it', '2 of 4 going']) assert.ok(page.includes(expected), expected);
    assert.ok(!page.includes('name="role"'));
    await post('/sessions/bug-hunt/rsvp', { status: 'CONFIRMED' }, 'morgan');
    assert.deepEqual([(await rsvpOf('bug-hunt', 'morgan')).status, (await rsvpOf('bug-hunt', 'morgan')).role], ['CONFIRMED', null]);
    // A role means nothing on an older session, so nothing is stored for it.
    await post('/sessions/bug-hunt/rsvp', { role: 'TANK' }, 'jules');
    assert.equal((await rsvpOf('bug-hunt', 'jules')).role, null);
    assert.match(await click('confirm_bug-hunt', 'jules'), /marked yourself as \*\*CONFIRMED\*\*/);
});
