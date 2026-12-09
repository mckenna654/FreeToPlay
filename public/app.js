(() => {
    'use strict';
    const $ = (id) => document.getElementById(id);
    let toastTimer;
    const toast = (message) => {
        $('toast').textContent = message;
        $('toast').hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4500);
    };

    const timeFormats = [
        ['[data-local-month]', { month: 'short' }],
        ['[data-local-weekday]', { weekday: 'short' }],
        ['[data-local-day]', { day: 'numeric' }],
        ['[data-local-hour]', { hour: 'numeric', minute: '2-digit' }],
        ['[data-local-time]', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }],
        ['[data-local-date]', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }],
        ['[data-local-clock]', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }]
    ];
    timeFormats.forEach(([selector, options]) => {
        document.querySelectorAll(selector).forEach(el => {
            const date = new Date(el.dateTime);
            if (!Number.isNaN(date.getTime())) {
                el.textContent = new Intl.DateTimeFormat(undefined, options).format(date);
                el.title = 'Your local time · ' + Intl.DateTimeFormat().resolvedOptions().timeZone;
            }
        });
    });

    const localDate = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    // The server sorts calendar entries into days using its own timezone, so move each one to
    // its day for this viewer. Otherwise a morning session can sit on the day before.
    const calendarDay = (date) => document.querySelector('.calendar-day[data-date="' + localDate(date) + '"]');
    document.querySelectorAll('.calendar-event[data-start]').forEach(entry => {
        const day = calendarDay(new Date(entry.dataset.start));
        if (day) day.append(entry);
        else entry.remove();
    });
    document.querySelectorAll('.calendar-day.is-today').forEach(day => day.classList.remove('is-today'));
    calendarDay(new Date())?.classList.add('is-today');
    if ($('calendar-zone')) $('calendar-zone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ');

    // In automatic mode the schedule is an agenda on phones.
    if (document.querySelector('.view-auto')) {
        const media = matchMedia('(max-width: 640px)');
        const updateView = () => {
            document.querySelectorAll('[data-view]').forEach(el => {
                const selected = el.dataset.view === (media.matches ? 'agenda' : 'calendar');
                el.classList.toggle('selected', selected);
                el.setAttribute('aria-current', selected ? 'true' : 'false');
            });
        };
        media.addEventListener('change', updateView);
        updateView();
    }

    document.querySelectorAll('[data-share]').forEach(button => button.addEventListener('click', async () => {
        const url = new URL(location.href);
        url.search = '';
        url.hash = '';
        try {
            await navigator.clipboard.writeText(url.href);
            toast('Invite link copied. Send it to your group.');
        } catch {
            // Clipboard requires HTTPS; self-hosted LAN users still get a usable link.
            window.prompt('Copy this invite link:', url.href);
        }
    }));
    document.querySelectorAll('form[data-confirm]').forEach(form => form.addEventListener('submit', event => {
        if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    }));
    document.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
        img.hidden = true;
        if (img.parentElement.classList.contains('avatar')) img.parentElement.textContent = '?';
        else img.parentElement.classList.add('art-fallback');
    }));

    const form = $('session-form');
    if (!form) return;
    $('date').min = localDate(new Date());
    $('timezone-hint').textContent = 'Your timezone: ' + Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ') + '. Everyone sees the same start time.';
    // Same colour choice as artIndex in src/session-utils.ts.
    const artIndex = (title) => {
        let hash = 7;
        for (const character of title) hash = (hash * 31 + character.codePointAt(0)) >>> 0;
        return hash % 8;
    };
    // Keeps the preview current, and stops a second click while the session is being saved.
    const watchForm = (updatePreview) => {
        form.addEventListener('input', updatePreview);
        form.addEventListener('submit', event => {
            updatePreview();
            if (!form.reportValidity()) { event.preventDefault(); return; }
            const submit = form.querySelector('button[type="submit"]');
            submit.disabled = true;
            submit.textContent = 'Saving your session…';
        });
        window.addEventListener('pageshow', () => {
            const submit = form.querySelector('button[type="submit"]');
            submit.disabled = false;
            submit.textContent = 'Create session';
        });
        updatePreview();
    };
    // The WoW edition's form has an activity list. The original has the IGDB game search.
    if ($('activity-catalogue')) runForm();
    else gameForm();

    function gameForm() {
        const gameInput = $('gameTitle');
        const imageInput = $('imageUrl');
        const results = $('autocomplete-results');
        const status = $('game-search-status');
        let debounce, controller, generation = 0, active = -1;
        let options = [];
        const renderSeats = (total) => {
            const seats = [];
            for (let seat = 0; seat < total && total <= 12; seat++) {
                const marker = document.createElement('span');
                marker.className = seat === 0 ? 'seat taken' : 'seat';
                seats.push(marker);
            }
            $('preview-seats').replaceChildren(...seats);
        };
        const updatePreview = () => {
            const game = gameInput.value.trim();
            $('preview-title').textContent = $('title').value.trim() || 'Session name';
            $('preview-game').textContent = game || 'Your game';
            $('preview-art').dataset.art = String(artIndex(game));
            $('preview-art').dataset.title = game || 'Your game';
            $('preview-art').classList.toggle('art-fallback', !imageInput.value);
            $('preview-players').textContent = $('maxPlayers').value || '4';
            renderSeats(Number($('maxPlayers').value) || 0);
            const date = new Date($('date').value + 'T' + $('time').value);
            const valid = Number.isFinite(date.getTime());
            $('startTimeIso').value = valid ? date.toISOString() : '';
            $('preview-time').textContent = valid ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date) : 'Date and time';
            $('time').setCustomValidity(valid && date <= new Date() ? 'Choose a time in the future.' : '');
            $('preview-image').hidden = !imageInput.value;
            if (imageInput.value && $('preview-image').getAttribute('src') !== imageInput.value) $('preview-image').src = imageInput.value;
        };

        const closeResults = () => {
            results.hidden = true;
            gameInput.setAttribute('aria-expanded', 'false');
            gameInput.removeAttribute('aria-activedescendant');
            active = -1;
        };
        const selectGame = (game) => {
            ++generation;
            controller?.abort();
            clearTimeout(debounce);
            gameInput.value = game.name;
            const image = typeof game.background_image === 'string' && /^https?:\/\//.test(game.background_image) ? game.background_image : '';
            imageInput.value = image;
            closeResults();
            status.textContent = image ? 'Game selected. Artwork will be included with your session.' : 'Game selected. You’re ready to make a plan.';
            updatePreview();
            gameInput.focus();
        };
        gameInput.addEventListener('input', () => {
            clearTimeout(debounce);
            controller?.abort();
            const request = ++generation;
            const query = gameInput.value.trim();
            imageInput.value = '';
            updatePreview();
            closeResults();
            options = [];
            results.replaceChildren();
            if (query.length < 3) {
                status.textContent = 'Type at least 3 letters for game suggestions. Manual names work too.';
                return;
            }
            debounce = setTimeout(async () => {
                controller = new AbortController();
                status.textContent = 'Looking up games on IGDB…';
                try {
                    const response = await fetch('/api/games/search?q=' + encodeURIComponent(query), { signal: controller.signal });
                    if (!response.ok) throw new Error('Game search failed');
                    const games = await response.json();
                    if (request !== generation) return;
                    if (!Array.isArray(games)) throw new Error('Invalid game search response');
                    results.replaceChildren();
                    options = games.filter(game => typeof game.name === 'string').map((game, index) => {
                        const button = document.createElement('button');
                        button.type = 'button';
                        button.className = 'game-option';
                        button.id = 'game-option-' + index;
                        button.role = 'option';
                        button.tabIndex = -1;
                        button.setAttribute('aria-selected', 'false');
                        if (typeof game.background_image === 'string' && /^https?:\/\//.test(game.background_image)) {
                            const image = document.createElement('img');
                            image.src = game.background_image;
                            image.alt = '';
                            image.addEventListener('error', () => { image.hidden = true; });
                            button.append(image);
                        }
                        const name = document.createElement('span');
                        name.textContent = game.name;
                        button.append(name);
                        button.addEventListener('click', () => selectGame(game));
                        results.append(button);
                        return button;
                    });
                    results.hidden = !options.length;
                    gameInput.setAttribute('aria-expanded', String(!!options.length));
                    status.textContent = options.length ? 'Use ↑ and ↓ to choose a game, then Enter.' : 'No suggestions available. You can keep the game name you typed.';
                } catch (error) {
                    if (error.name === 'AbortError' || request !== generation) return;
                    closeResults();
                    status.textContent = 'Game search is unavailable. You can still enter a game name and continue.';
                }
            }, 300);
        });
        gameInput.addEventListener('keydown', event => {
            if (event.key === 'Escape') { ++generation; controller?.abort(); clearTimeout(debounce); closeResults(); return; }
            if (results.hidden || !options.length) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                active = (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
                options.forEach((option, index) => option.setAttribute('aria-selected', String(index === active)));
                gameInput.setAttribute('aria-activedescendant', options[active].id);
                options[active].scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Enter' && active >= 0) {
                event.preventDefault();
                options[active].click();
            }
        });
        document.addEventListener('click', event => {
            if (!event.target.closest('.game-field')) { ++generation; controller?.abort(); clearTimeout(debounce); closeResults(); }
        });
        gameInput.addEventListener('blur', () => {
            setTimeout(() => {
                if (document.activeElement !== gameInput && !results.contains(document.activeElement)) {
                    ++generation;
                    controller?.abort();
                    clearTimeout(debounce);
                    closeResults();
                }
            }, 150);
        });
        watchForm(updatePreview);
    }

    function runForm() {
        const gameInput = $('gameTitle');
        const results = $('autocomplete-results');
        const status = $('game-search-status');
        const catalogue = JSON.parse($('activity-catalogue').textContent);
        const limitInputs = ['tankLimit', 'healerLimit', 'dpsLimit'].map($);
        let active = -1;
        let options = [];
        let splitEdited = limitInputs.some(input => input.value !== input.defaultValue) || !!gameInput.value;

        // People type a plain apostrophe where Blizzard prints a curly one, as in src/activities.ts.
        const plain = (name) => name.toLowerCase().replace(/’/g, "'").trim();
        const checked = (name) => form.querySelector('input[name="' + name + '"]:checked')?.value || '';
        const hasRoles = () => ['DUNGEON', 'RAID'].includes(checked('activityType'));
        const typed = () => catalogue.filter(activity => activity.type === checked('activityType'));
        const match = () => typed().find(activity => plain(activity.name) === plain(gameInput.value));
        // A dungeon starts at 1/1/3. A raid starts with a split that adds up to its size, for the host to change.
        const suggestSplit = () => {
            if (splitEdited || !hasRoles()) return;
            const size = match()?.size ?? (checked('activityType') === 'DUNGEON' ? 5 : 0);
            if (!size) return;
            const split = size === 5 ? [1, 1, 3] : [2, Math.round(size / 4), size - 2 - Math.round(size / 4)];
            limitInputs.forEach((input, index) => { input.value = split[index]; });
        };

        const updatePreview = () => {
            const roles = hasRoles();
            const activity = match();
            const name = activity ? activity.name : gameInput.value.trim();
            // Fields for the other kind of roster are hidden, so they must not block or join the form.
            limitInputs.forEach(input => { input.disabled = !roles; });
            $('maxPlayers').disabled = roles;
            form.querySelectorAll('input[name="hostRole"]').forEach(input => {
                const usable = input.value === 'NONE' || (input.value === 'PLAYER') !== roles;
                if (!usable) input.checked = false;
                input.disabled = !usable;
            });

            if (!typed().length) status.textContent = 'Give it a name everyone will recognise.';
            else if (activity) status.textContent = activity.name + ' · ' + activity.detail + '.';
            else if (name) status.textContent = 'Not in the list, so it will be saved as a custom title.';
            else status.textContent = 'Pick from the list, or type any name for a custom title.';

            const limits = limitInputs.map(input => Number(input.value) || 0);
            const total = roles ? limits[0] + limits[1] + limits[2] : Number($('maxPlayers').value) || 0;
            let mismatch = '';
            if (roles) {
                const wanted = activity?.size;
                if (wanted && total !== wanted) mismatch = activity.name + ' is a ' + wanted + '-player run. Your roles add up to ' + total + '.';
                $('roster-hint').textContent = mismatch || (wanted ? activity.name + ': ' + wanted + ' players. ' : '') + 'Your roles add up to ' + total + '.';
            }
            $('dpsLimit').setCustomValidity(mismatch);

            $('preview-title').textContent = $('title').value.trim() || 'Session name';
            $('preview-game').textContent = name || 'Your activity';
            $('preview-art').dataset.art = String(artIndex(name));
            $('preview-art').dataset.title = name || 'Your activity';
            // A picture that failed to load stays hidden, so the coloured fallback shows instead.
            const preview = $('preview-image');
            const image = activity ? activity.image : '';
            if (image && preview.getAttribute('src') !== image) preview.src = image;
            const shown = !!image && preview.dataset.failed !== image;
            preview.hidden = !shown;
            $('preview-art').classList.toggle('art-fallback', !shown);
            // The faction's crest on the picture, as on the real card.
            const faction = form.querySelector('input[name="faction"]:checked');
            const crest = faction ? faction.dataset.crest : '';
            $('preview-faction').hidden = !crest;
            if (crest) {
                if ($('preview-crest').getAttribute('src') !== crest) $('preview-crest').src = crest;
                $('preview-faction-name').textContent = faction.value;
                $('preview-faction').classList.toggle('is-horde', faction.value === 'Horde');
                $('preview-faction').classList.toggle('is-alliance', faction.value === 'Alliance');
            }
            // The ruleset's short name (PvE, RP-PvP, …), as the option shows it.
            const rulesetSelect = $('ruleset');
            const ruleset = rulesetSelect.value ? rulesetSelect.options[rulesetSelect.selectedIndex].text : '';
            $('preview-ruleset').textContent = ruleset;
            $('preview-ruleset').hidden = !ruleset;
            const tags = [checked('faction'), ruleset, activity && activity.detail.split(' · ')[0]].filter(Boolean).map(text => {
                const tag = document.createElement('span');
                tag.textContent = text;
                return tag;
            });
            $('preview-tags').replaceChildren(...tags);
            const host = checked('hostRole');
            $('preview-roster').textContent = (roles ? 'Tank ' + limits[0] + ' · Healer ' + limits[1] + ' · DPS ' + limits[2] : total + ' player' + (total === 1 ? '' : 's'))
                + (host && host !== 'NONE' ? ', one spot is yours' : '');
            const date = new Date($('date').value + 'T' + $('time').value);
            const valid = Number.isFinite(date.getTime());
            $('startTimeIso').value = valid ? date.toISOString() : '';
            $('preview-time').textContent = valid ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date) : 'Date and time';
            $('time').setCustomValidity(valid && date <= new Date() ? 'Choose a time in the future.' : '');
        };
        $('preview-image').addEventListener('error', event => { event.target.dataset.failed = event.target.getAttribute('src'); });
        limitInputs.forEach(input => input.addEventListener('input', () => { splitEdited = true; }));
        form.addEventListener('change', event => {
            if (event.target.name === 'activityType') {
                // A name picked from another type's list would otherwise be kept as a custom title.
                if (!match() && catalogue.some(activity => plain(activity.name) === plain(gameInput.value))) gameInput.value = '';
                closeResults();
                suggestSplit();
            }
            updatePreview();
        });

        const closeResults = () => {
            results.hidden = true;
            gameInput.setAttribute('aria-expanded', 'false');
            gameInput.removeAttribute('aria-activedescendant');
            active = -1;
        };
        const selectActivity = (activity) => {
            gameInput.value = activity.name;
            closeResults();
            suggestSplit();
            updatePreview();
            gameInput.focus();
        };
        // The whole list for this type shows on focus, and narrows as you type.
        const showResults = () => {
            const query = plain(gameInput.value);
            const found = typed().filter(activity => plain(activity.name).includes(query));
            active = -1;
            results.replaceChildren();
            options = found.map((activity, index) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'game-option';
                button.id = 'game-option-' + index;
                button.role = 'option';
                button.tabIndex = -1;
                button.setAttribute('aria-selected', 'false');
                const name = document.createElement('span');
                name.textContent = activity.name;
                const detail = document.createElement('small');
                detail.textContent = activity.detail;
                button.append(name, detail);
                button.addEventListener('click', () => selectActivity(activity));
                results.append(button);
                return button;
            });
            results.hidden = !options.length;
            gameInput.setAttribute('aria-expanded', String(!!options.length));
        };
        gameInput.addEventListener('input', () => { showResults(); suggestSplit(); });
        gameInput.addEventListener('focus', showResults);
        gameInput.addEventListener('keydown', event => {
            if (event.key === 'Escape') { closeResults(); return; }
            if (results.hidden || !options.length) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                active = (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
                options.forEach((option, index) => option.setAttribute('aria-selected', String(index === active)));
                gameInput.setAttribute('aria-activedescendant', options[active].id);
                options[active].scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Enter' && active >= 0) {
                event.preventDefault();
                options[active].click();
            }
        });
        document.addEventListener('click', event => {
            if (!event.target.closest('.game-field')) closeResults();
        });
        gameInput.addEventListener('blur', () => {
            setTimeout(() => {
                if (document.activeElement !== gameInput && !results.contains(document.activeElement)) closeResults();
            }, 150);
        });
        watchForm(updatePreview);
    }
})();
