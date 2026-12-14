(function () {
    'use strict';

    /**
     * CompanionVoice: text-only companion dialogue for GraveGain 3DA.
     * 16,000 unique lines = 16 race/class combos x 1,000 lines each.
     * Per combo: 8 moods x 125 lines (5 openers x 5 middles x 5 closers),
     * middles carry {race} and {class} flavor so every combo reads distinct.
     * Moods: combat, damaged, happy, angry, sad, bored, following, idle.
     */
    var STATES = ['combat', 'damaged', 'happy', 'angry', 'sad', 'bored', 'following', 'idle'];

    var OPENERS = {
        combat: [
            'Steel out!', 'They come!', 'To arms!', 'Contact!', 'Blades ready!'
        ],
        damaged: [
            'I am bleeding!', 'Patch me up!', 'That one stung!', 'Armor failing!', 'I need a breath!'
        ],
        happy: [
            'Ha! Did you see that?', 'Victory tastes sweet!', 'That was glorious!', 'We fight well together!', 'Another tale for the fire!'
        ],
        angry: [
            'Bah!', 'You test my patience!', 'Hmph.', 'Unbelievable.', 'Are you even trying?'
        ],
        sad: [
            'Hold on...', 'Stay with me.', 'Not like this.', 'Breathe. Just breathe.', 'I have seen worse. Probably.'
        ],
        bored: [
            '*yawn*', 'So...', 'Quiet, is it not?', 'My blade grows dusty.', 'Anything out there?'
        ],
        following: [
            'On your heels.', 'Right behind you.', 'Lead on.', 'I follow.', 'Together, then.'
        ],
        idle: [
            'Hm.', 'A moment to think.', 'The dark listens.', 'Rest while we can.', 'I am here.'
        ]
    };

    var CLOSERS = {
        combat: [
            'Come and take me!', 'For the company!', 'No mercy given!', 'Hold the line!', 'Cut them down!'
        ],
        damaged: [
            'I can still fight.', 'Just a scratch. Mostly.', 'Aim for their eyes, I will manage.', 'Do not mind the blood.', 'Keep them off me a moment.'
        ],
        happy: [
            'Onward to glory!', 'The bards will sing of this.', 'Pour the mead later!', 'What a rush!', 'I feel unstoppable!'
        ],
        angry: [
            'Get it together!', 'I did not sign up for this.', 'Waste of good steel.', 'Next time, warn me.', 'I am counting your mistakes.'
        ],
        sad: [
            'We endure.', 'One foot forward.', 'The fallen watch us.', 'Do not give up on me.', 'We will see dawn yet.'
        ],
        bored: [
            'Wake me for the fighting.', 'Even rats would be welcome.', 'I miss the noise.', 'Marching, marching.', 'Tell me a story instead.'
        ],
        following: [
            'Stay close.', 'Watch the corners.', 'Eyes open.', 'I have your back.', 'Move quiet, strike loud.'
        ],
        idle: [
            'Take your time.', 'No rush.', 'The stone is patient.', 'I will keep watch.', 'Ready when you are.'
        ]
    };

    // Race/class slots are bare noun phrases (no leading articles) so the
    // templates below do not produce "a a free soldier" / "A answering…".
    var MIDDLES = [
        '{race} steel never dulls while {class}.',
        'I have fought beside worse — {race} pride demands better.',
        'I know when to strike by {class}, and a {race} knows why.',
        '{race} blood runs hot while {class}.',
        'Mark my words — {class} suits a {race}: we walk out of this.'
    ];

    var RACE_WORDS = {
        human: ['free soldier of the companies', 'stubborn son of the plains', 'oath-bound blade of the cities', 'veteran of the border wars', 'shield of mortal folk'],
        elf: ['swift warden of the elder groves', 'patient hunter of the moonlit boughs', 'Elynn-born blade-dancer', 'whisper of the deep woods', 'star-eyed sentinel'],
        dwarf: ['granite-hewn son of the deep holds', 'beard-sworn warrior of the vaults', 'forge-tempered shield of the karak', 'ale-loving veteran of the deeps', 'rune-etched defender of stone'],
        orc: ['blooded brute of the wastes', 'scarred champion of the horde', 'tusked terror of the ashlands', 'war-born breaker of shields', 'pit-born brawler of the clans']
    };

    var CLASS_WORDS = {
        dps: ['cutting edge-first into the fray', 'ending fights before they start', 'answering steel with steel', 'dancing where the blades are thickest', 'collecting ears and favors'],
        tank: ['holding the line so you do not have to', 'eating blows for breakfast', 'standing where cowards will not', 'turning aside axe and fang alike', 'being the wall you lean on'],
        support: ['keeping your heart beating and your blade sharp', 'stitching wounds mid-battle', 'watching your back while you swing', 'turning pain into purpose', 'carrying remedies for every ruin'],
        mage: ['weaving storm and shadow into ruin', 'speaking the old words of unmaking', 'calling fire where I point', 'unraveling the enemy thread by thread', 'bending the veil to our cause']
    };

    var COMBO_ORDER = [
        'human:dps', 'human:tank', 'human:support', 'human:mage',
        'elf:dps', 'elf:tank', 'elf:support', 'elf:mage',
        'dwarf:dps', 'dwarf:tank', 'dwarf:support', 'dwarf:mage',
        'orc:dps', 'orc:tank', 'orc:support', 'orc:mage'
    ];
    var LINES_PER_STATE = 125; // 5 openers x 5 middles x 5 closers
    var LINES_PER_COMBO = STATES.length * LINES_PER_STATE; // 8 x 125 = 1000
    var TOTAL_LINES = COMBO_ORDER.length * LINES_PER_COMBO; // 16 x 1000 = 16000

    function comboIndex(raceId, classId) {
        var i = COMBO_ORDER.indexOf(raceId + ':' + classId);
        return i === -1 ? 0 : i;
    }

    // Deterministic line lookup: combo 0-15, state 0-7, n 0-124.
    function lineAt(raceId, classId, state, n) {
        var openers = OPENERS[state] || OPENERS.idle;
        var closers = CLOSERS[state] || CLOSERS.idle;
        var o = openers[n % 5];
        var m = MIDDLES[Math.floor(n / 5) % 5];
        var c = closers[Math.floor(n / 25) % 5];
        var raceBank = RACE_WORDS[raceId] || RACE_WORDS.human;
        var classBank = CLASS_WORDS[classId] || CLASS_WORDS.dps;
        var raceWord = raceBank[n % raceBank.length];
        var classWord = classBank[Math.floor(n / raceBank.length) % classBank.length];
        return o + ' ' + m.split('{race}').join(raceWord).split('{class}').join(classWord) + ' ' + c;
    }

    function lineCount() { return TOTAL_LINES; }

    var voice = {
        barkTimer: 8,
        talkCooldown: 0,
        lastCombatAt: -9999,
        lastLevel: 1,
        happyUntil: 0,
        angryUntil: 0,
        farSince: -1,
        time: 0,
        lastLine: ''
    };

    var MOOD_EMOJI = {
        combat: '⚔️', damaged: '🩸', happy: '😊', angry: '😠',
        sad: '😢', bored: '🥱', following: '🧭', idle: '💤'
    };

    function subtitleEl() {
        var el = document.getElementById('companionSubtitle');
        if (!el) {
            el = document.createElement('div');
            el.id = 'companionSubtitle';
            el.style.cssText = 'position:fixed;bottom:196px;left:50%;transform:translateX(-50%);z-index:120;max-width:min(640px,92vw);background:rgba(8,6,18,0.92);border:1px solid #d97706;border-left:4px solid #d97706;border-radius:8px;padding:8px 14px;font-family:Georgia,serif;font-size:0.85rem;color:#f5ead2;box-shadow:0 6px 24px rgba(0,0,0,0.65);display:none;text-align:center;pointer-events:none;';
            document.body.appendChild(el);
        }
        return el;
    }

    function showLine(name, text, mood) {
        var el = subtitleEl();
        var face = mood && MOOD_EMOJI[mood] ? MOOD_EMOJI[mood] + ' ' : '';
        el.innerHTML = '<strong style="color:#fbbf24;">' + name + ':</strong> ' + face + text;
        el.style.display = 'block';
        voice.subtitleUntil = voice.time + 6;
        voice.lastLine = text;
    }

    function poseFace(ally, mood) {
        try {
            if (ally && typeof ally.setFace === 'function') ally.setFace(mood);
        } catch (_) {}
    }

    function detectMood(ally, player, enemies) {
        var now = voice.time;
        var allyFrac = ally.maxHp ? ally.hp / ally.maxHp : 1;
        var playerFrac = (player && player.maxHp) ? player.hp / player.maxHp : 1;
        var enemyNear = false;
        if (enemies && enemies.length) {
            for (var i = 0; i < enemies.length; i++) {
                var en = enemies[i];
                if (!en || en.hp <= 0) continue;
                var d = Math.hypot(en.x - ally.mesh.position.x, en.y - ally.mesh.position.z);
                if (d < 220) { enemyNear = true; break; }
            }
        }
        if (enemyNear) voice.lastCombatAt = now;
        var sinceCombat = now - voice.lastCombatAt;
        var dist = Math.hypot(player.x - ally.mesh.position.x, player.y - ally.mesh.position.z);
        var moving = Math.abs(player.vx || 0) + Math.abs(player.vy || 0) > 4;

        if (allyFrac < 0.35) return 'damaged';
        if (enemyNear || sinceCombat < 4) return 'combat';
        if (playerFrac < 0.3) return 'sad';
        if (now < voice.angryUntil) return 'angry';
        if (dist > 350) {
            if (voice.farSince < 0) voice.farSince = now;
            if (now - voice.farSince > 8) return 'angry';
        } else {
            voice.farSince = -1;
        }
        if (now < voice.happyUntil) return 'happy';
        if (sinceCombat > 90) return 'bored';
        if (moving && dist < 350) return 'following';
        return 'idle';
    }

    function randomLine(raceId, classId, mood) {
        return lineAt(raceId, classId, mood, Math.floor(Math.random() * LINES_PER_STATE));
    }

    function coachBlocking() {
        try {
            var c = document.getElementById('gg3da-ux-coach');
            return !!(c && c.classList.contains('gg3da-ux-on'));
        } catch (_) { return false; }
    }

    function bark(ally, raceId, classId, mood) {
        // Don't stack companion subtitles on top of the first-run coach tour.
        if (coachBlocking()) {
            voice.barkTimer = 4 + Math.random() * 3;
            return;
        }
        showLine(ally.name, randomLine(raceId, classId, mood), mood);
        poseFace(ally, mood);
        voice.barkTimer = 14 + Math.random() * 8;
    }

    // Yes/no answers: warmth pleases the companion, coldness sours the
    // mood for a while (angry barks + narrowed glowing eyes).
    function answer(yes) {
        try {
            var SA = window.SquadAllies;
            if (!SA || !SA.allies.length) return false;
            if (voice.answerCooldown > voice.time) return false;
            voice.answerCooldown = voice.time + 1;
            var ally = SA.allies[0];
            var player = (window.GraveGainGame && window.GraveGainGame.player) || null;
            if (!player) return false;
            voice.talkCooldown = voice.time + 3;
            if (yes) {
                voice.happyUntil = Math.max(voice.happyUntil, voice.time + 30);
                bark(ally, SA.selectedRace, SA.selectedClass, 'happy');
            } else {
                voice.angryUntil = Math.max(voice.angryUntil, voice.time + 30);
                bark(ally, SA.selectedRace, SA.selectedClass, 'angry');
            }
            return true;
        } catch (_) { return false; }
    }

    function talk() {
        try {
            var SA = window.SquadAllies;
            if (!SA || !SA.allies.length) return false;
            if (voice.talkCooldown > voice.time) return false;
            var ally = SA.allies[0];
            var player = (window.GraveGainGame && window.GraveGainGame.player) || null;
            if (!player) return false;
            var d = Math.hypot(player.x - ally.mesh.position.x, player.y - ally.mesh.position.z);
            if (d > 110) {
                showLine(ally.name, 'Come closer if you want words.');
                return true;
            }
            voice.talkCooldown = voice.time + 3;
            voice.happyUntil = Math.max(voice.happyUntil, voice.time + 20);
            var mood = detectMood(ally, player, null);
            showLine(ally.name, randomLine(SA.selectedRace, SA.selectedClass, mood), mood);
            poseFace(ally, mood);
            return true;
        } catch (_) { return false; }
    }

    function tick(dt, player, enemies) {
        voice.time += dt;
        if (voice.talkCooldown > 0) voice.talkCooldown -= dt;
        var sub = document.getElementById('companionSubtitle');
        if (sub && voice.subtitleUntil && voice.time > voice.subtitleUntil) sub.style.display = 'none';
        try {
            var SA = window.SquadAllies;
            if (!SA || !SA.allies.length || !player) return;
            var ally = SA.allies[0];
            // Happy triggers: player leveled up since last tick.
            if (player.level && player.level !== voice.lastLevel) {
                voice.lastLevel = player.level;
                voice.happyUntil = voice.time + 25;
            } else if (!voice.lastLevel && player.level) {
                voice.lastLevel = player.level;
            }
            voice.barkTimer -= dt;
            if (voice.barkTimer <= 0) {
                bark(ally, SA.selectedRace, SA.selectedClass, detectMood(ally, player, enemies));
            }
        } catch (_) { /* voice never breaks the game */ }
    }

    // Patch into the ally update loop (no game-runtime changes needed).
    function hook() {
        try {
            var SA = window.SquadAllies;
            if (!SA || SA.__voiceHooked || typeof SA.update !== 'function') return false;
            var orig = SA.update;
            SA.update = function (dt, player, enemies) {
                var r = orig.call(this, dt, player, enemies);
                tick(dt, player, enemies);
                return r;
            };
            SA.__voiceHooked = true;
            return true;
        } catch (_) { return false; }
    }

    if (!hook()) {
        var tries = 0;
        var iv = setInterval(function () {
            if (hook() || ++tries > 100) clearInterval(iv);
        }, 100);
    }

    document.addEventListener('keydown', function (e) {
        try {
            if (e.repeat) return;
            if (e.code !== 'KeyT' && e.code !== 'KeyY' && e.code !== 'KeyN') return;
            var t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
            if (e.code === 'KeyT') talk();
            else answer(e.code === 'KeyY');
        } catch (_) {}
    });

    window.CompanionVoice = {
        STATES: STATES,
        linesPerCombo: LINES_PER_COMBO,
        totalLines: TOTAL_LINES,
        lineAt: lineAt,
        comboIndex: comboIndex,
        talk: talk,
        answer: answer,
        tick: tick
    };
})();
