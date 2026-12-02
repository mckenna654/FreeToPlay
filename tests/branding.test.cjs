// What a WoW install calls itself. It is a run calendar any Discord community can host, so nothing
// on the website or in Discord names FreeToPlay or one particular community: the name comes from
// COMMUNITY_NAME, or is "WoW Run Calendar" when that is empty. COMMUNITY_NAME is read on every
// page and post, so the tests below change it between checks.
const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { startFixture } = require('./support.cjs');

let fixture, buildSessionMessage, discordApi;
before(async () => {
    fixture = await startFixture({ EDITION: 'wow', DISCORD_GUILD_ID: 'fixture-guild' });
    ({ buildSessionMessage } = require('../dist/src/bot'));
    ({ discordApi } = require('../dist/src/membership'));
});
after(async () => { if (fixture) await fixture.close(); });
afterEach(() => { process.env.COMMUNITY_NAME = ''; });

const page = async (url, user) => {
    const response = await fetch(fixture.baseUrl + url, { redirect: 'manual', headers: user ? { 'x-test-user': user } : {} });
    return { status: response.status, headers: response.headers, html: await response.text() };
};
const title = html => html.match(/<title>([^<]*)<\/title>/)[1];
const meta = (html, key) => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1];
const brand = html => html.match(/<span class="brand-word brand-name">([^<]*)<\/span>/)?.[1];
const footer = html => html.match(/<footer class="site-footer"><span>([^<]*)<\/span>/)[1];
const intro = html => html.match(/<p class="intro">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
const dungeon = async () => {
    const response = await fetch(fixture.baseUrl + '/sessions', {
        method: 'POST', redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-test-user': 'alex' },
        body: new URLSearchParams({ activityType: 'DUNGEON', gameTitle: 'Hall of Thanes', title: 'Thanes tonight', description: '',
            faction: 'Alliance', ruleset: 'Normal', date: '2035-01-01', time: '20:00', startTimeIso: '2035-01-01T09:00:00.000Z',
            tankLimit: '1', healerLimit: '1', dpsLimit: '3', maxPlayers: '', hostRole: 'NONE' })
    });
    assert.equal(response.status, 302);
    return fixture.prisma.gameSession.findUnique({ where: { id: response.headers.get('location').split('/').pop() }, include: { creator: true, rsvps: true } });
};
// Every page a WoW visitor can reach, signed out, outside the server and as a member.
const pages = async () => [
    await page('/', null), await page('/', 'outsider'),
    await page('/', 'alex'), await page('/sessions/new', 'alex'), await page('/sessions/bug-hunt', 'alex')
];
const labels = message => message.components.flatMap(row => row.toJSON().components.map(c => c.label));

test('with COMMUNITY_NAME empty, the website calls itself WoW Run Calendar', async () => {
    const [signin, outsider, lobby, form, event] = await pages();
    assert.equal(signin.status, 401);
    assert.equal(title(signin.html), 'Members only · WoW Run Calendar');
    assert.equal(intro(signin.html), 'This calendar is for members of our Discord server. Sign in with Discord to see runs and sign up.');
    assert.ok(signin.html.includes('For members of our Discord server'));
    assert.equal(outsider.status, 403);
    assert.ok(intro(outsider.html).includes('isn’t a member of our Discord server.'));

    assert.equal(title(lobby.html), 'The lobby · WoW Run Calendar');
    assert.equal(title(form.html), 'Host a session · WoW Run Calendar');
    assert.equal(title(event.html), 'Friday night bug hunt · WoW Run Calendar');
    for (const { html } of [signin, outsider, lobby, form, event]) {
        assert.equal(brand(html), 'WoW Run Calendar');
        assert.ok(html.includes('aria-label="WoW Run Calendar home"'));
        assert.equal(footer(html), 'WoW Run Calendar');
        assert.equal(meta(html, 'application-name'), 'WoW Run Calendar');
        assert.equal(meta(html, 'og:site_name'), 'WoW Run Calendar');
        assert.equal(meta(html, 'description'), 'Dungeon, raid and PvP sign-ups for members of our Discord server.');
        for (const absent of ['FreeToPlay', 'FREE<span>TO</span>PLAY', 'Bedtime', 'mckenna654']) assert.ok(!html.includes(absent), absent);
    }
    // WoW terminology stays.
    assert.ok(lobby.html.includes('Dungeons, raids and PvP. Sign up here or in Discord'));
    assert.ok(form.html.includes('id="activity-catalogue"'));
});

test('with COMMUNITY_NAME set, the website uses that name everywhere it names the community', async () => {
    process.env.COMMUNITY_NAME = '  Bedtime Raiders  ';
    const [signin, outsider, lobby, form, event] = await pages();
    assert.equal(title(signin.html), 'Members only · Bedtime Raiders');
    assert.equal(intro(signin.html), 'This calendar is for members of the Bedtime Raiders Discord server. Sign in with Discord to see runs and sign up.');
    assert.ok(signin.html.includes('For members of the Bedtime Raiders Discord server'));
    assert.ok(intro(outsider.html).includes('isn’t a member of the Bedtime Raiders Discord server.'));
    assert.equal(title(lobby.html), 'The lobby · Bedtime Raiders');
    assert.ok(lobby.html.includes('Dungeons, raids and PvP for Bedtime Raiders.'));
    assert.equal(title(form.html), 'Host a session · Bedtime Raiders');
    assert.equal(title(event.html), 'Friday night bug hunt · Bedtime Raiders');
    for (const { html } of [signin, outsider, lobby, form, event]) {
        assert.equal(brand(html), 'Bedtime Raiders');
        assert.ok(html.includes('aria-label="Bedtime Raiders home"'));
        assert.equal(footer(html), 'Bedtime Raiders · WoW Run Calendar');
        assert.equal(meta(html, 'og:site_name'), 'Bedtime Raiders');
        assert.equal(meta(html, 'description'), 'Dungeon, raid and PvP sign-ups for members of the Bedtime Raiders Discord server.');
        assert.ok(!html.includes('FreeToPlay'));
    }
});

test('a name that starts with "The" is not given a second one, and names are escaped', async () => {
    process.env.COMMUNITY_NAME = 'The Night Shift';
    assert.ok(intro((await page('/', null)).html).includes('members of The Night Shift Discord server.'));
    process.env.COMMUNITY_NAME = 'Raid & <Chill>';
    const { html } = await page('/', null);
    assert.equal(title(html), 'Members only · Raid &amp; &lt;Chill&gt;');
    assert.ok(!html.includes('<Chill>'));
});

test('the Discord-unreachable screen names the community too', async () => {
    const original = discordApi.getMember;
    discordApi.getMember = async () => { throw Object.assign(new Error('Service unavailable'), { status: 503 }); };
    try {
        const unset = await page('/', 'jules');
        assert.equal(unset.status, 503);
        assert.ok(intro(unset.html).includes('only shown to members of our Discord server'));
        process.env.COMMUNITY_NAME = 'Bedtime Raiders';
        assert.ok(intro((await page('/', 'morgan')).html).includes('only shown to members of the Bedtime Raiders Discord server'));
    } finally {
        discordApi.getMember = original;
    }
});

test('Discord sign-up posts carry the community name instead of the FreeToPlay logo', async () => {
    const session = await dungeon();
    const unset = buildSessionMessage(session).embeds[0].toJSON();
    assert.equal(unset.footer.text, 'WoW Run Calendar');
    assert.equal(unset.thumbnail, undefined);
    assert.ok(!JSON.stringify(unset).includes('FreeToPlay'));

    process.env.COMMUNITY_NAME = 'Bedtime Raiders';
    const message = buildSessionMessage(session);
    const named = message.embeds[0].toJSON();
    assert.equal(named.footer.text, 'Bedtime Raiders');
    assert.equal(named.thumbnail, undefined);
    // The rest of the card is unchanged: title, link, activity picture, role counts and buttons.
    assert.equal(named.title, '🎮 Thanes tonight');
    assert.equal(named.url, `http://localhost:3000/sessions/${session.id}`);
    assert.ok(named.image.url.startsWith('https://bnetcmsus-a.akamaihd.net/'));
    assert.deepEqual(named.fields.filter(f => ['Tank', 'Healer', 'DPS'].includes(f.name)).map(f => f.value), ['0/1 filled · 1 open', '0/1 filled · 1 open', '0/3 filled · 3 open']);
    assert.deepEqual(labels(message), ['Tank', 'Healer', 'DPS', 'Maybe', 'Withdraw', 'Web Dashboard']);
});

test('calendar downloads are named for a WoW run', async () => {
    const { status, headers } = await page('/sessions/bug-hunt/calendar.ics', 'alex');
    assert.equal(status, 200);
    assert.equal(headers.get('content-disposition'), 'attachment; filename="wow-run.ics"');
});
