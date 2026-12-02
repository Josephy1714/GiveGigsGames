/* Ecosystemic Evolver stepped start menu.
 * Shows instantly WITHOUT loading the game (game.js is injected only after
 * the player presses Play/Deploy). Drives the real React UI via DOM once
 * the game boots, so the menu is a thin loop over the existing controls. */
(function () {
  'use strict';

  var ERAS = [
    { year: 1969, name: 'Field-radio era', effect: 'Hand tools, radios, and practical ecology knowledge.' },
    { year: 1985, name: 'Satellite mapping', effect: 'Rangers and researchers can coordinate across distant habitats.' },
    { year: 2025, name: 'Connected conservation', effect: 'Shared habitat maps make field work and rescue contracts more effective.' },
    { year: 2100, name: 'Autonomous restoration', effect: 'Robots help rebuild habitats while human field skills still matter.' },
    { year: 2500, name: 'Orbital ecology', effect: 'Regional work connects to off-world laboratories and seed libraries.' },
    { year: 3000, name: 'Regenerative cities', effect: 'Cities grow around wildlife corridors and planetary-scale restoration.' },
    { year: 4069, name: 'Living-world stewardship', effect: 'Advanced tools make restoration easier; people still choose what to protect.' },
    { year: 6969, name: 'Stable ecological technology', effect: 'Technology has reached a mature plateau; community choices shape the future.' }
  ];

  var ANIMAL_MODES = [
    { id: 'creative', label: 'Creative', desc: 'Relaxed sandbox', icon: '\u{1F33F}' },
    { id: 'survival', label: 'Survival', desc: 'Stay alive', icon: '\u{2764}\uFE0F' },
    { id: 'campaign', label: 'Campaign', desc: 'Grow a family', icon: '\u{1F43E}' },
    { id: 'adventure', label: 'Adventure', desc: 'Take on contracts', icon: '\u{1F9ED}' }
  ];

  var HUMAN_MODES = [
    { id: 'career', label: 'Human Career', desc: 'Play as a person', icon: '\u{1F464}' },
    { id: 'adventure', label: 'Adventure', desc: 'Take on contracts', icon: '\u{1F9ED}' },
    { id: 'fortress', label: 'Builder Fortress', desc: 'Build a settlement', icon: '\u{1F3F0}' }
  ];

  var BIOMES = [
    { label: 'Alpine Taiga', icon: '\u{1F3D4}\uFE0F' },
    { label: 'Ocean Beach', icon: '\u{1F3DD}\uFE0F' },
    { label: 'Glacial Arctic', icon: '\u{1F30C}' },
    { label: 'Volcanic Caldera', icon: '\u{1F30B}' },
    { label: 'Summer Glade', icon: '\u{1F33B}' }
  ];

  var PERSONAS = ['Researcher', 'Field Biologist', 'Enforcement Ranger', 'Wildland Firefighter', 'Civilian', 'Activist', 'Harvester', 'Miner', 'Builder'];
  var CLASSES = ['Artificer', 'Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk', 'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'];
  var CONTRACTS = ['Bioscience', 'Conservation', 'Oil contractor'];
  var ORIGINS = [
    { id: 'poor', label: 'Born Poor', desc: '$30, nothing inherited, build it all' },
    { id: 'middle', label: 'Middle Class', desc: 'Some savings and connections' },
    { id: 'rich', label: 'Born Rich', desc: 'Mansion, jet, businesses, $100M' },
    { id: 'random', label: 'Random Birth', desc: 'Let fate roll origin and birthday' }
  ];

  var state = {
    step: 'side', side: null, mode: null, biome: 'Alpine Taiga',
    species: 'Wolf', persona: 'Researcher', cls: 'Fighter', sex: 'Female',
    contract: 'Bioscience', origin: 'poor', eraYear: 1969, booted: false, busy: false
  };

  var BIOME_SPECIES = {
    'Alpine Taiga': ['Grizzly bear', 'Mountain lion (cougar)', 'Wolf', 'Lynx', 'Eagle', 'Fox', 'Otter', 'Owl', 'Moose', 'Elk', 'Beaver', 'Porcupine', 'Bunny (hare)', 'Squirrel', 'Salmon', 'Trout', 'Goose'],
    'Ocean Beach': ['Shark', 'Hammerhead', 'Croc', 'Dolphin', 'Seal', 'Ray', 'Osprey', 'Turtle', 'Flamingo', 'Crab', 'Hermit', 'Fish', 'Clownfish', 'Seahorse', 'Octopus', 'Lobster', 'Gull'],
    'Glacial Arctic': ['Polarbear', 'Wolf', 'Leopard', 'Whale', 'Narwhal', 'Arcticfox', 'Snowyowl', 'Caribou', 'Beluga', 'Seal', 'Puffin', 'Penguin', 'Bunny (hare)', 'Crab', 'Cod'],
    'Volcanic Caldera': ['Dragon', 'Phoenix', 'Trex', 'Raptor', 'Firehawk', 'Pterodactyl', 'Snake', 'Scorpion', 'Spider', 'Sauropod', 'Turtle', 'Boar', 'Lizard', 'Beetle', 'Bat'],
    'Summer Glade': ['Cat', 'Mouse', 'Wolf', 'Fox', 'Hawk', 'Badger', 'Raccoon', 'Snake', 'Deer', 'Swan', 'Duck', 'Bunny (rabbit)', 'Squirrel', 'Hedgehog', 'Frog', 'Fish', 'Dragonfly', 'Butterfly', 'Bee']
  };

  var CSS = [
    '#evo-start{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;',
    'background:radial-gradient(1200px 700px at 20% 10%,#123524 0%,#0a1a2e 45%,#05070f 100%);color:#eef6f0;',
    "font-family:ui-sans-serif,system-ui,'Segoe UI',Roboto,sans-serif;overflow:auto;padding:24px}",
    '#evo-start .card{width:min(920px,96vw);max-height:94vh;overflow:auto;background:rgba(8,14,22,.86);',
    'border:1px solid rgba(125,211,252,.25);border-radius:20px;padding:28px 30px;box-shadow:0 24px 80px rgba(0,0,0,.6)}',
    '#evo-start h1{font-size:30px;margin:0 0 4px;letter-spacing:.02em}',
    '#evo-start .sub{color:#9fc3b5;font-size:14px;margin:0 0 18px}',
    '#evo-start .crumbs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;font-size:12px;color:#8fb8ad}',
    '#evo-start .crumbs b{color:#fbbf24}',
    '#evo-start .grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}',
    '@media(max-width:640px){#evo-start .grid2{grid-template-columns:1fr}}',
    '#evo-start .pick{cursor:pointer;text-align:left;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);',
    'border-radius:14px;padding:16px;color:inherit;transition:transform .08s,border-color .12s,background .12s}',
    '#evo-start .pick:hover{background:rgba(125,211,252,.12);border-color:#7dd3fc;transform:translateY(-1px)}',
    '#evo-start .pick.sel{border-color:#34d399;background:rgba(52,211,153,.14)}',
    '#evo-start .pick .t{font-size:18px;font-weight:800}',
    '#evo-start .pick .d{font-size:13px;color:#a9c8bd;margin-top:4px;line-height:1.45}',
    '#evo-start .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;align-items:center}',
    '#evo-start button.btn{cursor:pointer;border:0;border-radius:12px;padding:12px 22px;font-weight:800;font-size:15px}',
    '#evo-start .go{background:#34d399;color:#052e1b}',
    '#evo-start .back{background:rgba(255,255,255,.1);color:#e2e8f0}',
    '#evo-start select{background:#0b1622;color:#eef6f0;border:1px solid rgba(255,255,255,.2);border-radius:10px;',
    'padding:10px 12px;font-size:14px;max-width:100%}',
    '#evo-start label.fl{display:block;font-size:12px;font-weight:700;color:#8fb8ad;margin:12px 0 4px;text-transform:uppercase;letter-spacing:.08em}',
    '#evo-start .err{background:rgba(248,113,113,.15);border:1px solid #f87171;border-radius:10px;padding:10px 12px;margin-top:12px;font-size:13px}',
    '#evo-start .load{color:#7dd3fc;font-size:14px;margin-top:12px}',
    '#evo-start .tiny{font-size:12px;color:#7d9a90;margin-top:14px;line-height:1.5}'
  ].join('\n');

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var root = null, main = null, errBox = null;

  function mount() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    root = el('div', null, null);
    root.id = 'evo-start';
    var card = el('div', 'card', null);
    main = el('div', null, null);
    card.appendChild(main);
    root.appendChild(card);
    document.body.appendChild(root);
    document.addEventListener('keydown', onKey);
    render();
  }

  function describeLast(s) {
    if (!s) return null;
    if (s.side === 'animal') {
      if (!s.mode || !s.species || !s.biome) return null;
      return s.species + ' \u00B7 ' + s.biome + ' \u00B7 ' + s.mode;
    }
    if (s.side === 'human') {
      if (!s.mode) return null;
      var who = s.mode === 'Builder Fortress' ? 'Builder' : s.mode === 'Adventure' ? 'random hero' : (s.persona || 'hero');
      return who + ' \u00B7 ' + s.eraYear + ' \u00B7 ' + s.mode;
    }
    return null;
  }

  function loadLast() {
    try {
      var raw = window.localStorage.getItem('evo-start-last-v1');
      if (!raw) return null;
      var s = JSON.parse(raw);
      return describeLast(s) ? s : null;
    } catch (e) { return null; }
  }

  function saveLast() {
    try {
      window.localStorage.setItem('evo-start-last-v1', JSON.stringify({
        side: state.side, mode: state.mode, biome: state.biome, species: state.species,
        persona: state.persona, cls: state.cls, sex: state.sex, contract: state.contract,
        origin: state.origin, eraYear: state.eraYear
      }));
    } catch (e) { /* storage unavailable */ }
  }

  function replayLast() {
    var s = loadLast();
    if (!s) return;
    state.side = s.side; state.mode = s.mode; state.biome = s.biome; state.species = s.species;
    state.persona = s.persona; state.cls = s.cls; state.sex = s.sex; state.contract = s.contract;
    state.origin = s.origin; state.eraYear = s.eraYear;
    state.step = s.side === 'animal' ? 'animal-world' : (s.mode === 'Builder Fortress' ? 'human-char' : 'human-era');
    render();
  }

  function onKey(e) {
    if (!root || !root.parentNode) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key >= '1' && e.key <= '9') {
      var picks = Array.prototype.slice.call(main.querySelectorAll('.pick')).filter(function (b) {
        return b.offsetParent !== null;
      });
      var b = picks[parseInt(e.key, 10) - 1];
      if (b) { b.click(); e.preventDefault(); }
    } else if (e.key === 'Enter') {
      var go = main.querySelector('#evo-play, #evo-deploy, #evo-next, #evo-next2');
      if (go && !go.disabled) { go.click(); e.preventDefault(); }
    } else if (e.key === 'Escape' || e.key === 'Backspace') {
      var back = main.querySelector('[data-nav]');
      if (back) { back.click(); e.preventDefault(); }
    }
  }

  function crumbsHtml(items) {
    return '<div class="crumbs">' + items.map(function (c, i) {
      return (i ? '<span>\u203A</span>' : '') + (c.cur ? '<b>' + esc(c.t) + '</b>' : '<span>' + esc(c.t) + '</span>');
    }).join('') + '</div>';
  }

  function backBtn(to) {
    return '<button class="btn back" data-nav="' + to + '">\u2190 Back</button>';
  }

  function showErr(msg) {
    errBox.textContent = msg;
    errBox.style.display = 'block';
  }

  function clearErr() {
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }
  }

  function optionsHtml(list, current) {
    return list.map(function (v) {
      return '<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') + '>' + esc(v) + '</option>';
    }).join('');
  }

  function render() {
    clearErr();
    if (main && main.parentNode && main.parentNode.scrollTop) main.parentNode.scrollTop = 0;
    if (state.step === 'side') return renderSide();
    if (state.step === 'animal-mode') return renderMode('animal');
    if (state.step === 'human-mode') return renderMode('human');
    if (state.step === 'animal-world') return renderAnimalWorld();
    if (state.step === 'human-char') return renderHumanChar();
    if (state.step === 'human-era') return renderHumanEra();
    if (state.step === 'loading') return renderLoading();
  }

  function baseHtml(crumbItems, title, sub, body) {
    main.innerHTML = crumbsHtml(crumbItems) + '<h1>' + title + '</h1>' +
      '<p class="sub">' + sub + '</p>' + body +
      '<div class="err" id="evo-err" style="display:none"></div>';
    errBox = main.querySelector('#evo-err');
    wireNav();
  }

  function wireNav() {
    main.querySelectorAll('[data-nav]').forEach(function (b) {
      b.onclick = function () { state.step = b.getAttribute('data-nav'); render(); };
    });
  }

  function renderSide() {
    baseHtml([{ t: 'Start', cur: true }], '\u{1F30D} Ecosystemic Evolver',
      'A living wildlife sandbox. Pick who you want to be \u2014 the world loads after you press Play.',
      '<div class="grid2">' +
      '<button class="pick" data-side="animal"><div class="t">\u{1F43E} Start as Animal</div>' +
      '<div class="d">Live as a wolf, bear, eagle and more. Pick a mode, then a biome and a species, and explore with WASD.</div></button>' +
      '<button class="pick" data-side="human"><div class="t">\u{1F464} Start as Human</div>' +
      '<div class="d">Enter a career, create your character, choose a starting time period, and work field days across eras.</div></button>' +
      '</div>' +
      (loadLast() ? '<div class="row"><button class="btn go" id="evo-replay">\u21BA Replay last: ' +
        esc(describeLast(loadLast())) + '</button></div>' : '') +
      '<p class="tiny">Nothing loads until you press Play \u2014 this menu is instant. Keys: 1\u20139 pick, Enter continues, Esc goes back.</p>');
    main.querySelectorAll('[data-side]').forEach(function (b) {
      b.onclick = function () {
        state.side = b.getAttribute('data-side');
        state.step = state.side === 'animal' ? 'animal-mode' : 'human-mode';
        render();
      };
    });
    var replay = main.querySelector('#evo-replay');
    if (replay) replay.onclick = function () { replayLast(); };
  }

  function renderMode(side) {
    var modes = side === 'animal' ? ANIMAL_MODES : HUMAN_MODES;
    var crumb = side === 'animal'
      ? [{ t: 'Start as Animal', cur: false }, { t: 'Mode', cur: true }]
      : [{ t: 'Start as Human', cur: false }, { t: 'Mode', cur: true }];
    var cards = modes.map(function (m) {
      return '<button class="pick' + (state.mode === m.label ? ' sel' : '') + '" data-mode="' + esc(m.label) + '">' +
        '<div class="t">' + m.icon + ' ' + esc(m.label) + '</div><div class="d">' + esc(m.desc) + '</div></button>';
    }).join('');
    baseHtml(crumb, side === 'animal' ? 'How do you want to live?' : 'How do you want to work?',
      side === 'animal' ? 'Each mode changes the rules of the wild.' : 'Each path changes your objectives and risks.',
      '<div class="grid2">' + cards + '</div>' +
      '<div class="row">' + backBtn('side') +
      '<button class="btn go" id="evo-next" ' + (state.mode ? '' : 'disabled style="opacity:.4"') + '>Continue \u2192</button></div>');
    main.querySelectorAll('[data-mode]').forEach(function (b) {
      b.onclick = function () { state.mode = b.getAttribute('data-mode'); render(); };
    });
    var next = main.querySelector('#evo-next');
    if (next) next.onclick = function () {
      if (!state.mode) return;
      state.step = side === 'animal' ? 'animal-world' : 'human-char';
      render();
    };
  }

  function speciesFor(biome) { return BIOME_SPECIES[biome] || BIOME_SPECIES['Alpine Taiga']; }

  function renderAnimalWorld() {
    if (speciesFor(state.biome).indexOf(state.species) === -1) state.species = speciesFor(state.biome)[0];
    var biomeCards = BIOMES.map(function (b) {
      return '<button class="pick' + (state.biome === b.label ? ' sel' : '') + '" data-biome="' + esc(b.label) + '">' +
        '<div class="t">' + b.icon + ' ' + esc(b.label) + '</div></button>';
    }).join('');
    baseHtml([{ t: 'Start as Animal', cur: false }, { t: state.mode || 'Mode', cur: false }, { t: 'Biome & Animal', cur: true }],
      'Choose your hunting ground',
      'Pick a biome, then the animal you will play as.',
      '<div class="grid2">' + biomeCards + '</div>' +
      '<label class="fl" for="evo-species">Animal to play as</label>' +
      '<select id="evo-species">' + optionsHtml(speciesFor(state.biome), state.species) + '</select>' +
      '<div class="row">' + backBtn('animal-mode') + '<button class="btn go" id="evo-play">\u25B6 Play as ' + esc(state.species) + '</button></div>' +
      '<p class="tiny">The living world loads when you press Play. Move with WASD or arrows, sprint with Shift.</p>');
    main.querySelectorAll('[data-biome]').forEach(function (b) {
      b.onclick = function () { state.biome = b.getAttribute('data-biome'); render(); };
    });
    var sel = main.querySelector('#evo-species');
    sel.onchange = function () { state.species = sel.value; render(); };
    main.querySelector('#evo-play').onclick = function () { state.step = 'loading'; render(); boot('animal'); };
  }

  function renderHumanChar() {
    var showContract = state.mode !== 'Builder Fortress';
    var fortressNote = 'Fortress life deploys you straight in as the Builder \u2014 no classroom, no birthday. ' +
      'The realm begins at the dawn of the age (1969); later eras matter for careers and adventures.';
    var adventureNote = 'Adventure drafts a random persona, class, contract and origins \u2014 every hero is a surprise. ' +
      'Your era choice still sets the world date, wages and stock prices.';
    var charTitle = state.mode === 'Builder Fortress' ? 'Raise the fortress'
      : state.mode === 'Adventure' ? 'Draft a random hero' : 'Create your character';
    var charBody;
    if (state.mode === 'Adventure') {
      charBody = '<div class="pick sel"><div class="t">\u{1F3B2} Random hero</div><div class="d">' + esc(adventureNote) + '</div></div>';
    } else {
      charBody = '<label class="fl">Persona (BREACH role)</label><select id="evo-persona"' +
      (state.mode === 'Builder Fortress' ? ' disabled title="Fortress life requires the Builder persona"' : '') + '>' +
      optionsHtml(PERSONAS, state.mode === 'Builder Fortress' ? 'Builder' : state.persona) + '</select>' +
      '<label class="fl">Class</label><select id="evo-class">' + optionsHtml(CLASSES, state.cls) + '</select>' +
      '<div class="grid2"><div><label class="fl">Sex</label><select id="evo-sex">' +
      optionsHtml(['Female', 'Male'], state.sex) + '</select></div>' +
      (showContract ? '<div><label class="fl">Contract</label><select id="evo-contract">' +
      optionsHtml(CONTRACTS, state.contract) + '</select></div>' : '<div></div>') + '</div>' +
      '<label class="fl">Origins</label><div class="grid2">' + ORIGINS.map(function (o) {
        return '<button class="pick' + (state.origin === o.id ? ' sel' : '') + '" data-origin="' + o.id + '">' +
          '<div class="t">' + esc(o.label) + '</div><div class="d">' + esc(o.desc) + '</div></button>';
      }).join('') + '</div>';
    }
    var charNote = state.mode === 'Adventure' ? adventureNote
      : state.mode === 'Builder Fortress' ? fortressNote
      : 'Your persona, class, contract and origins.';
    if (state.mode === 'Builder Fortress') {
      charBody = '<div class="pick sel"><div class="t">\u{1F3F0} The Builder</div><div class="d">The one and only fortress persona \u2014 ready on arrival.</div></div>';
      charBody += '<div class="row">' + backBtn('human-mode') + '<button class="btn go" id="evo-deploy">\u25B6 Raise the fortress</button></div>';
      baseHtml([{ t: 'Start as Human', cur: false }, { t: state.mode || 'Mode', cur: false }, { t: 'Career & Character', cur: true }],
        charTitle, charNote, charBody);
      main.querySelector('#evo-deploy').onclick = function () { state.step = 'loading'; render(); boot('human'); };
      return;
    }
    charBody += '<div class="row">' + backBtn('human-mode') + '<button class="btn go" id="evo-next2">Continue \u2192</button></div>';
    baseHtml([{ t: 'Start as Human', cur: false }, { t: state.mode || 'Mode', cur: false }, { t: 'Career & Character', cur: true }],
      charTitle, charNote, charBody);
    if (state.mode === 'Adventure') {
      main.querySelector('#evo-next2').onclick = function () { state.step = 'human-era'; render(); };
      return;
    }
    var p = main.querySelector('#evo-persona'), c = main.querySelector('#evo-class'),
      s = main.querySelector('#evo-sex'), k = main.querySelector('#evo-contract');
    if (state.mode === 'Builder Fortress') state.persona = 'Builder';
    else state.persona = p.value;
    state.cls = c.value; state.sex = s.value;
    if (k) state.contract = k.value;
    p.onchange = function () { state.persona = p.value; };
    c.onchange = function () { state.cls = c.value; };
    s.onchange = function () { state.sex = s.value; };
    if (k) k.onchange = function () { state.contract = k.value; };
    main.querySelectorAll('[data-origin]').forEach(function (b) {
      b.onclick = function () { state.origin = b.getAttribute('data-origin'); render(); };
    });
    main.querySelector('#evo-next2').onclick = function () { state.step = 'human-era'; render(); };
  }

  function renderHumanEra() {
    var cards = ERAS.map(function (e) {
      return '<button class="pick' + (state.eraYear === e.year ? ' sel' : '') + '" data-era="' + e.year + '">' +
        '<div class="t">' + e.year + ' \u00B7 ' + esc(e.name) + '</div><div class="d">' + esc(e.effect) + '</div></button>';
    }).join('');
    baseHtml([{ t: 'Start as Human', cur: false }, { t: state.mode || 'Mode', cur: false },
      { t: 'Character', cur: false }, { t: 'Time period', cur: true }],
      'When do you start?',
      'The world date, wages, gear and stock prices all follow the era you begin in.',
      '<div class="grid2">' + cards + '</div>' +
      '<div class="row">' + backBtn('human-char') + '<button class="btn go" id="evo-deploy">\u25B6 ' +
      (state.mode === 'Adventure' ? 'Draft random hero in ' + state.eraYear :
        state.mode === 'Builder Fortress' ? 'Raise the fortress in ' + state.eraYear :
        'Deploy ' + esc(state.persona) + ' in ' + state.eraYear) + '</button></div>' +
      '<p class="tiny">Stock tickers replay real historical prices \u2014 checking actual market history for your era reveals future moves.</p>');
    main.querySelectorAll('[data-era]').forEach(function (b) {
      b.onclick = function () { state.eraYear = parseInt(b.getAttribute('data-era'), 10); render(); };
    });
    main.querySelector('#evo-deploy').onclick = function () { state.step = 'loading'; render(); boot('human'); };
  }

  function renderLoading() {
    main.innerHTML = '<h1>Loading world\u2026</h1>' +
      '<p class="sub">Growing terrain, seeding fauna and opening the ledger.</p>' +
      '<div class="load" id="evo-loadmsg">Booting the simulation\u2026</div>' +
      '<div class="err" id="evo-err" style="display:none"></div>' +
      '<div class="row"><button class="btn back" id="evo-retry" style="display:none">Retry</button></div>';
    errBox = main.querySelector('#evo-err');
  }

  function loadMsg(t) {
    var m = document.querySelector('#evo-loadmsg');
    if (m) m.textContent = t;
  }

  function fail(msg) {
    state.busy = false;
    showErr(msg);
    var r = document.querySelector('#evo-retry');
    if (r) {
      r.style.display = '';
      r.onclick = function () { location.reload(); };
    }
  }

  function waitForBtn(re, what) {
    return waitFor(function () {
      return Array.prototype.slice.call(document.querySelectorAll('button')).find(function (x) {
        if (x.closest('#evo-start')) return false;
        var t = x.textContent || '';
        return re.test(t);
      }) || null;
    }, 20000, 'button ' + what);
  }

  function clickBtn(re, what) {
    return waitForBtn(re, what).then(function (b) { b.click(); return sleep(400); });
  }

  function setSelect(optRe, what) {
    return waitForSelect(optRe, what).then(function (found) {
      var setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
      setter.call(found.s, found.opt.value !== '' ? found.opt.value : found.opt.text);
      found.s.dispatchEvent(new Event('change', { bubbles: true }));
      return sleep(400);
    });
  }

  function sleep(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  function waitFor(fn, timeoutMs, label) {
    var start = Date.now();
    return new Promise(function (resolve, reject) {
      (function poll() {
        var v = null;
        try { v = fn(); } catch (e) { v = null; }
        if (v) return resolve(v);
        if (Date.now() - start > timeoutMs) return reject(new Error('Timed out waiting for ' + label));
        setTimeout(poll, 250);
      })();
    });
  }

  function gameReady() {
    var t = document.body ? document.body.innerText : '';
    return t.indexOf('Animal to play as') > -1 &&
      Array.prototype.slice.call(document.querySelectorAll('select')).some(function (s) { return !s.closest('#evo-start'); });
  }

  function waitForSelect(optRe, what) {
    return waitFor(function () {
      var sels = Array.prototype.slice.call(document.querySelectorAll('select'))
        .filter(function (s) { return !s.closest('#evo-start'); });
      var s = sels.find(function (sel) {
        return Array.prototype.slice.call(sel.options).some(function (o) { return optRe.test(o.textContent); });
      });
      return s ? { s: s, opt: Array.prototype.slice.call(s.options).find(function (o) { return optRe.test(o.textContent); }) } : null;
    }, 20000, 'picker ' + what);
  }

  function heartsLocked(side) {
    if (window.__evoRunOver !== true) return false;
    if (side === 'animal') return state.mode === 'Survival';
    return state.mode === 'Human Career';
  }

  function boot(side) {
    if (state.busy) return;
    state.busy = true;
    if (heartsLocked(side)) {
      state.step = 'loading';
      render();
      fail('No hearts remain from the last run, so Survival and Human Career stay locked. Press Retry for a fresh world with full hearts.');
      return;
    }
    if (state.booted) { (side === 'animal' ? applyAnimal() : applyHuman()).then(finish).catch(function (e) { fail(String(e && e.message || e)); }); return; }
    loadMsg('Booting the simulation\u2026');
    var sc = document.createElement('script');
    sc.src = './game.js';
    sc.onload = function () { state.booted = true; };
    sc.onerror = function () { fail('Could not load game.js. Check your connection and retry.'); };
    document.head.appendChild(sc);
    waitFor(gameReady, 45000, 'the game to boot').then(function () {
      return sleep(1500);
    }).then(function () {
      return side === 'animal' ? applyAnimal() : applyHuman();
    }).then(finish).catch(function (e) { fail(String(e && e.message || e)); });
  }

  function bodyText() { return document.body ? document.body.innerText : ''; }

  function modeClick(label, what) {
    if (modeMatches(label)) { mark('mode-skip:' + label); return sleep(300); }
    return clickBtn(new RegExp(String(label).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), what);
  }

  function applyAnimal() {
    loadMsg('Entering ' + state.mode + ' as ' + state.species + '\u2026');
    mark('animal-start');
    return modeClick(state.mode, 'mode ' + state.mode)
    .then(function () {
      mark('animal-mode');
      return clickBtn(new RegExp(state.biome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'biome ' + state.biome);
    }).then(function () {
      mark('animal-biome');
      return setSelect(new RegExp(state.species.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \u00B7'), 'species ' + state.species);
    }).then(function () {
      mark('animal-species');
      return clickBtn(/play as this animal/i, 'play button');
    }).then(function () {
      mark('animal-play');
      return sleep(2500);
    }).then(function () {
      return waitFor(function () { return window.__evoFollow === true ? true : null; }, 15000, 'possession')
      .then(function () { mark('animal-done'); },
      function () {
        mark('animal-fallback');
        return clickBtn(/play as nearest animal/i, 'nearest animal fallback').then(function () {
          return waitFor(function () { return window.__evoFollow === true ? true : null; }, 15000, 'fallback possession');
        }).then(function () { mark('animal-done'); });
      });
    });
  }

  function contractRe() {
    if (state.contract === 'Conservation') return /conservation$/i;
    if (state.contract === 'Oil contractor') return /oil contractor$/i;
    return /bioscience$/i;
  }

  function mark(step) { try { window.__evoStep = step; } catch (e) {} }

  function applyAdventure() {
    window.__evoBirthDate = '4/20/' + state.eraYear;
    loadMsg('Drafting a random hero in ' + state.eraYear + '\u2026');
    mark('adv-start');
    return modeClick('Adventure', 'mode Adventure')
    .then(function () {
      mark('adv-mode');
      return clickBtn(/random birth mode/i, 'random birth');
    }).then(function () {
      mark('adv-born');
      return sleep(2500);
    }).then(function () {
      mark('adv-playas');
      return waitFor(function () {
        var b = Array.prototype.slice.call(document.querySelectorAll('button')).find(function (x) {
          if (x.closest('#evo-start')) return false;
          var t = x.textContent || '';
          return /play as/i.test(t) && /BREACH/i.test(t) && !/this animal/i.test(t);
        });
        return b || null;
      }, 25000, 'adventure play-as');
    }).then(function (b) {
      b.click();
      return sleep(3000);
    }).then(function () {
      mark('adv-verify');
      return waitFor(function () { return window.__evoFollow === true ? true : null; }, 25000, 'adventure possession');
    }).then(function () {
      mark('adv-done');
    });
  }

  function applyHuman() {
    window.__evoBirthDate = '4/20/' + state.eraYear;
    if (state.mode === 'Adventure') return applyAdventure();
    if (state.mode === 'Builder Fortress') {
      loadMsg('Raising the Builder Fortress\u2026');
      mark('fort-start');
      return modeClick('Builder Fortress', 'mode Builder Fortress').then(function () {
        mark('fort-mode');
        return clickBtn(/play as builder/i, 'play as builder');
      }).then(function () {
        mark('fort-play');
        return sleep(2500);
      }).then(function () {
        mark('fort-verify');
        return waitFor(function () { return window.__evoFollow === true ? true : null; }, 20000, 'fortress possession');
      }).then(function () {
        mark('fort-done');
      });
    }
    loadMsg('Creating ' + state.persona + ' in ' + state.eraYear + '\u2026');
    mark('human-start');
    return modeClick(state.mode, 'mode ' + state.mode)
    .then(function () {
      mark('human-mode');
      return setSelect(new RegExp(state.persona.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \u00B7 BREACH$'), 'persona');
    }).then(function () {
      mark('human-persona');
      return setSelect(new RegExp(state.cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \u00B7 \\d+/20$'), 'class');
    }).then(function () {
      mark('human-class');
      return setSelect(new RegExp(state.sex + '$'), 'sex');
    }).then(function () {
      mark('human-sex');
      if (state.mode === 'Human Career') return setSelect(contractRe(), 'contract');
    }).then(function () {
      mark('human-contract');
      return clickBtn(/create character/i, 'create character');
    }).then(function () {
      mark('human-created');
      return sleep(1200);
    }).then(function () {
      mark('human-origin-click:' + state.origin);
      if (state.origin === 'random') return clickBtn(/random birth/i, 'random birth');
      else if (state.origin === 'rich') return clickBtn(/born rich/i, 'born rich');
      else if (state.origin === 'middle') return clickBtn(/middle class/i, 'middle class');
      return clickBtn(/born poor/i, 'born poor');
    }).then(function () {
      mark('human-origin-done');
      return sleep(800);
    }).then(function () {
      mark('human-borncheck');
      var eraName = null;
      for (var i = 0; i < ERAS.length; i++) {
        if (ERAS[i].year === state.eraYear) eraName = ERAS[i].name;
      }
      if (!eraName) throw new Error('Unknown era year ' + state.eraYear);
      return waitFor(function () {
        return bodyText().indexOf(eraName) > -1 ? true : null;
      }, 25000, 'era ' + eraName);
    }).then(function () {
      mark('human-seeded');
      return clickBtn(new RegExp('play as ' + state.persona.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), 'play as ' + state.persona);
    }).then(function () {
      mark('human-playas');
      return sleep(2500);
    }).then(function () {
      mark('human-verify');
      return waitFor(function () { return window.__evoFollow === true ? true : null; }, 20000, 'human possession');
    }).then(function () {
      mark('human-fieldday');
      return waitForBtn(/start field day/i, 'start field day').then(function (b) {
        b.click();
        return sleep(2000);
      }, function () { /* briefing may be skipped */ });
    });
  }

  function finish() {
    state.busy = false;
    saveLast();
    if (root && root.parentNode) root.parentNode.removeChild(root);
    if (!document.querySelector('#evo-menu-btn')) {
      var back = document.createElement('button');
      back.id = 'evo-menu-btn';
      back.textContent = '\u27F2 Start menu';
      back.title = 'Back to the start menu (reloads the world)';
      back.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9998;cursor:pointer;border:1px solid rgba(125,211,252,.4);' +
        'background:rgba(8,14,22,.85);color:#7dd3fc;border-radius:10px;padding:8px 14px;font-weight:700;font-size:13px';
      back.onclick = function () { location.reload(); };
      document.body.appendChild(back);
    }
    if (!document.querySelector('#evo-life-btn')) {
      var life = document.createElement('button');
      life.id = 'evo-life-btn';
      life.textContent = '\u{1F43E} New life';
      life.title = 'Start over in this same world (keeps the map, animals and date)';
      life.style.cssText = 'position:fixed;left:132px;bottom:12px;z-index:9998;cursor:pointer;border:1px solid rgba(52,211,153,.45);' +
        'background:rgba(6,26,18,.9);color:#6ee7b7;border-radius:10px;padding:8px 14px;font-weight:700;font-size:13px';
      life.onclick = function () {
        if (state.busy) return;
        state.step = 'side';
        if (root && !root.parentNode) document.body.appendChild(root);
        render();
      };
      document.body.appendChild(life);
    }
  }

  function currentModeKey() {
    var m = bodyText().match(/CURRENT MODE\s+([A-Za-z ]+)/i);
    var s = m ? m[1].toLowerCase() : '';
    if (/fortress/.test(s)) return 'fortress';
    if (/career|human/.test(s)) return 'career';
    if (/creative/.test(s)) return 'creative';
    if (/survival/.test(s)) return 'survival';
    if (/campaign/.test(s)) return 'campaign';
    if (/adventure/.test(s)) return 'adventure';
    return '';
  }

  function modeMatches(want) {
    var cur = currentModeKey();
    if (!cur) return false;
    want = String(want).toLowerCase();
    if (/fortress/.test(want)) return cur === 'fortress';
    if (/human career/.test(want)) return cur === 'career';
    if (/adventure/.test(want)) return cur === 'adventure';
    return cur === want.toLowerCase();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
