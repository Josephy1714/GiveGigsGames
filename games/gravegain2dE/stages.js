/* GraveGain2DE: Smash Slash Bash Mash — MoonRock Arena Stages */
(function () {
  'use strict';

  const STAGES = [
    {
      id: 'compact-spire',
      name: 'Compact Spire',
      subtitle: 'MoonRock Tri-Platform Altar',
      art: 'spire',
      theme: {
        skyTop: '#0b0618', skyBot: '#2a1458', mid: '#1a0b3a',
        accent: '#a78bfa', ground: '#3b4560', trim: '#c084fc', planet: '#7e22ce',
        fog: 'rgba(168,85,247,0.12)', glow: '#e9d5ff'
      },
      bounds: { left: -640, right: 640, top: -500, bottom: 440 },
      spawns: [[-170, -60], [170, -60], [-60, -190], [60, -190]],
      platforms: [
        { x: -300, y: 120, w: 600, h: 38, solid: true, ledges: true, style: 'altar' },
        { x: -260, y: 8, w: 130, h: 16, solid: false, style: 'rune' },
        { x: 130,  y: 8, w: 130, h: 16, solid: false, style: 'rune' },
        { x: -80,  y: -110, w: 160, h: 16, solid: false, style: 'rune' },
        { x: -40,  y: -210, w: 80, h: 12, solid: false, style: 'shard', moveY: 16, speed: 1.4, phase: 0.4 }
      ],
      props: [
        { kind: 'obelisk', x: -220, y: 120 }, { kind: 'obelisk', x: 220, y: 120 },
        { kind: 'altar', x: 0, y: 120 }, { kind: 'lantern', x: -90, y: -110 }, { kind: 'lantern', x: 90, y: -110 }
      ]
    },
    {
      id: 'luckystarship-hull',
      name: 'LuckyStarShip Hull',
      subtitle: 'Orbital Flat Deck Duel',
      art: 'hull',
      theme: {
        skyTop: '#01040f', skyBot: '#0b1c36', mid: '#071428',
        accent: '#38bdf8', ground: '#1e293b', trim: '#7dd3fc', planet: '#312e81',
        fog: 'rgba(56,189,248,0.10)', glow: '#bae6fd'
      },
      bounds: { left: -680, right: 680, top: -500, bottom: 430 },
      spawns: [[-220, -50], [220, -50], [-90, -50], [90, -50]],
      platforms: [
        { x: -360, y: 126, w: 720, h: 44, solid: true, ledges: true, style: 'deck' },
        { x: -300, y: 20, w: 90, h: 14, solid: false, style: 'panel', moveX: 40, speed: 0.9, phase: 0 },
        { x: 210,  y: 20, w: 90, h: 14, solid: false, style: 'panel', moveX: 40, speed: 0.9, phase: Math.PI },
        { x: -60,  y: -70, w: 120, h: 14, solid: false, style: 'panel' }
      ],
      props: [
        { kind: 'antenna', x: -300, y: 126 }, { kind: 'antenna', x: 300, y: 126 },
        { kind: 'vent', x: -120, y: 126 }, { kind: 'vent', x: 120, y: 126 },
        { kind: 'hatch', x: 0, y: 126 }
      ]
    },
    {
      id: 'whisper-grove',
      name: 'Whisper Grove Canopy',
      subtitle: 'Bioluminescent Mother Tree',
      art: 'grove',
      theme: {
        skyTop: '#02140f', skyBot: '#0a3d2e', mid: '#053525',
        accent: '#34d399', ground: '#14532d', trim: '#6ee7b7', planet: '#0f766e',
        fog: 'rgba(52,211,153,0.14)', glow: '#a7f3d0'
      },
      bounds: { left: -660, right: 660, top: -540, bottom: 450 },
      spawns: [[-190, -70], [190, -70], [-250, -200], [250, -200]],
      platforms: [
        { x: -280, y: 125, w: 560, h: 36, solid: true, ledges: true, style: 'root' },
        { x: -350, y: 15, w: 130, h: 16, solid: false, style: 'leaf', moveY: 32, speed: 1.15, phase: 0 },
        { x: 220,  y: 15, w: 130, h: 16, solid: false, style: 'leaf', moveY: 32, speed: 1.15, phase: Math.PI },
        { x: -95,  y: -95, w: 190, h: 16, solid: false, style: 'branch' },
        { x: -40,  y: -200, w: 80, h: 12, solid: false, style: 'leaf', moveX: 55, speed: 1.1, phase: 1.2 }
      ],
      props: [
        { kind: 'tree', x: 0, y: 125 }, { kind: 'mushroom', x: -180, y: 125 },
        { kind: 'mushroom', x: 170, y: 125 }, { kind: 'spore', x: -60, y: -95 }, { kind: 'spore', x: 60, y: -95 }
      ]
    },
    {
      id: 'deep-forge',
      name: 'Deep Forge Anvil',
      subtitle: 'Sparkite Twin Ledges & Lift',
      art: 'forge',
      theme: {
        skyTop: '#1a0702', skyBot: '#5c2208', mid: '#3b1405',
        accent: '#fbbf24', ground: '#44403c', trim: '#f59e0b', planet: '#b45309',
        fog: 'rgba(251,146,60,0.16)', glow: '#fde68a'
      },
      bounds: { left: -680, right: 680, top: -520, bottom: 460 },
      spawns: [[-220, -60], [220, -60], [0, -170], [0, -50]],
      platforms: [
        { x: -380, y: 122, w: 230, h: 40, solid: true, ledges: true, style: 'anvil' },
        { x: 150,  y: 122, w: 230, h: 40, solid: true, ledges: true, style: 'anvil' },
        { x: -95,  y: 70,  w: 190, h: 20, solid: false, style: 'lift', moveX: 110, speed: 1.0, phase: 0 },
        { x: -80,  y: -90, w: 160, h: 16, solid: false, style: 'spark' },
        { x: -250, y: -40, w: 70, h: 12, solid: false, style: 'spark' },
        { x: 180,  y: -40, w: 70, h: 12, solid: false, style: 'spark' }
      ],
      lavaY: 310,
      props: [
        { kind: 'anvil', x: -260, y: 122 }, { kind: 'anvil', x: 260, y: 122 },
        { kind: 'bellows', x: 0, y: 70 }, { kind: 'ember', x: -140, y: 122 }, { kind: 'ember', x: 140, y: 122 }
      ]
    },
    {
      id: 'necromatic-array',
      name: 'Necromatic Array',
      subtitle: 'Hades Ley-Line Spire',
      art: 'necro',
      theme: {
        skyTop: '#120318', skyBot: '#4c0a3a', mid: '#2a0730',
        accent: '#f43f5e', ground: '#27272a', trim: '#fb7185', planet: '#881337',
        fog: 'rgba(244,63,94,0.14)', glow: '#fecdd3'
      },
      bounds: { left: -660, right: 660, top: -540, bottom: 450 },
      spawns: [[-195, -70], [195, -70], [-110, -190], [110, -190]],
      platforms: [
        { x: -320, y: 130, w: 640, h: 36, solid: true, ledges: true, style: 'crypt' },
        { x: -240, y: 10, w: 120, h: 16, solid: false, style: 'bone', moveX: 55, speed: 1.25, phase: 0 },
        { x: 120,  y: 10, w: 120, h: 16, solid: false, style: 'bone', moveX: 55, speed: 1.25, phase: Math.PI },
        { x: -85,  y: -105, w: 170, h: 16, solid: false, style: 'pylon', moveY: 26, speed: 1.45, phase: 0.7 },
        { x: -30,  y: -215, w: 60, h: 12, solid: false, style: 'bone' }
      ],
      props: [
        { kind: 'pylon', x: -200, y: 130 }, { kind: 'pylon', x: 200, y: 130 },
        { kind: 'skull', x: 0, y: 130 }, { kind: 'runeRing', x: 0, y: -105 },
        { kind: 'coffin', x: -280, y: 130 }, { kind: 'coffin', x: 280, y: 130 }
      ]
    }
  ];

  const BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]));

  function cloneStagePlatforms(stage, time) {
    return stage.platforms.map((p) => {
      const ox = p.moveX ? Math.sin(time * (p.speed || 1) + (p.phase || 0)) * p.moveX : 0;
      const oy = p.moveY ? Math.sin(time * (p.speed || 1) + (p.phase || 0)) * p.moveY : 0;
      return {
        ...p,
        x: p.x + ox,
        y: p.y + oy,
        baseX: p.x,
        baseY: p.y
      };
    });
  }

  window.GG2DE_STAGES = {
    STAGES,
    get: (id) => BY_ID[id] || STAGES[0],
    getPlatformsAt: cloneStagePlatforms
  };
})();
