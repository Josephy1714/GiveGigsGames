import { SURFACE_IDS } from '../contracts.js';

export const SURFACE_PROPERTIES = Object.freeze({
  [SURFACE_IDS.ASPHALT]: {
    grip: 1.0,
    lateralGrip: 1.0,
    rollingDrag: 0.01,
    restitution: 0.04,
    label: 'Festive Asphalt',
  },
  [SURFACE_IDS.SNOW_DUSTED]: {
    grip: 0.88,
    lateralGrip: 0.84,
    rollingDrag: 0.016,
    restitution: 0.04,
    label: 'Snow-Dusted Road',
  },
  [SURFACE_IDS.BLACK_ICE]: {
    grip: 0.36,
    lateralGrip: 0.3,
    rollingDrag: 0.004,
    restitution: 0.06,
    label: 'Glacier Black Ice',
  },
  [SURFACE_IDS.BRIDGE_TIMBER]: {
    grip: 0.92,
    lateralGrip: 0.9,
    rollingDrag: 0.014,
    restitution: 0.05,
    label: 'Weathered Bridge Timber',
  },
  [SURFACE_IDS.RUMBLE_CURB]: {
    grip: 0.82,
    lateralGrip: 0.78,
    rollingDrag: 0.025,
    restitution: 0.08,
    label: 'Candy-Cane Curb',
  },
  [SURFACE_IDS.DEEP_SNOW_OFFROAD]: {
    grip: 0.62,
    lateralGrip: 0.58,
    rollingDrag: 0.065,
    restitution: 0.02,
    label: 'Deep Powder Snow',
  },
});

export const TRACK_DEFS = Object.freeze({
  'north-pole-gp': {
    id: 'north-pole-gp',
    name: 'North Pole Grand Prix',
    closed: true,
    sampleStepMeters: 4.0,
    checkpointCount: 24,
    defaultWidth: 20,
    sectors: [
      {
        id: 'village-plaza',
        name: 'Village Plaza & Gingerbread Hairpin',
        tStart: 0.0,
        tEnd: 0.28,
        theme: 'village',
      },
      {
        id: 'glacier-viaduct',
        name: 'Glacier Viaduct & Frozen Lake',
        tStart: 0.28,
        tEnd: 0.56,
        theme: 'glacier',
      },
      {
        id: 'aurora-cavern',
        name: 'Aurora Ice Cavern & Toy Workshop',
        tStart: 0.56,
        tEnd: 0.82,
        theme: 'cavern',
      },
      {
        id: 'starlight-ramp',
        name: 'Starlight Mega-Ramp & Finish Straight',
        tStart: 0.82,
        tEnd: 1.0,
        theme: 'starlight',
      },
    ],
    // Closed 3D control loop (~2.45 km) wrapping around the Snowglobe Colosseum valley
    nodes: [
      // Sector 1: Start/Finish Straight -> Village Plaza -> Gingerbread Hairpin
      { x: -65, y: 2.0, z: -290, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'village-plaza', zone: 'start-straight' },
      { x: 55, y: 2.0, z: -290, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'village-plaza', zone: 'start-straight' },
      { x: 175, y: 2.2, z: -286, width: 23, bankDeg: 2, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'village-plaza', zone: 'village-plaza' },
      { x: 295, y: 3.0, z: -248, width: 22, bankDeg: 6, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'village-plaza', zone: 'village-plaza' },
      { x: 380, y: 5.0, z: -152, width: 21, bankDeg: 9, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'village-plaza', zone: 'gingerbread-hairpin' },
      { x: 428, y: 7.0, z: -32, width: 21, bankDeg: 11, surfaceId: SURFACE_IDS.ASPHALT, sector: 'village-plaza', zone: 'gingerbread-hairpin' },
      { x: 390, y: 9.0, z: 80, width: 20, bankDeg: 10, surfaceId: SURFACE_IDS.ASPHALT, sector: 'village-plaza', zone: 'gingerbread-hairpin' },
      { x: 284, y: 12.0, z: 132, width: 20, bankDeg: 6, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'village-plaza', zone: 'viaduct-approach' },

      // Sector 2: +28m Glacier Viaduct -> Frozen Lake BLACK_ICE crossing
      { x: 205, y: 21.0, z: 200, width: 18, bankDeg: 2, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'glacier-viaduct', zone: 'glacier-viaduct' },
      { x: 116, y: 30.0, z: 268, width: 18, bankDeg: 0, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'glacier-viaduct', zone: 'glacier-viaduct' },
      { x: 6, y: 30.0, z: 300, width: 18, bankDeg: 0, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'glacier-viaduct', zone: 'glacier-viaduct' },
      { x: -105, y: 23.0, z: 300, width: 19, bankDeg: 3, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'glacier-viaduct', zone: 'glacier-viaduct' },
      { x: -205, y: 7.5, z: 278, width: 22, bankDeg: 4, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'glacier-viaduct', zone: 'frozen-lake' },
      { x: -295, y: 0.6, z: 226, width: 25, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'glacier-viaduct', zone: 'frozen-lake' },
      { x: -368, y: 0.6, z: 142, width: 25, bankDeg: 2, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'glacier-viaduct', zone: 'frozen-lake' },

      // Sector 3: Aurora Ice Cavern -> Toy Workshop S-Curves
      { x: -405, y: 5.5, z: 38, width: 19, bankDeg: 5, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'aurora-cavern', zone: 'aurora-cavern' },
      { x: -398, y: 9.0, z: -68, width: 19, bankDeg: 3, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'aurora-cavern', zone: 'aurora-cavern' },
      { x: -350, y: 10.0, z: -162, width: 19, bankDeg: -6, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'aurora-cavern', zone: 'aurora-cavern' },
      { x: -386, y: 8.5, z: -258, width: 20, bankDeg: 9, surfaceId: SURFACE_IDS.ASPHALT, sector: 'aurora-cavern', zone: 'toy-workshop-s' },
      { x: -332, y: 10.5, z: -342, width: 20, bankDeg: -9, surfaceId: SURFACE_IDS.ASPHALT, sector: 'aurora-cavern', zone: 'toy-workshop-s' },

      // Sector 4: Starlight Mega-Ramp & Finish Straight
      { x: -236, y: 16.5, z: -348, width: 20, bankDeg: 0, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'starlight-ramp', zone: 'starlight-ramp' },
      { x: -174, y: 22.0, z: -324, width: 21, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'starlight-ramp', zone: 'starlight-ramp-crest' },
      { x: -118, y: 4.5, z: -295, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'starlight-ramp', zone: 'starlight-landing' },
    ],
    branches: {
      frostShortcut: {
        id: 'frost-shortcut',
        name: 'Frost Shortcut',
        entryT: 0.150,
        exitT: 0.354,
        surfaceId: SURFACE_IDS.BLACK_ICE,
        side: 'inside',
        nodes: [
          { x: 295, y: 3.0, z: -248, width: 14, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: 248, y: 4.6, z: -142, width: 12, bankDeg: 4, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: 226, y: 6.8, z: -32, width: 12, bankDeg: 4, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: 242, y: 9.5, z: 66, width: 12, bankDeg: 3, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: 284, y: 12.0, z: 132, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.SNOW_DUSTED },
        ],
      },
      iceShelf: {
        id: 'ice-shelf',
        name: 'Ice Shelf Split',
        entryT: 0.490,
        exitT: 0.667,
        surfaceId: SURFACE_IDS.SNOW_DUSTED,
        side: 'inside',
        nodes: [
          { x: 6, y: 30.0, z: 300, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.BRIDGE_TIMBER },
          { x: -100, y: 17.8, z: 242, width: 13, bankDeg: -4, surfaceId: SURFACE_IDS.SNOW_DUSTED },
          { x: -195, y: 8.6, z: 202, width: 13, bankDeg: -3, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: -286, y: 2.5, z: 176, width: 14, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: -368, y: 0.6, z: 142, width: 16, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
        ],
      },
    },
    boostPads: [
      { t: 0.03, lateralOffset: -3.5, width: 4.5, length: 9, power: 1.0 },
      { t: 0.20, lateralOffset: 3.0, width: 4.5, length: 9, power: 1.0 },
      { t: 0.375, lateralOffset: 0.0, width: 5.0, length: 10, power: 1.15 },
      { t: 0.51, lateralOffset: -4.0, width: 5.0, length: 10, power: 1.1 },
      { t: 0.69, lateralOffset: 2.5, width: 4.5, length: 9, power: 1.0 },
      { t: 0.88, lateralOffset: 0.0, width: 6.0, length: 12, power: 1.25 },
    ],
    itemBoxes: [
      { t: 0.08, count: 4, spread: 13 },
      { t: 0.24, count: 4, spread: 12 },
      { t: 0.42, count: 4, spread: 11 },
      { t: 0.58, count: 4, spread: 13 },
      { t: 0.76, count: 4, spread: 12 },
      { t: 0.94, count: 4, spread: 13 },
    ],
    startGrid: Array.from({ length: 8 }, (_, idx) => {
      const row = Math.floor(idx / 2);
      const col = idx % 2;
      return {
        slot: idx,
        row,
        col,
        sOffset: -10 - row * 7.5,
        lateralOffset: col === 0 ? -3.6 : 3.6,
      };
    }),
  },

  'village-colosseum-dash': {
    id: 'village-colosseum-dash',
    name: 'Candy Plaza & Colosseum Dash',
    closed: true,
    sampleStepMeters: 4.0,
    checkpointCount: 18,
    defaultWidth: 21,
    sectors: [
      {
        id: 'village-plaza',
        name: 'Candy Plaza & Festive Straight',
        tStart: 0.0,
        tEnd: 0.34,
        theme: 'village',
      },
      {
        id: 'colosseum-esplanade',
        name: 'Colosseum Esplanade Sweep',
        tStart: 0.34,
        tEnd: 0.68,
        theme: 'glacier',
      },
      {
        id: 'starlight-chicane',
        name: 'Toymaker Chicane & Mini-Ramp',
        tStart: 0.68,
        tEnd: 1.0,
        theme: 'starlight',
      },
    ],
    // Compact (~1.16 km) interconnected circuit weaving between Village Plaza & Snowglobe Colosseum
    nodes: [
      { x: -60, y: 2.0, z: -268, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'village-plaza', zone: 'start-straight' },
      { x: 60, y: 2.0, z: -268, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'village-plaza', zone: 'start-straight' },
      { x: 175, y: 2.4, z: -242, width: 22, bankDeg: 5, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'village-plaza', zone: 'village-plaza' },
      { x: 228, y: 3.6, z: -158, width: 21, bankDeg: 8, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'village-plaza', zone: 'gingerbread-hairpin' },
      { x: 182, y: 4.2, z: -84, width: 21, bankDeg: 8, surfaceId: SURFACE_IDS.ASPHALT, sector: 'colosseum-esplanade', zone: 'colosseum-esplanade' },
      { x: 65, y: 2.6, z: -108, width: 22, bankDeg: 3, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'colosseum-esplanade', zone: 'colosseum-esplanade' },
      { x: -65, y: 2.6, z: -110, width: 22, bankDeg: 3, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'colosseum-esplanade', zone: 'colosseum-esplanade' },
      { x: -178, y: 3.6, z: -116, width: 20, bankDeg: 7, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'starlight-chicane', zone: 'toy-workshop-s' },
      { x: -222, y: 4.4, z: -188, width: 20, bankDeg: 7, surfaceId: SURFACE_IDS.ASPHALT, sector: 'starlight-chicane', zone: 'toy-workshop-s' },
      { x: -162, y: 6.2, z: -255, width: 21, bankDeg: 2, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'starlight-chicane', zone: 'starlight-ramp' },
    ],
    branches: {
      gingerbreadAlley: {
        id: 'gingerbread-alley',
        name: 'Gingerbread Market Cut',
        entryT: 0.221,
        exitT: 0.400,
        surfaceId: SURFACE_IDS.BLACK_ICE,
        side: 'inside',
        nodes: [
          { x: 175, y: 2.4, z: -242, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: 162, y: 3.1, z: -162, width: 13, bankDeg: 3, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: 182, y: 4.2, z: -84, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT },
        ],
      },
      esplanadeShortcut: {
        id: 'esplanade-shortcut',
        name: 'Toymaker Timber Pass',
        entryT: 0.737,
        exitT: 0.904,
        surfaceId: SURFACE_IDS.BRIDGE_TIMBER,
        side: 'inside',
        nodes: [
          { x: -178, y: 3.6, z: -116, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.BRIDGE_TIMBER },
          { x: -158, y: 4.4, z: -188, width: 13, bankDeg: 3, surfaceId: SURFACE_IDS.SNOW_DUSTED },
          { x: -162, y: 6.2, z: -255, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.BRIDGE_TIMBER },
        ],
      },
    },
    boostPads: [
      { t: 0.04, lateralOffset: -3.0, width: 4.5, length: 9, power: 1.05 },
      { t: 0.28, lateralOffset: 2.5, width: 4.5, length: 9, power: 1.05 },
      { t: 0.48, lateralOffset: 0.0, width: 5.0, length: 10, power: 1.15 },
      { t: 0.72, lateralOffset: -2.5, width: 4.5, length: 9, power: 1.05 },
      { t: 0.945, lateralOffset: 0.0, width: 5.5, length: 11, power: 1.2 },
    ],
    itemBoxes: [
      { t: 0.11, count: 4, spread: 13 },
      { t: 0.34, count: 4, spread: 12 },
      { t: 0.56, count: 4, spread: 13 },
      { t: 0.79, count: 4, spread: 12 },
    ],
    startGrid: Array.from({ length: 8 }, (_, idx) => {
      const row = Math.floor(idx / 2);
      const col = idx % 2;
      return {
        slot: idx,
        row,
        col,
        sOffset: -10 - row * 7.2,
        lateralOffset: col === 0 ? -3.5 : 3.5,
      };
    }),
  },

  'glacier-cavern-sprint': {
    id: 'glacier-cavern-sprint',
    name: 'Frozen Lake & Cavern Sprint',
    closed: true,
    sampleStepMeters: 4.0,
    checkpointCount: 20,
    defaultWidth: 21,
    sectors: [
      {
        id: 'north-promenade',
        name: 'Colosseum North Promenade',
        tStart: 0.0,
        tEnd: 0.32,
        theme: 'village',
      },
      {
        id: 'frozen-lake',
        name: 'Lakeside Viaduct & Ice Basin',
        tStart: 0.32,
        tEnd: 0.68,
        theme: 'glacier',
      },
      {
        id: 'aurora-cavern',
        name: 'Aurora Crystal Cavern',
        tStart: 0.68,
        tEnd: 1.0,
        theme: 'cavern',
      },
    ],
    // Compact (~1.30 km) interconnected northern lake, bridge & cavern sprint circuit
    nodes: [
      { x: -62, y: 2.0, z: 112, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'north-promenade', zone: 'start-straight' },
      { x: 58, y: 2.0, z: 112, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.ASPHALT, sector: 'north-promenade', zone: 'start-straight' },
      { x: 162, y: 4.5, z: 142, width: 20, bankDeg: 6, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'north-promenade', zone: 'glacier-viaduct' },
      { x: 204, y: 12.5, z: 222, width: 19, bankDeg: 4, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'frozen-lake', zone: 'glacier-viaduct' },
      { x: 124, y: 15.5, z: 286, width: 19, bankDeg: 0, surfaceId: SURFACE_IDS.BRIDGE_TIMBER, sector: 'frozen-lake', zone: 'glacier-viaduct' },
      { x: 18, y: 4.5, z: 278, width: 22, bankDeg: 2, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'frozen-lake', zone: 'frozen-lake' },
      { x: -96, y: 0.9, z: 252, width: 25, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'frozen-lake', zone: 'frozen-lake' },
      { x: -214, y: 1.0, z: 242, width: 24, bankDeg: 4, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'aurora-cavern', zone: 'frozen-lake' },
      { x: -272, y: 4.6, z: 168, width: 20, bankDeg: 6, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'aurora-cavern', zone: 'aurora-cavern' },
      { x: -222, y: 5.5, z: 108, width: 20, bankDeg: 4, surfaceId: SURFACE_IDS.BLACK_ICE, sector: 'aurora-cavern', zone: 'aurora-cavern' },
      { x: -138, y: 2.8, z: 110, width: 22, bankDeg: 0, surfaceId: SURFACE_IDS.SNOW_DUSTED, sector: 'north-promenade', zone: 'start-straight' },
    ],
    branches: {
      iceIslandCut: {
        id: 'ice-island-cut',
        name: 'Ice Island Direct Cut',
        entryT: 0.483,
        exitT: 0.695,
        surfaceId: SURFACE_IDS.BLACK_ICE,
        side: 'inside',
        nodes: [
          { x: 18, y: 4.5, z: 278, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: -85, y: 0.9, z: 206, width: 14, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
          { x: -214, y: 1.0, z: 242, width: 16, bankDeg: 0, surfaceId: SURFACE_IDS.BLACK_ICE },
        ],
      },
      cavernRidgeCut: {
        id: 'cavern-ridge-cut',
        name: 'Cavern South Chute',
        entryT: 0.782,
        exitT: 0.932,
        surfaceId: SURFACE_IDS.SNOW_DUSTED,
        side: 'inside',
        nodes: [
          { x: -272, y: 4.6, z: 168, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.SNOW_DUSTED },
          { x: -195, y: 3.4, z: 148, width: 13, bankDeg: 0, surfaceId: SURFACE_IDS.SNOW_DUSTED },
          { x: -138, y: 2.8, z: 110, width: 15, bankDeg: 0, surfaceId: SURFACE_IDS.SNOW_DUSTED },
        ],
      },
    },
    boostPads: [
      { t: 0.04, lateralOffset: -3.0, width: 4.5, length: 9, power: 1.05 },
      { t: 0.30, lateralOffset: 0.0, width: 5.0, length: 10, power: 1.15 },
      { t: 0.555, lateralOffset: -3.5, width: 5.0, length: 10, power: 1.1 },
      { t: 0.76, lateralOffset: 2.0, width: 4.5, length: 9, power: 1.08 },
      { t: 0.965, lateralOffset: 0.0, width: 5.0, length: 10, power: 1.18 },
    ],
    itemBoxes: [
      { t: 0.12, count: 4, spread: 13 },
      { t: 0.38, count: 4, spread: 12 },
      { t: 0.60, count: 4, spread: 13 },
      { t: 0.84, count: 4, spread: 12 },
    ],
    startGrid: Array.from({ length: 8 }, (_, idx) => {
      const row = Math.floor(idx / 2);
      const col = idx % 2;
      return {
        slot: idx,
        row,
        col,
        sOffset: -10 - row * 7.2,
        lateralOffset: col === 0 ? -3.5 : 3.5,
      };
    }),
  },
});

export const TRACK_ORDER = Object.freeze([
  'village-colosseum-dash',
  'glacier-cavern-sprint',
  'north-pole-gp',
]);

export const TRACK_META = Object.freeze({
  'village-colosseum-dash': {
    id: 'village-colosseum-dash',
    shortName: 'Candy Plaza Dash',
    lengthLabel: '~1.1 km',
    description: 'Compact village, esplanade & mini-ramp loop',
  },
  'glacier-cavern-sprint': {
    id: 'glacier-cavern-sprint',
    shortName: 'Frozen Lake Sprint',
    lengthLabel: '~1.1 km',
    description: 'Timber bridge, Frozen Lake ice & aurora tunnel',
  },
  'north-pole-gp': {
    id: 'north-pole-gp',
    shortName: 'North Pole GP',
    lengthLabel: '~2.45 km',
    description: 'Full 4-sector valley tour & 30m Glacier Viaduct',
  },
});

export const WORLD_CONNECTOR_ROADS = Object.freeze([
  {
    id: 'south-royal-boulevard',
    name: 'Royal South Boulevard',
    surfaceId: SURFACE_IDS.ASPHALT,
    width: 18,
    nodes: [
      { x: 0, y: 2.02, z: -288 },
      { x: 0, y: 2.25, z: -210 },
      { x: 0, y: 1.85, z: -140 },
      { x: 0, y: 1.20, z: -76 },
      { x: 0, y: 1.17, z: -61 },
    ],
  },
  {
    id: 'east-gingerbread-causeway',
    name: 'Gingerbread East Causeway',
    surfaceId: SURFACE_IDS.SNOW_DUSTED,
    width: 16,
    nodes: [
      { x: 422, y: 6.95, z: -12 },
      { x: 286, y: 5.6, z: -8 },
      { x: 168, y: 3.3, z: -2 },
      { x: 76, y: 1.20, z: 0 },
      { x: 61, y: 1.17, z: 0 },
    ],
  },
  {
    id: 'north-lake-causeway',
    name: 'North Lake Timber Link',
    surfaceId: SURFACE_IDS.BRIDGE_TIMBER,
    width: 16,
    nodes: [
      { x: 0, y: 0.08, z: 228 },
      { x: 0, y: 1.45, z: 152 },
      { x: 0, y: 1.20, z: 76 },
      { x: 0, y: 1.17, z: 61 },
    ],
  },
  {
    id: 'west-workshop-causeway',
    name: 'Workshop West Causeway',
    surfaceId: SURFACE_IDS.SNOW_DUSTED,
    width: 16,
    nodes: [
      { x: -400, y: 6.2, z: 18 },
      { x: -275, y: 4.5, z: 10 },
      { x: -162, y: 2.8, z: 4 },
      { x: -76, y: 1.20, z: 0 },
      { x: -61, y: 1.17, z: 0 },
    ],
  },
]);

// Ease the grade at both joints so a low chassis can enter the ramp and
// transition onto the deck without catching on a hard change in slope.
export function sampleArenaRampHeight(ramp, t) {
  const ease = 0.2;
  const u = Math.max(0, Math.min(1, t));
  let rise = u - ease * 0.5;
  if (u < ease) rise = u * u / (2 * ease);
  if (u > 1 - ease) rise = 1 - ease - (1 - u) ** 2 / (2 * ease);
  return ramp.start.y + (ramp.end.y - ramp.start.y) * rise / (1 - ease);
}

function buildArenaDefs() {
  const center = { x: 0, y: 0, z: 0 };
  const cornerAnglesDeg = [45, 135, 225, 315];
  const deckWidth = 17;

  // 8 launch ramps: 2 per Corner Gift Deck (one ascending clockwise, one counter-clockwise along mid ring)
  const ramps = [];
  let rampId = 0;
  for (let c = 0; c < cornerAnglesDeg.length; c++) {
    const cornerDeg = cornerAnglesDeg[c];
    const cornerRad = (cornerDeg * Math.PI) / 180;
    const deckR = 60.5;
    const deckX = Math.cos(cornerRad) * deckR;
    const deckZ = Math.sin(cornerRad) * deckR;
    const tangentX = -Math.sin(cornerRad);
    const tangentZ = Math.cos(cornerRad);

    for (const dir of [-1, 1]) {
      const startX = deckX + tangentX * dir * 20;
      const startZ = deckZ + tangentZ * dir * 20;
      const endX = deckX + tangentX * dir * (deckWidth * 0.5 - 0.05);
      const endZ = deckZ + tangentZ * dir * (deckWidth * 0.5 - 0.05);
      ramps.push({
        id: `corner-ramp-${rampId++}`,
        cornerIndex: c,
        start: { x: startX, y: 1.2, z: startZ },
        end: { x: endX, y: 6.5, z: endZ },
        width: 7.2,
        length: Math.hypot(endX - startX, endZ - startZ),
        yaw: Math.atan2(endX - startX, endZ - startZ),
        surfaceId: SURFACE_IDS.BRIDGE_TIMBER,
      });
    }
  }

  // 8 radial spawn pads on the Mid Snow-Cobblestone Ring facing inward
  const spawnPads = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI * 2) / 8;
    const r = 51;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const yaw = Math.atan2(-x, -z);
    return { id: `spawn-${i}`, index: i, x, y: 1.3, z, yaw };
  });

  // 12 item box nodes (4 lower rink, 4 mid ring, 4 corner gift decks)
  const itemBoxes = [];
  for (let i = 0; i < 4; i++) {
    const aLower = (i * Math.PI) / 2;
    itemBoxes.push({
      id: `item-lower-${i}`,
      tier: 'lowerRink',
      x: Math.cos(aLower) * 27,
      y: 0.9,
      z: Math.sin(aLower) * 27,
    });
    const aMid = (i * Math.PI) / 2 + Math.PI / 4;
    itemBoxes.push({
      id: `item-mid-${i}`,
      tier: 'midRing',
      x: Math.cos(aMid) * 46,
      y: 2.1,
      z: Math.sin(aMid) * 46,
    });
    const aDeck = (cornerAnglesDeg[i] * Math.PI) / 180;
    itemBoxes.push({
      id: `item-deck-${i}`,
      tier: 'cornerDeck',
      x: Math.cos(aDeck) * 60.5,
      y: 7.4,
      z: Math.sin(aDeck) * 60.5,
    });
  }

  // 6 boost pads (4 on Mid Ring cardinal axes, 2 on Lower BLACK_ICE Rink)
  const boostPads = [
    { id: 'arena-boost-0', x: 52, y: 1.25, z: 0, yaw: 0, width: 5, length: 8, power: 1.15 },
    { id: 'arena-boost-1', x: -52, y: 1.25, z: 0, yaw: Math.PI, width: 5, length: 8, power: 1.15 },
    { id: 'arena-boost-2', x: 0, y: 1.25, z: 52, yaw: Math.PI / 2, width: 5, length: 8, power: 1.15 },
    { id: 'arena-boost-3', x: 0, y: 1.25, z: -52, yaw: -Math.PI / 2, width: 5, length: 8, power: 1.15 },
    { id: 'arena-boost-4', x: 27, y: 0.05, z: 0, yaw: 0, width: 4.5, length: 7.5, power: 1.2 },
    { id: 'arena-boost-5', x: -27, y: 0.05, z: 0, yaw: Math.PI, width: 4.5, length: 7.5, power: 1.2 },
  ];

  // 24 gift/coin nodes (4 on turntable, 8 on lower rink, 8 on mid ring, 4 on corner decks)
  const giftNodes = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    giftNodes.push({
      id: `gift-turntable-${i}`,
      tier: 'centralTurntable',
      x: Math.cos(a) * 11.5,
      y: 3.1,
      z: Math.sin(a) * 11.5,
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    giftNodes.push({
      id: `gift-lower-${i}`,
      tier: 'lowerRink',
      x: Math.cos(a) * 29.5,
      y: 0.65,
      z: Math.sin(a) * 29.5,
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    giftNodes.push({
      id: `gift-mid-${i}`,
      tier: 'midRing',
      x: Math.cos(a) * 58,
      y: 1.85,
      z: Math.sin(a) * 58,
    });
  }
  for (let i = 0; i < 4; i++) {
    const a = (cornerAnglesDeg[i] * Math.PI) / 180;
    giftNodes.push({
      id: `gift-deck-${i}`,
      tier: 'cornerDeck',
      x: Math.cos(a) * 65,
      y: 7.15,
      z: Math.sin(a) * 65,
    });
  }

  // 4 Corner Gift Deck definitions at Y = +6.5m
  const cornerGiftDecks = cornerAnglesDeg.map((deg, i) => {
    const rad = (deg * Math.PI) / 180;
    const r = 60.5;
    return {
      id: `corner-deck-${i}`,
      angleDeg: deg,
      x: Math.cos(rad) * r,
      y: 6.5,
      z: Math.sin(rad) * r,
      width: deckWidth,
      depth: 15,
      yaw: Math.atan2(-Math.cos(rad), -Math.sin(rad)),
      surfaceId: SURFACE_IDS.BRIDGE_TIMBER,
    };
  });

  const colosseumTiers = {
    lowerRink: {
      y: 0,
      innerRadius: 16,
      outerRadius: 38,
      surfaceId: SURFACE_IDS.BLACK_ICE,
    },
    centralTurntable: {
      y: 2.5,
      innerRadius: 4.5,
      outerRadius: 16,
      apronOuterRadius: 23,
      rpm: 1.5,
      surfaceId: SURFACE_IDS.ASPHALT,
    },
    midRing: {
      y: 1.2,
      innerRadius: 38,
      outerRadius: 74,
      surfaceId: SURFACE_IDS.SNOW_DUSTED,
    },
    cornerGiftDecks,
  };

  const bankTan = Math.tan((12 * Math.PI) / 180);
  const sectorAngle = Math.PI / 4;
  const halfSector = Math.PI / 8;
  const cosHalfSector = Math.cos(halfSector);

  function getGroundHeightAt(x, z, refY = null) {
    const r = Math.hypot(x, z);
    const localAngle = (((Math.atan2(z, x) - halfSector) % sectorAngle) + sectorAngle) % sectorAngle - halfSector;
    const octScale = Math.cos(localAngle) / cosHalfSector;
    const octR = r * octScale;

    let baseY = colosseumTiers.lowerRink.y;
    if (r <= colosseumTiers.centralTurntable.outerRadius) {
      baseY = colosseumTiers.centralTurntable.y;
    } else if (r <= colosseumTiers.centralTurntable.apronOuterRadius) {
      const t = (colosseumTiers.centralTurntable.apronOuterRadius - r) /
        Math.max(0.1, colosseumTiers.centralTurntable.apronOuterRadius - colosseumTiers.centralTurntable.outerRadius);
      baseY = colosseumTiers.centralTurntable.y * t;
    } else if (octR <= colosseumTiers.lowerRink.outerRadius - 2.5) {
      baseY = colosseumTiers.lowerRink.y;
    } else if (octR <= colosseumTiers.lowerRink.outerRadius + 1.5) {
      const t = (octR - (colosseumTiers.lowerRink.outerRadius - 2.5)) / 4.0;
      baseY = colosseumTiers.midRing.y * t;
    } else if (octR <= colosseumTiers.midRing.outerRadius) {
      baseY = colosseumTiers.midRing.y;
    } else {
      const wallGain = (octR - colosseumTiers.midRing.outerRadius) / Math.max(0.05, bankTan);
      baseY = Math.min(colosseumTiers.midRing.y + 16, colosseumTiers.midRing.y + wallGain);
    }

    let bestY = baseY;

    // 8 Launch Ramps connecting Mid Ring (Y = 1.2) up to Corner Gift Decks (Y = 6.5)
    for (let i = 0; i < ramps.length; i++) {
      const ramp = ramps[i];
      const dx = ramp.end.x - ramp.start.x;
      const dz = ramp.end.z - ramp.start.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = ((x - ramp.start.x) * dx + (z - ramp.start.z) * dz) / lenSq;
      if (t < -0.02 || t > 1.02) continue;
      const clampedT = Math.max(0, Math.min(1, t));
      const px = ramp.start.x + dx * clampedT;
      const pz = ramp.start.z + dz * clampedT;
      const distLateral = Math.hypot(x - px, z - pz);
      if (distLateral <= ramp.width * 0.5 + 0.4) {
        const rampY = sampleArenaRampHeight(ramp, clampedT);
        if ((refY === null || refY >= rampY - 1.5) && rampY > bestY) {
          bestY = rampY;
        }
      }
    }

    // 4 Corner Gift Decks (Y = 6.5) - skip deck surface if query originates well underneath the deck
    for (let i = 0; i < cornerGiftDecks.length; i++) {
      const deck = cornerGiftDecks[i];
      const rx = x - deck.x;
      const rz = z - deck.z;
      const c = Math.cos(deck.yaw);
      const s = Math.sin(deck.yaw);
      const lx = rx * c - rz * s;
      const lz = rx * s + rz * c;
      if (Math.abs(lx) <= deck.width * 0.5 && Math.abs(lz) <= deck.depth * 0.5) {
        if ((refY === null || refY >= deck.y - 1.8) && deck.y > bestY) {
          bestY = deck.y;
        }
      }
    }

    return bestY;
  }

  return Object.freeze({
    'snowglobe-colosseum': {
      id: 'snowglobe-colosseum',
      name: 'Snowglobe Colosseum',
      center,
      size: 160,
      apothem: 80,
      radius: 74,
      floorY: 0,
      outerRadius: 86.6,
      sides: 8,
      wallBankDeg: 12,
      wallHeight: 16,
      domeRadius: 84,
      treeHeight: 90,
      getGroundHeightAt,
      tiers: colosseumTiers,
      ramps,
      spawnPads,
      itemBoxes,
      boostPads,
      giftNodes,
    },
  });
}

export const ARENA_DEFS = buildArenaDefs();
