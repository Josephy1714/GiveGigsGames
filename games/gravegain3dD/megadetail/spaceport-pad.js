// spaceport-pad.js � Pad 420 mega-detail module (GraveGain 3D).
// Site: launch mount + service gantry with cross-bracing, fuel spheres + pipes,
// blast trenches, floodlight towers, fueling arms, plus full pad support campus.
// KIT CONTRACT (city-builder.js scout): export buildSpaceportPad(api, detail) where
// api = {scene,BABYLON,M,addBox,addCyl,addSphere,addSurfaceBox,addAABBCollider,ROADS,
// CIRCLES,DISTRICTS,BUILDING_ZONES,LANDMARKS,getPotomacCenterZ,getPotomacHalfWidth,
// getDistrictAt,rand,isWaterAt,isPointInAnyCircle,registerChunkMesh,towers,animated}.
// RULES OBEYED: ONLY shared M.* materials (never fresh-from-scratch materials); every static
// mesh goes through addBox/addCyl/addSphere which freeze + set isPickable=false +
// registerChunkMesh (LOD/cull hook); repeats via shared-source instancing inside those
// helpers; runtime RNG only via api.rand (R); heavy sub-parts gated on detail (0..3).
export function buildSpaceportPad(api, detail = 3) {
  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,
    getDistrictAt, rand, isWaterAt, isPointInAnyCircle, animated } = api;
  const R = () => rand();
  const PX = 632.0, PZ = -668.0, PY = 0.0; // LuckyStarShip420 Pad (city-data launchpad landmark).
  const D = (typeof detail === 'number') ? detail : 3;
  const stats = { boxes: 0, cyls: 0, spheres: 0, colliders: 0 };
  const _beacons = []; const _holo = [];
  const B = (m,x,y,z,w,h,d,r=0,c=false,meta) => { const k = addBox(m,x,y,z,w,h,d,r,c,meta||{}); stats.boxes++; return k; };
  const C = (m,x,y,z,dm,h,c=false,meta) => { const k = addCyl(m,x,y,z,dm,h,c,meta||{}); stats.cyls++; return k; };
  const S = (m,x,y,z,a,b2,c2) => { const k = addSphere(m,x,y,z,a,b2,c2); stats.spheres++; return k; };
  const K = (x,y,z,w,h,d,meta) => { addAABBCollider(x,y,z,w,h,d,meta||{}); stats.colliders++; };
  function padMountBase() {
    // Launch mount base ring + pedestals � anchor offset (0,0), 88 boxes / 26 cyls / 6 spheres.
    B(M.blastPad, PX-17.95, 10.92, PZ-9.89, 4.61, 0.32, 0.30, 0.00, true, { kind: 'mount' }); // cornice/trim course 0
    B(M.armorDeck, PX-12.26, 14.11, PZ-5.24, 0.55, 0.82, 6.05, 0.39, false);
    B(M.concrete, PX+11.27, 20.67, PZ-5.03, 3.78, 3.65, 4.52, 0.00, false);
    B(M.steel, PX-21.17, 3.26, PZ-8.64, 2.06, 1.60, 4.20, 0.39, false);
    B(M.blastPad, PX-7.07, 23.22, PZ-20.13, 1.64, 0.59, 6.33, 0.00, false); // railing baluster panel 0
    B(M.armorDeck, PX-22.04, 22.19, PZ+17.52, 1.68, 9.53, 3.61, 1.57, false);
    B(M.concrete, PX-6.43, 7.85, PZ+8.83, 1.85, 2.11, 5.16, 1.57, false);
    B(M.steel, PX+18.61, 0.81, PZ+4.73, 6.27, 1.44, 3.98, 0.00, false);
    B(M.blastPad, PX+4.15, 24.87, PZ-3.13, 1.64, 2.75, 1.32, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX+4.15, 25.47, PZ-3.13, 1.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-2.89, 6.30, PZ-15.78, 5.00, 1.92, 11.89, 0.00, false);
    B(M.concrete, PX-12.12, 3.28, PZ+20.34, 4.29, 4.10, 2.10, 0.00, false);
    B(M.steel, PX+16.12, 23.59, PZ-7.11, 4.51, 1.39, 4.88, 1.57, false);
    B(M.blastPad, PX+5.54, 26.04, PZ-14.96, 2.39, 3.47, 5.51, 0.39, false); // cornice/trim course 1
    B(M.armorDeck, PX+19.04, 6.13, PZ-22.25, 2.03, 0.28, 5.53, 0.79, false);
    B(M.concrete, PX+19.00, 9.40, PZ+7.88, 6.93, 3.89, 2.04, 0.00, false);
    B(M.steel, PX+0.27, 9.56, PZ+17.90, 0.83, 0.37, 4.57, 0.00, false);
    B(M.blastPad, PX+2.66, 10.95, PZ-14.59, 2.30, 3.07, 6.50, 0.79, false); // railing baluster panel 1
    B(M.armorDeck, PX+14.43, 12.12, PZ-12.78, 2.78, 2.88, 3.72, 0.00, false);
    B(M.concrete, PX+16.59, 4.40, PZ+11.09, 5.49, 0.88, 3.16, 0.00, false);
    B(M.steel, PX-17.37, 22.59, PZ-2.89, 5.66, 3.07, 5.44, 0.39, false);
    B(M.blastPad, PX-5.52, 6.13, PZ-1.80, 1.88, 10.06, 6.73, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX-5.52, 6.73, PZ-1.80, 1.69, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-3.93, 15.03, PZ-11.38, 12.28, 3.59, 3.17, 0.79, false);
    B(M.concrete, PX-12.59, 25.67, PZ-15.36, 3.78, 0.70, 5.57, 0.79, false);
    B(M.steel, PX-18.48, 12.66, PZ+19.18, 1.38, 3.84, 2.97, 0.39, true, { kind: 'mount' });
    B(M.blastPad, PX+12.11, 17.90, PZ-6.40, 2.28, 3.82, 4.21, 1.57, false); // cornice/trim course 2
    B(M.armorDeck, PX+8.68, 25.98, PZ+8.08, 3.86, 2.71, 4.32, 0.00, false);
    B(M.concrete, PX+5.05, 16.94, PZ-4.36, 3.00, 0.31, 2.10, 0.39, false);
    B(M.steel, PX+21.16, 16.81, PZ-16.26, 3.52, 1.13, 3.45, 0.00, false);
    B(M.blastPad, PX+9.83, 19.83, PZ-5.66, 8.58, 4.70, 4.76, 0.00, false); // railing baluster panel 2
    B(M.armorDeck, PX-2.41, 19.89, PZ-20.43, 2.78, 3.68, 5.91, 0.39, false);
    B(M.concrete, PX+6.09, 1.90, PZ+2.46, 0.57, 8.46, 6.61, 0.00, false);
    B(M.steel, PX-12.24, 23.30, PZ+14.74, 3.02, 2.43, 0.71, 0.00, false);
    B(M.blastPad, PX-14.20, 10.09, PZ+3.98, 2.52, 2.73, 1.36, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-14.20, 10.69, PZ+3.98, 2.27, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-2.95, 1.82, PZ+17.99, 5.84, 3.34, 2.57, 0.39, false);
    B(M.concrete, PX-17.30, 16.67, PZ-18.36, 6.15, 3.58, 3.61, 0.00, false);
    B(M.steel, PX+15.99, 22.51, PZ-13.14, 2.97, 3.27, 5.05, 1.57, false);
    B(M.blastPad, PX+22.01, 19.47, PZ+21.57, 3.87, 2.70, 0.71, 0.00, false); // cornice/trim course 3
    B(M.armorDeck, PX-4.13, 21.43, PZ-14.23, 6.01, 3.68, 3.83, 1.57, false);
    B(M.concrete, PX-17.98, 21.22, PZ-9.69, 6.42, 2.17, 2.06, 0.79, false);
    B(M.steel, PX+11.36, 5.09, PZ-2.09, 4.76, 0.58, 2.78, 0.00, false);
    B(M.blastPad, PX+4.54, 1.39, PZ+5.48, 0.78, 9.61, 4.86, 0.00, false); // railing baluster panel 3
    B(M.armorDeck, PX-16.40, 7.51, PZ+3.43, 2.59, 2.59, 3.53, 0.39, false);
    B(M.concrete, PX+16.42, 25.57, PZ-18.54, 4.38, 4.61, 0.37, 0.39, false);
    B(M.steel, PX-7.34, 9.29, PZ+10.14, 6.51, 3.67, 3.27, 1.57, false);
    B(M.blastPad, PX+1.25, 14.71, PZ+2.54, 4.20, 4.69, 1.71, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+1.25, 15.31, PZ+2.54, 3.78, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-18.88, 20.42, PZ+8.01, 1.47, 9.60, 10.17, 0.00, false);
    B(M.concrete, PX+7.44, 15.07, PZ-19.85, 6.11, 2.92, 4.61, 0.00, true, { kind: 'mount' });
    B(M.steel, PX+4.19, 17.89, PZ-10.08, 6.15, 0.29, 1.98, 0.39, false);
    B(M.blastPad, PX-5.03, 9.42, PZ-1.87, 6.69, 1.94, 4.13, 0.00, false); // cornice/trim course 4
    B(M.armorDeck, PX-4.70, 13.47, PZ+0.11, 10.54, 0.64, 4.61, 0.39, false);
    B(M.concrete, PX+2.69, 19.73, PZ-1.17, 0.78, 2.15, 6.08, 0.00, false);
    B(M.steel, PX+6.80, 9.37, PZ+17.85, 5.53, 2.40, 0.68, 0.00, false);
    B(M.blastPad, PX-0.96, 25.70, PZ-14.74, 3.88, 4.55, 0.38, 0.00, false); // railing baluster panel 4
    B(M.armorDeck, PX+8.94, 4.65, PZ-12.18, 5.01, 4.34, 5.65, 0.00, false);
    B(M.concrete, PX-22.38, 14.58, PZ+0.77, 2.42, 2.09, 0.51, 0.00, false);
    B(M.steel, PX+1.63, 7.12, PZ+12.95, 3.79, 11.07, 2.23, 0.79, false);
    B(M.blastPad, PX+19.36, 6.52, PZ-16.80, 3.64, 4.46, 1.76, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+19.36, 7.12, PZ-16.80, 3.28, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-2.69, 17.64, PZ-18.48, 5.25, 2.15, 2.89, 0.39, false);
    B(M.concrete, PX-21.22, 13.92, PZ+4.96, 3.76, 4.06, 5.52, 0.00, false);
    B(M.steel, PX-17.35, 17.61, PZ-3.31, 6.64, 3.01, 6.00, 0.00, false);
    B(M.blastPad, PX-10.15, 16.34, PZ+9.39, 0.38, 2.33, 3.06, 0.00, false); // cornice/trim course 5
    B(M.armorDeck, PX-4.17, 13.13, PZ+21.96, 2.54, 0.90, 1.36, 0.00, false);
    B(M.concrete, PX+3.42, 18.73, PZ-8.97, 5.90, 1.20, 4.10, 0.79, false);
    B(M.steel, PX+1.68, 19.39, PZ+2.94, 0.46, 0.60, 3.26, 0.39, false);
    B(M.blastPad, PX+18.17, 3.60, PZ+16.03, 6.36, 0.97, 2.82, 1.57, false); // railing baluster panel 5
    B(M.armorDeck, PX+3.18, 24.98, PZ-4.06, 3.14, 3.33, 4.51, 0.79, false);
    B(M.concrete, PX-1.85, 6.18, PZ-18.39, 2.52, 4.34, 5.13, 0.00, false);
    B(M.steel, PX-8.57, 22.29, PZ+9.34, 1.71, 1.55, 1.17, 1.57, false);
    B(M.blastPad, PX+12.34, 17.73, PZ+11.51, 0.72, 0.86, 0.46, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX+12.34, 18.33, PZ+11.51, 0.65, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+14.82, 25.80, PZ-10.09, 5.16, 3.89, 6.77, 0.00, true, { kind: 'mount' });
    B(M.concrete, PX-4.55, 18.20, PZ+21.86, 9.32, 1.52, 0.55, 1.57, false);
    B(M.steel, PX-6.62, 21.93, PZ-14.52, 3.38, 2.97, 6.23, 0.79, false);
    B(M.blastPad, PX+22.33, 1.70, PZ+4.64, 3.91, 2.86, 10.12, 0.00, false); // cornice/trim course 6
    B(M.armorDeck, PX-7.82, 22.91, PZ+16.40, 4.00, 3.31, 2.88, 0.00, false);
    B(M.concrete, PX+5.18, 14.79, PZ+0.25, 6.70, 2.65, 2.60, 0.79, false);
    B(M.steel, PX-6.94, 21.09, PZ-20.15, 2.06, 3.72, 3.11, 0.00, false);
    B(M.blastPad, PX-21.62, 5.24, PZ-5.21, 3.24, 0.77, 4.02, 1.57, false); // railing baluster panel 6
    B(M.armorDeck, PX-9.40, 6.51, PZ+0.03, 4.63, 4.57, 6.76, 0.39, false);
    B(M.concrete, PX+22.30, 24.16, PZ+17.29, 0.70, 3.39, 3.80, 0.79, false);
    B(M.steel, PX+1.05, 11.83, PZ+16.32, 4.74, 1.38, 6.45, 1.57, false);
    B(M.blastPad, PX-15.78, 19.76, PZ-21.99, 3.08, 0.82, 5.21, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-15.78, 20.36, PZ-21.99, 2.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+4.77, 2.76, PZ+13.80, 1.26, 1.90, 2.75, 0.39, false);
    B(M.concrete, PX-9.09, 12.48, PZ-15.03, 6.16, 3.52, 2.80, 0.00, false);
    B(M.steel, PX+0.95, 24.51, PZ+17.81, 4.12, 1.04, 1.50, 0.79, false);
    B(M.blastPad, PX+18.74, 10.50, PZ+20.07, 0.94, 1.35, 3.22, 1.57, false); // cornice/trim course 7
    B(M.armorDeck, PX-20.01, 9.85, PZ+10.32, 1.77, 6.67, 2.96, 0.00, false);
    B(M.concrete, PX-13.18, 7.66, PZ+21.33, 1.39, 0.59, 3.00, 0.79, false);
    B(M.steel, PX-1.62, 21.91, PZ-9.81, 2.80, 4.52, 4.41, 0.00, false);
    C(M.steel, PX+0.41, 19.92, PZ-7.96, 1.46, 18.09, true); // pipe/column 0
    C(M.armorDeck, PX+11.56, 23.52, PZ-10.67, 1.79, 7.28, false);
    C(M.steel, PX-1.87, 22.64, PZ+19.10, 1.65, 5.38, false);
    C(M.armorDeck, PX-10.66, 11.47, PZ-14.83, 0.87, 9.51, false);
    C(M.steel, PX+12.86, 20.73, PZ-1.45, 0.44, 5.57, false);
    C(M.armorDeck, PX-1.16, 10.37, PZ-16.37, 1.60, 4.28, false);
    C(M.steel, PX+19.52, 4.89, PZ+2.43, 0.78, 3.00, false);
    C(M.armorDeck, PX+1.76, 21.34, PZ-17.74, 1.96, 7.39, false);
    C(M.steel, PX-2.15, 7.51, PZ+5.08, 3.99, 1.40, false); // pipe/column 8
    C(M.armorDeck, PX+11.19, 5.29, PZ-11.62, 1.47, 3.96, false);
    C(M.steel, PX+1.47, 18.83, PZ-20.54, 1.17, 6.41, false);
    C(M.armorDeck, PX-19.17, 11.63, PZ-21.46, 0.92, 8.52, false);
    C(M.steel, PX-13.52, 9.85, PZ+5.66, 2.08, 19.55, false);
    C(M.armorDeck, PX-21.82, 6.54, PZ+22.78, 0.87, 3.45, false);
    C(M.steel, PX-19.00, 1.76, PZ+9.45, 1.79, 0.86, false);
    C(M.armorDeck, PX-2.92, 6.25, PZ-12.10, 0.90, 8.59, false);
    C(M.steel, PX-14.51, 20.69, PZ-16.82, 0.89, 8.14, false); // pipe/column 16
    C(M.armorDeck, PX-19.49, 16.13, PZ-2.53, 0.42, 8.78, false);
    C(M.steel, PX+11.50, 14.79, PZ-5.79, 1.35, 1.47, false);
    C(M.armorDeck, PX-11.24, 15.81, PZ-14.39, 0.80, 0.87, true);
    C(M.steel, PX-8.61, 12.91, PZ-20.26, 3.14, 1.73, false);
    C(M.armorDeck, PX-5.90, 1.74, PZ+14.30, 1.54, 7.04, false);
    C(M.steel, PX+19.21, 12.41, PZ+16.43, 1.22, 4.93, false);
    C(M.armorDeck, PX+4.38, 13.37, PZ-13.28, 2.20, 4.17, false);
    C(M.steel, PX-21.25, 10.39, PZ-14.65, 3.62, 14.59, false); // pipe/column 24
    C(M.armorDeck, PX+16.17, 11.49, PZ-21.96, 1.84, 6.16, false);
    _beacons.push(S(M.lampGlow, PX-16.51, 22.16, PZ-9.27, 0.86, 0.86, 0.86));
    _beacons.push(S(M.lampGlow, PX+6.39, 25.80, PZ-9.08, 1.96, 1.96, 1.96));
    _beacons.push(S(M.lampGlow, PX+17.80, 12.72, PZ+16.95, 1.23, 1.23, 1.23));
    _beacons.push(S(M.lampGlow, PX+10.70, 19.62, PZ-6.75, 2.10, 2.10, 2.10));
    _beacons.push(S(M.lampGlow, PX-14.58, 17.66, PZ-16.58, 1.65, 1.65, 1.65));
    _beacons.push(S(M.lampGlow, PX+2.49, 15.15, PZ-13.37, 2.00, 2.00, 2.00));
  }
  function holdDownPosts() {
    // Hold-down posts + release arms � anchor offset (0,0), 74 boxes / 40 cyls / 4 spheres.
    B(M.steel, PX-3.00, 23.50, PZ-12.43, 7.45, 5.81, 12.19, 0.00, true, { kind: 'hold-down' }); // cornice/trim course 0
    B(M.armorDeck, PX+7.97, 6.09, PZ+13.27, 3.19, 1.53, 1.24, 1.57, false);
    B(M.neonOrange, PX+13.89, 17.41, PZ+14.98, 2.66, 2.90, 5.80, 0.00, false);
    B(M.steel, PX-14.29, 5.63, PZ-8.44, 1.33, 3.44, 5.16, 1.57, false);
    B(M.armorDeck, PX+6.37, 26.04, PZ+0.04, 4.32, 3.15, 4.48, 0.00, false); // railing baluster panel 0
    B(M.neonOrange, PX-5.64, 16.73, PZ-11.54, 6.71, 10.60, 6.19, 0.00, false);
    B(M.steel, PX-14.26, 17.48, PZ+4.40, 1.31, 3.03, 1.81, 0.79, false);
    B(M.armorDeck, PX+5.15, 21.81, PZ+1.47, 2.69, 2.95, 3.57, 0.00, false);
    B(M.neonOrange, PX+6.14, 27.33, PZ-8.96, 2.85, 0.62, 6.30, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX+6.14, 27.93, PZ-8.96, 2.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-10.08, 26.89, PZ+0.35, 1.96, 2.33, 4.91, 0.00, false);
    B(M.armorDeck, PX-10.30, 4.39, PZ+5.25, 5.21, 0.40, 0.47, 0.00, false);
    B(M.neonOrange, PX-8.56, 12.44, PZ+5.64, 0.79, 0.59, 1.59, 0.79, false);
    B(M.steel, PX-5.91, 14.25, PZ-3.72, 0.96, 2.92, 4.56, 0.00, false); // cornice/trim course 1
    B(M.armorDeck, PX+13.79, 28.26, PZ+10.30, 1.06, 4.70, 6.19, 0.00, false);
    B(M.neonOrange, PX+7.57, 6.78, PZ+8.85, 4.98, 3.28, 6.34, 0.00, false);
    B(M.steel, PX+2.32, 3.03, PZ-1.15, 5.93, 0.54, 2.32, 1.57, false);
    B(M.armorDeck, PX+0.91, 6.65, PZ-9.42, 3.81, 4.52, 4.82, 0.00, false); // railing baluster panel 1
    B(M.neonOrange, PX-9.47, 7.33, PZ-14.11, 6.14, 1.15, 3.50, 0.39, false);
    B(M.steel, PX-0.07, 25.02, PZ-1.75, 6.52, 1.04, 2.03, 0.79, false);
    B(M.armorDeck, PX-14.54, 15.95, PZ-9.86, 4.79, 0.63, 6.45, 0.00, false);
    B(M.neonOrange, PX+2.79, 27.87, PZ-1.29, 6.54, 7.52, 2.38, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+2.79, 28.47, PZ-1.29, 5.89, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+11.44, 22.56, PZ-10.64, 5.24, 1.06, 1.81, 0.00, false);
    B(M.armorDeck, PX-11.05, 20.89, PZ+12.89, 2.71, 0.33, 1.06, 0.00, false);
    B(M.neonOrange, PX+7.29, 4.30, PZ+14.80, 6.23, 1.82, 5.68, 0.00, true, { kind: 'hold-down' });
    B(M.steel, PX-5.19, 16.06, PZ+5.99, 0.81, 3.33, 4.44, 0.00, false); // cornice/trim course 2
    B(M.armorDeck, PX+2.63, 25.25, PZ-13.20, 6.31, 0.77, 6.17, 0.00, false);
    B(M.neonOrange, PX+6.16, 2.40, PZ+2.79, 2.25, 3.52, 6.00, 0.39, false);
    B(M.steel, PX+11.66, 13.08, PZ+13.11, 5.04, 3.06, 2.51, 0.00, false);
    B(M.armorDeck, PX-1.46, 9.70, PZ+0.43, 9.52, 2.43, 6.37, 1.57, false); // railing baluster panel 2
    B(M.neonOrange, PX+4.60, 10.18, PZ-4.34, 5.10, 4.75, 4.78, 0.39, false);
    B(M.steel, PX+4.64, 11.47, PZ-1.04, 4.03, 0.55, 4.69, 1.57, false);
    B(M.armorDeck, PX-8.25, 7.37, PZ+6.76, 0.94, 3.58, 1.18, 0.00, false);
    B(M.neonOrange, PX+13.80, 28.18, PZ+5.82, 4.09, 1.47, 3.46, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+13.80, 28.78, PZ+5.82, 3.68, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-0.28, 21.56, PZ-5.39, 3.95, 0.57, 2.08, 0.79, false);
    B(M.armorDeck, PX-4.97, 11.27, PZ-2.45, 5.95, 1.01, 3.98, 0.00, false);
    B(M.neonOrange, PX+7.62, 16.70, PZ+10.13, 3.41, 6.55, 6.34, 0.39, false);
    B(M.steel, PX-4.50, 15.35, PZ+14.03, 6.29, 3.38, 1.14, 0.00, false); // cornice/trim course 3
    B(M.armorDeck, PX+10.29, 26.68, PZ+12.08, 5.36, 1.48, 6.27, 1.57, false);
    B(M.neonOrange, PX-2.88, 11.03, PZ-2.66, 4.42, 1.72, 5.77, 0.00, false);
    B(M.steel, PX+13.53, 23.14, PZ-14.41, 2.59, 0.47, 5.47, 1.57, false);
    B(M.armorDeck, PX+0.60, 11.23, PZ-6.09, 1.30, 8.38, 5.29, 0.39, false); // railing baluster panel 3
    B(M.neonOrange, PX-1.00, 19.69, PZ+0.68, 4.68, 1.59, 5.66, 0.79, false);
    B(M.steel, PX-12.96, 4.02, PZ+11.74, 5.57, 2.74, 2.47, 1.57, false);
    B(M.armorDeck, PX-1.58, 10.39, PZ+4.37, 1.35, 0.75, 1.83, 0.39, false);
    B(M.neonOrange, PX-11.71, 19.67, PZ+5.62, 6.12, 3.00, 3.80, 1.57, false); // signage frame / fascia 3
    B(M.neonCyan, PX-11.71, 20.27, PZ+5.62, 5.51, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-1.36, 4.88, PZ+1.82, 4.17, 10.24, 2.37, 0.00, false);
    B(M.armorDeck, PX+5.79, 4.50, PZ+4.25, 5.28, 0.94, 5.57, 0.00, true, { kind: 'hold-down' });
    B(M.neonOrange, PX-12.41, 22.92, PZ+11.01, 0.79, 2.69, 1.10, 0.79, false);
    B(M.steel, PX+5.49, 9.16, PZ-3.94, 0.70, 1.03, 1.63, 0.39, false); // cornice/trim course 4
    B(M.armorDeck, PX-5.83, 7.19, PZ-1.29, 3.45, 1.92, 3.28, 0.00, false);
    B(M.neonOrange, PX-11.13, 24.91, PZ-3.85, 1.67, 2.28, 4.64, 0.00, false);
    B(M.steel, PX-9.12, 21.23, PZ-9.43, 5.76, 2.62, 2.48, 0.79, false);
    B(M.armorDeck, PX+5.32, 16.36, PZ+10.31, 4.89, 4.28, 6.36, 0.79, false); // railing baluster panel 4
    B(M.neonOrange, PX+11.45, 14.82, PZ-12.08, 3.55, 3.55, 6.07, 1.57, false);
    B(M.steel, PX+0.26, 17.23, PZ+10.38, 5.41, 1.07, 9.90, 0.39, false);
    B(M.armorDeck, PX-1.61, 5.10, PZ+4.15, 4.13, 7.64, 1.65, 1.57, false);
    B(M.neonOrange, PX-8.87, 17.07, PZ-5.20, 1.25, 3.85, 5.68, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-8.87, 17.67, PZ-5.20, 1.12, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+8.73, 3.48, PZ+3.03, 2.40, 2.01, 4.06, 0.00, false);
    B(M.armorDeck, PX+10.11, 17.68, PZ-7.69, 1.40, 2.91, 6.44, 0.00, false);
    B(M.neonOrange, PX-4.75, 26.36, PZ+13.88, 0.90, 1.09, 1.25, 1.57, false);
    B(M.steel, PX+5.09, 19.81, PZ+6.59, 4.58, 1.23, 4.20, 0.79, false); // cornice/trim course 5
    B(M.armorDeck, PX-14.89, 16.60, PZ-11.29, 3.03, 0.41, 5.56, 0.00, false);
    B(M.neonOrange, PX-2.58, 14.99, PZ-4.20, 3.29, 2.89, 5.08, 0.79, false);
    B(M.steel, PX+0.27, 6.25, PZ+11.92, 1.09, 4.32, 1.15, 0.00, false);
    B(M.armorDeck, PX+9.12, 9.42, PZ+1.15, 2.15, 1.56, 5.70, 0.79, false); // railing baluster panel 5
    B(M.neonOrange, PX-10.34, 15.10, PZ+13.84, 0.62, 2.86, 2.79, 0.00, false);
    B(M.steel, PX+3.45, 13.13, PZ+4.09, 1.22, 1.26, 0.91, 1.57, false);
    B(M.armorDeck, PX-8.33, 13.37, PZ+5.60, 3.73, 2.92, 1.26, 0.00, false);
    B(M.neonOrange, PX+6.88, 27.67, PZ-2.17, 6.02, 4.28, 3.24, 0.39, false); // signage frame / fascia 5
    B(M.neonCyan, PX+6.88, 28.27, PZ-2.17, 5.42, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+10.74, 22.32, PZ-0.32, 0.47, 0.32, 0.31, 0.39, true, { kind: 'hold-down' });
    B(M.armorDeck, PX+5.90, 2.88, PZ+0.73, 7.61, 10.44, 5.02, 0.79, false);
    B(M.neonOrange, PX+8.11, 10.94, PZ-1.21, 3.21, 0.92, 1.39, 0.39, false);
    B(M.steel, PX+5.03, 2.79, PZ-9.84, 5.87, 4.45, 2.00, 0.79, false); // cornice/trim course 6
    B(M.armorDeck, PX-0.61, 19.99, PZ-1.68, 5.30, 1.10, 6.01, 1.57, false);
    C(M.steel, PX+0.20, 12.01, PZ-9.41, 3.81, 13.56, true); // pipe/column 0
    C(M.signalHousing, PX+13.58, 4.12, PZ-4.15, 1.10, 5.04, false);
    C(M.steel, PX-7.22, 21.23, PZ+13.47, 1.48, 1.15, false);
    C(M.signalHousing, PX-9.71, 14.46, PZ-14.13, 1.78, 1.10, false);
    C(M.steel, PX-3.54, 10.06, PZ+1.98, 2.17, 7.25, false);
    C(M.signalHousing, PX-12.67, 25.97, PZ+0.80, 0.82, 6.23, false);
    C(M.steel, PX-13.48, 23.89, PZ+1.38, 0.77, 15.91, false);
    C(M.signalHousing, PX-7.33, 4.79, PZ-4.84, 2.08, 5.22, false);
    C(M.steel, PX-3.51, 19.36, PZ+9.11, 4.26, 7.46, false); // pipe/column 8
    C(M.signalHousing, PX+5.73, 24.52, PZ+12.29, 2.01, 3.66, false);
    C(M.steel, PX+5.02, 25.34, PZ-12.12, 2.03, 8.25, false);
    C(M.signalHousing, PX-8.45, 13.24, PZ-0.68, 1.30, 3.36, false);
    C(M.steel, PX+12.49, 15.82, PZ-12.04, 4.13, 11.75, false);
    C(M.signalHousing, PX-13.37, 12.30, PZ-4.44, 1.45, 4.27, false);
    C(M.steel, PX+6.03, 21.15, PZ-0.73, 1.45, 3.23, false);
    C(M.signalHousing, PX+2.61, 2.79, PZ-3.70, 1.87, 4.18, false);
    C(M.steel, PX+1.60, 19.50, PZ-6.37, 1.60, 6.66, false); // pipe/column 16
    C(M.signalHousing, PX-7.06, 19.50, PZ-2.33, 0.91, 9.20, false);
    C(M.steel, PX+14.88, 16.80, PZ-13.83, 0.71, 7.01, false);
    C(M.signalHousing, PX-7.44, 12.36, PZ+2.01, 0.47, 1.89, true);
    C(M.steel, PX-12.24, 11.91, PZ+11.14, 2.49, 4.90, false);
    C(M.signalHousing, PX-3.50, 4.55, PZ+3.88, 2.35, 7.74, false);
    C(M.steel, PX-13.56, 21.55, PZ+0.08, 0.57, 3.22, false);
    C(M.signalHousing, PX-6.53, 8.77, PZ-2.93, 0.38, 5.02, false);
    C(M.steel, PX+2.23, 24.87, PZ+0.39, 3.35, 20.86, false); // pipe/column 24
    C(M.signalHousing, PX+1.88, 7.37, PZ+11.66, 1.14, 6.39, false);
    C(M.steel, PX-8.71, 24.93, PZ+9.10, 0.89, 1.58, false);
    C(M.signalHousing, PX+12.08, 4.83, PZ+14.72, 2.19, 6.51, false);
    C(M.steel, PX+3.47, 8.43, PZ+13.64, 0.88, 2.58, false);
    C(M.signalHousing, PX-9.07, 20.82, PZ+9.35, 1.96, 5.81, false);
    C(M.steel, PX-0.96, 20.91, PZ+12.98, 1.91, 11.13, false);
    C(M.signalHousing, PX-11.08, 6.05, PZ-0.28, 0.99, 9.32, false);
    C(M.steel, PX-14.22, 16.12, PZ-12.68, 3.91, 2.37, false); // pipe/column 32
    C(M.signalHousing, PX-13.86, 18.57, PZ+13.67, 2.12, 1.89, false);
    C(M.steel, PX-7.18, 8.57, PZ+5.75, 2.41, 7.33, false);
    C(M.signalHousing, PX-7.83, 10.13, PZ+4.91, 1.34, 8.52, false);
    C(M.steel, PX+4.58, 17.34, PZ+7.17, 5.74, 17.69, false);
    C(M.signalHousing, PX+10.45, 21.05, PZ-8.93, 1.20, 5.59, false);
    C(M.steel, PX+10.33, 20.64, PZ-14.88, 1.12, 7.38, true);
    C(M.signalHousing, PX-7.59, 21.73, PZ-14.84, 1.13, 3.57, false);
    _beacons.push(S(M.neonOrange, PX-0.47, 32.29, PZ-5.04, 0.69, 0.69, 0.69));
    _beacons.push(S(M.neonOrange, PX-2.58, 21.69, PZ-0.36, 1.07, 1.07, 1.07));
    _beacons.push(S(M.neonOrange, PX-0.17, 32.96, PZ-10.81, 1.70, 1.70, 1.70));
    _beacons.push(S(M.neonOrange, PX+2.22, 27.23, PZ+5.14, 1.94, 1.94, 1.94));
  }
  function flameDuctTrench() {
    // Flame duct + blast trench walls � anchor offset (0,26), 92 boxes / 12 cyls / 2 spheres.
    B(M.blastPad, PX-9.87, 10.70, PZ+27.99, 1.23, 5.03, 8.09, 0.00, true, { kind: 'trench' }); // cornice/trim course 0
    B(M.concrete, PX+4.50, 3.78, PZ+18.37, 5.93, 3.40, 6.02, 1.57, false);
    B(M.armorDeck, PX-1.99, 12.72, PZ+20.85, 2.29, 4.13, 0.42, 1.57, false);
    B(M.blastPad, PX+1.45, 7.10, PZ+22.58, 6.43, 0.33, 0.98, 0.39, false);
    B(M.concrete, PX-11.36, 4.44, PZ+18.45, 1.09, 2.92, 4.48, 1.57, false); // railing baluster panel 0
    B(M.armorDeck, PX-16.87, 11.22, PZ+27.18, 1.30, 3.16, 4.31, 0.39, false);
    B(M.blastPad, PX+15.18, 11.11, PZ+22.20, 3.98, 1.77, 2.43, 0.00, false);
    B(M.concrete, PX+1.76, 20.11, PZ+31.38, 5.79, 1.64, 5.32, 0.39, false);
    B(M.armorDeck, PX-2.25, 20.83, PZ+26.82, 2.52, 0.73, 6.48, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-2.25, 21.43, PZ+26.82, 2.27, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX+20.12, 5.48, PZ+31.70, 0.43, 4.03, 5.69, 0.00, false);
    B(M.concrete, PX-11.88, 13.56, PZ+27.60, 3.80, 2.89, 3.63, 0.39, false);
    B(M.armorDeck, PX-11.56, 15.50, PZ+34.12, 5.78, 2.48, 4.14, 1.57, false);
    B(M.blastPad, PX+23.35, 7.61, PZ+20.54, 2.18, 1.12, 4.86, 1.57, false); // cornice/trim course 1
    B(M.concrete, PX+2.05, 8.27, PZ+17.30, 0.69, 0.82, 6.71, 0.39, false);
    B(M.armorDeck, PX+8.83, 18.59, PZ+24.79, 0.81, 2.96, 4.16, 1.57, false);
    B(M.blastPad, PX-18.65, 23.42, PZ+27.52, 0.40, 1.80, 4.32, 0.00, false);
    B(M.concrete, PX+29.42, 21.00, PZ+30.88, 3.98, 1.49, 2.01, 0.39, false); // railing baluster panel 1
    B(M.armorDeck, PX+2.72, 6.51, PZ+25.26, 5.16, 0.63, 5.45, 0.39, false);
    B(M.blastPad, PX-0.77, 20.25, PZ+33.06, 0.85, 4.57, 11.60, 0.00, false);
    B(M.concrete, PX-22.20, 19.70, PZ+27.62, 2.79, 4.00, 6.15, 0.00, false);
    B(M.armorDeck, PX-23.16, 17.47, PZ+25.49, 5.44, 5.38, 3.99, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-23.16, 18.07, PZ+25.49, 4.90, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX-29.60, 4.42, PZ+25.72, 2.76, 2.98, 5.99, 0.00, false);
    B(M.concrete, PX+11.23, 6.02, PZ+19.68, 4.91, 0.37, 3.27, 1.57, false);
    B(M.armorDeck, PX-1.67, 8.49, PZ+26.58, 3.65, 0.53, 1.90, 0.39, true, { kind: 'trench' });
    B(M.blastPad, PX-13.97, 14.64, PZ+24.58, 5.39, 4.45, 3.24, 0.00, false); // cornice/trim course 2
    B(M.concrete, PX-21.80, 4.95, PZ+33.32, 6.62, 3.37, 0.49, 0.79, false);
    B(M.armorDeck, PX+28.52, 24.95, PZ+24.72, 0.52, 3.56, 4.18, 0.00, false);
    B(M.blastPad, PX+21.64, 19.24, PZ+16.16, 2.38, 3.31, 11.35, 0.00, false);
    B(M.concrete, PX+25.74, 11.63, PZ+27.98, 7.56, 1.55, 4.23, 0.39, false); // railing baluster panel 2
    B(M.armorDeck, PX+8.85, 16.27, PZ+33.06, 5.69, 4.25, 4.56, 0.00, false);
    B(M.blastPad, PX-20.10, 13.93, PZ+26.57, 1.82, 8.15, 2.25, 0.00, false);
    B(M.concrete, PX-8.48, 8.79, PZ+24.98, 4.90, 2.15, 1.45, 0.00, false);
    B(M.armorDeck, PX-22.15, 24.02, PZ+23.36, 2.44, 2.67, 4.78, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-22.15, 24.62, PZ+23.36, 2.20, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX-8.79, 12.45, PZ+29.17, 2.59, 4.42, 4.25, 0.00, false);
    B(M.concrete, PX-2.41, 15.11, PZ+24.36, 1.89, 3.41, 6.66, 1.57, false);
    B(M.armorDeck, PX+8.07, 2.04, PZ+30.58, 12.29, 6.61, 4.07, 1.57, false);
    B(M.blastPad, PX+2.42, 17.56, PZ+23.96, 0.90, 1.58, 1.96, 0.00, false); // cornice/trim course 3
    B(M.concrete, PX+19.38, 15.45, PZ+34.78, 1.60, 3.30, 1.98, 0.00, false);
    B(M.armorDeck, PX+5.15, 14.86, PZ+17.09, 3.10, 2.70, 5.38, 0.79, false);
    B(M.blastPad, PX-26.45, 2.10, PZ+30.36, 3.21, 4.07, 6.07, 0.39, false);
    B(M.concrete, PX+1.33, 15.16, PZ+28.29, 5.49, 2.77, 2.47, 1.57, false); // railing baluster panel 3
    B(M.armorDeck, PX-9.29, 21.25, PZ+18.05, 5.81, 3.02, 3.81, 0.79, false);
    B(M.blastPad, PX+0.70, 11.39, PZ+28.78, 7.31, 3.81, 5.94, 0.00, false);
    B(M.concrete, PX-15.51, 21.21, PZ+32.77, 6.31, 1.37, 3.57, 0.00, false);
    B(M.armorDeck, PX+6.99, 18.82, PZ+24.72, 4.98, 1.92, 2.16, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+6.99, 19.42, PZ+24.72, 4.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX-19.49, 2.16, PZ+18.72, 0.99, 10.19, 1.59, 0.00, false);
    B(M.concrete, PX-26.29, 17.90, PZ+27.00, 5.26, 4.70, 2.11, 0.00, true, { kind: 'trench' });
    B(M.armorDeck, PX-17.57, 4.62, PZ+32.78, 0.95, 4.37, 2.82, 0.79, false);
    B(M.blastPad, PX+19.05, 15.30, PZ+26.59, 4.54, 1.12, 3.83, 0.79, false); // cornice/trim course 4
    B(M.concrete, PX-28.78, 14.45, PZ+33.13, 5.60, 1.89, 1.46, 0.00, false);
    B(M.armorDeck, PX+2.58, 5.83, PZ+32.23, 6.20, 4.46, 5.00, 0.00, false);
    B(M.blastPad, PX+18.21, 8.74, PZ+30.29, 5.01, 0.87, 0.71, 0.79, false);
    B(M.concrete, PX+18.74, 3.09, PZ+31.42, 6.34, 0.71, 4.17, 1.57, false); // railing baluster panel 4
    B(M.armorDeck, PX-7.41, 20.96, PZ+29.29, 6.49, 4.26, 4.98, 0.79, false);
    B(M.blastPad, PX+4.15, 25.49, PZ+23.96, 2.83, 4.19, 3.70, 0.39, false);
    B(M.concrete, PX+4.83, 19.29, PZ+16.70, 3.92, 3.09, 5.06, 0.79, false);
    B(M.armorDeck, PX-21.11, 13.20, PZ+28.12, 1.16, 4.53, 4.77, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-21.11, 13.80, PZ+28.12, 1.04, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX-24.76, 12.78, PZ+29.09, 3.27, 4.55, 6.48, 0.39, false);
    B(M.concrete, PX+22.60, 0.99, PZ+19.99, 3.30, 2.04, 5.75, 0.00, false);
    B(M.armorDeck, PX-29.33, 7.25, PZ+22.73, 4.12, 2.81, 0.79, 0.39, false);
    B(M.blastPad, PX+16.79, 21.10, PZ+16.47, 4.66, 7.05, 2.76, 0.79, false); // cornice/trim course 5
    B(M.concrete, PX-21.40, 16.49, PZ+35.65, 0.84, 1.55, 2.95, 0.00, false);
    B(M.armorDeck, PX-21.39, 24.54, PZ+33.84, 4.03, 1.40, 5.06, 0.39, false);
    B(M.blastPad, PX-6.65, 12.82, PZ+26.56, 5.71, 2.60, 5.30, 0.00, false);
    B(M.concrete, PX+9.25, 5.92, PZ+17.16, 4.95, 4.74, 3.65, 0.00, false); // railing baluster panel 5
    B(M.armorDeck, PX+3.38, 11.07, PZ+26.48, 3.73, 8.56, 1.68, 0.00, false);
    B(M.blastPad, PX-11.16, 7.36, PZ+24.15, 6.40, 0.51, 2.62, 0.79, false);
    B(M.concrete, PX+12.41, 3.25, PZ+34.73, 4.28, 4.12, 1.75, 0.00, false);
    B(M.armorDeck, PX+7.55, 6.01, PZ+27.82, 4.23, 1.63, 6.28, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX+7.55, 6.61, PZ+27.82, 3.81, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX+28.03, 16.50, PZ+31.82, 3.28, 1.56, 3.67, 0.79, true, { kind: 'trench' });
    B(M.concrete, PX-24.96, 5.09, PZ+28.61, 13.20, 9.87, 2.76, 1.57, false);
    B(M.armorDeck, PX+5.81, 6.42, PZ+21.60, 1.47, 3.68, 5.52, 0.39, false);
    B(M.blastPad, PX+16.44, 12.36, PZ+28.70, 3.45, 1.13, 8.37, 0.00, false); // cornice/trim course 6
    B(M.concrete, PX+20.40, 6.84, PZ+32.59, 5.25, 1.86, 4.55, 0.00, false);
    B(M.armorDeck, PX+12.20, 24.27, PZ+24.60, 0.87, 1.56, 4.04, 0.00, false);
    B(M.blastPad, PX-23.53, 17.50, PZ+24.85, 6.26, 7.64, 1.85, 0.79, false);
    B(M.concrete, PX-10.63, 15.89, PZ+31.95, 1.66, 4.02, 3.14, 0.00, false); // railing baluster panel 6
    B(M.armorDeck, PX+21.91, 22.78, PZ+19.71, 8.94, 0.52, 5.46, 0.00, false);
    B(M.blastPad, PX-14.15, 6.19, PZ+25.89, 4.94, 1.02, 2.83, 0.79, false);
    B(M.concrete, PX-29.28, 1.32, PZ+33.37, 1.40, 3.34, 2.54, 0.00, false);
    B(M.armorDeck, PX+20.70, 19.63, PZ+30.23, 5.46, 4.02, 5.13, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX+20.70, 20.23, PZ+30.23, 4.91, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.blastPad, PX-6.77, 23.68, PZ+18.99, 3.39, 1.02, 8.97, 0.79, false);
    B(M.concrete, PX-0.17, 10.01, PZ+19.49, 4.82, 0.47, 1.66, 0.00, false);
    B(M.armorDeck, PX+27.50, 18.72, PZ+18.95, 6.20, 1.58, 5.75, 1.57, false);
    B(M.blastPad, PX-20.20, 6.21, PZ+29.29, 13.57, 1.63, 5.17, 0.79, false); // cornice/trim course 7
    B(M.concrete, PX-24.28, 7.70, PZ+19.76, 6.05, 10.10, 0.67, 1.57, false);
    B(M.armorDeck, PX+24.32, 19.20, PZ+34.68, 2.65, 4.56, 1.35, 0.00, false);
    B(M.blastPad, PX-19.76, 0.91, PZ+24.42, 2.48, 1.38, 6.80, 0.00, false);
    B(M.concrete, PX-12.70, 4.23, PZ+32.07, 3.30, 1.50, 6.64, 1.57, false); // railing baluster panel 7
    B(M.armorDeck, PX+2.96, 23.56, PZ+23.40, 6.09, 1.06, 4.64, 0.00, false);
    B(M.blastPad, PX-16.55, 1.98, PZ+28.71, 2.49, 3.87, 1.87, 1.57, false);
    B(M.concrete, PX-28.80, 6.96, PZ+24.41, 10.86, 1.25, 6.32, 0.39, false);
    C(M.steel, PX+5.51, 7.42, PZ+27.03, 3.08, 13.46, true); // pipe/column 0
    C(M.steel, PX-29.62, 17.81, PZ+35.87, 1.84, 7.22, false);
    C(M.steel, PX+2.51, 12.44, PZ+30.35, 1.33, 7.13, false);
    C(M.steel, PX+9.70, 10.45, PZ+28.01, 0.56, 8.89, false);
    C(M.steel, PX-24.92, 8.67, PZ+20.95, 3.02, 4.55, false);
    C(M.steel, PX+2.97, 16.16, PZ+30.07, 0.78, 4.29, false);
    C(M.steel, PX-0.09, 1.12, PZ+26.33, 0.90, 4.87, false);
    C(M.steel, PX+11.29, 13.20, PZ+22.25, 1.26, 8.33, false);
    C(M.steel, PX+17.19, 18.85, PZ+18.98, 1.10, 1.11, false); // pipe/column 8
    C(M.steel, PX-22.01, 20.56, PZ+30.16, 1.64, 2.06, false);
    C(M.steel, PX-17.55, 22.12, PZ+30.21, 2.26, 8.23, false);
    C(M.steel, PX-23.13, 3.41, PZ+17.98, 1.01, 3.06, false);
    _beacons.push(S(M.neonOrange, PX+15.57, 29.36, PZ+20.99, 0.76, 0.76, 0.76));
    _beacons.push(S(M.neonOrange, PX+9.39, 29.35, PZ+23.77, 0.79, 0.79, 0.79));
  }
  function trenchDeflectors() {
    // Trench deflector wedges + caps � anchor offset (0,26), 66 boxes / 10 cyls / 8 spheres.
    B(M.armorDeck, PX-5.08, 16.36, PZ+26.29, 12.40, 3.96, 11.60, 0.00, true, { kind: 'deflector' }); // cornice/trim course 0
    B(M.steel, PX+6.37, 2.33, PZ+18.66, 6.53, 3.04, 5.01, 0.00, false);
    B(M.blastPad, PX+22.63, 15.86, PZ+33.66, 4.86, 1.84, 6.59, 0.00, false);
    B(M.armorDeck, PX+16.43, 22.73, PZ+17.71, 4.05, 2.64, 5.98, 0.79, false);
    B(M.steel, PX-26.17, 8.89, PZ+20.13, 4.15, 3.96, 5.90, 0.00, false); // railing baluster panel 0
    B(M.blastPad, PX-0.40, 14.46, PZ+18.29, 3.93, 5.45, 2.62, 0.00, false);
    B(M.armorDeck, PX+4.54, 18.44, PZ+34.36, 2.02, 2.32, 0.81, 0.79, false);
    B(M.steel, PX+5.14, 5.08, PZ+34.70, 2.06, 1.67, 3.05, 0.00, false);
    B(M.blastPad, PX+3.56, 4.72, PZ+18.91, 2.52, 2.22, 3.01, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+3.56, 5.32, PZ+18.91, 2.27, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-13.96, 16.63, PZ+34.53, 1.65, 1.58, 5.52, 0.00, false);
    B(M.steel, PX+11.84, 23.00, PZ+27.84, 5.45, 3.34, 6.29, 0.79, false);
    B(M.blastPad, PX-23.32, 11.31, PZ+32.23, 4.70, 2.86, 0.41, 0.00, false);
    B(M.armorDeck, PX-21.00, 26.59, PZ+29.07, 3.01, 2.06, 0.84, 0.00, false); // cornice/trim course 1
    B(M.steel, PX-0.24, 9.69, PZ+34.98, 1.24, 1.82, 1.54, 0.00, false);
    B(M.blastPad, PX+5.37, 24.46, PZ+34.38, 11.26, 0.92, 6.49, 0.79, false);
    B(M.armorDeck, PX+5.19, 27.00, PZ+31.10, 1.68, 8.56, 6.11, 0.00, false);
    B(M.steel, PX+5.92, 4.56, PZ+30.04, 2.47, 2.98, 1.98, 0.79, false); // railing baluster panel 1
    B(M.blastPad, PX-12.99, 12.91, PZ+24.44, 1.96, 2.03, 0.63, 0.00, false);
    B(M.armorDeck, PX+15.60, 21.42, PZ+17.68, 5.04, 2.49, 8.74, 0.79, false);
    B(M.steel, PX+10.77, 21.06, PZ+32.24, 1.74, 1.44, 1.81, 0.00, false);
    B(M.blastPad, PX+11.48, 8.60, PZ+34.23, 4.66, 9.83, 4.29, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+11.48, 9.20, PZ+34.23, 4.19, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-3.80, 12.90, PZ+31.05, 6.76, 1.05, 0.31, 0.00, false);
    B(M.steel, PX-24.95, 27.01, PZ+18.17, 1.41, 3.53, 6.21, 0.00, false);
    B(M.blastPad, PX-6.12, 5.13, PZ+29.16, 1.83, 2.63, 2.98, 0.00, true, { kind: 'deflector' });
    B(M.armorDeck, PX+6.46, 22.34, PZ+20.32, 5.74, 3.28, 2.77, 0.39, false); // cornice/trim course 2
    B(M.steel, PX-25.94, 1.70, PZ+28.42, 5.09, 11.11, 0.97, 1.57, false);
    B(M.blastPad, PX+11.00, 15.28, PZ+34.20, 1.83, 1.34, 6.45, 0.39, false);
    B(M.armorDeck, PX+25.59, 19.91, PZ+27.99, 3.34, 2.71, 5.54, 0.00, false);
    B(M.steel, PX-7.92, 9.92, PZ+28.26, 13.42, 0.46, 2.58, 0.79, false); // railing baluster panel 2
    B(M.blastPad, PX+16.98, 16.39, PZ+28.99, 3.98, 3.14, 0.96, 1.57, false);
    B(M.armorDeck, PX+6.80, 17.75, PZ+30.13, 0.67, 4.78, 4.70, 0.00, false);
    B(M.steel, PX-27.24, 20.42, PZ+24.27, 3.89, 3.73, 0.93, 0.00, false);
    B(M.blastPad, PX-26.08, 7.06, PZ+19.26, 0.63, 2.74, 0.90, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX-26.08, 7.66, PZ+19.26, 0.57, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+5.95, 24.75, PZ+30.56, 5.20, 3.31, 6.26, 0.00, false);
    B(M.steel, PX-11.40, 22.17, PZ+28.74, 1.50, 2.69, 5.51, 1.57, false);
    B(M.blastPad, PX+16.13, 3.45, PZ+33.75, 2.33, 7.29, 2.72, 0.79, false);
    B(M.armorDeck, PX-0.90, 22.85, PZ+26.78, 5.89, 4.07, 8.55, 0.00, false); // cornice/trim course 3
    B(M.steel, PX+1.93, 10.52, PZ+31.79, 1.53, 0.42, 3.32, 0.00, false);
    B(M.blastPad, PX+26.44, 20.41, PZ+30.99, 3.40, 1.90, 3.87, 0.39, false);
    B(M.armorDeck, PX+22.32, 9.88, PZ+28.84, 3.13, 2.06, 6.74, 1.57, false);
    B(M.steel, PX+14.30, 18.95, PZ+32.88, 4.21, 8.44, 3.39, 0.00, false); // railing baluster panel 3
    B(M.blastPad, PX-11.10, 3.26, PZ+21.43, 0.76, 3.23, 1.34, 0.39, false);
    B(M.armorDeck, PX-6.89, 18.06, PZ+20.05, 11.51, 2.66, 3.47, 0.39, false);
    B(M.steel, PX-8.71, 26.49, PZ+18.00, 6.65, 2.37, 0.43, 0.00, false);
    B(M.blastPad, PX+9.01, 22.98, PZ+21.34, 5.97, 0.45, 3.74, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+9.01, 23.58, PZ+21.34, 5.37, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-11.17, 18.77, PZ+18.44, 3.97, 7.69, 1.07, 0.79, false);
    B(M.steel, PX+0.91, 11.94, PZ+31.11, 4.14, 3.75, 4.77, 0.79, true, { kind: 'deflector' });
    B(M.blastPad, PX-2.48, 1.56, PZ+34.91, 0.76, 1.48, 2.36, 0.00, false);
    B(M.armorDeck, PX+7.43, 3.88, PZ+19.08, 2.90, 0.27, 6.75, 0.39, false); // cornice/trim course 4
    B(M.steel, PX-26.17, 25.25, PZ+20.77, 6.78, 1.11, 2.11, 0.00, false);
    B(M.blastPad, PX-12.03, 8.24, PZ+29.39, 5.43, 8.97, 4.41, 0.00, false);
    B(M.armorDeck, PX+15.94, 26.82, PZ+23.05, 5.82, 2.06, 2.61, 0.79, false);
    B(M.steel, PX-25.89, 20.72, PZ+23.56, 3.95, 3.87, 1.05, 0.00, false); // railing baluster panel 4
    B(M.blastPad, PX+0.42, 13.63, PZ+20.94, 4.10, 3.85, 4.42, 0.00, false);
    B(M.armorDeck, PX-20.95, 8.10, PZ+30.17, 5.64, 0.66, 2.91, 0.00, false);
    B(M.steel, PX-6.85, 18.89, PZ+30.39, 4.57, 1.22, 5.65, 0.79, false);
    B(M.blastPad, PX+20.41, 7.43, PZ+20.98, 5.39, 0.99, 4.69, 1.57, false); // signage frame / fascia 4
    B(M.neonCyan, PX+20.41, 8.03, PZ+20.98, 4.85, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+24.25, 24.95, PZ+31.90, 0.46, 0.54, 3.43, 1.57, false);
    B(M.steel, PX+8.55, 10.74, PZ+22.34, 3.66, 4.17, 4.55, 0.00, false);
    B(M.blastPad, PX-27.04, 18.17, PZ+28.98, 2.16, 1.17, 6.58, 0.79, false);
    B(M.armorDeck, PX+24.66, 5.93, PZ+28.50, 3.50, 8.57, 5.93, 1.57, false); // cornice/trim course 5
    B(M.steel, PX+24.67, 7.89, PZ+18.63, 5.38, 1.08, 5.63, 1.57, false);
    B(M.blastPad, PX-7.40, 20.57, PZ+28.28, 5.31, 2.65, 1.94, 0.00, false);
    B(M.armorDeck, PX+21.28, 27.34, PZ+17.88, 4.32, 3.14, 10.49, 0.00, false);
    B(M.steel, PX-6.37, 21.78, PZ+17.75, 1.17, 0.66, 0.74, 0.00, false); // railing baluster panel 5
    B(M.blastPad, PX-2.29, 14.52, PZ+31.30, 4.41, 7.23, 3.35, 0.79, false);
    C(M.steel, PX-25.18, 17.06, PZ+25.69, 5.71, 20.42, true); // pipe/column 0
    C(M.steel, PX+19.52, 23.79, PZ+17.51, 2.08, 5.39, false);
    C(M.steel, PX-20.24, 13.43, PZ+25.51, 0.47, 4.65, false);
    C(M.steel, PX+18.11, 25.32, PZ+22.12, 2.41, 6.61, false);
    C(M.steel, PX-15.99, 13.34, PZ+25.30, 5.29, 1.15, false);
    C(M.steel, PX+23.29, 9.77, PZ+29.85, 0.37, 7.54, false);
    C(M.steel, PX+3.36, 10.69, PZ+32.23, 1.18, 2.03, false);
    C(M.steel, PX+13.26, 4.04, PZ+32.84, 1.06, 8.91, false);
    C(M.steel, PX-5.51, 21.65, PZ+24.44, 1.32, 5.51, false); // pipe/column 8
    C(M.steel, PX+1.87, 18.55, PZ+17.73, 1.71, 6.98, false);
    _beacons.push(S(M.lampGlow, PX+4.82, 29.74, PZ+30.55, 2.31, 2.31, 2.31));
    _beacons.push(S(M.lampGlow, PX-22.38, 20.13, PZ+22.63, 1.87, 1.87, 1.87));
    _beacons.push(S(M.lampGlow, PX+19.84, 32.49, PZ+23.42, 2.63, 2.63, 2.63));
    _beacons.push(S(M.lampGlow, PX+3.08, 20.92, PZ+29.09, 2.09, 2.09, 2.09));
    _beacons.push(S(M.lampGlow, PX-7.68, 7.33, PZ+28.90, 1.15, 1.15, 1.15));
    _beacons.push(S(M.lampGlow, PX+12.07, 16.67, PZ+19.32, 1.73, 1.73, 1.73));
    _beacons.push(S(M.lampGlow, PX+7.17, 20.42, PZ+29.60, 1.74, 1.74, 1.74));
    _beacons.push(S(M.lampGlow, PX-19.89, 8.26, PZ+30.66, 1.55, 1.55, 1.55));
  }
  function serviceGantryA() {
    // Service gantry tower A levels 1-9 � anchor offset (-22,-14), 120 boxes / 30 cyls / 6 spheres.
    B(M.steel, PX-17.14, 0.52, PZ-17.45, 13.40, 7.51, 3.34, 0.79, true, { kind: 'gantryA' }); // cornice/trim course 0
    B(M.concrete, PX-21.59, 2.47, PZ-14.99, 4.94, 2.82, 3.88, 0.00, false);
    B(M.armorDeck, PX-17.68, 13.64, PZ-15.29, 4.93, 0.28, 5.94, 0.00, false);
    B(M.glassDark, PX-25.11, 12.49, PZ-17.90, 5.67, 3.63, 6.24, 0.00, false);
    B(M.steel, PX-22.33, 26.04, PZ-14.94, 2.38, 1.41, 1.71, 0.79, false); // railing baluster panel 0
    B(M.concrete, PX-24.24, 19.62, PZ-17.79, 0.43, 9.39, 6.59, 0.39, false);
    B(M.armorDeck, PX-26.88, 11.09, PZ-17.66, 4.05, 1.60, 0.60, 0.00, false);
    B(M.glassDark, PX-22.11, 5.49, PZ-10.98, 2.91, 2.54, 2.30, 1.57, false);
    B(M.steel, PX-21.76, 16.14, PZ-11.75, 4.12, 2.12, 0.47, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-21.76, 16.74, PZ-11.75, 3.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-21.21, 1.46, PZ-13.83, 4.14, 2.95, 0.51, 0.00, false);
    B(M.armorDeck, PX-17.45, 8.01, PZ-10.45, 2.78, 6.62, 0.83, 0.00, false);
    B(M.glassDark, PX-26.97, 15.44, PZ-15.53, 5.47, 3.37, 5.36, 0.79, false);
    B(M.steel, PX-26.22, 25.84, PZ-15.06, 5.31, 4.56, 0.76, 0.00, false); // cornice/trim course 1
    B(M.concrete, PX-23.79, 13.83, PZ-18.98, 3.89, 4.40, 1.37, 0.79, false);
    B(M.armorDeck, PX-17.29, 23.23, PZ-11.92, 6.49, 3.96, 2.81, 0.00, false);
    B(M.glassDark, PX-21.84, 23.77, PZ-15.83, 3.56, 2.30, 6.66, 0.00, false);
    B(M.steel, PX-26.89, 0.67, PZ-14.63, 4.66, 3.13, 6.12, 1.57, false); // railing baluster panel 1
    B(M.concrete, PX-20.49, 26.36, PZ-14.26, 4.24, 3.20, 4.98, 0.79, false);
    B(M.armorDeck, PX-20.64, 20.41, PZ-16.14, 5.63, 1.29, 11.20, 0.00, false);
    B(M.glassDark, PX-25.57, 7.53, PZ-18.51, 2.43, 0.34, 4.86, 0.00, false);
    B(M.steel, PX-26.88, 23.97, PZ-9.43, 5.06, 3.81, 3.15, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-26.88, 24.57, PZ-9.43, 4.55, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-21.44, 2.09, PZ-13.26, 13.99, 4.13, 3.22, 0.79, false);
    B(M.armorDeck, PX-18.79, 3.40, PZ-16.63, 3.41, 0.92, 3.92, 0.00, false);
    B(M.glassDark, PX-25.12, 16.57, PZ-12.43, 2.34, 4.47, 1.09, 0.79, true, { kind: 'gantryA' });
    B(M.steel, PX-23.17, 3.25, PZ-12.28, 3.33, 3.79, 4.24, 0.79, false); // cornice/trim course 2
    B(M.concrete, PX-24.30, 6.22, PZ-9.25, 3.56, 5.62, 4.62, 0.00, false);
    B(M.armorDeck, PX-21.53, 9.37, PZ-17.44, 5.94, 1.49, 6.30, 0.00, false);
    B(M.glassDark, PX-26.01, 25.45, PZ-11.76, 0.61, 2.15, 3.35, 0.79, false);
    B(M.steel, PX-17.74, 13.89, PZ-11.04, 10.83, 1.31, 3.64, 0.00, false); // railing baluster panel 2
    B(M.concrete, PX-18.06, 9.54, PZ-13.98, 4.09, 4.36, 3.89, 1.57, false);
    B(M.armorDeck, PX-22.38, 24.08, PZ-12.21, 3.44, 10.85, 0.44, 0.00, false);
    B(M.glassDark, PX-26.25, 9.53, PZ-11.59, 0.51, 3.69, 4.21, 0.39, false);
    B(M.steel, PX-19.28, 19.99, PZ-12.70, 2.50, 1.70, 1.69, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-19.28, 20.59, PZ-12.70, 2.25, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-26.51, 17.86, PZ-10.95, 3.92, 2.98, 0.42, 0.39, false);
    B(M.armorDeck, PX-26.17, 21.57, PZ-12.58, 5.58, 1.04, 0.84, 0.00, false);
    B(M.glassDark, PX-26.44, 25.35, PZ-12.46, 3.22, 10.48, 1.73, 0.00, false);
    B(M.steel, PX-23.24, 14.77, PZ-14.99, 6.20, 1.98, 7.84, 0.00, false); // cornice/trim course 3
    B(M.concrete, PX-19.51, 12.77, PZ-16.19, 1.96, 0.50, 2.83, 0.79, false);
    B(M.armorDeck, PX-18.46, 12.75, PZ-10.63, 0.78, 0.66, 1.67, 0.00, false);
    B(M.glassDark, PX-24.06, 11.58, PZ-17.43, 6.32, 0.74, 1.16, 0.39, false);
    B(M.steel, PX-19.19, 11.04, PZ-14.01, 3.31, 0.32, 0.38, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX-17.42, 0.51, PZ-16.21, 0.70, 1.06, 5.04, 0.00, false);
    B(M.armorDeck, PX-21.79, 10.36, PZ-14.96, 7.37, 1.29, 6.41, 0.00, false);
    B(M.glassDark, PX-26.79, 25.96, PZ-18.05, 5.78, 1.75, 5.54, 0.79, false);
    B(M.steel, PX-18.95, 0.71, PZ-10.45, 5.76, 3.72, 2.07, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-18.95, 1.31, PZ-10.45, 5.18, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-20.93, 3.21, PZ-9.70, 6.24, 9.85, 7.36, 0.79, false);
    B(M.armorDeck, PX-23.88, 6.97, PZ-14.11, 5.99, 3.55, 5.91, 0.00, true, { kind: 'gantryA' });
    B(M.glassDark, PX-18.59, 16.38, PZ-16.68, 5.19, 0.96, 5.75, 0.79, false);
    B(M.steel, PX-24.28, 7.84, PZ-12.58, 3.96, 3.07, 4.75, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX-20.63, 15.56, PZ-11.78, 5.26, 0.63, 3.49, 1.57, false);
    B(M.armorDeck, PX-21.23, 16.98, PZ-14.08, 4.73, 10.74, 0.99, 0.79, false);
    B(M.glassDark, PX-25.05, 9.15, PZ-13.20, 5.80, 1.85, 2.99, 0.00, false);
    B(M.steel, PX-18.11, 13.43, PZ-15.86, 4.58, 4.74, 6.72, 0.00, false); // railing baluster panel 4
    B(M.concrete, PX-22.71, 21.29, PZ-14.38, 5.73, 4.56, 5.27, 0.00, false);
    B(M.armorDeck, PX-25.92, 18.95, PZ-16.09, 4.79, 2.68, 5.08, 0.79, false);
    B(M.glassDark, PX-20.76, 7.96, PZ-12.67, 4.83, 4.45, 2.58, 1.57, false);
    B(M.steel, PX-20.99, 16.01, PZ-10.86, 6.15, 1.35, 2.33, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-20.99, 16.61, PZ-10.86, 5.54, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-22.16, 3.39, PZ-11.12, 3.89, 3.48, 3.98, 0.79, false);
    B(M.armorDeck, PX-21.32, 4.66, PZ-14.90, 4.62, 3.24, 1.78, 0.00, false);
    B(M.glassDark, PX-26.14, 26.27, PZ-12.88, 3.59, 0.73, 5.95, 0.79, false);
    B(M.steel, PX-19.53, 15.77, PZ-13.82, 2.56, 1.02, 5.93, 0.00, false); // cornice/trim course 5
    B(M.concrete, PX-25.64, 24.75, PZ-17.05, 5.76, 0.76, 4.27, 0.00, false);
    B(M.armorDeck, PX-25.80, 4.93, PZ-18.13, 3.58, 2.75, 5.35, 0.00, false);
    B(M.glassDark, PX-19.93, 0.90, PZ-10.61, 2.77, 2.41, 11.53, 0.00, false);
    B(M.steel, PX-25.27, 23.06, PZ-10.92, 4.13, 4.17, 4.54, 0.39, false); // railing baluster panel 5
    B(M.concrete, PX-19.15, 24.80, PZ-9.63, 1.60, 3.44, 5.57, 1.57, false);
    B(M.armorDeck, PX-18.93, 19.13, PZ-15.01, 5.08, 4.69, 1.35, 0.00, false);
    B(M.glassDark, PX-22.31, 15.70, PZ-10.35, 2.36, 3.03, 2.60, 0.00, false);
    B(M.steel, PX-26.19, 23.72, PZ-15.01, 0.43, 3.40, 0.32, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-26.19, 24.32, PZ-15.01, 0.39, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-17.78, 21.86, PZ-14.60, 5.87, 2.23, 5.61, 0.00, true, { kind: 'gantryA' });
    B(M.armorDeck, PX-19.40, 2.47, PZ-9.97, 13.61, 3.75, 2.68, 1.57, false);
    B(M.glassDark, PX-18.51, 19.52, PZ-10.20, 3.38, 0.25, 6.79, 0.39, false);
    B(M.steel, PX-18.57, 3.19, PZ-17.77, 3.59, 4.11, 9.08, 0.00, false); // cornice/trim course 6
    B(M.concrete, PX-20.43, 20.09, PZ-9.31, 1.38, 3.53, 4.06, 0.00, false);
    B(M.armorDeck, PX-24.94, 23.11, PZ-9.06, 1.63, 0.48, 6.52, 0.00, false);
    B(M.glassDark, PX-18.91, 1.64, PZ-15.30, 6.22, 1.33, 4.22, 0.79, false);
    B(M.steel, PX-19.12, 6.02, PZ-13.91, 2.47, 3.33, 6.74, 0.00, false); // railing baluster panel 6
    B(M.concrete, PX-19.43, 21.19, PZ-12.82, 9.28, 1.62, 5.60, 1.57, false);
    B(M.armorDeck, PX-22.68, 20.11, PZ-16.97, 2.78, 1.22, 5.37, 0.39, false);
    B(M.glassDark, PX-20.44, 0.41, PZ-10.76, 4.31, 1.17, 5.50, 0.00, false);
    B(M.steel, PX-22.27, 9.27, PZ-15.08, 1.84, 6.22, 1.82, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-22.27, 9.87, PZ-15.08, 1.66, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-17.41, 6.66, PZ-11.39, 5.95, 2.14, 8.34, 0.79, false);
    B(M.armorDeck, PX-20.05, 21.22, PZ-15.70, 1.91, 0.97, 3.82, 0.00, false);
    B(M.glassDark, PX-17.18, 23.72, PZ-18.79, 0.42, 1.19, 6.47, 0.00, false);
    B(M.steel, PX-17.37, 0.81, PZ-18.82, 13.63, 0.84, 1.99, 0.39, false); // cornice/trim course 7
    B(M.concrete, PX-25.80, 6.92, PZ-9.54, 5.45, 6.48, 0.89, 0.00, false);
    B(M.armorDeck, PX-21.52, 1.05, PZ-16.84, 0.61, 4.08, 2.23, 0.79, false);
    B(M.glassDark, PX-18.63, 10.82, PZ-17.91, 4.08, 3.07, 2.16, 1.57, false);
    B(M.steel, PX-22.77, 0.59, PZ-18.87, 4.05, 3.54, 1.44, 0.00, false); // railing baluster panel 7
    B(M.concrete, PX-19.70, 13.03, PZ-10.17, 5.57, 3.00, 5.64, 1.57, false);
    B(M.armorDeck, PX-25.65, 23.38, PZ-9.88, 5.42, 6.10, 4.70, 1.57, false);
    B(M.glassDark, PX-22.16, 4.55, PZ-13.86, 7.98, 2.99, 1.17, 0.00, false);
    B(M.steel, PX-17.38, 23.28, PZ-17.86, 0.88, 2.32, 6.04, 0.39, true, { kind: 'gantryA' }); // signage frame / fascia 7
    B(M.neonCyan, PX-17.38, 23.88, PZ-17.86, 0.79, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-20.59, 2.44, PZ-13.31, 3.62, 0.69, 3.63, 1.57, false);
    B(M.armorDeck, PX-24.26, 13.33, PZ-17.83, 5.97, 0.31, 3.98, 0.79, false);
    B(M.glassDark, PX-19.34, 26.31, PZ-18.43, 3.61, 11.13, 6.65, 0.39, false);
    B(M.steel, PX-24.29, 18.68, PZ-9.77, 0.31, 0.39, 4.97, 0.00, false); // cornice/trim course 8
    B(M.concrete, PX-19.77, 16.30, PZ-16.64, 2.49, 4.30, 1.07, 1.57, false);
    B(M.armorDeck, PX-23.56, 12.97, PZ-14.30, 9.66, 1.51, 6.36, 0.00, false);
    B(M.glassDark, PX-23.50, 19.37, PZ-11.52, 1.50, 2.04, 11.63, 0.39, false);
    B(M.steel, PX-26.80, 6.01, PZ-13.50, 1.90, 9.68, 5.39, 0.00, false); // railing baluster panel 8
    B(M.concrete, PX-20.64, 24.51, PZ-9.04, 5.60, 4.43, 2.85, 0.00, false);
    B(M.armorDeck, PX-18.51, 0.72, PZ-11.11, 1.02, 4.31, 4.12, 0.00, false);
    B(M.glassDark, PX-19.91, 2.05, PZ-13.53, 4.53, 4.69, 1.90, 0.00, false);
    B(M.steel, PX-19.57, 2.75, PZ-11.29, 2.62, 3.58, 0.40, 0.00, false); // signage frame / fascia 8
    B(M.neonCyan, PX-19.57, 3.35, PZ-11.29, 2.36, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-22.62, 8.38, PZ-11.84, 0.55, 6.23, 2.62, 0.00, false);
    B(M.armorDeck, PX-26.31, 13.46, PZ-13.35, 2.24, 3.86, 4.63, 0.79, false);
    B(M.glassDark, PX-19.00, 17.76, PZ-11.66, 2.62, 1.65, 0.95, 0.00, false);
    B(M.steel, PX-20.54, 12.96, PZ-18.50, 4.72, 4.40, 4.26, 1.57, false); // cornice/trim course 9
    B(M.concrete, PX-26.51, 16.50, PZ-14.40, 4.49, 4.33, 4.33, 1.57, false);
    B(M.armorDeck, PX-22.69, 14.65, PZ-16.17, 3.10, 8.66, 3.13, 1.57, false);
    B(M.glassDark, PX-19.15, 4.90, PZ-12.58, 1.52, 0.56, 2.84, 0.00, false);
    B(M.steel, PX-24.73, 15.36, PZ-18.56, 13.90, 4.67, 4.87, 0.00, false); // railing baluster panel 9
    B(M.concrete, PX-23.66, 22.41, PZ-15.50, 2.96, 3.74, 3.02, 0.79, false);
    B(M.armorDeck, PX-18.01, 7.70, PZ-16.95, 5.70, 0.75, 2.32, 0.00, false);
    B(M.glassDark, PX-21.38, 15.72, PZ-16.46, 5.70, 2.69, 5.81, 0.79, true, { kind: 'gantryA' });
    B(M.steel, PX-17.64, 8.60, PZ-16.90, 6.64, 3.27, 1.99, 0.79, false); // signage frame / fascia 9
    B(M.neonCyan, PX-17.64, 9.20, PZ-16.90, 5.98, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-20.78, 24.77, PZ-13.73, 2.90, 4.16, 2.60, 1.57, false);
    B(M.armorDeck, PX-19.16, 16.62, PZ-18.54, 3.32, 3.62, 1.92, 1.57, false);
    B(M.glassDark, PX-24.93, 17.48, PZ-12.66, 6.30, 1.25, 2.34, 0.00, false);
    C(M.steel, PX-22.68, 23.94, PZ-18.74, 3.48, 7.02, true); // pipe/column 0
    C(M.signalHousing, PX-22.23, 7.15, PZ-9.91, 0.59, 6.69, false);
    C(M.steel, PX-23.17, 5.04, PZ-10.56, 1.97, 2.91, false);
    C(M.signalHousing, PX-23.46, 21.74, PZ-18.53, 0.52, 7.16, false);
    C(M.steel, PX-23.43, 14.43, PZ-13.75, 0.45, 7.35, false);
    C(M.signalHousing, PX-26.62, 1.45, PZ-11.71, 0.75, 2.34, false);
    C(M.steel, PX-19.63, 0.83, PZ-13.76, 0.73, 18.22, false);
    C(M.signalHousing, PX-23.94, 20.64, PZ-9.04, 0.88, 4.04, false);
    C(M.steel, PX-20.68, 9.07, PZ-12.26, 0.86, 2.05, false); // pipe/column 8
    C(M.signalHousing, PX-21.31, 8.72, PZ-14.67, 0.46, 7.22, false);
    C(M.steel, PX-19.82, 16.55, PZ-17.44, 0.46, 8.18, false);
    C(M.signalHousing, PX-21.07, 12.89, PZ-10.78, 0.29, 1.21, false);
    C(M.steel, PX-19.76, 18.95, PZ-11.45, 0.90, 2.71, false);
    C(M.signalHousing, PX-25.22, 2.73, PZ-13.28, 0.85, 7.38, false);
    C(M.steel, PX-20.03, 14.25, PZ-11.66, 0.54, 3.61, false);
    C(M.signalHousing, PX-17.86, 16.48, PZ-12.77, 1.73, 1.49, false);
    C(M.steel, PX-25.07, 3.39, PZ-9.58, 2.01, 6.70, false); // pipe/column 16
    C(M.signalHousing, PX-17.81, 20.17, PZ-14.35, 0.81, 9.08, false);
    C(M.steel, PX-25.98, 15.08, PZ-9.78, 0.39, 6.88, false);
    C(M.signalHousing, PX-23.47, 18.21, PZ-15.61, 2.19, 9.11, true);
    C(M.steel, PX-17.13, 15.26, PZ-16.13, 1.53, 4.40, false);
    C(M.signalHousing, PX-17.91, 16.83, PZ-13.46, 2.03, 8.28, false);
    C(M.steel, PX-20.26, 23.20, PZ-15.90, 1.02, 4.02, false);
    C(M.signalHousing, PX-24.32, 15.08, PZ-9.38, 1.84, 5.23, false);
    C(M.steel, PX-22.94, 5.39, PZ-18.92, 1.93, 19.92, false); // pipe/column 24
    C(M.signalHousing, PX-17.97, 14.56, PZ-11.41, 1.27, 2.03, false);
    C(M.steel, PX-23.45, 7.91, PZ-13.90, 1.37, 7.87, false);
    C(M.signalHousing, PX-22.30, 23.02, PZ-18.53, 1.39, 9.58, false);
    C(M.steel, PX-19.87, 11.39, PZ-15.65, 5.71, 6.31, false);
    C(M.signalHousing, PX-19.62, 8.61, PZ-18.59, 1.15, 3.65, false);
    _holo.push(S(M.winCyan, PX-18.41, 15.45, PZ-11.35, 1.24, 1.24, 1.24));
    _beacons.push(S(M.lampGlow, PX-24.26, 18.29, PZ-10.39, 1.59, 1.59, 1.59));
    _holo.push(S(M.winCyan, PX-20.37, 13.71, PZ-12.91, 1.20, 1.20, 1.20));
    _beacons.push(S(M.lampGlow, PX-23.34, 8.71, PZ-11.01, 1.16, 1.16, 1.16));
    _holo.push(S(M.winCyan, PX-21.73, 22.85, PZ-17.18, 1.97, 1.97, 1.97));
    _beacons.push(S(M.lampGlow, PX-25.81, 19.40, PZ-13.22, 1.37, 1.37, 1.37));
  }
  function serviceGantryB() {
    // Service gantry tower B levels 1-7 � anchor offset (22,-14), 104 boxes / 26 cyls / 6 spheres.
    B(M.steel, PX+18.18, 9.68, PZ-14.23, 6.98, 8.88, 0.82, 1.57, true, { kind: 'gantryB' }); // cornice/trim course 0
    B(M.concrete, PX+17.69, 1.36, PZ-10.54, 2.13, 2.41, 4.99, 0.39, false);
    B(M.armorDeck, PX+17.03, 22.64, PZ-13.50, 0.56, 3.98, 3.73, 1.57, false);
    B(M.glassDark, PX+26.84, 1.99, PZ-14.11, 3.82, 4.51, 1.05, 0.00, false);
    B(M.steel, PX+22.14, 5.37, PZ-12.90, 0.72, 3.93, 1.75, 0.00, false); // railing baluster panel 0
    B(M.concrete, PX+26.26, 2.23, PZ-15.33, 3.73, 4.40, 1.45, 1.57, false);
    B(M.armorDeck, PX+19.79, 18.58, PZ-9.50, 2.74, 4.01, 1.25, 1.57, false);
    B(M.glassDark, PX+18.95, 12.19, PZ-10.06, 3.88, 3.59, 3.83, 0.79, false);
    B(M.steel, PX+20.48, 7.89, PZ-12.48, 5.97, 1.74, 3.64, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX+20.48, 8.49, PZ-12.48, 5.37, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+20.24, 23.13, PZ-12.56, 4.75, 3.90, 7.69, 0.79, false);
    B(M.armorDeck, PX+23.47, 25.47, PZ-17.23, 6.12, 3.27, 4.14, 0.39, false);
    B(M.glassDark, PX+20.47, 19.59, PZ-9.63, 2.29, 2.43, 5.99, 0.39, false);
    B(M.steel, PX+26.22, 2.90, PZ-10.69, 6.20, 4.47, 5.77, 0.00, false); // cornice/trim course 1
    B(M.concrete, PX+18.42, 11.81, PZ-14.92, 3.96, 4.57, 4.87, 0.00, false);
    B(M.armorDeck, PX+24.56, 15.58, PZ-18.77, 9.63, 0.36, 3.51, 0.79, false);
    B(M.glassDark, PX+21.15, 14.54, PZ-16.62, 5.25, 1.15, 5.95, 0.79, false);
    B(M.steel, PX+25.92, 1.89, PZ-14.87, 4.37, 2.33, 2.33, 0.00, false); // railing baluster panel 1
    B(M.concrete, PX+19.34, 15.97, PZ-11.61, 2.18, 3.77, 3.13, 0.00, false);
    B(M.armorDeck, PX+25.83, 18.33, PZ-9.05, 3.62, 2.23, 4.20, 0.39, false);
    B(M.glassDark, PX+26.31, 20.60, PZ-9.64, 3.78, 4.13, 5.59, 0.79, false);
    B(M.steel, PX+24.97, 21.54, PZ-14.65, 2.51, 4.43, 2.00, 1.57, false); // signage frame / fascia 1
    B(M.neonCyan, PX+24.97, 22.14, PZ-14.65, 2.26, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+17.01, 13.73, PZ-17.37, 2.25, 3.64, 6.16, 1.57, false);
    B(M.armorDeck, PX+20.32, 21.56, PZ-11.88, 4.94, 3.59, 1.54, 0.39, false);
    B(M.glassDark, PX+24.67, 6.53, PZ-14.32, 1.58, 1.29, 3.97, 1.57, true, { kind: 'gantryB' });
    B(M.steel, PX+23.37, 8.19, PZ-17.25, 3.85, 4.56, 3.88, 0.00, false); // cornice/trim course 2
    B(M.concrete, PX+20.42, 22.32, PZ-16.51, 3.65, 9.36, 1.63, 0.00, false);
    B(M.armorDeck, PX+19.30, 12.97, PZ-12.58, 1.81, 2.70, 1.82, 0.00, false);
    B(M.glassDark, PX+20.93, 11.57, PZ-14.00, 2.66, 1.81, 4.06, 0.00, false);
    B(M.steel, PX+22.45, 19.28, PZ-11.31, 1.71, 1.09, 0.71, 0.00, false); // railing baluster panel 2
    B(M.concrete, PX+23.21, 12.47, PZ-17.40, 6.07, 1.64, 5.03, 0.79, false);
    B(M.armorDeck, PX+17.84, 11.72, PZ-11.99, 1.97, 0.61, 2.15, 0.39, false);
    B(M.glassDark, PX+19.21, 22.02, PZ-17.81, 5.24, 4.53, 0.80, 1.57, false);
    B(M.steel, PX+21.17, 13.37, PZ-15.22, 3.11, 3.14, 0.30, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+21.17, 13.97, PZ-15.22, 2.80, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+21.49, 25.24, PZ-11.34, 5.79, 3.15, 5.56, 0.00, false);
    B(M.armorDeck, PX+24.83, 11.34, PZ-11.18, 4.96, 2.20, 1.17, 0.00, false);
    B(M.glassDark, PX+23.23, 18.17, PZ-14.99, 3.14, 10.69, 0.70, 0.00, false);
    B(M.steel, PX+25.79, 16.57, PZ-14.55, 4.09, 3.98, 7.53, 0.79, false); // cornice/trim course 3
    B(M.concrete, PX+17.36, 25.75, PZ-15.29, 2.45, 1.84, 1.15, 0.00, false);
    B(M.armorDeck, PX+19.19, 11.02, PZ-9.95, 6.23, 1.88, 0.33, 0.79, false);
    B(M.glassDark, PX+22.66, 13.71, PZ-10.58, 5.66, 4.12, 6.59, 0.00, false);
    B(M.steel, PX+18.59, 6.80, PZ-15.94, 6.17, 8.05, 4.57, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX+25.52, 7.01, PZ-12.52, 1.49, 1.06, 1.55, 0.39, false);
    B(M.armorDeck, PX+17.60, 10.54, PZ-14.98, 11.59, 2.81, 0.59, 0.39, false);
    B(M.glassDark, PX+25.88, 11.38, PZ-12.40, 3.26, 1.65, 5.71, 0.00, false);
    B(M.steel, PX+20.27, 25.87, PZ-9.19, 5.67, 3.94, 4.99, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+20.27, 26.47, PZ-9.19, 5.10, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+19.38, 8.97, PZ-11.36, 6.72, 5.02, 0.88, 1.57, false);
    B(M.armorDeck, PX+19.04, 5.49, PZ-15.16, 6.37, 4.42, 6.66, 0.00, true, { kind: 'gantryB' });
    B(M.glassDark, PX+25.85, 23.97, PZ-15.77, 1.16, 2.79, 1.52, 0.00, false);
    B(M.steel, PX+23.49, 8.95, PZ-18.19, 6.80, 4.52, 5.85, 1.57, false); // cornice/trim course 4
    B(M.concrete, PX+24.95, 13.83, PZ-18.48, 9.29, 2.66, 1.28, 1.57, false);
    B(M.armorDeck, PX+24.62, 22.29, PZ-18.80, 2.15, 6.33, 1.01, 0.00, false);
    B(M.glassDark, PX+20.41, 24.73, PZ-13.92, 2.40, 2.84, 4.53, 0.79, false);
    B(M.steel, PX+19.01, 23.55, PZ-18.09, 1.57, 2.41, 2.91, 1.57, false); // railing baluster panel 4
    B(M.concrete, PX+19.08, 16.84, PZ-10.15, 4.20, 1.35, 2.68, 0.00, false);
    B(M.armorDeck, PX+20.39, 17.47, PZ-14.03, 6.73, 2.07, 9.11, 1.57, false);
    B(M.glassDark, PX+22.99, 19.18, PZ-15.21, 6.26, 4.04, 0.66, 0.00, false);
    B(M.steel, PX+25.22, 5.17, PZ-9.85, 8.31, 4.61, 6.61, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+25.22, 5.77, PZ-9.85, 7.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+26.57, 8.15, PZ-12.83, 5.42, 4.74, 1.14, 0.39, false);
    B(M.armorDeck, PX+20.26, 12.61, PZ-9.85, 1.73, 4.36, 2.82, 0.00, false);
    B(M.glassDark, PX+17.36, 25.31, PZ-14.76, 1.73, 2.08, 3.51, 0.79, false);
    B(M.steel, PX+26.60, 20.78, PZ-16.17, 6.33, 8.22, 2.47, 0.79, false); // cornice/trim course 5
    B(M.concrete, PX+18.55, 11.71, PZ-16.35, 1.59, 3.78, 6.16, 0.00, false);
    B(M.armorDeck, PX+17.86, 12.03, PZ-17.39, 2.28, 3.27, 1.17, 0.79, false);
    B(M.glassDark, PX+19.06, 19.94, PZ-13.59, 9.40, 4.17, 4.35, 1.57, false);
    B(M.steel, PX+23.56, 15.55, PZ-9.58, 5.10, 4.13, 3.51, 0.79, false); // railing baluster panel 5
    B(M.concrete, PX+25.16, 4.05, PZ-9.35, 2.49, 6.75, 2.04, 0.79, false);
    B(M.armorDeck, PX+26.09, 13.48, PZ-17.71, 1.28, 3.66, 4.33, 0.00, false);
    B(M.glassDark, PX+19.84, 4.38, PZ-15.33, 5.80, 4.16, 5.03, 0.79, false);
    B(M.steel, PX+20.11, 25.90, PZ-13.12, 0.88, 2.01, 0.32, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+20.11, 26.50, PZ-13.12, 0.79, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+24.63, 22.53, PZ-9.34, 2.96, 2.65, 2.99, 0.00, true, { kind: 'gantryB' });
    B(M.armorDeck, PX+25.47, 16.17, PZ-10.73, 10.53, 7.14, 6.41, 0.00, false);
    B(M.glassDark, PX+19.85, 23.61, PZ-15.41, 5.00, 1.25, 5.93, 0.00, false);
    B(M.steel, PX+25.16, 12.54, PZ-16.45, 0.65, 4.11, 2.34, 0.00, false); // cornice/trim course 6
    B(M.concrete, PX+17.96, 20.48, PZ-16.47, 0.54, 0.95, 4.54, 0.79, false);
    B(M.armorDeck, PX+21.76, 15.79, PZ-9.10, 5.57, 0.28, 5.37, 0.79, false);
    B(M.glassDark, PX+17.25, 22.97, PZ-9.30, 5.99, 2.45, 6.58, 0.79, false);
    B(M.steel, PX+23.48, 21.46, PZ-16.48, 3.30, 2.31, 1.97, 1.57, false); // railing baluster panel 6
    B(M.concrete, PX+19.01, 0.59, PZ-18.76, 7.84, 3.11, 3.89, 0.00, false);
    B(M.armorDeck, PX+22.88, 2.52, PZ-14.17, 5.79, 4.17, 5.54, 0.00, false);
    B(M.glassDark, PX+18.12, 1.35, PZ-17.07, 2.22, 3.50, 4.21, 0.00, false);
    B(M.steel, PX+26.12, 15.19, PZ-17.50, 6.75, 10.22, 3.82, 0.79, false); // signage frame / fascia 6
    B(M.neonCyan, PX+26.12, 15.79, PZ-17.50, 6.08, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+20.68, 7.60, PZ-12.74, 2.80, 0.65, 3.14, 0.00, false);
    B(M.armorDeck, PX+20.28, 2.21, PZ-15.78, 6.46, 3.80, 2.88, 0.00, false);
    B(M.glassDark, PX+19.74, 16.60, PZ-11.52, 1.25, 3.66, 1.57, 0.39, false);
    B(M.steel, PX+23.89, 22.85, PZ-10.87, 8.59, 4.06, 4.70, 0.00, false); // cornice/trim course 7
    B(M.concrete, PX+23.48, 12.39, PZ-17.88, 5.10, 4.41, 1.41, 0.00, false);
    B(M.armorDeck, PX+22.36, 19.23, PZ-10.00, 4.65, 3.71, 1.12, 0.39, false);
    B(M.glassDark, PX+21.44, 10.50, PZ-14.04, 3.90, 4.57, 3.30, 0.39, false);
    B(M.steel, PX+24.92, 5.15, PZ-16.80, 1.18, 1.36, 6.57, 0.79, false); // railing baluster panel 7
    B(M.concrete, PX+25.87, 3.67, PZ-17.38, 3.88, 1.72, 2.61, 0.00, false);
    B(M.armorDeck, PX+26.00, 5.05, PZ-9.02, 4.53, 2.89, 7.04, 0.00, false);
    B(M.glassDark, PX+18.69, 18.68, PZ-15.22, 5.75, 3.70, 6.28, 0.00, false);
    B(M.steel, PX+19.71, 14.51, PZ-9.82, 5.10, 3.04, 6.43, 0.00, true, { kind: 'gantryB' }); // signage frame / fascia 7
    B(M.neonCyan, PX+19.71, 15.11, PZ-9.82, 4.59, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+21.74, 19.66, PZ-15.98, 0.90, 1.35, 5.84, 0.00, false);
    B(M.armorDeck, PX+26.99, 9.77, PZ-14.26, 5.47, 2.50, 4.52, 0.79, false);
    B(M.glassDark, PX+21.73, 3.45, PZ-12.68, 0.57, 10.44, 3.86, 0.00, false);
    B(M.steel, PX+26.58, 22.12, PZ-12.64, 4.67, 2.40, 5.98, 0.00, false); // cornice/trim course 8
    B(M.concrete, PX+26.56, 10.54, PZ-14.16, 4.61, 4.27, 1.09, 0.00, false);
    B(M.armorDeck, PX+20.44, 21.80, PZ-15.03, 4.51, 0.90, 1.46, 1.57, false);
    B(M.glassDark, PX+19.49, 24.32, PZ-18.38, 4.44, 3.55, 9.55, 0.00, false);
    B(M.steel, PX+21.84, 18.54, PZ-16.27, 4.95, 3.71, 5.06, 0.00, false); // railing baluster panel 8
    B(M.concrete, PX+24.10, 17.24, PZ-14.40, 5.58, 0.65, 3.37, 0.79, false);
    B(M.armorDeck, PX+19.19, 0.44, PZ-12.89, 5.87, 0.73, 1.46, 1.57, false);
    B(M.glassDark, PX+20.07, 8.21, PZ-11.79, 2.08, 2.61, 1.49, 0.00, false);
    C(M.steel, PX+23.76, 16.90, PZ-12.04, 4.11, 9.00, true); // pipe/column 0
    C(M.signalHousing, PX+22.48, 20.05, PZ-16.52, 0.59, 2.26, false);
    C(M.steel, PX+26.06, 12.69, PZ-15.86, 0.49, 3.58, false);
    C(M.signalHousing, PX+21.89, 5.28, PZ-13.83, 1.01, 3.06, false);
    C(M.steel, PX+20.55, 10.02, PZ-15.98, 3.55, 4.75, false);
    C(M.signalHousing, PX+23.20, 20.01, PZ-17.99, 1.65, 2.58, false);
    C(M.steel, PX+24.89, 2.46, PZ-11.99, 1.04, 6.85, false);
    C(M.signalHousing, PX+25.34, 7.85, PZ-12.81, 1.32, 3.39, false);
    C(M.steel, PX+18.12, 11.03, PZ-11.03, 3.37, 8.98, false); // pipe/column 8
    C(M.signalHousing, PX+19.74, 11.74, PZ-10.11, 1.42, 3.14, false);
    C(M.steel, PX+17.25, 14.24, PZ-10.83, 2.01, 7.89, false);
    C(M.signalHousing, PX+21.68, 21.38, PZ-18.32, 0.32, 1.71, false);
    C(M.steel, PX+18.53, 19.19, PZ-15.26, 4.62, 6.56, false);
    C(M.signalHousing, PX+25.53, 0.73, PZ-17.33, 1.20, 1.29, false);
    C(M.steel, PX+23.10, 24.33, PZ-12.26, 1.19, 2.66, false);
    C(M.signalHousing, PX+21.85, 14.64, PZ-16.47, 2.15, 4.39, false);
    C(M.steel, PX+23.72, 18.18, PZ-15.60, 1.44, 1.83, false); // pipe/column 16
    C(M.signalHousing, PX+23.89, 0.93, PZ-14.23, 2.03, 6.27, false);
    C(M.steel, PX+24.04, 16.66, PZ-18.55, 0.86, 9.10, false);
    C(M.signalHousing, PX+18.00, 14.58, PZ-11.07, 1.57, 6.52, true);
    C(M.steel, PX+22.85, 16.63, PZ-13.87, 1.21, 6.90, false);
    C(M.signalHousing, PX+22.40, 23.25, PZ-10.30, 1.27, 5.51, false);
    C(M.steel, PX+20.20, 22.20, PZ-11.10, 0.96, 4.55, false);
    C(M.signalHousing, PX+18.56, 19.90, PZ-15.87, 2.03, 6.28, false);
    C(M.steel, PX+26.26, 17.26, PZ-17.31, 2.25, 17.28, false); // pipe/column 24
    C(M.signalHousing, PX+24.75, 4.95, PZ-15.07, 1.14, 8.50, false);
    _holo.push(S(M.winGold, PX+21.48, 18.79, PZ-10.76, 2.38, 2.38, 2.38));
    _beacons.push(S(M.lampGlow, PX+24.97, 27.75, PZ-17.75, 1.45, 1.45, 1.45));
    _holo.push(S(M.winGold, PX+25.14, 13.78, PZ-11.30, 0.88, 0.88, 0.88));
    _beacons.push(S(M.lampGlow, PX+23.01, 22.70, PZ-16.64, 2.00, 2.00, 2.00));
    _holo.push(S(M.winGold, PX+22.86, 6.96, PZ-11.18, 1.19, 1.19, 1.19));
    _beacons.push(S(M.lampGlow, PX+19.32, 5.25, PZ-11.65, 2.67, 2.67, 2.67));
  }
  function gantryBridge() {
    // Gantry bridge span + cross-bracing � anchor offset (0,-14), 96 boxes / 44 cyls / 2 spheres.
    B(M.steel, PX-1.58, 40.86, PZ-14.29, 1.16, 11.10, 10.11, 0.39, true, { kind: 'bridge' }); // cornice/trim course 0
    B(M.armorDeck, PX-17.63, 43.69, PZ-12.29, 5.67, 1.29, 5.59, 0.00, false);
    B(M.neonCyan, PX+7.61, 39.59, PZ-10.97, 4.86, 2.16, 2.29, 0.79, false);
    B(M.steel, PX-16.99, 44.81, PZ-17.61, 2.39, 0.50, 6.46, 0.00, false);
    B(M.armorDeck, PX-7.36, 46.83, PZ-13.64, 2.74, 4.36, 6.55, 0.00, false); // railing baluster panel 0
    B(M.neonCyan, PX+3.63, 54.84, PZ-15.94, 2.29, 4.09, 4.28, 1.57, false);
    B(M.steel, PX-14.52, 45.56, PZ-13.91, 0.95, 1.75, 2.20, 0.00, false);
    B(M.armorDeck, PX-1.93, 59.76, PZ-10.39, 2.38, 4.57, 3.92, 0.00, false);
    B(M.neonCyan, PX-14.35, 52.96, PZ-17.57, 4.64, 4.45, 2.26, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-14.35, 53.56, PZ-17.57, 4.18, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-11.25, 53.65, PZ-16.23, 4.51, 2.41, 7.60, 0.79, false);
    B(M.armorDeck, PX+22.18, 39.90, PZ-13.72, 1.12, 6.83, 4.40, 1.57, false);
    B(M.neonCyan, PX+5.78, 51.49, PZ-16.67, 3.15, 4.65, 6.73, 0.39, false);
    B(M.steel, PX-7.13, 34.85, PZ-14.31, 4.91, 3.56, 6.34, 0.39, false); // cornice/trim course 1
    B(M.armorDeck, PX+4.31, 56.43, PZ-12.44, 2.76, 1.65, 4.96, 0.00, false);
    B(M.neonCyan, PX-1.28, 49.61, PZ-11.17, 4.35, 0.26, 4.40, 0.00, false);
    B(M.steel, PX+17.18, 59.27, PZ-13.07, 2.02, 2.10, 1.03, 0.00, false);
    B(M.armorDeck, PX-20.66, 41.29, PZ-11.13, 1.75, 1.74, 5.66, 0.00, false); // railing baluster panel 1
    B(M.neonCyan, PX+1.94, 41.40, PZ-17.96, 1.50, 2.19, 1.75, 0.79, false);
    B(M.steel, PX+1.42, 49.42, PZ-15.78, 6.20, 3.60, 7.86, 1.57, false);
    B(M.armorDeck, PX-10.24, 36.25, PZ-13.16, 2.37, 0.38, 6.25, 0.79, false);
    B(M.neonCyan, PX-19.54, 37.33, PZ-16.40, 1.14, 6.86, 4.08, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-19.54, 37.93, PZ-16.40, 1.03, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-6.81, 41.52, PZ-14.13, 1.92, 4.01, 2.05, 0.79, false);
    B(M.armorDeck, PX+8.31, 52.77, PZ-10.06, 6.54, 0.95, 0.97, 0.39, false);
    B(M.neonCyan, PX-10.69, 51.70, PZ-17.04, 4.92, 4.46, 2.51, 0.00, true, { kind: 'bridge' });
    B(M.steel, PX+3.21, 59.00, PZ-10.90, 5.12, 4.01, 4.87, 1.57, false); // cornice/trim course 2
    B(M.armorDeck, PX+16.47, 56.87, PZ-17.03, 6.47, 10.73, 0.31, 0.79, false);
    B(M.neonCyan, PX+13.36, 37.02, PZ-17.65, 6.73, 0.71, 2.02, 0.39, false);
    B(M.steel, PX+4.18, 38.83, PZ-11.68, 4.74, 3.46, 0.57, 0.00, false);
    B(M.armorDeck, PX+12.42, 37.24, PZ-14.43, 7.82, 3.40, 2.67, 0.00, false); // railing baluster panel 2
    B(M.neonCyan, PX-0.57, 48.93, PZ-16.53, 1.28, 3.96, 6.02, 0.00, false);
    B(M.steel, PX-5.56, 46.09, PZ-12.82, 4.74, 4.43, 4.00, 0.39, false);
    B(M.armorDeck, PX-3.84, 38.64, PZ-11.62, 5.41, 1.33, 4.61, 1.57, false);
    B(M.neonCyan, PX+13.82, 42.73, PZ-16.01, 1.59, 0.51, 4.41, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX+13.82, 43.33, PZ-16.01, 1.43, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+0.26, 57.69, PZ-15.74, 6.32, 3.27, 6.56, 0.00, false);
    B(M.armorDeck, PX+13.72, 56.59, PZ-16.68, 5.55, 2.03, 1.23, 1.57, false);
    B(M.neonCyan, PX-8.47, 53.81, PZ-12.85, 10.42, 6.87, 0.34, 0.00, false);
    B(M.steel, PX-18.74, 44.37, PZ-11.68, 0.62, 2.17, 1.89, 0.39, false); // cornice/trim course 3
    B(M.armorDeck, PX+10.74, 50.90, PZ-17.95, 4.92, 1.05, 6.05, 0.00, false);
    B(M.neonCyan, PX+18.03, 54.10, PZ-17.57, 6.79, 4.01, 2.44, 0.00, false);
    B(M.steel, PX+8.33, 44.19, PZ-17.97, 2.60, 4.11, 5.41, 0.79, false);
    B(M.armorDeck, PX-7.53, 45.20, PZ-11.08, 5.93, 5.55, 3.41, 0.00, false); // railing baluster panel 3
    B(M.neonCyan, PX-11.07, 46.54, PZ-11.86, 1.91, 3.05, 6.64, 1.57, false);
    B(M.steel, PX+2.45, 58.74, PZ-11.11, 4.55, 1.47, 3.54, 1.57, false);
    B(M.armorDeck, PX+17.95, 35.66, PZ-11.69, 1.36, 4.10, 3.54, 0.79, false);
    B(M.neonCyan, PX-1.70, 51.78, PZ-11.30, 0.67, 1.27, 0.80, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-1.70, 52.38, PZ-11.30, 0.60, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+0.09, 52.51, PZ-14.27, 6.53, 3.35, 6.67, 1.57, false);
    B(M.armorDeck, PX-10.01, 59.11, PZ-14.41, 3.21, 0.38, 1.73, 0.79, true, { kind: 'bridge' });
    B(M.neonCyan, PX-5.39, 36.31, PZ-11.70, 6.06, 4.21, 4.12, 0.00, false);
    B(M.steel, PX-10.52, 51.08, PZ-10.96, 1.50, 2.50, 2.21, 1.57, false); // cornice/trim course 4
    B(M.armorDeck, PX+8.64, 35.36, PZ-16.85, 4.47, 1.70, 5.10, 0.00, false);
    B(M.neonCyan, PX+19.80, 50.66, PZ-14.82, 5.33, 3.60, 4.77, 1.57, false);
    B(M.steel, PX+8.75, 37.92, PZ-10.51, 6.32, 1.94, 1.30, 0.79, false);
    B(M.armorDeck, PX+10.89, 59.19, PZ-15.21, 5.47, 0.66, 0.69, 0.79, false); // railing baluster panel 4
    B(M.neonCyan, PX+4.45, 42.54, PZ-12.16, 3.71, 2.72, 6.27, 0.00, false);
    B(M.steel, PX-0.09, 48.32, PZ-16.01, 0.86, 3.75, 1.40, 0.00, false);
    B(M.armorDeck, PX-2.10, 50.60, PZ-13.16, 2.26, 8.82, 0.74, 0.39, false);
    B(M.neonCyan, PX+19.80, 58.18, PZ-10.78, 2.85, 1.33, 0.62, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+19.80, 58.78, PZ-10.78, 2.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-13.13, 41.89, PZ-10.79, 2.28, 2.87, 5.29, 0.00, false);
    B(M.armorDeck, PX+12.23, 50.44, PZ-17.97, 1.05, 1.44, 1.99, 0.39, false);
    B(M.neonCyan, PX-1.54, 53.98, PZ-10.35, 5.54, 3.42, 1.04, 0.00, false);
    B(M.steel, PX+10.51, 42.85, PZ-15.21, 6.69, 5.20, 5.30, 0.00, false); // cornice/trim course 5
    B(M.armorDeck, PX-3.16, 51.25, PZ-13.79, 0.97, 4.74, 6.00, 0.00, false);
    B(M.neonCyan, PX+9.67, 46.32, PZ-16.25, 5.04, 3.91, 6.54, 0.00, false);
    B(M.steel, PX-2.59, 54.49, PZ-10.83, 1.25, 0.53, 2.73, 0.79, false);
    B(M.armorDeck, PX+0.29, 48.73, PZ-10.85, 5.09, 2.93, 1.93, 0.00, false); // railing baluster panel 5
    B(M.neonCyan, PX+12.32, 54.48, PZ-12.10, 1.81, 8.67, 3.01, 0.00, false);
    B(M.steel, PX-5.06, 46.44, PZ-17.79, 2.71, 4.58, 6.79, 0.00, false);
    B(M.armorDeck, PX+20.29, 56.27, PZ-15.94, 5.53, 0.64, 5.56, 0.00, false);
    B(M.neonCyan, PX+19.06, 43.83, PZ-15.41, 5.59, 3.57, 5.90, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX+19.06, 44.43, PZ-15.41, 5.03, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+11.69, 47.05, PZ-11.79, 4.53, 3.57, 1.76, 0.39, true, { kind: 'bridge' });
    B(M.armorDeck, PX+0.04, 38.61, PZ-11.36, 5.62, 8.92, 3.70, 0.79, false);
    B(M.neonCyan, PX+2.27, 36.27, PZ-13.08, 6.70, 4.65, 6.51, 0.79, false);
    B(M.steel, PX-10.42, 47.61, PZ-16.61, 1.43, 0.39, 5.68, 0.00, false); // cornice/trim course 6
    B(M.armorDeck, PX-2.85, 38.49, PZ-17.86, 1.08, 1.88, 5.10, 0.00, false);
    B(M.neonCyan, PX+7.66, 58.65, PZ-14.18, 2.81, 0.66, 0.35, 0.39, false);
    B(M.steel, PX+8.29, 37.65, PZ-16.92, 2.65, 5.84, 3.42, 0.00, false);
    B(M.armorDeck, PX+16.66, 50.81, PZ-13.63, 0.58, 1.08, 2.82, 0.79, false); // railing baluster panel 6
    B(M.neonCyan, PX+5.07, 47.80, PZ-16.51, 0.45, 1.51, 4.47, 0.00, false);
    B(M.steel, PX+19.33, 43.56, PZ-17.12, 3.93, 2.84, 1.52, 0.00, false);
    B(M.armorDeck, PX+22.62, 39.38, PZ-14.40, 2.40, 1.08, 6.02, 1.57, false);
    B(M.neonCyan, PX+15.00, 39.53, PZ-16.46, 0.38, 7.77, 3.06, 0.39, false); // signage frame / fascia 6
    B(M.neonCyan, PX+15.00, 40.13, PZ-16.46, 0.34, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-4.63, 53.41, PZ-12.06, 3.17, 1.16, 6.37, 0.00, false);
    B(M.armorDeck, PX-8.86, 36.69, PZ-11.52, 3.07, 4.12, 6.26, 0.39, false);
    B(M.neonCyan, PX+8.26, 59.75, PZ-14.20, 0.68, 1.71, 4.28, 0.00, false);
    B(M.steel, PX-8.74, 48.97, PZ-14.56, 7.25, 2.01, 5.09, 0.00, false); // cornice/trim course 7
    B(M.armorDeck, PX-6.54, 54.46, PZ-15.96, 1.34, 4.27, 0.37, 0.39, false);
    B(M.neonCyan, PX-13.57, 39.10, PZ-15.26, 3.35, 3.70, 1.34, 0.00, false);
    B(M.steel, PX-9.85, 56.01, PZ-10.50, 2.57, 1.18, 5.60, 0.00, false);
    B(M.armorDeck, PX-9.21, 47.66, PZ-10.19, 4.77, 4.67, 5.95, 0.39, false); // railing baluster panel 7
    B(M.neonCyan, PX-15.45, 55.29, PZ-13.56, 4.64, 2.69, 5.91, 0.79, false);
    B(M.steel, PX+5.67, 54.71, PZ-14.51, 2.15, 8.80, 9.44, 0.00, false);
    B(M.armorDeck, PX-7.08, 48.97, PZ-11.42, 14.18, 3.18, 3.95, 0.00, false);
    B(M.neonCyan, PX+13.83, 51.98, PZ-12.25, 3.32, 0.30, 5.57, 0.00, true, { kind: 'bridge' }); // signage frame / fascia 7
    B(M.neonCyan, PX+13.83, 52.58, PZ-12.25, 2.99, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-3.14, 35.66, PZ-17.73, 3.59, 2.81, 2.94, 0.00, false);
    B(M.armorDeck, PX+13.49, 44.87, PZ-14.75, 1.94, 4.69, 3.34, 0.79, false);
    B(M.neonCyan, PX+13.45, 46.83, PZ-14.93, 1.27, 8.68, 3.06, 0.00, false);
    C(M.steel, PX-22.96, 52.97, PZ-12.07, 3.06, 3.33, true); // pipe/column 0
    C(M.neonCyan, PX+13.51, 52.35, PZ-14.39, 1.67, 5.71, false);
    C(M.steel, PX-0.46, 57.19, PZ-14.39, 1.30, 6.00, false);
    C(M.neonCyan, PX+2.40, 55.87, PZ-16.34, 0.67, 4.90, false);
    C(M.steel, PX-14.54, 51.52, PZ-17.06, 2.90, 1.81, false);
    C(M.neonCyan, PX-2.91, 57.91, PZ-14.46, 2.18, 2.50, false);
    C(M.steel, PX-13.29, 56.11, PZ-15.67, 0.27, 7.93, false);
    C(M.neonCyan, PX+12.52, 52.31, PZ-17.46, 1.58, 9.44, false);
    C(M.steel, PX-18.27, 53.57, PZ-13.22, 1.13, 2.03, false); // pipe/column 8
    C(M.neonCyan, PX+2.70, 54.31, PZ-11.72, 0.99, 8.41, false);
    C(M.steel, PX-9.83, 41.22, PZ-17.55, 2.25, 4.78, false);
    C(M.neonCyan, PX-14.12, 53.08, PZ-11.64, 1.24, 5.68, false);
    C(M.steel, PX-20.32, 49.12, PZ-14.67, 0.52, 18.95, false);
    C(M.neonCyan, PX-7.49, 46.51, PZ-12.98, 1.04, 8.24, false);
    C(M.steel, PX+13.96, 50.42, PZ-13.28, 1.34, 4.37, false);
    C(M.neonCyan, PX+6.39, 49.78, PZ-16.27, 1.76, 7.65, false);
    C(M.steel, PX+8.71, 50.76, PZ-13.67, 2.52, 9.56, false); // pipe/column 16
    C(M.neonCyan, PX-9.20, 40.46, PZ-15.35, 0.89, 3.60, false);
    C(M.steel, PX-3.46, 37.37, PZ-15.87, 2.28, 5.45, false);
    C(M.neonCyan, PX-12.16, 39.99, PZ-16.85, 0.79, 4.56, true);
    C(M.steel, PX+7.78, 46.27, PZ-13.46, 4.54, 5.02, false);
    C(M.neonCyan, PX+0.47, 45.71, PZ-10.54, 1.96, 3.88, false);
    C(M.steel, PX-2.96, 42.88, PZ-17.23, 0.86, 0.91, false);
    C(M.neonCyan, PX+5.97, 55.14, PZ-17.05, 1.39, 2.62, false);
    C(M.steel, PX+7.97, 37.46, PZ-17.02, 2.47, 17.19, false); // pipe/column 24
    C(M.neonCyan, PX-8.67, 41.09, PZ-11.09, 2.42, 1.82, false);
    C(M.steel, PX+16.11, 55.79, PZ-16.74, 1.83, 2.73, false);
    C(M.neonCyan, PX+0.46, 47.03, PZ-12.65, 0.42, 9.59, false);
    C(M.steel, PX+11.82, 46.55, PZ-15.06, 4.15, 7.03, false);
    C(M.neonCyan, PX+9.94, 57.99, PZ-13.26, 2.42, 8.69, false);
    C(M.steel, PX+16.41, 37.90, PZ-10.28, 2.00, 15.18, false);
    C(M.neonCyan, PX+20.27, 48.97, PZ-17.47, 1.56, 3.41, false);
    C(M.steel, PX-21.81, 55.84, PZ-13.68, 2.43, 3.63, false); // pipe/column 32
    C(M.neonCyan, PX-9.93, 37.67, PZ-16.04, 2.16, 1.34, false);
    C(M.steel, PX-11.03, 55.52, PZ-11.60, 2.39, 3.80, false);
    C(M.neonCyan, PX-17.31, 53.09, PZ-14.88, 1.51, 8.90, false);
    C(M.steel, PX-0.02, 43.17, PZ-10.69, 3.36, 19.92, false);
    C(M.neonCyan, PX-19.60, 41.93, PZ-16.62, 1.25, 9.29, false);
    C(M.steel, PX+5.31, 39.79, PZ-17.83, 1.69, 4.82, true);
    C(M.neonCyan, PX+22.10, 53.04, PZ-16.47, 1.36, 4.14, false);
    C(M.steel, PX+7.64, 51.95, PZ-11.15, 3.89, 3.54, false); // pipe/column 40
    C(M.neonCyan, PX-16.76, 48.88, PZ-11.14, 0.43, 5.16, false);
    C(M.steel, PX-2.71, 43.79, PZ-16.48, 0.66, 21.70, false);
    C(M.neonCyan, PX-0.18, 48.94, PZ-16.66, 1.13, 7.91, false);
    _beacons.push(S(M.lampGlow, PX-6.08, 45.83, PZ-11.34, 0.84, 0.84, 0.84));
    _beacons.push(S(M.lampGlow, PX-1.53, 43.15, PZ-11.09, 2.01, 2.01, 2.01));
  }
  function umbilicalTower() {
    // Umbilical tower + swing arms � anchor offset (-8,4), 88 boxes / 36 cyls / 4 spheres.
    B(M.steel, PX-8.26, 12.43, PZ+2.96, 1.38, 3.10, 3.55, 0.00, true, { kind: 'umbilical' }); // cornice/trim course 0
    B(M.armorDeck, PX-7.41, 24.24, PZ+5.10, 6.39, 4.31, 5.65, 1.57, false);
    B(M.neonPink, PX-9.80, 8.21, PZ+7.33, 5.75, 1.91, 0.64, 1.57, false);
    B(M.glassDark, PX-10.09, 24.32, PZ+0.06, 2.59, 3.67, 6.06, 1.57, false);
    B(M.steel, PX-6.80, 24.39, PZ+0.69, 1.82, 3.36, 6.31, 0.00, false); // railing baluster panel 0
    B(M.armorDeck, PX-9.13, 6.03, PZ+0.25, 4.51, 3.52, 3.95, 0.00, false);
    B(M.neonPink, PX-6.12, 20.18, PZ+4.83, 5.38, 0.77, 3.34, 0.00, false);
    B(M.glassDark, PX-11.66, 24.10, PZ+1.78, 10.61, 3.75, 5.52, 0.00, false);
    B(M.steel, PX-10.46, 20.47, PZ+3.60, 1.41, 4.70, 6.48, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX-10.46, 21.07, PZ+3.60, 1.27, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-5.64, 11.67, PZ+4.24, 3.31, 3.05, 0.34, 0.79, false);
    B(M.neonPink, PX-9.77, 15.97, PZ+0.82, 2.25, 4.47, 4.58, 0.39, false);
    B(M.glassDark, PX-6.81, 25.82, PZ+7.54, 2.86, 2.96, 3.30, 1.57, false);
    B(M.steel, PX-9.03, 5.14, PZ+4.79, 5.32, 1.61, 4.63, 0.00, false); // cornice/trim course 1
    B(M.armorDeck, PX-11.99, 2.08, PZ+0.80, 0.90, 2.84, 2.57, 0.00, false);
    B(M.neonPink, PX-9.65, 13.69, PZ+4.96, 8.57, 2.35, 5.81, 0.79, false);
    B(M.glassDark, PX-7.39, 25.13, PZ+6.92, 0.93, 2.28, 3.81, 0.00, false);
    B(M.steel, PX-8.72, 11.05, PZ+6.93, 4.01, 2.09, 0.68, 0.39, false); // railing baluster panel 1
    B(M.armorDeck, PX-4.61, 6.57, PZ+2.83, 4.33, 0.61, 2.16, 1.57, false);
    B(M.neonPink, PX-5.74, 4.64, PZ+2.92, 2.45, 3.46, 11.59, 0.39, false);
    B(M.glassDark, PX-11.53, 7.50, PZ+4.86, 3.33, 0.92, 0.46, 0.00, false);
    B(M.steel, PX-6.62, 23.63, PZ+5.92, 2.47, 3.69, 5.39, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-6.62, 24.23, PZ+5.92, 2.22, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-4.44, 7.73, PZ+6.35, 11.63, 2.39, 0.78, 1.57, false);
    B(M.neonPink, PX-8.96, 18.45, PZ+2.02, 3.02, 2.43, 0.56, 0.00, false);
    B(M.glassDark, PX-9.63, 20.52, PZ+6.50, 1.86, 0.61, 4.39, 0.00, true, { kind: 'umbilical' });
    B(M.steel, PX-6.80, 25.28, PZ+3.73, 3.75, 2.27, 2.26, 0.39, false); // cornice/trim course 2
    B(M.armorDeck, PX-5.03, 10.19, PZ+0.03, 2.06, 1.91, 0.56, 1.57, false);
    B(M.neonPink, PX-4.11, 4.91, PZ+5.67, 4.37, 0.51, 1.35, 0.00, false);
    B(M.glassDark, PX-10.01, 21.30, PZ+3.77, 3.00, 3.12, 6.88, 0.00, false);
    B(M.steel, PX-11.23, 16.03, PZ+5.26, 6.88, 2.10, 6.01, 0.00, false); // railing baluster panel 2
    B(M.armorDeck, PX-7.22, 16.84, PZ+6.73, 4.14, 4.01, 3.72, 1.57, false);
    B(M.neonPink, PX-11.85, 20.21, PZ+6.55, 5.83, 11.22, 3.54, 0.00, false);
    B(M.glassDark, PX-9.58, 9.41, PZ+2.57, 4.64, 1.03, 2.26, 1.57, false);
    B(M.steel, PX-8.76, 3.84, PZ+1.32, 6.38, 0.49, 6.66, 0.39, false); // signage frame / fascia 2
    B(M.neonCyan, PX-8.76, 4.44, PZ+1.32, 5.74, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-5.84, 23.07, PZ+5.25, 6.22, 2.05, 3.36, 0.39, false);
    B(M.neonPink, PX-9.50, 21.38, PZ+7.78, 3.26, 0.26, 3.60, 0.79, false);
    B(M.glassDark, PX-4.36, 22.73, PZ+5.19, 7.05, 7.01, 4.88, 0.00, false);
    B(M.steel, PX-10.19, 2.59, PZ+4.03, 5.58, 2.83, 10.72, 0.00, false); // cornice/trim course 3
    B(M.armorDeck, PX-7.66, 4.58, PZ+5.78, 2.86, 0.33, 2.32, 0.00, false);
    B(M.neonPink, PX-4.69, 8.25, PZ+7.82, 3.45, 0.64, 3.55, 1.57, false);
    B(M.glassDark, PX-7.88, 11.03, PZ+3.49, 0.82, 0.25, 3.49, 0.79, false);
    B(M.steel, PX-9.43, 13.83, PZ+6.77, 1.29, 10.76, 2.98, 0.79, false); // railing baluster panel 3
    B(M.armorDeck, PX-7.27, 4.87, PZ+7.35, 3.48, 3.38, 6.36, 0.00, false);
    B(M.neonPink, PX-11.53, 4.83, PZ+7.26, 12.62, 1.66, 4.27, 0.00, false);
    B(M.glassDark, PX-10.12, 15.01, PZ+6.25, 2.26, 3.63, 2.70, 0.00, false);
    B(M.steel, PX-6.92, 25.24, PZ+4.83, 4.59, 0.52, 1.99, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-6.92, 25.84, PZ+4.83, 4.13, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-9.43, 4.60, PZ+2.70, 1.81, 3.78, 10.46, 0.39, false);
    B(M.neonPink, PX-11.25, 20.15, PZ+7.93, 0.88, 2.78, 3.18, 0.00, true, { kind: 'umbilical' });
    B(M.glassDark, PX-4.97, 7.00, PZ+0.91, 2.67, 4.02, 1.53, 1.57, false);
    B(M.steel, PX-4.95, 14.38, PZ+7.46, 4.84, 2.62, 1.57, 0.00, false); // cornice/trim course 4
    B(M.armorDeck, PX-6.45, 15.30, PZ+6.22, 1.62, 3.45, 4.92, 0.79, false);
    B(M.neonPink, PX-10.59, 16.52, PZ+6.68, 3.61, 7.72, 2.05, 0.00, false);
    B(M.glassDark, PX-10.93, 26.00, PZ+7.52, 3.19, 2.38, 6.26, 0.00, false);
    B(M.steel, PX-8.61, 22.86, PZ+6.10, 6.13, 1.13, 6.48, 1.57, false); // railing baluster panel 4
    B(M.armorDeck, PX-11.73, 8.65, PZ+7.28, 6.27, 3.01, 6.15, 0.00, false);
    B(M.neonPink, PX-7.31, 20.29, PZ+5.25, 2.49, 1.91, 8.56, 0.79, false);
    B(M.glassDark, PX-6.50, 10.86, PZ+1.87, 5.14, 4.57, 6.14, 1.57, false);
    B(M.steel, PX-9.66, 7.16, PZ+2.37, 7.31, 4.61, 6.74, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-9.66, 7.76, PZ+2.37, 6.58, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-7.04, 10.00, PZ+3.11, 1.07, 1.22, 4.36, 0.00, false);
    B(M.neonPink, PX-8.63, 9.35, PZ+2.53, 2.97, 1.06, 6.72, 1.57, false);
    B(M.glassDark, PX-6.10, 2.98, PZ+1.29, 1.93, 1.01, 4.99, 0.00, false);
    B(M.steel, PX-11.99, 15.36, PZ+5.80, 0.44, 9.29, 6.57, 0.00, false); // cornice/trim course 5
    B(M.armorDeck, PX-10.84, 21.93, PZ+1.84, 0.49, 4.67, 2.34, 0.79, false);
    B(M.neonPink, PX-9.11, 22.30, PZ+4.86, 5.01, 2.34, 3.64, 0.39, false);
    B(M.glassDark, PX-7.06, 17.50, PZ+5.56, 1.03, 3.59, 0.56, 0.00, false);
    B(M.steel, PX-4.25, 15.23, PZ+5.32, 3.88, 4.18, 5.11, 0.00, false); // railing baluster panel 5
    B(M.armorDeck, PX-7.38, 5.19, PZ+3.43, 0.89, 5.76, 1.73, 0.79, false);
    B(M.neonPink, PX-7.23, 19.79, PZ+4.09, 2.17, 1.53, 3.74, 0.79, false);
    B(M.glassDark, PX-6.79, 17.08, PZ+3.06, 2.46, 1.94, 3.09, 0.00, false);
    B(M.steel, PX-6.25, 14.51, PZ+5.19, 6.10, 2.46, 2.62, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX-6.25, 15.11, PZ+5.19, 5.49, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-5.88, 11.79, PZ+4.78, 4.72, 3.57, 5.40, 0.79, true, { kind: 'umbilical' });
    B(M.neonPink, PX-10.20, 14.87, PZ+5.89, 7.19, 2.53, 0.71, 1.57, false);
    B(M.glassDark, PX-11.93, 2.08, PZ+7.70, 4.29, 3.52, 5.91, 0.00, false);
    B(M.steel, PX-9.15, 18.36, PZ+7.94, 0.77, 2.43, 8.95, 0.39, false); // cornice/trim course 6
    B(M.armorDeck, PX-4.74, 2.56, PZ+4.47, 6.15, 4.30, 5.78, 1.57, false);
    B(M.neonPink, PX-6.40, 5.64, PZ+0.01, 4.91, 1.09, 1.96, 0.00, false);
    B(M.glassDark, PX-9.97, 12.07, PZ+5.11, 0.80, 4.71, 2.33, 0.00, false);
    B(M.steel, PX-4.83, 10.11, PZ+1.43, 6.61, 4.00, 3.69, 0.00, false); // railing baluster panel 6
    B(M.armorDeck, PX-9.86, 9.96, PZ+1.12, 10.20, 2.12, 2.32, 0.00, false);
    B(M.neonPink, PX-6.23, 21.60, PZ+3.90, 6.65, 1.14, 6.65, 0.79, false);
    B(M.glassDark, PX-4.88, 14.19, PZ+3.61, 5.27, 2.65, 4.88, 0.00, false);
    B(M.steel, PX-6.75, 12.02, PZ+1.87, 0.35, 3.73, 5.98, 1.57, false); // signage frame / fascia 6
    B(M.neonCyan, PX-6.75, 12.62, PZ+1.87, 0.32, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-11.99, 22.56, PZ+2.66, 2.42, 1.10, 6.36, 1.57, false);
    B(M.neonPink, PX-4.90, 5.00, PZ+7.76, 2.04, 1.64, 5.40, 0.79, false);
    B(M.glassDark, PX-9.69, 22.04, PZ+1.46, 4.62, 0.36, 1.77, 0.39, false);
    B(M.steel, PX-7.18, 7.14, PZ+4.45, 12.59, 0.68, 4.91, 1.57, false); // cornice/trim course 7
    B(M.armorDeck, PX-8.76, 23.01, PZ+3.26, 5.50, 3.24, 4.59, 0.39, false);
    B(M.neonPink, PX-10.96, 21.47, PZ+3.86, 3.22, 1.70, 0.60, 1.57, false);
    B(M.glassDark, PX-4.04, 14.63, PZ+7.27, 6.69, 3.48, 1.88, 0.79, false);
    C(M.steel, PX-11.54, 4.70, PZ+6.93, 1.73, 13.93, true); // pipe/column 0
    C(M.neonPink, PX-7.02, 10.04, PZ+1.21, 1.23, 1.75, false);
    C(M.steel, PX-7.15, 6.43, PZ+6.94, 2.30, 6.35, false);
    C(M.neonPink, PX-4.15, 12.86, PZ+0.66, 2.13, 2.36, false);
    C(M.steel, PX-11.89, 5.28, PZ+3.13, 2.11, 6.11, false);
    C(M.neonPink, PX-5.32, 10.50, PZ+2.22, 2.14, 7.31, false);
    C(M.steel, PX-7.06, 15.48, PZ+6.36, 0.69, 16.02, false);
    C(M.neonPink, PX-8.98, 9.95, PZ+3.99, 1.42, 2.36, false);
    C(M.steel, PX-7.71, 5.64, PZ+1.98, 3.43, 1.86, false); // pipe/column 8
    C(M.neonPink, PX-7.96, 21.15, PZ+4.01, 0.92, 3.24, false);
    C(M.steel, PX-5.43, 20.69, PZ+3.87, 2.17, 7.64, false);
    C(M.neonPink, PX-9.81, 15.23, PZ+4.51, 1.74, 1.45, false);
    C(M.steel, PX-4.05, 6.61, PZ+7.72, 1.07, 11.06, false);
    C(M.neonPink, PX-5.34, 18.73, PZ+0.32, 0.93, 3.94, false);
    C(M.steel, PX-7.03, 23.73, PZ+5.09, 1.16, 8.36, false);
    C(M.neonPink, PX-11.71, 11.46, PZ+1.69, 0.86, 8.64, false);
    C(M.steel, PX-9.70, 5.94, PZ+1.46, 3.57, 4.30, false); // pipe/column 16
    C(M.neonPink, PX-5.74, 15.41, PZ+1.42, 1.93, 2.05, false);
    C(M.steel, PX-4.62, 23.33, PZ+0.32, 1.55, 13.38, false);
    C(M.neonPink, PX-9.87, 23.63, PZ+1.23, 1.03, 2.39, true);
    C(M.steel, PX-5.99, 4.27, PZ+3.78, 1.70, 3.92, false);
    C(M.neonPink, PX-7.61, 6.07, PZ+5.43, 1.92, 0.61, false);
    C(M.steel, PX-6.54, 16.64, PZ+4.20, 1.84, 4.53, false);
    C(M.neonPink, PX-7.29, 7.33, PZ+4.09, 2.04, 5.82, false);
    C(M.steel, PX-10.90, 21.91, PZ+3.89, 1.35, 12.87, false); // pipe/column 24
    C(M.neonPink, PX-10.87, 24.24, PZ+6.95, 0.56, 2.93, false);
    C(M.steel, PX-5.75, 19.27, PZ+6.45, 2.25, 1.88, false);
    C(M.neonPink, PX-5.82, 16.06, PZ+2.49, 1.45, 5.61, false);
    C(M.steel, PX-4.34, 17.09, PZ+3.29, 1.21, 1.09, false);
    C(M.neonPink, PX-8.63, 12.70, PZ+2.37, 0.97, 8.64, false);
    C(M.steel, PX-11.26, 17.72, PZ+2.76, 1.85, 15.77, false);
    C(M.neonPink, PX-6.07, 22.80, PZ+1.54, 1.04, 5.91, false);
    C(M.steel, PX-4.35, 17.68, PZ+1.77, 4.64, 0.74, false); // pipe/column 32
    C(M.neonPink, PX-4.29, 13.29, PZ+2.32, 1.43, 3.07, false);
    C(M.steel, PX-5.26, 15.57, PZ+0.01, 0.90, 6.46, false);
    C(M.neonPink, PX-11.38, 20.95, PZ+6.83, 1.05, 1.87, false);
    _holo.push(S(M.winPink, PX-7.02, 14.49, PZ+3.63, 1.21, 1.21, 1.21));
    _holo.push(S(M.winPink, PX-9.57, 6.45, PZ+0.85, 2.65, 2.65, 2.65));
    _holo.push(S(M.winPink, PX-7.16, 4.30, PZ+1.79, 1.29, 1.29, 1.29));
    _holo.push(S(M.winPink, PX-8.35, 12.48, PZ+1.93, 1.57, 1.57, 1.57));
  }
  function fuelingArms() {
    // Fueling arms + cryo couplings � anchor offset (8,4), 64 boxes / 48 cyls / 10 spheres.
    B(M.steel, PX+0.33, 43.21, PZ+6.37, 4.60, 11.11, 7.18, 0.00, true, { kind: 'arms' }); // cornice/trim course 0
    B(M.neonCyan, PX+3.54, 43.99, PZ+6.71, 2.96, 4.18, 4.45, 0.79, false);
    B(M.armorDeck, PX+13.29, 25.70, PZ+0.33, 1.14, 3.30, 6.21, 0.39, false);
    B(M.steel, PX+4.25, 32.15, PZ+1.14, 1.41, 3.38, 2.25, 0.79, false);
    B(M.neonCyan, PX+6.52, 35.06, PZ+0.98, 1.72, 2.06, 1.06, 0.00, false); // railing baluster panel 0
    B(M.armorDeck, PX+0.99, 26.42, PZ+1.18, 4.14, 0.62, 5.50, 0.00, false);
    B(M.steel, PX+10.79, 34.38, PZ+2.38, 0.88, 0.25, 2.80, 0.79, false);
    B(M.neonCyan, PX+3.33, 21.88, PZ+7.45, 9.10, 1.25, 6.25, 0.79, false);
    B(M.armorDeck, PX+5.22, 39.50, PZ+6.41, 5.49, 3.89, 6.13, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+5.22, 40.10, PZ+6.41, 4.94, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+7.72, 32.91, PZ+5.18, 1.69, 2.98, 11.20, 0.00, false);
    B(M.neonCyan, PX+2.84, 28.75, PZ+6.21, 3.02, 7.49, 5.92, 1.57, false);
    B(M.armorDeck, PX+3.45, 40.30, PZ+6.29, 4.28, 0.77, 1.39, 0.00, false);
    B(M.steel, PX+9.10, 43.70, PZ+7.78, 3.79, 1.39, 4.64, 0.39, false); // cornice/trim course 1
    B(M.neonCyan, PX+13.23, 43.33, PZ+3.27, 5.50, 0.44, 6.51, 1.57, false);
    B(M.armorDeck, PX+14.76, 31.57, PZ+1.03, 9.11, 1.88, 1.70, 0.79, false);
    B(M.steel, PX+13.42, 43.90, PZ+5.23, 6.73, 5.45, 4.71, 0.79, false);
    B(M.neonCyan, PX+13.10, 30.60, PZ+3.68, 5.24, 3.56, 4.76, 1.57, false); // railing baluster panel 1
    B(M.armorDeck, PX+6.75, 32.75, PZ+0.61, 6.24, 2.98, 5.29, 0.00, false);
    B(M.steel, PX+13.57, 46.07, PZ+0.25, 2.77, 3.40, 11.32, 0.00, false);
    B(M.neonCyan, PX+13.43, 30.85, PZ+1.47, 0.39, 3.00, 2.32, 0.79, false);
    B(M.armorDeck, PX+2.34, 21.24, PZ+5.47, 1.62, 8.87, 4.92, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX+2.34, 21.84, PZ+5.47, 1.46, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+0.72, 32.39, PZ+5.17, 3.82, 0.55, 2.68, 0.00, false);
    B(M.neonCyan, PX+1.05, 22.59, PZ+7.77, 6.63, 3.20, 4.86, 0.00, false);
    B(M.armorDeck, PX+3.83, 33.55, PZ+1.33, 4.58, 2.17, 5.48, 0.39, true, { kind: 'arms' });
    B(M.steel, PX+10.43, 37.69, PZ+7.59, 0.35, 2.93, 4.51, 0.79, false); // cornice/trim course 2
    B(M.neonCyan, PX+8.38, 39.68, PZ+2.66, 3.03, 4.19, 5.52, 0.00, false);
    B(M.armorDeck, PX+3.76, 44.90, PZ+0.61, 4.36, 1.05, 4.83, 0.39, false);
    B(M.steel, PX+13.66, 46.00, PZ+2.02, 3.35, 3.64, 5.00, 0.39, false);
    B(M.neonCyan, PX+10.90, 39.76, PZ+1.14, 2.80, 1.04, 6.62, 0.00, false); // railing baluster panel 2
    B(M.armorDeck, PX+5.25, 37.65, PZ+5.47, 3.78, 1.75, 2.27, 0.79, false);
    B(M.steel, PX+6.25, 32.49, PZ+3.91, 3.10, 4.57, 3.61, 0.79, false);
    B(M.neonCyan, PX+7.57, 20.68, PZ+7.82, 0.72, 2.87, 5.22, 0.79, false);
    B(M.armorDeck, PX+13.89, 28.30, PZ+6.40, 2.36, 3.37, 2.55, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX+13.89, 28.90, PZ+6.40, 2.12, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+2.30, 36.58, PZ+4.05, 1.38, 1.70, 4.64, 0.00, false);
    B(M.neonCyan, PX+0.41, 37.94, PZ+5.78, 3.51, 2.64, 2.59, 0.00, false);
    B(M.armorDeck, PX+11.25, 34.76, PZ+2.10, 4.41, 8.54, 2.75, 0.00, false);
    B(M.steel, PX+2.94, 41.86, PZ+1.59, 4.15, 4.32, 12.14, 0.00, false); // cornice/trim course 3
    B(M.neonCyan, PX+9.32, 43.80, PZ+5.30, 1.27, 1.23, 5.70, 0.00, false);
    B(M.armorDeck, PX+11.83, 38.78, PZ+7.91, 1.06, 3.64, 3.45, 0.00, false);
    B(M.steel, PX+1.68, 39.03, PZ+5.74, 6.40, 0.76, 3.80, 0.39, false);
    B(M.neonCyan, PX+13.55, 21.48, PZ+4.12, 0.59, 3.54, 2.11, 0.00, false); // railing baluster panel 3
    B(M.armorDeck, PX+0.53, 29.15, PZ+5.56, 5.69, 3.84, 1.66, 0.00, false);
    B(M.steel, PX+4.50, 25.97, PZ+4.09, 5.48, 3.94, 3.43, 0.00, false);
    B(M.neonCyan, PX+5.25, 41.62, PZ+5.48, 1.86, 3.11, 1.85, 0.00, false);
    B(M.armorDeck, PX+7.73, 37.24, PZ+0.34, 2.01, 1.73, 5.16, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+7.73, 37.84, PZ+0.34, 1.81, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+0.04, 42.80, PZ+5.35, 1.30, 1.11, 2.12, 1.57, false);
    B(M.neonCyan, PX+2.20, 33.87, PZ+0.85, 1.31, 1.38, 6.30, 0.00, true, { kind: 'arms' });
    B(M.armorDeck, PX+15.14, 44.75, PZ+4.60, 2.21, 4.23, 4.64, 1.57, false);
    B(M.steel, PX+9.82, 31.68, PZ+3.22, 1.36, 2.77, 5.20, 0.79, false); // cornice/trim course 4
    B(M.neonCyan, PX+1.07, 26.76, PZ+6.88, 12.76, 2.55, 2.90, 0.00, false);
    B(M.armorDeck, PX+11.26, 27.07, PZ+6.63, 4.32, 7.36, 5.06, 0.79, false);
    B(M.steel, PX+2.29, 31.67, PZ+3.25, 2.78, 2.27, 4.28, 0.79, false);
    B(M.neonCyan, PX+14.04, 23.20, PZ+0.34, 5.75, 2.44, 6.27, 1.57, false); // railing baluster panel 4
    B(M.armorDeck, PX+15.59, 45.93, PZ+7.46, 0.86, 0.37, 1.01, 0.79, false);
    B(M.steel, PX+7.52, 38.30, PZ+0.45, 5.25, 4.74, 11.34, 1.57, false);
    B(M.neonCyan, PX+15.59, 41.75, PZ+5.41, 4.47, 7.30, 6.22, 0.00, false);
    B(M.armorDeck, PX+14.18, 23.08, PZ+7.11, 12.41, 1.68, 4.14, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX+14.18, 23.68, PZ+7.11, 11.17, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+9.84, 41.29, PZ+3.12, 4.78, 1.33, 4.44, 0.00, false);
    B(M.neonCyan, PX+2.84, 38.57, PZ+4.44, 6.14, 2.72, 4.84, 0.00, false);
    B(M.armorDeck, PX+10.59, 40.38, PZ+6.37, 3.88, 2.29, 2.53, 0.39, false);
    B(M.steel, PX+5.06, 42.43, PZ+0.37, 2.72, 3.82, 5.04, 0.00, false); // cornice/trim course 5
    B(M.neonCyan, PX+9.89, 38.25, PZ+0.72, 1.28, 0.39, 4.83, 0.79, false);
    B(M.armorDeck, PX+3.38, 22.02, PZ+4.26, 1.40, 3.92, 4.56, 0.79, false);
    B(M.steel, PX+2.62, 33.02, PZ+3.07, 3.72, 3.48, 8.60, 1.57, false);
    C(M.steel, PX+14.92, 22.39, PZ+5.41, 4.90, 13.38, true); // pipe/column 0
    C(M.neonCyan, PX+2.63, 33.19, PZ+6.50, 2.15, 0.99, false);
    C(M.lampGlow, PX+9.08, 35.28, PZ+5.12, 2.34, 7.13, false);
    C(M.steel, PX+0.85, 39.37, PZ+1.32, 0.83, 8.37, false);
    C(M.neonCyan, PX+13.01, 44.25, PZ+6.20, 0.42, 2.63, false);
    C(M.lampGlow, PX+10.78, 22.33, PZ+0.67, 1.46, 4.01, false);
    C(M.steel, PX+9.99, 22.74, PZ+1.28, 0.34, 11.42, false);
    C(M.neonCyan, PX+6.91, 43.18, PZ+0.42, 2.27, 8.40, false);
    C(M.lampGlow, PX+14.18, 27.45, PZ+1.40, 5.26, 5.70, false); // pipe/column 8
    C(M.steel, PX+7.31, 34.99, PZ+4.21, 1.58, 4.72, false);
    C(M.neonCyan, PX+11.86, 20.54, PZ+4.84, 2.40, 0.60, false);
    C(M.lampGlow, PX+13.81, 34.20, PZ+7.69, 2.01, 1.35, false);
    C(M.steel, PX+15.72, 25.73, PZ+1.40, 5.08, 10.06, false);
    C(M.neonCyan, PX+11.32, 26.91, PZ+0.84, 2.13, 1.41, false);
    C(M.lampGlow, PX+4.97, 38.99, PZ+1.50, 2.19, 4.88, false);
    C(M.steel, PX+7.60, 26.28, PZ+5.48, 0.84, 7.31, false);
    C(M.neonCyan, PX+0.61, 36.46, PZ+1.43, 3.59, 2.00, false); // pipe/column 16
    C(M.lampGlow, PX+5.72, 38.44, PZ+3.79, 1.40, 7.72, false);
    C(M.steel, PX+4.83, 38.69, PZ+5.96, 1.07, 16.51, false);
    C(M.neonCyan, PX+2.75, 35.05, PZ+3.58, 0.36, 8.27, true);
    C(M.lampGlow, PX+7.82, 42.00, PZ+1.62, 4.85, 5.67, false);
    C(M.steel, PX+10.19, 33.86, PZ+0.60, 1.72, 9.24, false);
    C(M.neonCyan, PX+15.56, 27.32, PZ+3.19, 1.79, 8.14, false);
    C(M.lampGlow, PX+4.07, 23.65, PZ+6.22, 1.89, 4.20, false);
    C(M.steel, PX+11.12, 41.42, PZ+5.62, 2.20, 19.68, false); // pipe/column 24
    C(M.neonCyan, PX+3.60, 32.28, PZ+6.54, 0.69, 6.34, false);
    C(M.lampGlow, PX+11.78, 23.35, PZ+4.57, 2.44, 7.91, false);
    C(M.steel, PX+1.44, 29.63, PZ+4.53, 0.53, 0.88, false);
    C(M.neonCyan, PX+9.16, 29.26, PZ+7.59, 1.68, 1.63, false);
    C(M.lampGlow, PX+10.10, 22.32, PZ+4.77, 0.75, 7.16, false);
    C(M.steel, PX+6.74, 36.20, PZ+4.03, 2.24, 21.38, false);
    C(M.neonCyan, PX+11.98, 35.10, PZ+3.62, 1.22, 9.18, false);
    C(M.lampGlow, PX+6.41, 23.18, PZ+5.86, 5.09, 3.00, false); // pipe/column 32
    C(M.steel, PX+7.65, 31.18, PZ+7.88, 0.91, 6.09, false);
    C(M.neonCyan, PX+9.36, 23.62, PZ+4.14, 1.73, 8.01, false);
    C(M.lampGlow, PX+14.72, 29.32, PZ+2.75, 1.47, 3.45, false);
    C(M.steel, PX+14.55, 29.91, PZ+1.06, 4.12, 13.38, false);
    C(M.neonCyan, PX+12.69, 40.19, PZ+4.34, 1.22, 4.15, false);
    C(M.lampGlow, PX+9.97, 36.95, PZ+6.67, 0.71, 8.84, true);
    C(M.steel, PX+2.98, 41.66, PZ+1.97, 2.35, 7.25, false);
    C(M.neonCyan, PX+7.42, 40.34, PZ+2.56, 1.56, 9.13, false); // pipe/column 40
    C(M.lampGlow, PX+15.25, 44.04, PZ+7.46, 0.95, 1.64, false);
    C(M.steel, PX+4.48, 30.66, PZ+7.57, 1.51, 2.96, false);
    C(M.neonCyan, PX+6.04, 35.38, PZ+7.09, 0.79, 6.28, false);
    C(M.lampGlow, PX+2.35, 21.31, PZ+7.97, 3.73, 7.90, false);
    C(M.steel, PX+6.96, 30.08, PZ+6.10, 1.06, 4.25, false);
    C(M.neonCyan, PX+11.73, 24.11, PZ+2.14, 1.51, 1.13, false);
    C(M.lampGlow, PX+8.19, 26.93, PZ+3.68, 1.40, 2.09, false);
    _holo.push(S(M.winCyan, PX+12.98, 49.25, PZ+3.83, 2.30, 2.30, 2.30));
    _holo.push(S(M.winCyan, PX+12.30, 34.27, PZ+2.13, 0.76, 0.76, 0.76));
    _holo.push(S(M.winCyan, PX+12.57, 50.94, PZ+5.52, 1.49, 1.49, 1.49));
    _holo.push(S(M.winCyan, PX+8.80, 45.74, PZ+1.28, 1.37, 1.37, 1.37));
    _holo.push(S(M.winCyan, PX+14.34, 50.07, PZ+3.08, 0.81, 0.81, 0.81));
    _holo.push(S(M.winCyan, PX+3.04, 47.10, PZ+1.93, 1.92, 1.92, 1.92));
    _holo.push(S(M.winCyan, PX+4.54, 24.39, PZ+3.90, 0.55, 0.55, 0.55));
    _holo.push(S(M.winCyan, PX+13.47, 36.94, PZ+5.01, 1.56, 1.56, 1.56));
    _holo.push(S(M.winCyan, PX+2.32, 35.63, PZ+2.19, 2.45, 2.45, 2.45));
    _holo.push(S(M.winCyan, PX+2.66, 37.63, PZ+1.66, 1.69, 1.69, 1.69));
  }
  function loxSpheres() {
    // LOX spheres farm (3 spheres) � anchor offset (-52,18), 70 boxes / 34 cyls / 24 spheres.
    B(M.marble, PX-46.48, 12.93, PZ+16.71, 11.30, 2.23, 5.41, 0.00, true, { kind: 'lox' }); // cornice/trim course 0
    B(M.steel, PX-49.59, 24.04, PZ+22.09, 2.13, 1.41, 5.07, 0.79, false);
    B(M.concrete, PX-46.08, 22.19, PZ+11.51, 2.44, 2.62, 6.54, 0.39, false);
    B(M.marble, PX-45.64, 1.53, PZ+19.12, 2.96, 2.77, 1.89, 0.39, false);
    B(M.steel, PX-37.35, 24.29, PZ+13.31, 6.49, 3.09, 3.57, 0.39, false); // railing baluster panel 0
    B(M.concrete, PX-48.36, 9.50, PZ+18.00, 0.45, 9.57, 4.49, 0.00, false);
    B(M.marble, PX-60.00, 8.16, PZ+6.27, 1.87, 2.91, 5.44, 0.00, false);
    B(M.steel, PX-62.50, 20.93, PZ+20.03, 9.54, 2.17, 0.95, 1.57, false);
    B(M.concrete, PX-57.38, 25.67, PZ+27.86, 4.83, 2.70, 4.61, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-57.38, 26.27, PZ+27.86, 4.35, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX-48.62, 5.08, PZ+12.99, 6.25, 2.15, 7.14, 0.00, false);
    B(M.steel, PX-38.01, 8.98, PZ+14.27, 2.44, 11.01, 2.72, 0.39, false);
    B(M.concrete, PX-40.07, 24.54, PZ+18.37, 6.57, 2.77, 3.95, 0.79, false);
    B(M.marble, PX-57.57, 12.38, PZ+13.44, 2.07, 0.40, 2.57, 0.00, false); // cornice/trim course 1
    B(M.steel, PX-49.75, 5.74, PZ+7.34, 2.94, 3.52, 1.93, 0.00, false);
    B(M.concrete, PX-44.42, 16.61, PZ+23.53, 8.40, 0.51, 4.31, 0.00, false);
    B(M.marble, PX-47.54, 23.40, PZ+13.05, 0.31, 8.04, 2.57, 0.00, false);
    B(M.steel, PX-43.03, 18.19, PZ+25.65, 0.83, 3.21, 0.66, 0.00, false); // railing baluster panel 1
    B(M.concrete, PX-47.61, 14.63, PZ+14.78, 1.61, 1.34, 4.28, 0.79, false);
    B(M.marble, PX-63.18, 1.07, PZ+10.94, 4.24, 2.19, 9.00, 0.00, false);
    B(M.steel, PX-65.84, 11.87, PZ+12.54, 3.15, 4.54, 5.27, 1.57, false);
    B(M.concrete, PX-40.84, 22.41, PZ+6.81, 2.69, 2.96, 5.00, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-40.84, 23.01, PZ+6.81, 2.42, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX-61.47, 20.88, PZ+21.22, 11.10, 3.59, 5.68, 0.00, false);
    B(M.steel, PX-60.39, 20.27, PZ+13.04, 2.68, 2.74, 1.93, 0.00, false);
    B(M.concrete, PX-51.79, 17.40, PZ+10.13, 2.60, 3.63, 4.66, 0.00, true, { kind: 'lox' });
    B(M.marble, PX-57.56, 16.11, PZ+25.40, 3.29, 1.73, 5.47, 0.00, false); // cornice/trim course 2
    B(M.steel, PX-56.99, 11.33, PZ+25.07, 1.55, 1.26, 3.60, 0.00, false);
    B(M.concrete, PX-65.47, 10.93, PZ+27.42, 3.13, 0.76, 0.96, 1.57, false);
    B(M.marble, PX-64.15, 6.81, PZ+6.34, 4.39, 3.85, 2.70, 0.00, false);
    B(M.steel, PX-51.70, 23.67, PZ+11.89, 4.43, 4.45, 5.48, 0.00, false); // railing baluster panel 2
    B(M.concrete, PX-43.53, 20.30, PZ+8.88, 2.62, 0.59, 3.63, 0.00, false);
    B(M.marble, PX-46.94, 11.74, PZ+13.06, 1.13, 6.54, 3.14, 0.00, false);
    B(M.steel, PX-41.88, 16.66, PZ+29.13, 4.48, 3.50, 6.10, 0.79, false);
    B(M.concrete, PX-59.67, 17.27, PZ+7.72, 4.11, 3.15, 2.57, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-59.67, 17.87, PZ+7.72, 3.70, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX-46.34, 17.38, PZ+16.58, 3.72, 3.64, 4.66, 0.00, false);
    B(M.steel, PX-62.43, 21.89, PZ+13.63, 5.61, 2.40, 6.06, 0.79, false);
    B(M.concrete, PX-38.37, 16.91, PZ+17.38, 5.50, 4.65, 3.63, 0.39, false);
    B(M.marble, PX-42.87, 26.10, PZ+13.01, 4.73, 4.74, 1.31, 0.00, false); // cornice/trim course 3
    B(M.steel, PX-63.62, 3.90, PZ+20.02, 6.70, 2.39, 1.88, 0.39, false);
    B(M.concrete, PX-50.32, 10.43, PZ+8.21, 0.32, 1.63, 2.44, 0.00, false);
    B(M.marble, PX-51.72, 19.75, PZ+20.95, 1.95, 2.84, 1.41, 0.79, false);
    B(M.steel, PX-64.56, 7.66, PZ+14.42, 1.86, 2.36, 2.03, 1.57, false); // railing baluster panel 3
    B(M.concrete, PX-66.88, 7.30, PZ+24.71, 6.67, 3.21, 3.38, 0.39, false);
    B(M.marble, PX-44.64, 0.46, PZ+20.98, 2.59, 3.30, 6.32, 0.39, false);
    B(M.steel, PX-64.93, 12.38, PZ+26.73, 2.53, 3.87, 4.93, 0.00, false);
    B(M.concrete, PX-56.15, 21.91, PZ+24.52, 3.90, 3.29, 0.71, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-56.15, 22.51, PZ+24.52, 3.51, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX-51.13, 14.44, PZ+14.29, 5.03, 4.13, 7.65, 0.79, false);
    B(M.steel, PX-58.00, 16.94, PZ+15.68, 4.37, 4.64, 4.01, 0.79, true, { kind: 'lox' });
    B(M.concrete, PX-40.05, 3.67, PZ+12.22, 1.89, 1.71, 6.38, 0.00, false);
    B(M.marble, PX-59.81, 3.11, PZ+26.55, 0.89, 2.27, 5.79, 0.39, false); // cornice/trim course 4
    B(M.steel, PX-43.84, 18.11, PZ+26.69, 8.83, 0.33, 2.34, 0.79, false);
    B(M.concrete, PX-57.10, 15.72, PZ+18.72, 5.72, 7.30, 4.44, 0.00, false);
    B(M.marble, PX-44.46, 12.31, PZ+26.17, 3.78, 4.64, 2.19, 0.79, false);
    B(M.steel, PX-48.39, 22.30, PZ+27.60, 2.55, 2.43, 2.46, 1.57, false); // railing baluster panel 4
    B(M.concrete, PX-58.60, 25.91, PZ+18.19, 6.64, 1.67, 4.42, 0.39, false);
    B(M.marble, PX-37.18, 10.56, PZ+24.04, 5.68, 3.56, 1.36, 0.00, false);
    B(M.steel, PX-37.71, 18.45, PZ+26.12, 5.37, 0.88, 3.32, 0.79, false);
    B(M.concrete, PX-55.43, 16.32, PZ+23.85, 8.86, 1.98, 3.26, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-55.43, 16.92, PZ+23.85, 7.97, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX-54.81, 4.52, PZ+13.28, 3.55, 3.77, 6.47, 0.79, false);
    B(M.steel, PX-52.01, 12.67, PZ+29.34, 0.87, 2.23, 6.76, 0.00, false);
    B(M.concrete, PX-53.39, 12.48, PZ+12.18, 5.09, 0.54, 2.94, 1.57, false);
    B(M.marble, PX-51.75, 7.26, PZ+29.48, 1.80, 7.36, 1.69, 0.39, false); // cornice/trim course 5
    B(M.steel, PX-42.22, 19.54, PZ+29.88, 6.33, 4.06, 5.75, 1.57, false);
    B(M.concrete, PX-52.25, 19.25, PZ+17.32, 3.92, 1.53, 0.41, 0.00, false);
    B(M.marble, PX-66.87, 6.87, PZ+9.16, 2.63, 2.49, 9.92, 0.39, false);
    B(M.steel, PX-48.38, 23.42, PZ+16.31, 6.22, 2.34, 1.37, 0.39, false); // railing baluster panel 5
    B(M.concrete, PX-48.12, 11.02, PZ+27.68, 3.47, 9.69, 3.09, 0.00, false);
    B(M.marble, PX-64.37, 9.14, PZ+11.39, 1.33, 1.96, 5.56, 0.39, false);
    B(M.steel, PX-42.42, 1.71, PZ+19.02, 3.67, 3.33, 0.32, 0.79, false);
    B(M.concrete, PX-63.04, 19.00, PZ+18.39, 0.83, 1.25, 3.73, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-63.04, 19.60, PZ+18.39, 0.75, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX-44.99, 25.31, PZ+20.47, 6.07, 3.35, 4.26, 0.00, true, { kind: 'lox' });
    C(M.steel, PX-64.00, 2.94, PZ+13.90, 1.20, 1.28, true); // pipe/column 0
    C(M.marble, PX-56.25, 7.35, PZ+14.06, 1.09, 5.80, false);
    C(M.steel, PX-59.84, 17.67, PZ+10.26, 0.27, 1.47, false);
    C(M.marble, PX-41.92, 5.09, PZ+12.46, 0.41, 0.89, false);
    C(M.steel, PX-57.64, 18.83, PZ+25.63, 1.80, 2.82, false);
    C(M.marble, PX-40.96, 15.15, PZ+12.46, 1.45, 2.94, false);
    C(M.steel, PX-63.98, 21.32, PZ+20.97, 0.36, 12.78, false);
    C(M.marble, PX-40.04, 5.93, PZ+10.18, 1.11, 2.83, false);
    C(M.steel, PX-58.98, 18.53, PZ+11.60, 3.51, 2.07, false); // pipe/column 8
    C(M.marble, PX-38.32, 8.85, PZ+9.10, 0.36, 6.02, false);
    C(M.steel, PX-47.60, 8.53, PZ+20.98, 1.84, 8.68, false);
    C(M.marble, PX-54.02, 10.15, PZ+19.40, 1.53, 7.45, false);
    C(M.steel, PX-40.10, 15.26, PZ+13.87, 3.96, 6.43, false);
    C(M.marble, PX-57.71, 21.61, PZ+9.30, 1.13, 5.51, false);
    C(M.steel, PX-53.62, 2.47, PZ+9.04, 1.99, 2.06, false);
    C(M.marble, PX-64.63, 10.05, PZ+8.67, 0.26, 7.50, false);
    C(M.steel, PX-39.73, 7.34, PZ+26.73, 1.34, 2.90, false); // pipe/column 16
    C(M.marble, PX-42.15, 19.51, PZ+18.53, 0.93, 6.78, false);
    C(M.steel, PX-57.44, 23.96, PZ+11.61, 1.63, 7.79, false);
    C(M.marble, PX-37.77, 3.09, PZ+28.82, 1.96, 1.88, true);
    C(M.steel, PX-66.90, 19.14, PZ+14.19, 5.12, 8.17, false);
    C(M.marble, PX-65.77, 2.19, PZ+19.36, 1.14, 4.65, false);
    C(M.steel, PX-55.30, 4.06, PZ+22.20, 1.59, 4.62, false);
    C(M.marble, PX-57.28, 21.09, PZ+16.31, 2.18, 8.34, false);
    C(M.steel, PX-56.08, 7.45, PZ+29.68, 1.20, 7.81, false); // pipe/column 24
    C(M.marble, PX-40.67, 9.25, PZ+26.34, 1.28, 7.44, false);
    C(M.steel, PX-48.69, 1.62, PZ+28.27, 1.27, 7.39, false);
    C(M.marble, PX-58.43, 16.61, PZ+12.98, 1.42, 1.35, false);
    C(M.steel, PX-55.11, 22.03, PZ+27.16, 1.55, 5.49, false);
    C(M.marble, PX-46.41, 8.07, PZ+25.26, 1.87, 6.73, false);
    C(M.steel, PX-62.04, 22.85, PZ+16.05, 0.47, 21.73, false);
    C(M.marble, PX-41.42, 14.94, PZ+8.93, 0.69, 3.59, false);
    C(M.steel, PX-41.53, 23.53, PZ+16.84, 1.39, 4.34, false); // pipe/column 32
    C(M.marble, PX-54.13, 2.98, PZ+27.71, 2.00, 2.92, false);
    _holo.push(S(M.marble, PX-45.46, 17.80, PZ+17.31, 2.22, 2.22, 2.22));
    _holo.push(S(M.winCyan, PX-53.47, 2.83, PZ+25.92, 2.31, 2.31, 2.31));
    _holo.push(S(M.marble, PX-57.30, 7.14, PZ+12.72, 0.98, 0.98, 0.98));
    _holo.push(S(M.winCyan, PX-59.50, 26.99, PZ+25.59, 1.79, 1.79, 1.79));
    _holo.push(S(M.marble, PX-54.56, 27.54, PZ+17.91, 2.34, 2.34, 2.34));
    _holo.push(S(M.winCyan, PX-57.49, 20.70, PZ+9.65, 1.67, 1.67, 1.67));
    _holo.push(S(M.marble, PX-43.28, 26.45, PZ+26.68, 0.46, 0.46, 0.46));
    _holo.push(S(M.winCyan, PX-61.21, 18.54, PZ+17.73, 0.65, 0.65, 0.65));
    _holo.push(S(M.marble, PX-48.82, 8.88, PZ+14.82, 1.19, 1.19, 1.19));
    _holo.push(S(M.winCyan, PX-57.89, 18.58, PZ+12.52, 1.59, 1.59, 1.59));
    _holo.push(S(M.marble, PX-41.82, 20.23, PZ+17.16, 2.60, 2.60, 2.60));
    _holo.push(S(M.winCyan, PX-61.35, 31.71, PZ+17.71, 2.48, 2.48, 2.48));
    _holo.push(S(M.marble, PX-40.47, 8.60, PZ+8.67, 0.79, 0.79, 0.79));
    _holo.push(S(M.winCyan, PX-40.85, 15.80, PZ+16.28, 1.81, 1.81, 1.81));
    _holo.push(S(M.marble, PX-57.46, 7.89, PZ+19.49, 0.46, 0.46, 0.46));
    _holo.push(S(M.winCyan, PX-57.58, 20.73, PZ+25.76, 2.61, 2.61, 2.61));
    _holo.push(S(M.marble, PX-41.72, 20.53, PZ+12.23, 2.48, 2.48, 2.48));
    _holo.push(S(M.winCyan, PX-59.59, 30.28, PZ+18.36, 2.19, 2.19, 2.19));
    _holo.push(S(M.marble, PX-58.27, 9.20, PZ+15.04, 2.53, 2.53, 2.53));
    _holo.push(S(M.winCyan, PX-53.41, 13.37, PZ+20.51, 1.74, 1.74, 1.74));
    _holo.push(S(M.marble, PX-55.70, 17.56, PZ+24.33, 1.20, 1.20, 1.20));
    _holo.push(S(M.winCyan, PX-43.21, 29.33, PZ+13.43, 1.94, 1.94, 1.94));
    _holo.push(S(M.marble, PX-55.62, 12.56, PZ+14.94, 0.65, 0.65, 0.65));
    _holo.push(S(M.winCyan, PX-61.95, 15.79, PZ+14.52, 0.72, 0.72, 0.72));
  }
  function lh2Spheres() {
    // LH2 spheres farm (2 spheres + skirts) � anchor offset (52,18), 70 boxes / 34 cyls / 20 spheres.
    B(M.marbleDark, PX+58.11, 1.82, PZ+26.38, 13.96, 0.45, 4.89, 0.00, true, { kind: 'lh2' }); // cornice/trim course 0
    B(M.steel, PX+64.71, 2.84, PZ+16.86, 3.46, 4.48, 5.50, 0.39, false);
    B(M.concrete, PX+39.82, 9.30, PZ+27.00, 3.88, 3.38, 4.73, 0.39, false);
    B(M.marbleDark, PX+37.93, 23.65, PZ+18.05, 1.26, 4.30, 4.74, 1.57, false);
    B(M.steel, PX+43.40, 26.39, PZ+17.10, 2.40, 1.36, 2.56, 0.00, false); // railing baluster panel 0
    B(M.concrete, PX+65.33, 19.89, PZ+7.46, 2.28, 2.98, 5.53, 0.00, false);
    B(M.marbleDark, PX+39.99, 7.06, PZ+28.91, 3.72, 1.88, 6.51, 0.00, false);
    B(M.steel, PX+47.71, 1.69, PZ+9.60, 7.94, 4.29, 3.76, 0.00, false);
    B(M.concrete, PX+65.62, 5.86, PZ+20.77, 5.38, 1.22, 2.62, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX+65.62, 6.46, PZ+20.77, 4.84, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marbleDark, PX+58.95, 6.84, PZ+24.81, 1.72, 1.33, 11.92, 0.00, false);
    B(M.steel, PX+59.39, 1.36, PZ+8.40, 6.22, 6.70, 2.33, 1.57, false);
    B(M.concrete, PX+57.90, 11.84, PZ+25.08, 0.57, 0.39, 0.74, 0.00, false);
    B(M.marbleDark, PX+40.31, 11.13, PZ+25.31, 5.08, 3.29, 2.80, 0.79, false); // cornice/trim course 1
    B(M.steel, PX+48.08, 6.75, PZ+26.60, 0.79, 0.46, 0.31, 0.39, false);
    B(M.concrete, PX+48.32, 26.01, PZ+14.18, 2.10, 0.65, 0.46, 1.57, false);
    B(M.marbleDark, PX+44.74, 16.49, PZ+16.97, 2.41, 3.43, 0.98, 0.00, false);
    B(M.steel, PX+62.07, 10.30, PZ+29.92, 2.16, 2.07, 1.69, 0.39, false); // railing baluster panel 1
    B(M.concrete, PX+56.76, 1.53, PZ+24.24, 1.51, 0.95, 2.01, 0.00, false);
    B(M.marbleDark, PX+56.66, 18.89, PZ+14.49, 2.58, 2.78, 6.82, 0.00, false);
    B(M.steel, PX+48.19, 2.00, PZ+22.56, 2.48, 4.41, 1.30, 1.57, false);
    B(M.concrete, PX+60.64, 3.47, PZ+22.40, 4.12, 11.20, 3.25, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+60.64, 4.07, PZ+22.40, 3.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marbleDark, PX+56.44, 22.47, PZ+18.28, 10.91, 4.61, 2.76, 0.00, false);
    B(M.steel, PX+38.61, 10.76, PZ+27.08, 5.26, 1.15, 2.67, 0.79, false);
    B(M.concrete, PX+42.16, 1.41, PZ+11.24, 5.43, 3.82, 2.67, 1.57, true, { kind: 'lh2' });
    B(M.marbleDark, PX+40.94, 19.03, PZ+13.65, 1.13, 2.33, 5.87, 1.57, false); // cornice/trim course 2
    B(M.steel, PX+64.83, 5.82, PZ+10.61, 6.07, 5.37, 5.11, 0.00, false);
    B(M.concrete, PX+41.03, 15.52, PZ+7.32, 1.32, 3.44, 4.03, 0.00, false);
    B(M.marbleDark, PX+58.83, 17.34, PZ+27.56, 1.38, 1.07, 0.61, 1.57, false);
    B(M.steel, PX+53.07, 2.55, PZ+13.97, 2.40, 1.42, 4.13, 0.79, false); // railing baluster panel 2
    B(M.concrete, PX+39.21, 5.08, PZ+27.29, 4.16, 2.39, 3.89, 0.00, false);
    B(M.marbleDark, PX+60.81, 4.65, PZ+7.23, 6.49, 8.11, 2.37, 0.00, false);
    B(M.steel, PX+38.20, 5.41, PZ+8.68, 0.32, 1.85, 0.44, 0.79, false);
    B(M.concrete, PX+53.79, 21.78, PZ+27.25, 1.43, 4.53, 0.44, 1.57, false); // signage frame / fascia 2
    B(M.neonCyan, PX+53.79, 22.38, PZ+27.25, 1.29, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marbleDark, PX+65.68, 11.67, PZ+23.62, 3.25, 2.47, 5.78, 0.39, false);
    B(M.steel, PX+54.21, 12.15, PZ+19.86, 2.50, 3.12, 1.93, 0.79, false);
    B(M.concrete, PX+44.99, 16.21, PZ+12.23, 13.45, 1.00, 0.36, 0.00, false);
    B(M.marbleDark, PX+39.76, 0.48, PZ+25.91, 4.71, 1.33, 2.53, 0.39, false); // cornice/trim course 3
    B(M.steel, PX+49.10, 14.81, PZ+24.86, 2.32, 0.36, 1.11, 0.00, false);
    B(M.concrete, PX+62.67, 12.97, PZ+13.83, 5.32, 1.82, 2.56, 1.57, false);
    B(M.marbleDark, PX+60.79, 14.76, PZ+28.23, 4.28, 3.33, 3.66, 0.00, false);
    B(M.steel, PX+39.79, 9.39, PZ+9.48, 4.04, 2.93, 5.56, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX+43.08, 7.66, PZ+8.78, 2.73, 4.52, 2.73, 0.79, false);
    B(M.marbleDark, PX+55.31, 16.14, PZ+14.22, 10.96, 1.19, 5.85, 0.00, false);
    B(M.steel, PX+41.87, 2.58, PZ+12.12, 5.35, 4.71, 6.55, 0.00, false);
    B(M.concrete, PX+59.95, 18.92, PZ+28.94, 3.39, 3.71, 2.12, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX+59.95, 19.52, PZ+28.94, 3.05, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marbleDark, PX+65.34, 9.18, PZ+26.62, 6.54, 9.31, 10.84, 1.57, false);
    B(M.steel, PX+39.28, 2.51, PZ+11.03, 6.65, 4.03, 2.08, 0.00, true, { kind: 'lh2' });
    B(M.concrete, PX+59.52, 13.00, PZ+25.03, 1.32, 1.84, 2.68, 0.00, false);
    B(M.marbleDark, PX+60.02, 3.96, PZ+10.02, 3.86, 0.37, 5.34, 0.00, false); // cornice/trim course 4
    B(M.steel, PX+43.50, 24.99, PZ+17.23, 1.67, 3.50, 4.93, 0.00, false);
    B(M.concrete, PX+66.35, 21.56, PZ+15.83, 1.27, 9.51, 5.86, 0.39, false);
    B(M.marbleDark, PX+61.14, 22.03, PZ+8.66, 5.37, 3.85, 5.43, 0.39, false);
    B(M.steel, PX+46.27, 11.52, PZ+21.69, 4.50, 2.24, 0.58, 0.79, false); // railing baluster panel 4
    B(M.concrete, PX+63.29, 4.32, PZ+14.87, 1.38, 2.16, 2.99, 0.79, false);
    B(M.marbleDark, PX+50.43, 4.11, PZ+25.76, 6.09, 0.76, 5.70, 0.39, false);
    B(M.steel, PX+48.64, 3.74, PZ+11.45, 0.82, 3.13, 4.48, 0.00, false);
    B(M.concrete, PX+66.77, 18.60, PZ+22.37, 6.29, 1.19, 1.63, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+66.77, 19.20, PZ+22.37, 5.66, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marbleDark, PX+56.36, 20.33, PZ+10.84, 5.50, 2.08, 4.73, 0.00, false);
    B(M.steel, PX+65.28, 15.49, PZ+6.49, 6.07, 4.04, 0.92, 0.39, false);
    B(M.concrete, PX+63.40, 21.20, PZ+16.92, 4.85, 2.44, 2.81, 0.00, false);
    B(M.marbleDark, PX+48.16, 4.93, PZ+10.11, 5.21, 1.36, 3.59, 0.00, false); // cornice/trim course 5
    B(M.steel, PX+55.12, 6.30, PZ+22.11, 6.74, 0.99, 0.62, 0.00, false);
    B(M.concrete, PX+46.32, 22.34, PZ+15.75, 6.29, 4.69, 6.46, 0.79, false);
    B(M.marbleDark, PX+61.17, 25.22, PZ+22.21, 2.05, 4.61, 3.05, 0.39, false);
    B(M.steel, PX+66.71, 5.90, PZ+23.45, 4.70, 3.26, 1.04, 0.00, false); // railing baluster panel 5
    B(M.concrete, PX+57.51, 1.30, PZ+7.35, 1.87, 8.56, 6.51, 0.79, false);
    B(M.marbleDark, PX+54.76, 11.59, PZ+13.54, 5.05, 1.81, 3.22, 0.79, false);
    B(M.steel, PX+39.60, 21.59, PZ+15.05, 3.09, 0.79, 5.71, 1.57, false);
    B(M.concrete, PX+41.52, 15.87, PZ+21.95, 1.07, 2.59, 5.20, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+41.52, 16.47, PZ+21.95, 0.96, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marbleDark, PX+63.04, 11.10, PZ+21.59, 0.44, 4.18, 6.54, 0.00, true, { kind: 'lh2' });
    C(M.steel, PX+53.92, 23.45, PZ+28.36, 1.61, 14.21, true); // pipe/column 0
    C(M.marbleDark, PX+54.46, 17.97, PZ+6.48, 1.67, 2.76, false);
    C(M.steel, PX+41.10, 22.67, PZ+9.82, 2.13, 5.89, false);
    C(M.marbleDark, PX+53.73, 7.90, PZ+16.82, 0.41, 0.94, false);
    C(M.steel, PX+47.93, 16.05, PZ+27.57, 1.50, 6.45, false);
    C(M.marbleDark, PX+39.79, 17.77, PZ+8.20, 0.80, 2.96, false);
    C(M.steel, PX+59.75, 18.26, PZ+26.88, 1.80, 5.36, false);
    C(M.marbleDark, PX+43.05, 9.03, PZ+10.60, 0.49, 5.28, false);
    C(M.steel, PX+51.04, 8.74, PZ+20.19, 1.81, 7.34, false); // pipe/column 8
    C(M.marbleDark, PX+55.34, 7.97, PZ+28.24, 1.04, 2.30, false);
    C(M.steel, PX+40.88, 22.35, PZ+17.18, 1.87, 4.54, false);
    C(M.marbleDark, PX+38.51, 1.58, PZ+19.32, 2.11, 1.14, false);
    C(M.steel, PX+41.83, 16.48, PZ+20.93, 4.64, 20.68, false);
    C(M.marbleDark, PX+61.82, 1.64, PZ+27.69, 0.45, 8.34, false);
    C(M.steel, PX+62.46, 11.27, PZ+6.08, 0.78, 3.32, false);
    C(M.marbleDark, PX+40.68, 2.91, PZ+8.23, 2.09, 3.28, false);
    C(M.steel, PX+37.09, 23.83, PZ+7.57, 2.02, 2.48, false); // pipe/column 16
    C(M.marbleDark, PX+45.93, 7.39, PZ+15.06, 0.29, 8.19, false);
    C(M.steel, PX+49.43, 18.72, PZ+27.93, 0.40, 20.53, false);
    C(M.marbleDark, PX+66.81, 7.79, PZ+9.36, 2.02, 3.12, true);
    C(M.steel, PX+47.56, 6.97, PZ+17.24, 4.68, 7.02, false);
    C(M.marbleDark, PX+37.22, 24.27, PZ+28.80, 1.19, 8.26, false);
    C(M.steel, PX+58.56, 21.62, PZ+18.68, 1.17, 2.55, false);
    C(M.marbleDark, PX+57.73, 2.73, PZ+27.73, 0.61, 4.11, false);
    C(M.steel, PX+63.47, 20.19, PZ+28.11, 2.96, 19.00, false); // pipe/column 24
    C(M.marbleDark, PX+63.05, 20.48, PZ+13.09, 0.36, 3.09, false);
    C(M.steel, PX+46.55, 15.44, PZ+18.33, 0.45, 4.54, false);
    C(M.marbleDark, PX+42.76, 5.33, PZ+27.35, 2.03, 9.12, false);
    C(M.steel, PX+61.23, 18.68, PZ+7.87, 4.13, 4.13, false);
    C(M.marbleDark, PX+45.83, 14.40, PZ+26.98, 2.41, 6.74, false);
    C(M.steel, PX+65.68, 9.42, PZ+9.43, 0.52, 10.22, false);
    C(M.marbleDark, PX+54.59, 17.90, PZ+29.99, 0.98, 7.78, false);
    C(M.steel, PX+46.85, 18.08, PZ+27.11, 3.76, 8.64, false); // pipe/column 32
    C(M.marbleDark, PX+41.75, 9.48, PZ+14.85, 1.80, 2.90, false);
    _holo.push(S(M.marbleDark, PX+60.41, 23.84, PZ+11.11, 2.64, 2.64, 2.64));
    _holo.push(S(M.winGold, PX+55.63, 16.74, PZ+27.05, 1.06, 1.06, 1.06));
    _holo.push(S(M.marbleDark, PX+58.17, 31.77, PZ+21.99, 2.29, 2.29, 2.29));
    _holo.push(S(M.winGold, PX+47.41, 9.19, PZ+22.09, 2.51, 2.51, 2.51));
    _holo.push(S(M.marbleDark, PX+45.45, 20.24, PZ+26.63, 1.04, 1.04, 1.04));
    _holo.push(S(M.winGold, PX+43.85, 16.14, PZ+16.92, 2.29, 2.29, 2.29));
    _holo.push(S(M.marbleDark, PX+51.33, 2.48, PZ+17.91, 1.73, 1.73, 1.73));
    _holo.push(S(M.winGold, PX+52.20, 13.52, PZ+13.41, 2.29, 2.29, 2.29));
    _holo.push(S(M.marbleDark, PX+60.21, 12.29, PZ+23.46, 2.08, 2.08, 2.08));
    _holo.push(S(M.winGold, PX+48.60, 5.94, PZ+13.63, 1.70, 1.70, 1.70));
    _holo.push(S(M.marbleDark, PX+62.18, 8.50, PZ+12.99, 1.00, 1.00, 1.00));
    _holo.push(S(M.winGold, PX+46.28, 19.65, PZ+26.41, 2.57, 2.57, 2.57));
    _holo.push(S(M.marbleDark, PX+43.08, 9.92, PZ+10.50, 1.18, 1.18, 1.18));
    _holo.push(S(M.winGold, PX+48.16, 20.47, PZ+10.49, 1.57, 1.57, 1.57));
    _holo.push(S(M.marbleDark, PX+50.32, 31.22, PZ+17.14, 2.63, 2.63, 2.63));
    _holo.push(S(M.winGold, PX+58.10, 13.35, PZ+26.18, 2.58, 2.58, 2.58));
    _holo.push(S(M.marbleDark, PX+45.61, 20.67, PZ+14.90, 1.75, 1.75, 1.75));
    _holo.push(S(M.winGold, PX+49.06, 3.60, PZ+15.54, 2.42, 2.42, 2.42));
    _holo.push(S(M.marbleDark, PX+45.76, 16.73, PZ+22.46, 2.06, 2.06, 2.06));
    _holo.push(S(M.winGold, PX+43.18, 6.47, PZ+27.16, 2.39, 2.39, 2.39));
  }
  function pipeRackN() {
    // North pipe rack + valve stations � anchor offset (0,-34), 110 boxes / 60 cyls / 4 spheres.
    B(M.steel, PX-26.05, 18.33, PZ-34.86, 0.33, 5.63, 0.47, 1.57, true, { kind: 'pipesN' }); // cornice/trim course 0
    B(M.signalHousing, PX+32.37, 1.93, PZ-36.56, 3.01, 3.70, 4.51, 0.79, false);
    B(M.neonGreen, PX+38.02, 14.75, PZ-33.64, 1.99, 0.38, 1.09, 0.79, false);
    B(M.steel, PX-36.21, 13.54, PZ-31.25, 4.34, 1.10, 2.23, 0.39, false);
    B(M.signalHousing, PX+37.66, 22.91, PZ-30.72, 0.69, 1.95, 0.97, 0.79, false); // railing baluster panel 0
    B(M.neonGreen, PX-29.02, 20.70, PZ-36.35, 3.19, 7.20, 5.96, 0.79, false);
    B(M.steel, PX-4.49, 20.01, PZ-36.91, 3.32, 4.19, 3.53, 0.00, false);
    B(M.signalHousing, PX+1.43, 7.61, PZ-36.50, 8.72, 1.90, 4.23, 0.79, false);
    B(M.neonGreen, PX-0.47, 4.04, PZ-32.98, 1.77, 3.99, 4.22, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-0.47, 4.64, PZ-32.98, 1.59, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-11.74, 1.67, PZ-34.84, 3.56, 4.08, 4.30, 0.79, false);
    B(M.signalHousing, PX-34.86, 8.97, PZ-37.85, 2.08, 6.72, 3.83, 0.79, false);
    B(M.neonGreen, PX-36.18, 15.99, PZ-33.71, 2.85, 4.58, 5.25, 0.39, false);
    B(M.steel, PX-29.99, 3.62, PZ-31.79, 3.13, 2.02, 5.13, 0.79, false); // cornice/trim course 1
    B(M.signalHousing, PX-3.63, 1.21, PZ-34.90, 3.77, 1.73, 3.79, 0.00, false);
    B(M.neonGreen, PX+32.87, 3.71, PZ-32.70, 1.13, 0.75, 6.15, 0.00, false);
    B(M.steel, PX+7.00, 9.71, PZ-30.77, 1.98, 7.66, 6.36, 0.00, false);
    B(M.signalHousing, PX-28.00, 14.96, PZ-30.06, 4.21, 4.54, 1.92, 0.00, false); // railing baluster panel 1
    B(M.neonGreen, PX-20.58, 24.89, PZ-30.27, 4.74, 4.48, 5.80, 0.00, false);
    B(M.steel, PX-33.98, 25.64, PZ-30.35, 5.91, 3.31, 6.89, 0.00, false);
    B(M.signalHousing, PX+31.81, 6.44, PZ-35.26, 2.63, 2.29, 2.03, 0.00, false);
    B(M.neonGreen, PX-21.07, 22.22, PZ-31.92, 2.05, 4.53, 0.99, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX-21.07, 22.82, PZ-31.92, 1.84, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+15.25, 10.99, PZ-31.79, 6.02, 3.78, 1.78, 0.00, false);
    B(M.signalHousing, PX-19.92, 25.20, PZ-36.98, 1.22, 0.25, 0.94, 0.00, false);
    B(M.neonGreen, PX-23.08, 13.96, PZ-37.92, 1.75, 1.15, 3.04, 0.00, true, { kind: 'pipesN' });
    B(M.steel, PX-37.37, 6.26, PZ-35.58, 4.08, 3.34, 3.49, 1.57, false); // cornice/trim course 2
    B(M.signalHousing, PX-15.12, 13.37, PZ-37.69, 6.01, 7.19, 5.82, 0.39, false);
    B(M.neonGreen, PX-10.84, 25.76, PZ-36.19, 2.91, 3.13, 5.47, 0.79, false);
    B(M.steel, PX-39.01, 8.45, PZ-32.81, 3.24, 4.37, 11.63, 1.57, false);
    B(M.signalHousing, PX+19.97, 21.04, PZ-31.70, 10.69, 2.71, 2.74, 0.00, false); // railing baluster panel 2
    B(M.neonGreen, PX+22.37, 26.31, PZ-33.08, 5.83, 2.71, 4.14, 0.00, false);
    B(M.steel, PX+14.15, 21.84, PZ-35.46, 3.95, 11.07, 1.46, 0.39, false);
    B(M.signalHousing, PX-5.83, 10.20, PZ-35.83, 1.92, 3.63, 0.73, 0.00, false);
    B(M.neonGreen, PX-2.62, 4.97, PZ-30.32, 3.51, 1.07, 1.56, 0.39, false); // signage frame / fascia 2
    B(M.neonCyan, PX-2.62, 5.57, PZ-30.32, 3.16, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+20.49, 15.07, PZ-30.97, 3.61, 4.32, 2.26, 0.79, false);
    B(M.signalHousing, PX-31.91, 21.20, PZ-37.59, 3.96, 4.24, 1.83, 0.79, false);
    B(M.neonGreen, PX-31.36, 4.97, PZ-32.42, 8.76, 6.11, 4.07, 0.00, false);
    B(M.steel, PX-21.70, 22.30, PZ-32.78, 5.85, 4.21, 8.97, 0.00, false); // cornice/trim course 3
    B(M.signalHousing, PX+17.75, 4.78, PZ-31.74, 0.71, 1.77, 2.73, 0.00, false);
    B(M.neonGreen, PX-38.58, 15.23, PZ-37.68, 1.14, 1.53, 0.62, 0.00, false);
    B(M.steel, PX-39.48, 9.65, PZ-31.66, 4.85, 4.42, 1.88, 0.00, false);
    B(M.signalHousing, PX+12.85, 13.37, PZ-33.04, 4.62, 10.57, 5.54, 0.39, false); // railing baluster panel 3
    B(M.neonGreen, PX+38.53, 9.16, PZ-37.19, 2.76, 4.65, 5.84, 0.00, false);
    B(M.steel, PX+22.57, 7.35, PZ-31.40, 12.80, 1.92, 3.02, 0.00, false);
    B(M.signalHousing, PX-24.92, 15.69, PZ-33.57, 6.67, 2.72, 4.40, 0.00, false);
    B(M.neonGreen, PX-5.37, 20.92, PZ-31.03, 4.10, 3.53, 5.21, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-5.37, 21.52, PZ-31.03, 3.69, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+12.98, 5.42, PZ-32.03, 5.58, 7.18, 11.09, 0.00, false);
    B(M.signalHousing, PX-22.63, 13.46, PZ-35.92, 5.95, 3.88, 3.69, 0.79, true, { kind: 'pipesN' });
    B(M.neonGreen, PX-9.15, 13.66, PZ-32.07, 5.24, 0.45, 0.63, 0.00, false);
    B(M.steel, PX+24.32, 9.01, PZ-37.33, 1.02, 3.32, 2.74, 0.00, false); // cornice/trim course 4
    B(M.signalHousing, PX+38.89, 18.10, PZ-37.78, 5.93, 0.84, 6.69, 0.00, false);
    B(M.neonGreen, PX-34.07, 11.11, PZ-34.16, 2.84, 4.36, 1.94, 1.57, false);
    B(M.steel, PX-29.87, 25.73, PZ-34.88, 2.22, 3.76, 6.33, 1.57, false);
    B(M.signalHousing, PX+22.36, 1.05, PZ-33.76, 1.37, 3.02, 3.62, 0.00, false); // railing baluster panel 4
    B(M.neonGreen, PX-35.60, 10.66, PZ-31.83, 3.76, 4.65, 3.07, 0.00, false);
    B(M.steel, PX+7.20, 6.11, PZ-36.69, 3.10, 2.94, 1.06, 1.57, false);
    B(M.signalHousing, PX+26.82, 10.55, PZ-30.14, 4.79, 2.64, 4.16, 0.79, false);
    B(M.neonGreen, PX+26.19, 22.62, PZ-30.98, 9.97, 3.66, 5.20, 1.57, false); // signage frame / fascia 4
    B(M.neonCyan, PX+26.19, 23.22, PZ-30.98, 8.97, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+12.53, 2.86, PZ-34.07, 5.98, 2.28, 2.86, 1.57, false);
    B(M.signalHousing, PX+10.89, 3.23, PZ-30.74, 6.36, 0.45, 3.27, 0.79, false);
    B(M.neonGreen, PX+17.06, 19.81, PZ-32.37, 1.82, 4.67, 4.90, 0.00, false);
    B(M.steel, PX-2.54, 24.27, PZ-32.70, 3.38, 4.70, 3.47, 0.00, false); // cornice/trim course 5
    B(M.signalHousing, PX-36.46, 2.93, PZ-36.81, 3.96, 4.01, 3.85, 0.79, false);
    B(M.neonGreen, PX+4.46, 4.30, PZ-33.67, 6.04, 1.18, 3.51, 0.79, false);
    B(M.steel, PX+21.30, 16.08, PZ-33.25, 9.34, 3.66, 3.08, 0.00, false);
    B(M.signalHousing, PX+4.32, 8.86, PZ-35.63, 2.34, 0.72, 5.55, 0.00, false); // railing baluster panel 5
    B(M.neonGreen, PX+29.77, 11.78, PZ-32.29, 4.20, 2.66, 2.36, 0.00, false);
    B(M.steel, PX+26.24, 23.95, PZ-37.78, 0.94, 0.98, 4.70, 1.57, false);
    B(M.signalHousing, PX-21.78, 10.61, PZ-37.84, 4.18, 0.65, 0.55, 0.00, false);
    B(M.neonGreen, PX+17.99, 25.48, PZ-32.32, 5.92, 3.90, 6.74, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX+17.99, 26.08, PZ-32.32, 5.33, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+18.13, 18.47, PZ-31.88, 0.66, 0.71, 2.25, 1.57, true, { kind: 'pipesN' });
    B(M.signalHousing, PX-34.08, 24.14, PZ-32.26, 4.90, 0.37, 5.40, 0.79, false);
    B(M.neonGreen, PX-36.24, 15.31, PZ-36.65, 5.21, 2.34, 3.58, 0.39, false);
    B(M.steel, PX-31.46, 15.13, PZ-31.19, 0.41, 0.74, 1.07, 0.79, false); // cornice/trim course 6
    B(M.signalHousing, PX+36.63, 1.15, PZ-34.34, 3.63, 2.28, 4.10, 0.79, false);
    B(M.neonGreen, PX-1.07, 22.82, PZ-33.20, 2.61, 1.89, 2.38, 0.00, false);
    B(M.steel, PX+6.69, 17.88, PZ-32.46, 3.97, 2.38, 5.01, 0.00, false);
    B(M.signalHousing, PX-34.12, 2.59, PZ-32.04, 1.32, 1.06, 2.24, 0.00, false); // railing baluster panel 6
    B(M.neonGreen, PX-35.45, 24.62, PZ-34.58, 3.99, 0.34, 0.31, 1.57, false);
    B(M.steel, PX-24.25, 10.72, PZ-30.32, 3.84, 3.45, 2.72, 0.00, false);
    B(M.signalHousing, PX-8.94, 11.45, PZ-36.80, 2.57, 1.95, 5.47, 0.00, false);
    B(M.neonGreen, PX-16.95, 17.90, PZ-32.83, 3.08, 3.27, 3.15, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-16.95, 18.50, PZ-32.83, 2.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+19.07, 18.10, PZ-34.08, 3.55, 3.29, 6.47, 0.00, false);
    B(M.signalHousing, PX+31.22, 11.96, PZ-34.34, 0.90, 4.19, 5.82, 0.79, false);
    B(M.neonGreen, PX+26.49, 16.12, PZ-31.40, 4.55, 4.51, 4.35, 1.57, false);
    B(M.steel, PX+34.02, 8.81, PZ-31.83, 4.23, 1.38, 1.51, 0.39, false); // cornice/trim course 7
    B(M.signalHousing, PX+3.74, 14.92, PZ-32.69, 0.50, 6.15, 5.26, 0.39, false);
    B(M.neonGreen, PX-2.92, 8.43, PZ-30.84, 5.40, 4.43, 6.27, 1.57, false);
    B(M.steel, PX-19.77, 9.35, PZ-37.92, 1.15, 1.64, 6.28, 1.57, false);
    B(M.signalHousing, PX-18.13, 23.91, PZ-36.61, 5.27, 4.13, 3.21, 0.00, false); // railing baluster panel 7
    B(M.neonGreen, PX+16.63, 20.64, PZ-31.12, 5.02, 3.33, 4.43, 0.79, false);
    B(M.steel, PX+35.38, 14.57, PZ-32.33, 4.99, 7.09, 7.97, 0.39, false);
    B(M.signalHousing, PX-8.79, 2.45, PZ-30.18, 11.15, 1.44, 0.64, 0.00, false);
    B(M.neonGreen, PX+39.56, 8.46, PZ-30.10, 4.94, 2.92, 6.69, 0.00, true, { kind: 'pipesN' }); // signage frame / fascia 7
    B(M.neonCyan, PX+39.56, 9.06, PZ-30.10, 4.45, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+24.17, 6.78, PZ-31.63, 4.32, 2.35, 2.20, 0.00, false);
    B(M.signalHousing, PX+39.63, 6.11, PZ-31.27, 2.23, 3.32, 6.60, 0.00, false);
    B(M.neonGreen, PX-2.41, 23.29, PZ-32.91, 3.61, 9.89, 4.72, 0.00, false);
    B(M.steel, PX-35.29, 6.43, PZ-30.65, 3.45, 4.34, 4.43, 0.00, false); // cornice/trim course 8
    B(M.signalHousing, PX-6.69, 5.10, PZ-34.70, 6.67, 0.85, 0.52, 0.39, false);
    B(M.neonGreen, PX-29.40, 3.16, PZ-37.01, 6.47, 4.42, 1.89, 0.00, false);
    B(M.steel, PX-34.49, 2.24, PZ-34.99, 6.00, 0.99, 10.44, 0.00, false);
    B(M.signalHousing, PX+16.55, 17.21, PZ-35.13, 6.24, 7.07, 0.73, 0.00, false); // railing baluster panel 8
    B(M.neonGreen, PX+35.84, 24.23, PZ-37.49, 1.55, 3.83, 6.43, 0.00, false);
    B(M.steel, PX+34.49, 9.29, PZ-31.01, 2.30, 0.38, 1.70, 0.39, false);
    B(M.signalHousing, PX-30.15, 21.46, PZ-33.78, 0.86, 2.27, 0.77, 1.57, false);
    B(M.neonGreen, PX+24.62, 22.22, PZ-36.21, 2.52, 3.70, 0.81, 0.00, false); // signage frame / fascia 8
    B(M.neonCyan, PX+24.62, 22.82, PZ-36.21, 2.27, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-35.12, 12.91, PZ-36.87, 4.13, 0.25, 4.70, 0.00, false);
    B(M.signalHousing, PX-28.59, 15.91, PZ-35.25, 0.76, 4.30, 1.39, 0.39, false);
    B(M.neonGreen, PX+33.34, 9.60, PZ-31.07, 3.85, 0.72, 6.34, 0.00, false);
    B(M.steel, PX+7.21, 12.57, PZ-30.11, 3.04, 2.98, 5.82, 0.00, false); // cornice/trim course 9
    B(M.signalHousing, PX+21.91, 13.19, PZ-32.96, 3.63, 4.48, 6.18, 0.00, false);
    C(M.steel, PX+21.56, 20.96, PZ-36.49, 4.70, 0.84, true); // pipe/column 0
    C(M.neonGreen, PX-35.40, 14.79, PZ-37.99, 1.83, 3.78, false);
    C(M.neonOrange, PX-27.83, 20.35, PZ-31.07, 2.06, 6.73, false);
    C(M.steel, PX+39.31, 2.56, PZ-34.92, 1.44, 2.57, false);
    C(M.neonGreen, PX-20.14, 23.12, PZ-35.75, 5.08, 5.14, false);
    C(M.neonOrange, PX+10.42, 23.08, PZ-35.36, 1.22, 7.33, false);
    C(M.steel, PX+13.45, 7.58, PZ-36.21, 0.79, 15.03, false);
    C(M.neonGreen, PX-15.91, 11.33, PZ-32.45, 2.41, 7.58, false);
    C(M.neonOrange, PX+21.97, 22.14, PZ-34.27, 2.68, 2.74, false); // pipe/column 8
    C(M.steel, PX+3.05, 16.17, PZ-30.14, 0.65, 2.64, false);
    C(M.neonGreen, PX-25.02, 3.84, PZ-33.27, 2.10, 5.67, false);
    C(M.neonOrange, PX-0.72, 1.35, PZ-34.59, 1.48, 3.26, false);
    C(M.steel, PX+0.57, 8.04, PZ-31.50, 4.01, 14.38, false);
    C(M.neonGreen, PX+13.87, 12.51, PZ-36.95, 1.49, 8.23, false);
    C(M.neonOrange, PX-27.01, 5.29, PZ-33.52, 0.97, 7.05, false);
    C(M.steel, PX-25.62, 17.10, PZ-30.60, 2.01, 4.47, false);
    C(M.neonGreen, PX-2.20, 9.89, PZ-35.58, 3.57, 2.02, false); // pipe/column 16
    C(M.neonOrange, PX-5.01, 18.00, PZ-33.74, 2.17, 5.89, false);
    C(M.steel, PX-11.41, 12.61, PZ-34.85, 2.20, 10.12, false);
    C(M.neonGreen, PX-7.69, 2.01, PZ-32.96, 0.47, 9.35, true);
    C(M.neonOrange, PX-17.18, 10.54, PZ-34.99, 1.11, 4.05, false);
    C(M.steel, PX+20.13, 15.23, PZ-31.37, 2.24, 4.83, false);
    C(M.neonGreen, PX+14.98, 22.42, PZ-34.06, 1.87, 2.31, false);
    C(M.neonOrange, PX+9.76, 20.37, PZ-33.92, 0.95, 7.33, false);
    C(M.steel, PX+32.81, 1.32, PZ-37.44, 3.61, 17.07, false); // pipe/column 24
    C(M.neonGreen, PX+3.13, 8.97, PZ-31.85, 1.49, 5.26, false);
    C(M.neonOrange, PX-34.23, 17.04, PZ-31.64, 0.50, 7.74, false);
    C(M.steel, PX+29.96, 16.04, PZ-33.35, 1.13, 4.54, false);
    C(M.neonGreen, PX+13.98, 16.35, PZ-36.95, 2.96, 6.14, false);
    C(M.neonOrange, PX-36.42, 12.48, PZ-31.85, 1.01, 5.09, false);
    C(M.steel, PX-36.55, 0.84, PZ-35.16, 1.95, 10.76, false);
    C(M.neonGreen, PX+1.28, 8.03, PZ-35.84, 1.30, 4.48, false);
    C(M.neonOrange, PX+25.59, 22.70, PZ-35.44, 2.25, 5.55, false); // pipe/column 32
    C(M.steel, PX+39.21, 16.51, PZ-31.86, 2.11, 7.09, false);
    C(M.neonGreen, PX-39.83, 8.42, PZ-34.32, 0.57, 7.53, false);
    C(M.neonOrange, PX-8.63, 21.88, PZ-36.50, 1.54, 6.38, false);
    C(M.steel, PX-22.05, 6.12, PZ-31.11, 3.57, 15.87, false);
    C(M.neonGreen, PX+20.89, 3.15, PZ-36.72, 1.16, 5.95, false);
    C(M.neonOrange, PX-10.64, 2.40, PZ-33.37, 0.43, 3.94, true);
    C(M.steel, PX+26.60, 12.80, PZ-35.60, 0.94, 4.68, false);
    C(M.neonGreen, PX-22.28, 16.37, PZ-31.79, 2.55, 3.79, false); // pipe/column 40
    C(M.neonOrange, PX-11.26, 21.00, PZ-34.98, 1.48, 0.86, false);
    C(M.steel, PX-0.97, 17.26, PZ-36.23, 1.23, 10.47, false);
    C(M.neonGreen, PX+2.14, 20.25, PZ-37.40, 1.41, 8.16, false);
    C(M.neonOrange, PX-26.55, 16.30, PZ-37.97, 5.64, 4.00, false);
    C(M.steel, PX-37.67, 10.05, PZ-37.90, 1.61, 2.94, false);
    C(M.neonGreen, PX-19.43, 16.17, PZ-31.20, 0.56, 2.94, false);
    C(M.neonOrange, PX-6.13, 17.84, PZ-34.81, 0.89, 7.15, false);
    C(M.steel, PX-37.27, 12.85, PZ-31.68, 1.47, 11.04, false); // pipe/column 48
    C(M.neonGreen, PX-16.86, 2.06, PZ-30.72, 1.51, 4.42, false);
    C(M.neonOrange, PX-14.74, 23.12, PZ-32.73, 1.96, 4.21, false);
    C(M.steel, PX-23.00, 6.46, PZ-32.16, 2.35, 5.51, false);
    C(M.neonGreen, PX-9.71, 5.95, PZ-32.83, 5.65, 7.98, false);
    C(M.neonOrange, PX-20.62, 6.38, PZ-36.88, 1.48, 3.61, false);
    C(M.steel, PX-7.05, 0.50, PZ-30.28, 0.62, 8.87, false);
    C(M.neonGreen, PX-15.17, 12.59, PZ-31.85, 1.38, 3.19, false);
    C(M.neonOrange, PX-21.95, 14.70, PZ-31.34, 0.29, 2.88, false); // pipe/column 56
    C(M.steel, PX+33.07, 8.19, PZ-30.20, 1.93, 3.34, true);
    C(M.neonGreen, PX+36.67, 15.73, PZ-34.07, 1.19, 8.11, false);
    C(M.neonOrange, PX-26.06, 4.53, PZ-37.59, 1.18, 6.92, false);
    _beacons.push(S(M.neonGreen, PX+28.63, 5.18, PZ-31.63, 2.75, 2.75, 2.75));
    _beacons.push(S(M.neonGreen, PX-4.92, 25.23, PZ-31.08, 1.17, 1.17, 1.17));
    _beacons.push(S(M.neonGreen, PX-23.12, 13.64, PZ-31.89, 2.75, 2.75, 2.75));
    _beacons.push(S(M.neonGreen, PX+10.25, 17.37, PZ-31.58, 1.79, 1.79, 1.79));
  }
  function pipeRackS() {
    // South pipe rack + expansion loops � anchor offset (0,52), 110 boxes / 60 cyls / 4 spheres.
    B(M.steel, PX+21.45, 19.61, PZ+49.68, 7.50, 5.28, 10.36, 1.57, true, { kind: 'pipesS' }); // cornice/trim course 0
    B(M.signalHousing, PX+20.56, 12.31, PZ+54.64, 0.95, 3.94, 2.12, 0.00, false);
    B(M.neonGold, PX-16.67, 19.26, PZ+53.18, 1.51, 4.49, 4.91, 0.39, false);
    B(M.steel, PX-9.99, 14.17, PZ+54.72, 1.09, 2.69, 6.00, 0.00, false);
    B(M.signalHousing, PX+38.41, 5.97, PZ+52.15, 4.21, 0.77, 5.39, 0.00, false); // railing baluster panel 0
    B(M.neonGold, PX+28.47, 19.85, PZ+53.44, 5.81, 7.98, 6.69, 0.00, false);
    B(M.steel, PX+14.43, 9.67, PZ+49.53, 2.78, 2.40, 3.64, 1.57, false);
    B(M.signalHousing, PX+7.76, 3.21, PZ+55.43, 3.56, 4.62, 0.79, 1.57, false);
    B(M.neonGold, PX+6.80, 25.57, PZ+50.51, 6.10, 0.87, 3.29, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX+6.80, 26.17, PZ+50.51, 5.49, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-23.89, 22.30, PZ+54.61, 1.31, 1.31, 1.88, 0.39, false);
    B(M.signalHousing, PX-31.15, 15.50, PZ+54.86, 3.59, 9.25, 3.68, 1.57, false);
    B(M.neonGold, PX+21.64, 13.72, PZ+54.08, 3.57, 2.60, 0.44, 1.57, false);
    B(M.steel, PX-13.11, 0.64, PZ+53.61, 1.09, 0.98, 5.28, 0.79, false); // cornice/trim course 1
    B(M.signalHousing, PX+15.38, 16.40, PZ+49.49, 1.96, 1.69, 3.68, 0.00, false);
    B(M.neonGold, PX-36.75, 18.42, PZ+53.88, 12.02, 2.33, 4.05, 0.79, false);
    B(M.steel, PX+4.43, 20.65, PZ+53.87, 1.33, 10.41, 3.98, 1.57, false);
    B(M.signalHousing, PX-14.85, 7.85, PZ+48.57, 0.68, 4.54, 2.30, 1.57, false); // railing baluster panel 1
    B(M.neonGold, PX-30.63, 10.15, PZ+55.56, 2.49, 1.86, 4.38, 0.39, false);
    B(M.steel, PX+19.68, 17.27, PZ+53.47, 4.77, 4.50, 1.23, 0.00, false);
    B(M.signalHousing, PX+10.24, 3.30, PZ+51.27, 3.02, 1.15, 4.44, 0.00, false);
    B(M.neonGold, PX-18.77, 23.13, PZ+52.44, 2.38, 10.12, 6.43, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-18.77, 23.73, PZ+52.44, 2.14, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+21.82, 19.68, PZ+49.47, 1.61, 3.67, 3.18, 1.57, false);
    B(M.signalHousing, PX+16.49, 20.14, PZ+51.51, 4.58, 0.74, 4.14, 0.39, false);
    B(M.neonGold, PX-11.09, 16.36, PZ+50.67, 3.00, 3.37, 0.60, 0.00, true, { kind: 'pipesS' });
    B(M.steel, PX-4.36, 21.86, PZ+50.95, 3.00, 1.15, 5.34, 0.00, false); // cornice/trim course 2
    B(M.signalHousing, PX+1.90, 24.16, PZ+53.39, 5.11, 9.87, 4.22, 0.39, false);
    B(M.neonGold, PX-21.08, 11.28, PZ+48.78, 1.34, 3.49, 0.32, 0.79, false);
    B(M.steel, PX+0.37, 24.48, PZ+49.64, 2.32, 2.32, 10.87, 0.39, false);
    B(M.signalHousing, PX+4.78, 4.83, PZ+54.86, 2.31, 1.59, 1.06, 0.00, false); // railing baluster panel 2
    B(M.neonGold, PX-25.40, 16.93, PZ+52.75, 4.54, 4.32, 6.49, 0.79, false);
    B(M.steel, PX-3.81, 17.31, PZ+54.56, 4.03, 9.50, 2.14, 0.79, false);
    B(M.signalHousing, PX+9.93, 23.64, PZ+52.50, 6.12, 0.87, 3.60, 0.00, false);
    B(M.neonGold, PX+20.81, 18.65, PZ+51.61, 3.72, 1.21, 1.91, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX+20.81, 19.25, PZ+51.61, 3.35, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-10.84, 13.64, PZ+51.18, 2.27, 4.37, 4.60, 0.39, false);
    B(M.signalHousing, PX+1.80, 23.46, PZ+49.11, 2.87, 0.26, 2.94, 1.57, false);
    B(M.neonGold, PX-30.14, 5.73, PZ+49.90, 7.09, 8.91, 2.77, 0.00, false);
    B(M.steel, PX+17.09, 15.73, PZ+49.18, 2.18, 1.75, 8.05, 1.57, false); // cornice/trim course 3
    B(M.signalHousing, PX+1.89, 0.85, PZ+54.82, 4.93, 3.82, 2.17, 0.79, false);
    B(M.neonGold, PX-29.56, 18.53, PZ+49.66, 0.68, 1.91, 3.00, 0.00, false);
    B(M.steel, PX+32.30, 1.94, PZ+49.43, 6.56, 1.59, 6.15, 0.39, false);
    B(M.signalHousing, PX+18.52, 4.06, PZ+55.57, 4.54, 6.04, 6.80, 0.00, false); // railing baluster panel 3
    B(M.neonGold, PX+25.53, 1.30, PZ+49.03, 5.77, 3.57, 3.07, 0.00, false);
    B(M.steel, PX-36.31, 18.76, PZ+52.15, 2.87, 4.65, 3.82, 1.57, false);
    B(M.signalHousing, PX+21.35, 11.76, PZ+54.53, 4.05, 0.73, 1.86, 0.00, false);
    B(M.neonGold, PX+20.08, 15.35, PZ+51.95, 1.60, 1.92, 0.57, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+20.08, 15.95, PZ+51.95, 1.44, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+5.26, 10.17, PZ+48.72, 6.27, 3.95, 8.30, 0.39, false);
    B(M.signalHousing, PX-39.80, 6.33, PZ+55.96, 6.73, 2.58, 2.24, 1.57, true, { kind: 'pipesS' });
    B(M.neonGold, PX-17.35, 7.00, PZ+49.35, 0.56, 4.71, 2.20, 1.57, false);
    B(M.steel, PX-8.82, 17.46, PZ+50.20, 3.99, 2.09, 6.39, 0.79, false); // cornice/trim course 4
    B(M.signalHousing, PX+22.61, 12.89, PZ+52.88, 10.21, 1.07, 3.84, 0.00, false);
    B(M.neonGold, PX-8.54, 11.26, PZ+51.57, 2.60, 6.87, 5.05, 0.00, false);
    B(M.steel, PX-4.55, 2.65, PZ+52.88, 2.51, 4.35, 4.36, 0.00, false);
    B(M.signalHousing, PX-6.43, 1.30, PZ+49.67, 1.06, 0.98, 1.80, 0.79, false); // railing baluster panel 4
    B(M.neonGold, PX-17.00, 11.31, PZ+48.14, 2.02, 2.79, 1.07, 1.57, false);
    B(M.steel, PX+5.18, 3.70, PZ+50.54, 2.38, 4.13, 6.21, 0.39, false);
    B(M.signalHousing, PX-28.00, 7.62, PZ+55.36, 6.00, 1.25, 4.99, 0.00, false);
    B(M.neonGold, PX+13.06, 11.51, PZ+53.86, 6.30, 4.25, 0.85, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX+13.06, 12.11, PZ+53.86, 5.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-38.81, 18.26, PZ+51.50, 5.35, 2.28, 2.00, 0.00, false);
    B(M.signalHousing, PX+27.02, 12.76, PZ+49.28, 3.28, 4.57, 5.03, 0.79, false);
    B(M.neonGold, PX+16.00, 12.16, PZ+52.94, 5.73, 1.64, 2.83, 0.00, false);
    B(M.steel, PX-15.63, 16.21, PZ+53.72, 5.81, 0.95, 5.29, 0.00, false); // cornice/trim course 5
    B(M.signalHousing, PX+5.48, 18.76, PZ+49.72, 4.33, 1.40, 6.26, 0.00, false);
    B(M.neonGold, PX-39.63, 8.75, PZ+50.99, 0.92, 1.12, 0.60, 0.00, false);
    B(M.steel, PX-11.24, 4.64, PZ+54.37, 8.15, 4.46, 5.56, 0.00, false);
    B(M.signalHousing, PX-25.36, 19.40, PZ+48.60, 4.10, 3.67, 4.52, 1.57, false); // railing baluster panel 5
    B(M.neonGold, PX-39.94, 16.29, PZ+52.42, 5.87, 9.05, 0.86, 0.00, false);
    B(M.steel, PX-26.42, 23.01, PZ+49.54, 3.86, 2.90, 6.49, 0.00, false);
    B(M.signalHousing, PX-2.18, 8.59, PZ+48.30, 1.76, 0.80, 1.05, 0.39, false);
    B(M.neonGold, PX-24.42, 22.09, PZ+51.00, 1.17, 2.45, 5.35, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX-24.42, 22.69, PZ+51.00, 1.05, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-23.51, 9.61, PZ+55.83, 5.88, 1.32, 6.16, 0.79, true, { kind: 'pipesS' });
    B(M.signalHousing, PX+22.33, 9.85, PZ+49.55, 13.80, 5.35, 6.57, 0.00, false);
    B(M.neonGold, PX+14.13, 2.37, PZ+51.57, 6.14, 1.21, 2.21, 0.00, false);
    B(M.steel, PX+17.49, 2.91, PZ+49.78, 1.59, 4.72, 8.80, 0.79, false); // cornice/trim course 6
    B(M.signalHousing, PX+6.73, 3.06, PZ+52.19, 5.55, 4.24, 2.18, 0.00, false);
    B(M.neonGold, PX+5.36, 0.85, PZ+51.43, 0.41, 0.28, 0.99, 0.00, false);
    B(M.steel, PX-36.68, 15.62, PZ+55.78, 5.55, 1.11, 4.02, 0.00, false);
    B(M.signalHousing, PX-28.55, 8.96, PZ+53.60, 2.83, 0.57, 1.41, 0.00, false); // railing baluster panel 6
    B(M.neonGold, PX-27.16, 14.37, PZ+49.52, 7.47, 0.49, 5.67, 0.00, false);
    B(M.steel, PX+6.87, 2.81, PZ+50.09, 5.18, 0.40, 5.32, 0.79, false);
    B(M.signalHousing, PX-38.35, 21.00, PZ+53.70, 1.02, 3.45, 3.09, 0.00, false);
    B(M.neonGold, PX+27.96, 7.23, PZ+52.19, 4.48, 4.80, 3.21, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX+27.96, 7.83, PZ+52.19, 4.03, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+26.16, 9.84, PZ+49.49, 1.92, 4.12, 0.35, 0.00, false);
    B(M.signalHousing, PX+25.78, 24.83, PZ+54.08, 3.84, 2.48, 3.11, 0.00, false);
    B(M.neonGold, PX-39.10, 14.83, PZ+54.27, 0.80, 3.78, 2.44, 0.00, false);
    B(M.steel, PX-24.71, 3.54, PZ+55.72, 13.99, 1.91, 1.63, 0.39, false); // cornice/trim course 7
    B(M.signalHousing, PX+22.86, 20.46, PZ+55.75, 4.30, 5.20, 2.40, 0.00, false);
    B(M.neonGold, PX-38.04, 22.36, PZ+52.07, 6.43, 1.99, 2.80, 0.00, false);
    B(M.steel, PX-17.57, 19.30, PZ+50.89, 5.16, 4.71, 5.70, 0.39, false);
    B(M.signalHousing, PX-34.89, 10.65, PZ+55.76, 3.91, 1.25, 1.24, 0.00, false); // railing baluster panel 7
    B(M.neonGold, PX-26.57, 22.45, PZ+55.05, 6.65, 1.09, 6.26, 0.39, false);
    B(M.steel, PX-24.84, 6.61, PZ+49.26, 4.29, 1.12, 0.49, 0.00, false);
    B(M.signalHousing, PX-19.12, 12.24, PZ+52.46, 5.88, 3.87, 6.01, 0.00, false);
    B(M.neonGold, PX+28.83, 8.83, PZ+49.22, 1.31, 3.42, 0.75, 0.39, true, { kind: 'pipesS' }); // signage frame / fascia 7
    B(M.neonCyan, PX+28.83, 9.43, PZ+49.22, 1.18, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+20.85, 22.69, PZ+55.46, 2.95, 0.40, 1.83, 0.00, false);
    B(M.signalHousing, PX+24.10, 11.04, PZ+51.05, 5.61, 0.28, 4.27, 0.00, false);
    B(M.neonGold, PX+22.59, 6.54, PZ+52.71, 6.55, 4.97, 0.78, 0.00, false);
    B(M.steel, PX-26.50, 7.40, PZ+56.00, 1.42, 1.08, 4.91, 0.00, false); // cornice/trim course 8
    B(M.signalHousing, PX-3.57, 8.68, PZ+53.45, 0.52, 2.41, 3.10, 0.00, false);
    B(M.neonGold, PX-4.58, 1.72, PZ+48.40, 2.59, 1.28, 1.02, 1.57, false);
    B(M.steel, PX+21.10, 18.26, PZ+53.07, 0.83, 3.02, 8.74, 0.79, false);
    B(M.signalHousing, PX+6.89, 20.04, PZ+49.51, 6.37, 4.54, 1.45, 0.00, false); // railing baluster panel 8
    B(M.neonGold, PX-22.22, 22.91, PZ+52.35, 0.92, 3.44, 4.35, 0.00, false);
    B(M.steel, PX-14.51, 18.15, PZ+54.52, 1.11, 3.46, 1.54, 0.00, false);
    B(M.signalHousing, PX-7.56, 26.10, PZ+50.80, 2.95, 3.55, 5.70, 0.00, false);
    B(M.neonGold, PX-3.66, 3.46, PZ+55.88, 0.33, 2.48, 0.47, 0.00, false); // signage frame / fascia 8
    B(M.neonCyan, PX-3.66, 4.06, PZ+55.88, 0.30, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-24.15, 21.46, PZ+51.10, 8.18, 8.54, 0.93, 0.00, false);
    B(M.signalHousing, PX-28.42, 5.21, PZ+48.21, 3.00, 3.67, 2.45, 0.79, false);
    B(M.neonGold, PX-12.34, 15.28, PZ+52.71, 0.42, 3.95, 5.13, 0.00, false);
    B(M.steel, PX+10.55, 14.78, PZ+50.57, 4.34, 4.01, 9.45, 0.79, false); // cornice/trim course 9
    B(M.signalHousing, PX+33.07, 2.49, PZ+51.26, 6.58, 0.41, 0.40, 0.00, false);
    C(M.steel, PX+0.77, 18.19, PZ+48.37, 1.21, 8.84, true); // pipe/column 0
    C(M.neonGold, PX-7.67, 6.66, PZ+52.65, 0.71, 3.26, false);
    C(M.neonCyan, PX-26.99, 8.67, PZ+52.68, 0.29, 3.34, false);
    C(M.steel, PX+36.68, 11.57, PZ+49.19, 0.72, 6.52, false);
    C(M.neonGold, PX+16.55, 6.73, PZ+51.16, 5.54, 2.51, false);
    C(M.neonCyan, PX+39.23, 11.20, PZ+49.08, 0.79, 1.33, false);
    C(M.steel, PX+5.72, 2.32, PZ+54.52, 1.66, 19.21, false);
    C(M.neonGold, PX+18.60, 15.80, PZ+52.49, 1.28, 5.06, false);
    C(M.neonCyan, PX-18.84, 19.05, PZ+53.70, 1.00, 4.81, false); // pipe/column 8
    C(M.steel, PX-7.75, 1.30, PZ+55.55, 1.38, 7.20, false);
    C(M.neonGold, PX-37.62, 2.79, PZ+53.36, 0.51, 5.97, false);
    C(M.neonCyan, PX-31.56, 16.02, PZ+50.61, 2.04, 6.92, false);
    C(M.steel, PX+20.86, 22.56, PZ+55.62, 3.35, 2.36, false);
    C(M.neonGold, PX-21.75, 9.28, PZ+55.13, 1.42, 5.39, false);
    C(M.neonCyan, PX-11.03, 3.54, PZ+48.17, 0.26, 2.73, false);
    C(M.steel, PX-32.38, 15.39, PZ+53.78, 0.50, 7.58, false);
    C(M.neonGold, PX+25.12, 7.08, PZ+52.01, 1.08, 5.01, false); // pipe/column 16
    C(M.neonCyan, PX+36.53, 1.88, PZ+48.14, 1.41, 4.59, false);
    C(M.steel, PX+29.23, 17.93, PZ+53.61, 1.18, 8.84, false);
    C(M.neonGold, PX+5.22, 7.33, PZ+48.87, 1.68, 6.45, true);
    C(M.neonCyan, PX+11.25, 15.12, PZ+52.27, 2.89, 6.37, false);
    C(M.steel, PX-0.26, 8.96, PZ+50.80, 1.47, 5.49, false);
    C(M.neonGold, PX-8.80, 19.67, PZ+51.76, 1.25, 8.29, false);
    C(M.neonCyan, PX+1.86, 7.14, PZ+55.63, 0.88, 9.34, false);
    C(M.steel, PX+12.32, 6.69, PZ+55.76, 2.82, 20.48, false); // pipe/column 24
    C(M.neonGold, PX+11.59, 9.59, PZ+51.65, 0.86, 5.36, false);
    C(M.neonCyan, PX-17.89, 6.06, PZ+55.56, 0.52, 9.20, false);
    C(M.steel, PX-31.56, 2.43, PZ+54.34, 0.67, 8.27, false);
    C(M.neonGold, PX+28.35, 11.01, PZ+50.87, 3.71, 8.39, false);
    C(M.neonCyan, PX-17.37, 18.95, PZ+55.70, 0.80, 3.58, false);
    C(M.steel, PX-13.49, 4.75, PZ+49.36, 1.24, 14.59, false);
    C(M.neonGold, PX-18.71, 5.76, PZ+48.32, 1.84, 1.68, false);
    C(M.neonCyan, PX+5.76, 20.35, PZ+55.81, 2.41, 7.77, false); // pipe/column 32
    C(M.steel, PX+34.58, 7.22, PZ+50.34, 1.10, 5.12, false);
    C(M.neonGold, PX+23.99, 7.63, PZ+49.29, 0.40, 6.19, false);
    C(M.neonCyan, PX-23.05, 23.87, PZ+53.19, 0.89, 4.69, false);
    C(M.steel, PX-1.48, 7.45, PZ+52.25, 1.62, 21.01, false);
    C(M.neonGold, PX-30.18, 12.96, PZ+55.26, 0.87, 6.38, false);
    C(M.neonCyan, PX+11.87, 7.45, PZ+50.26, 1.12, 0.75, true);
    C(M.steel, PX-18.37, 22.06, PZ+54.68, 2.13, 2.79, false);
    C(M.neonGold, PX-17.52, 13.31, PZ+55.08, 3.33, 5.99, false); // pipe/column 40
    C(M.neonCyan, PX+24.96, 22.63, PZ+55.83, 2.05, 4.13, false);
    C(M.steel, PX-22.69, 23.57, PZ+50.20, 1.18, 10.38, false);
    C(M.neonGold, PX+39.35, 12.74, PZ+48.05, 1.24, 6.74, false);
    C(M.neonCyan, PX-27.11, 10.83, PZ+49.28, 1.38, 2.62, false);
    C(M.steel, PX-8.11, 6.34, PZ+54.88, 2.37, 9.36, false);
    C(M.neonGold, PX-20.64, 7.36, PZ+49.36, 1.62, 3.29, false);
    C(M.neonCyan, PX+0.80, 2.59, PZ+53.11, 0.98, 3.31, false);
    C(M.steel, PX+1.70, 11.82, PZ+49.27, 5.51, 12.25, false); // pipe/column 48
    C(M.neonGold, PX+13.04, 11.33, PZ+55.12, 2.37, 6.87, false);
    C(M.neonCyan, PX-21.87, 1.80, PZ+54.56, 1.71, 7.73, false);
    C(M.steel, PX-7.28, 15.31, PZ+48.35, 2.01, 3.80, false);
    C(M.neonGold, PX-0.50, 18.59, PZ+50.88, 3.69, 1.11, false);
    C(M.neonCyan, PX-16.91, 7.97, PZ+53.09, 1.84, 2.56, false);
    C(M.steel, PX+35.12, 10.33, PZ+51.05, 1.03, 2.09, false);
    C(M.neonGold, PX+21.71, 18.47, PZ+55.32, 1.99, 1.73, false);
    C(M.neonCyan, PX+29.19, 2.65, PZ+52.72, 5.17, 7.38, false); // pipe/column 56
    C(M.steel, PX-38.03, 7.04, PZ+53.47, 1.40, 2.89, true);
    C(M.neonGold, PX-30.94, 17.43, PZ+51.17, 0.31, 4.61, false);
    C(M.neonCyan, PX+23.14, 20.62, PZ+52.32, 0.74, 3.69, false);
    _beacons.push(S(M.neonGold, PX-14.41, 4.16, PZ+51.51, 0.97, 0.97, 0.97));
    _beacons.push(S(M.neonGold, PX+10.28, 19.58, PZ+50.58, 1.25, 1.25, 1.25));
    _beacons.push(S(M.neonGold, PX-7.21, 28.37, PZ+52.39, 2.51, 2.51, 2.51));
    _beacons.push(S(M.neonGold, PX-30.10, 8.09, PZ+49.13, 2.72, 2.72, 2.72));
  }
  function floodlightT1() {
    // Floodlight tower NW + head frame � anchor offset (-58,-44), 64 boxes / 22 cyls / 8 spheres.
    B(M.steel, PX-56.69, 1.97, PZ-46.87, 3.44, 1.73, 9.67, 0.00, true, { kind: 'floodNW' }); // cornice/trim course 0
    B(M.concrete, PX-54.31, 4.62, PZ-45.55, 5.34, 2.05, 6.13, 0.79, false);
    B(M.signalHousing, PX-54.42, 9.79, PZ-44.83, 4.16, 3.33, 4.76, 0.00, false);
    B(M.steel, PX-59.46, 8.59, PZ-44.22, 2.68, 4.16, 5.42, 0.00, false);
    B(M.concrete, PX-54.79, 25.76, PZ-46.34, 4.18, 4.51, 0.56, 0.00, false); // railing baluster panel 0
    B(M.signalHousing, PX-60.47, 11.19, PZ-42.28, 4.29, 1.86, 2.93, 0.39, false);
    B(M.steel, PX-55.64, 13.37, PZ-46.27, 2.31, 3.31, 1.92, 1.57, false);
    B(M.concrete, PX-59.24, 14.46, PZ-44.47, 5.07, 3.08, 6.06, 0.79, false);
    B(M.signalHousing, PX-61.53, 16.65, PZ-45.70, 0.60, 1.11, 5.33, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-61.53, 17.25, PZ-45.70, 0.54, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-56.21, 9.72, PZ-47.65, 0.99, 2.35, 3.92, 0.00, false);
    B(M.concrete, PX-60.97, 26.30, PZ-40.35, 6.28, 10.59, 4.36, 0.79, false);
    B(M.signalHousing, PX-58.92, 12.52, PZ-44.99, 5.39, 4.33, 3.17, 0.00, false);
    B(M.steel, PX-56.70, 15.58, PZ-44.16, 5.81, 2.55, 4.72, 1.57, false); // cornice/trim course 1
    B(M.concrete, PX-54.97, 5.33, PZ-40.15, 2.86, 1.08, 0.53, 1.57, false);
    B(M.signalHousing, PX-58.00, 7.25, PZ-42.36, 12.37, 3.43, 3.31, 0.00, false);
    B(M.steel, PX-56.62, 16.50, PZ-42.16, 0.66, 6.73, 2.44, 0.00, false);
    B(M.concrete, PX-56.47, 10.00, PZ-47.40, 2.91, 4.55, 4.70, 0.00, false); // railing baluster panel 1
    B(M.signalHousing, PX-56.63, 17.10, PZ-46.92, 5.79, 1.70, 2.65, 0.79, false);
    B(M.steel, PX-58.63, 25.09, PZ-40.10, 5.83, 3.36, 1.52, 0.00, false);
    B(M.concrete, PX-59.34, 7.19, PZ-47.54, 5.57, 2.37, 1.65, 1.57, false);
    B(M.signalHousing, PX-56.13, 16.87, PZ-44.41, 5.81, 3.21, 2.68, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-56.13, 17.47, PZ-44.41, 5.23, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-61.90, 22.02, PZ-42.90, 5.32, 2.69, 5.62, 0.00, false);
    B(M.concrete, PX-54.43, 2.65, PZ-42.29, 2.04, 2.52, 1.96, 0.00, false);
    B(M.signalHousing, PX-61.06, 7.13, PZ-47.02, 2.19, 4.29, 0.92, 0.79, true, { kind: 'floodNW' });
    B(M.steel, PX-60.32, 11.21, PZ-47.57, 2.47, 3.92, 3.56, 0.00, false); // cornice/trim course 2
    B(M.concrete, PX-59.39, 11.01, PZ-43.98, 5.64, 9.63, 5.70, 1.57, false);
    B(M.signalHousing, PX-59.30, 17.22, PZ-44.75, 2.58, 2.74, 4.28, 0.39, false);
    B(M.steel, PX-61.32, 15.81, PZ-45.28, 2.27, 1.82, 11.56, 0.00, false);
    B(M.concrete, PX-56.05, 17.41, PZ-42.47, 14.16, 3.66, 1.95, 0.00, false); // railing baluster panel 2
    B(M.signalHousing, PX-56.93, 12.16, PZ-43.46, 2.13, 0.31, 3.30, 0.00, false);
    B(M.steel, PX-56.01, 14.48, PZ-42.72, 1.40, 9.83, 6.10, 0.00, false);
    B(M.concrete, PX-59.90, 6.91, PZ-43.89, 2.55, 0.94, 0.68, 0.00, false);
    B(M.signalHousing, PX-59.57, 16.70, PZ-41.44, 5.80, 2.60, 2.07, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-59.57, 17.30, PZ-41.44, 5.22, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-57.19, 15.51, PZ-44.74, 4.60, 3.23, 6.71, 0.00, false);
    B(M.concrete, PX-59.21, 17.68, PZ-45.19, 2.58, 4.15, 3.22, 0.00, false);
    B(M.signalHousing, PX-57.03, 10.24, PZ-44.24, 2.82, 5.57, 4.26, 0.39, false);
    B(M.steel, PX-61.79, 2.95, PZ-46.06, 6.44, 0.46, 0.76, 0.00, false); // cornice/trim course 3
    B(M.concrete, PX-56.00, 8.28, PZ-46.13, 1.88, 1.76, 3.66, 0.00, false);
    B(M.signalHousing, PX-59.71, 20.19, PZ-45.57, 6.50, 4.68, 6.75, 0.00, false);
    B(M.steel, PX-54.03, 18.08, PZ-47.90, 3.67, 3.02, 6.65, 0.00, false);
    B(M.concrete, PX-58.98, 6.67, PZ-40.59, 2.35, 8.76, 3.06, 1.57, false); // railing baluster panel 3
    B(M.signalHousing, PX-58.68, 17.98, PZ-42.15, 4.29, 2.54, 6.03, 0.00, false);
    B(M.steel, PX-58.11, 24.89, PZ-41.49, 12.06, 1.73, 0.38, 0.00, false);
    B(M.concrete, PX-59.33, 4.27, PZ-44.52, 5.59, 0.84, 2.22, 0.39, false);
    B(M.signalHousing, PX-60.34, 10.28, PZ-44.19, 4.44, 2.87, 1.59, 1.57, false); // signage frame / fascia 3
    B(M.neonCyan, PX-60.34, 10.88, PZ-44.19, 4.00, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-60.25, 11.92, PZ-41.65, 6.44, 8.84, 9.55, 0.39, false);
    B(M.concrete, PX-54.29, 5.31, PZ-45.08, 1.86, 3.32, 4.02, 0.00, true, { kind: 'floodNW' });
    B(M.signalHousing, PX-60.45, 4.65, PZ-42.72, 4.36, 3.80, 1.92, 0.00, false);
    B(M.steel, PX-58.53, 22.39, PZ-46.68, 4.33, 1.21, 6.57, 0.39, false); // cornice/trim course 4
    B(M.concrete, PX-60.65, 7.89, PZ-44.13, 0.52, 0.56, 2.82, 0.39, false);
    B(M.signalHousing, PX-59.54, 21.07, PZ-41.88, 0.88, 10.10, 4.77, 0.00, false);
    B(M.steel, PX-56.52, 0.72, PZ-43.11, 2.92, 4.04, 6.41, 0.00, false);
    B(M.concrete, PX-59.06, 24.38, PZ-45.14, 3.93, 3.92, 4.93, 0.00, false); // railing baluster panel 4
    B(M.signalHousing, PX-54.79, 11.89, PZ-41.59, 3.73, 1.19, 4.67, 0.79, false);
    B(M.steel, PX-57.13, 17.57, PZ-43.09, 0.89, 1.50, 3.49, 0.00, false);
    B(M.concrete, PX-56.77, 6.96, PZ-42.03, 5.44, 8.07, 4.70, 0.00, false);
    B(M.signalHousing, PX-55.37, 3.59, PZ-42.13, 11.15, 2.54, 6.37, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-55.37, 4.19, PZ-42.13, 10.04, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-60.15, 21.08, PZ-40.01, 0.32, 2.46, 2.35, 0.00, false);
    B(M.concrete, PX-55.42, 6.73, PZ-45.26, 5.58, 0.37, 3.44, 0.39, false);
    B(M.signalHousing, PX-61.79, 10.94, PZ-45.07, 2.33, 3.33, 0.50, 0.00, false);
    B(M.steel, PX-61.98, 20.28, PZ-44.14, 1.59, 1.39, 0.81, 1.57, false); // cornice/trim course 5
    B(M.concrete, PX-56.96, 7.34, PZ-41.28, 6.31, 0.45, 5.30, 1.57, false);
    B(M.signalHousing, PX-61.26, 19.71, PZ-42.55, 2.49, 2.01, 5.03, 0.79, false);
    B(M.steel, PX-57.79, 1.32, PZ-47.17, 12.62, 0.63, 0.92, 0.00, false);
    C(M.steel, PX-60.83, 13.11, PZ-45.87, 1.08, 9.47, true); // pipe/column 0
    C(M.steel, PX-61.56, 4.44, PZ-44.28, 1.87, 7.93, false);
    C(M.steel, PX-57.57, 13.85, PZ-44.07, 0.60, 2.49, false);
    C(M.steel, PX-58.63, 20.79, PZ-42.57, 1.65, 6.68, false);
    C(M.steel, PX-57.54, 15.67, PZ-45.43, 4.43, 2.08, false);
    C(M.steel, PX-54.86, 6.23, PZ-41.11, 1.14, 1.79, false);
    C(M.steel, PX-54.88, 22.35, PZ-40.19, 0.41, 2.23, false);
    C(M.steel, PX-58.25, 16.94, PZ-47.28, 0.31, 8.34, false);
    C(M.steel, PX-60.84, 20.36, PZ-43.31, 2.38, 1.14, false); // pipe/column 8
    C(M.steel, PX-55.53, 14.28, PZ-44.10, 0.54, 8.44, false);
    C(M.steel, PX-57.90, 4.34, PZ-40.02, 2.44, 2.51, false);
    C(M.steel, PX-56.68, 1.20, PZ-44.86, 0.88, 1.34, false);
    C(M.steel, PX-59.07, 4.88, PZ-45.64, 3.62, 5.26, false);
    C(M.steel, PX-59.03, 16.99, PZ-44.21, 0.89, 6.57, false);
    C(M.steel, PX-55.50, 14.56, PZ-46.45, 0.27, 2.30, false);
    C(M.steel, PX-58.42, 10.38, PZ-44.02, 2.03, 5.89, false);
    C(M.steel, PX-54.16, 13.67, PZ-40.64, 2.32, 7.25, false); // pipe/column 16
    C(M.steel, PX-56.53, 4.69, PZ-47.55, 0.96, 5.82, false);
    C(M.steel, PX-59.05, 8.81, PZ-43.93, 0.80, 13.55, false);
    C(M.steel, PX-59.80, 16.64, PZ-43.24, 0.87, 7.52, true);
    C(M.steel, PX-61.65, 6.98, PZ-43.58, 3.90, 5.36, false);
    C(M.steel, PX-56.57, 13.22, PZ-45.06, 0.25, 5.20, false);
    _beacons.push(S(M.lampGlow, PX-60.23, 23.16, PZ-42.37, 2.35, 2.35, 2.35));
    _holo.push(S(M.winCyan, PX-60.52, 15.46, PZ-47.12, 0.80, 0.80, 0.80));
    _beacons.push(S(M.lampGlow, PX-55.34, 15.26, PZ-46.48, 0.53, 0.53, 0.53));
    _holo.push(S(M.winCyan, PX-58.34, 26.54, PZ-41.76, 1.29, 1.29, 1.29));
    _beacons.push(S(M.lampGlow, PX-55.24, 5.05, PZ-47.19, 2.36, 2.36, 2.36));
    _holo.push(S(M.winCyan, PX-60.76, 4.95, PZ-43.54, 1.55, 1.55, 1.55));
    _beacons.push(S(M.lampGlow, PX-58.63, 19.49, PZ-41.35, 1.31, 1.31, 1.31));
    _holo.push(S(M.winCyan, PX-55.77, 8.01, PZ-42.22, 1.24, 1.24, 1.24));
  }
  function floodlightT2() {
    // Floodlight tower NE + head frame � anchor offset (58,-44), 64 boxes / 22 cyls / 8 spheres.
    B(M.steel, PX+59.66, 2.94, PZ-45.32, 4.61, 10.37, 8.33, 0.39, true, { kind: 'floodNE' }); // cornice/trim course 0
    B(M.concrete, PX+61.33, 8.95, PZ-41.61, 2.25, 3.85, 0.81, 0.00, false);
    B(M.signalHousing, PX+57.86, 4.22, PZ-41.09, 4.32, 1.42, 6.52, 0.79, false);
    B(M.steel, PX+61.55, 9.23, PZ-43.87, 5.26, 2.50, 5.46, 0.79, false);
    B(M.concrete, PX+57.93, 17.52, PZ-47.06, 4.00, 3.05, 2.25, 0.00, false); // railing baluster panel 0
    B(M.signalHousing, PX+61.13, 9.80, PZ-46.84, 4.38, 0.40, 0.90, 0.00, false);
    B(M.steel, PX+54.44, 11.25, PZ-47.29, 5.80, 2.11, 3.62, 0.00, false);
    B(M.concrete, PX+61.57, 22.10, PZ-44.44, 12.61, 2.21, 1.79, 0.00, false);
    B(M.signalHousing, PX+59.58, 1.29, PZ-47.04, 2.48, 4.33, 3.81, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+59.58, 1.89, PZ-47.04, 2.23, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+60.71, 8.33, PZ-47.15, 6.01, 1.11, 6.70, 0.00, false);
    B(M.concrete, PX+57.05, 13.73, PZ-40.74, 0.70, 2.69, 4.30, 0.00, false);
    B(M.signalHousing, PX+55.51, 4.38, PZ-44.70, 2.65, 3.43, 4.19, 0.79, false);
    B(M.steel, PX+54.49, 4.66, PZ-46.45, 6.06, 1.25, 1.57, 0.39, false); // cornice/trim course 1
    B(M.concrete, PX+60.47, 13.61, PZ-43.26, 6.42, 2.30, 3.00, 1.57, false);
    B(M.signalHousing, PX+61.41, 11.59, PZ-40.77, 8.26, 1.95, 1.00, 1.57, false);
    B(M.steel, PX+61.53, 14.14, PZ-47.93, 4.17, 1.80, 3.29, 0.00, false);
    B(M.concrete, PX+61.69, 20.64, PZ-43.26, 3.63, 3.85, 5.16, 0.00, false); // railing baluster panel 1
    B(M.signalHousing, PX+56.22, 17.18, PZ-44.06, 5.35, 2.56, 5.56, 0.00, false);
    B(M.steel, PX+60.35, 1.52, PZ-43.01, 0.43, 2.69, 8.24, 1.57, false);
    B(M.concrete, PX+61.86, 18.43, PZ-46.71, 0.70, 1.42, 4.81, 0.00, false);
    B(M.signalHousing, PX+60.36, 20.33, PZ-43.41, 5.08, 5.08, 3.89, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX+60.36, 20.93, PZ-43.41, 4.57, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+61.37, 24.71, PZ-47.39, 0.45, 2.14, 4.09, 0.00, false);
    B(M.concrete, PX+54.51, 5.57, PZ-40.81, 2.31, 2.40, 0.80, 0.39, false);
    B(M.signalHousing, PX+54.49, 19.66, PZ-45.61, 6.62, 4.31, 3.06, 0.00, true, { kind: 'floodNE' });
    B(M.steel, PX+60.52, 23.31, PZ-41.04, 2.41, 4.11, 3.11, 0.39, false); // cornice/trim course 2
    B(M.concrete, PX+61.61, 9.02, PZ-47.97, 3.14, 10.97, 4.55, 0.00, false);
    B(M.signalHousing, PX+54.16, 22.38, PZ-43.18, 2.70, 2.14, 1.47, 0.39, false);
    B(M.steel, PX+58.47, 10.59, PZ-42.35, 3.86, 3.72, 5.91, 0.39, false);
    B(M.concrete, PX+58.96, 9.39, PZ-46.92, 14.09, 3.57, 1.91, 0.00, false); // railing baluster panel 2
    B(M.signalHousing, PX+56.04, 14.10, PZ-44.62, 3.54, 3.76, 5.96, 1.57, false);
    B(M.steel, PX+58.91, 23.14, PZ-40.27, 1.64, 4.58, 3.90, 0.79, false);
    B(M.concrete, PX+56.60, 5.58, PZ-45.23, 4.06, 3.01, 2.55, 0.39, false);
    B(M.signalHousing, PX+57.80, 8.27, PZ-42.93, 5.36, 0.28, 0.98, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+57.80, 8.87, PZ-42.93, 4.82, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+55.28, 14.49, PZ-46.01, 2.25, 3.14, 1.54, 0.79, false);
    B(M.concrete, PX+55.31, 16.44, PZ-40.42, 1.04, 2.32, 3.18, 0.00, false);
    B(M.signalHousing, PX+56.44, 21.13, PZ-45.39, 5.76, 9.62, 6.59, 0.00, false);
    B(M.steel, PX+59.03, 2.30, PZ-44.98, 3.89, 2.65, 4.14, 0.39, false); // cornice/trim course 3
    B(M.concrete, PX+58.80, 12.62, PZ-42.07, 2.96, 0.32, 1.98, 0.00, false);
    B(M.signalHousing, PX+54.16, 9.67, PZ-43.28, 5.30, 3.13, 2.66, 0.39, false);
    B(M.steel, PX+55.25, 1.88, PZ-46.39, 5.93, 0.47, 3.16, 0.39, false);
    B(M.concrete, PX+60.29, 16.79, PZ-42.86, 2.17, 8.59, 0.68, 0.00, false); // railing baluster panel 3
    B(M.signalHousing, PX+54.56, 4.19, PZ-47.24, 2.61, 3.95, 6.43, 0.79, false);
    B(M.steel, PX+57.06, 4.22, PZ-43.49, 0.85, 0.39, 0.97, 0.39, false);
    B(M.concrete, PX+60.48, 6.82, PZ-44.84, 0.61, 4.36, 2.59, 0.39, false);
    B(M.signalHousing, PX+55.69, 13.35, PZ-44.31, 4.11, 2.31, 3.23, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+55.69, 13.95, PZ-44.31, 3.70, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+59.97, 12.08, PZ-47.14, 4.93, 7.66, 10.45, 0.00, false);
    B(M.concrete, PX+61.42, 26.35, PZ-47.82, 5.07, 0.84, 6.58, 0.00, true, { kind: 'floodNE' });
    B(M.signalHousing, PX+61.91, 16.79, PZ-43.73, 1.81, 1.41, 2.92, 0.00, false);
    B(M.steel, PX+57.96, 1.76, PZ-40.15, 1.14, 2.38, 1.99, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX+58.30, 3.70, PZ-41.13, 7.36, 1.76, 5.47, 0.00, false);
    B(M.signalHousing, PX+57.73, 21.50, PZ-40.74, 3.86, 3.27, 5.77, 1.57, false);
    B(M.steel, PX+55.21, 5.28, PZ-46.27, 5.90, 2.28, 6.66, 0.39, false);
    B(M.concrete, PX+60.48, 4.70, PZ-41.09, 4.23, 3.18, 1.85, 0.00, false); // railing baluster panel 4
    B(M.signalHousing, PX+55.88, 4.05, PZ-44.71, 2.56, 0.76, 5.91, 0.00, false);
    B(M.steel, PX+58.22, 14.93, PZ-45.83, 1.88, 0.50, 11.09, 0.00, false);
    B(M.concrete, PX+57.64, 6.25, PZ-41.32, 0.31, 8.24, 4.01, 0.00, false);
    B(M.signalHousing, PX+59.78, 11.31, PZ-41.72, 0.63, 0.83, 5.03, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX+59.78, 11.91, PZ-41.72, 0.57, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+55.08, 9.37, PZ-44.46, 5.18, 0.77, 4.40, 0.79, false);
    B(M.concrete, PX+55.18, 5.17, PZ-46.28, 0.74, 0.72, 2.65, 0.79, false);
    B(M.signalHousing, PX+60.27, 24.63, PZ-46.99, 6.28, 1.14, 1.30, 0.79, false);
    B(M.steel, PX+59.82, 22.02, PZ-44.32, 3.99, 6.16, 2.60, 0.79, false); // cornice/trim course 5
    B(M.concrete, PX+59.07, 18.39, PZ-46.98, 1.27, 1.68, 5.86, 0.79, false);
    B(M.signalHousing, PX+61.05, 13.46, PZ-45.49, 0.33, 0.69, 2.35, 0.39, false);
    B(M.steel, PX+57.58, 24.82, PZ-43.38, 12.25, 3.42, 11.96, 0.00, false);
    C(M.steel, PX+61.09, 5.71, PZ-45.95, 2.00, 9.23, true); // pipe/column 0
    C(M.steel, PX+61.53, 0.95, PZ-43.92, 2.22, 0.61, false);
    C(M.steel, PX+59.72, 16.44, PZ-44.36, 0.87, 7.24, false);
    C(M.steel, PX+58.61, 15.66, PZ-43.89, 1.27, 2.90, false);
    C(M.steel, PX+60.11, 21.61, PZ-42.14, 3.36, 2.15, false);
    C(M.steel, PX+59.17, 7.69, PZ-45.26, 1.44, 8.38, false);
    C(M.steel, PX+56.51, 3.67, PZ-41.70, 2.00, 16.77, false);
    C(M.steel, PX+57.25, 18.14, PZ-44.51, 0.90, 4.52, false);
    C(M.steel, PX+60.64, 7.30, PZ-44.39, 4.19, 2.10, false); // pipe/column 8
    C(M.steel, PX+55.34, 12.16, PZ-47.93, 1.84, 3.17, false);
    C(M.steel, PX+56.42, 14.86, PZ-43.76, 1.72, 4.84, false);
    C(M.steel, PX+54.92, 22.99, PZ-47.45, 2.10, 1.64, false);
    C(M.steel, PX+59.76, 1.78, PZ-41.63, 2.67, 21.06, false);
    C(M.steel, PX+59.07, 8.01, PZ-43.75, 2.26, 4.77, false);
    C(M.steel, PX+57.27, 23.19, PZ-41.33, 0.38, 5.57, false);
    C(M.steel, PX+58.45, 9.25, PZ-47.45, 0.48, 7.36, false);
    C(M.steel, PX+56.96, 16.98, PZ-46.15, 2.63, 5.34, false); // pipe/column 16
    C(M.steel, PX+54.14, 18.19, PZ-43.71, 1.25, 3.46, false);
    C(M.steel, PX+55.02, 23.00, PZ-41.24, 0.35, 4.05, false);
    C(M.steel, PX+55.97, 2.78, PZ-44.06, 0.70, 9.60, true);
    C(M.steel, PX+59.50, 20.53, PZ-41.61, 1.57, 2.71, false);
    C(M.steel, PX+56.70, 13.07, PZ-40.35, 0.26, 4.53, false);
    _beacons.push(S(M.lampGlow, PX+59.31, 18.08, PZ-46.73, 1.02, 1.02, 1.02));
    _holo.push(S(M.winCyan, PX+58.97, 27.48, PZ-41.11, 1.95, 1.95, 1.95));
    _beacons.push(S(M.lampGlow, PX+55.69, 2.77, PZ-44.59, 2.17, 2.17, 2.17));
    _holo.push(S(M.winCyan, PX+60.54, 15.66, PZ-43.17, 2.06, 2.06, 2.06));
    _beacons.push(S(M.lampGlow, PX+59.33, 23.19, PZ-43.41, 1.86, 1.86, 1.86));
    _holo.push(S(M.winCyan, PX+57.61, 24.30, PZ-43.36, 2.76, 2.76, 2.76));
    _beacons.push(S(M.lampGlow, PX+61.19, 24.43, PZ-47.00, 2.39, 2.39, 2.39));
    _holo.push(S(M.winCyan, PX+54.94, 28.96, PZ-41.02, 2.06, 2.06, 2.06));
  }
  function floodlightT3() {
    // Floodlight tower SW + head frame � anchor offset (-58,60), 64 boxes / 22 cyls / 8 spheres.
    B(M.steel, PX-58.56, 8.58, PZ+58.38, 11.43, 10.69, 7.17, 0.39, true, { kind: 'floodSW' }); // cornice/trim course 0
    B(M.concrete, PX-58.55, 4.27, PZ+61.66, 2.17, 1.61, 1.04, 0.00, false);
    B(M.signalHousing, PX-58.20, 6.98, PZ+57.32, 1.37, 0.38, 2.28, 0.00, false);
    B(M.steel, PX-57.07, 2.28, PZ+57.17, 2.41, 4.67, 6.29, 0.00, false);
    B(M.concrete, PX-54.76, 16.63, PZ+57.38, 4.78, 2.49, 5.29, 0.00, false); // railing baluster panel 0
    B(M.signalHousing, PX-60.30, 2.63, PZ+60.30, 3.59, 8.74, 1.24, 0.00, false);
    B(M.steel, PX-61.82, 4.73, PZ+61.09, 3.95, 1.51, 2.40, 0.00, false);
    B(M.concrete, PX-60.60, 19.66, PZ+60.87, 13.34, 2.52, 6.57, 0.00, false);
    B(M.signalHousing, PX-60.51, 5.17, PZ+62.56, 6.04, 1.72, 6.07, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX-60.51, 5.77, PZ+62.56, 5.44, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-54.79, 23.31, PZ+63.20, 2.81, 4.03, 6.96, 0.00, false);
    B(M.concrete, PX-60.37, 15.12, PZ+59.58, 4.66, 4.70, 1.48, 0.79, false);
    B(M.signalHousing, PX-56.88, 7.33, PZ+57.35, 6.69, 4.11, 2.94, 0.00, false);
    B(M.steel, PX-59.39, 6.25, PZ+63.97, 5.56, 1.95, 2.17, 0.79, false); // cornice/trim course 1
    B(M.concrete, PX-56.30, 12.31, PZ+60.85, 1.66, 3.85, 3.97, 0.79, false);
    B(M.signalHousing, PX-59.37, 9.31, PZ+61.77, 4.41, 2.89, 4.58, 0.00, false);
    B(M.steel, PX-59.00, 24.74, PZ+58.11, 0.40, 7.73, 0.32, 0.79, false);
    B(M.concrete, PX-57.35, 3.20, PZ+57.47, 6.01, 3.44, 1.44, 1.57, false); // railing baluster panel 1
    B(M.signalHousing, PX-60.05, 15.37, PZ+60.24, 0.37, 2.47, 4.21, 0.00, false);
    B(M.steel, PX-57.19, 2.23, PZ+58.66, 5.06, 1.23, 11.55, 1.57, false);
    B(M.concrete, PX-55.54, 2.56, PZ+61.99, 0.65, 0.45, 0.65, 0.00, false);
    B(M.signalHousing, PX-61.02, 15.18, PZ+60.97, 3.79, 6.57, 4.41, 1.57, false); // signage frame / fascia 1
    B(M.neonCyan, PX-61.02, 15.78, PZ+60.97, 3.41, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-59.75, 0.80, PZ+59.13, 4.97, 1.79, 4.86, 1.57, false);
    B(M.concrete, PX-54.83, 16.73, PZ+59.98, 2.72, 0.79, 0.68, 0.00, false);
    B(M.signalHousing, PX-57.32, 16.21, PZ+56.89, 3.90, 2.08, 4.44, 0.00, true, { kind: 'floodSW' });
    B(M.steel, PX-56.68, 24.84, PZ+60.38, 4.77, 1.17, 0.47, 0.00, false); // cornice/trim course 2
    B(M.concrete, PX-59.21, 9.25, PZ+56.32, 5.92, 1.92, 4.04, 1.57, false);
    B(M.signalHousing, PX-60.94, 1.08, PZ+59.97, 1.72, 3.17, 4.16, 0.00, false);
    B(M.steel, PX-60.54, 5.66, PZ+58.36, 1.66, 3.34, 0.48, 0.79, false);
    B(M.concrete, PX-57.17, 16.25, PZ+60.34, 4.06, 3.32, 5.57, 0.00, false); // railing baluster panel 2
    B(M.signalHousing, PX-58.42, 20.84, PZ+63.75, 3.68, 3.99, 6.15, 0.00, false);
    B(M.steel, PX-54.73, 6.43, PZ+63.15, 0.96, 9.28, 2.81, 0.00, false);
    B(M.concrete, PX-55.79, 17.50, PZ+58.04, 5.23, 4.59, 2.51, 0.39, false);
    B(M.signalHousing, PX-56.25, 22.48, PZ+61.60, 4.57, 4.24, 1.81, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-56.25, 23.08, PZ+61.60, 4.11, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-60.94, 7.15, PZ+59.09, 4.30, 0.72, 1.03, 0.79, false);
    B(M.concrete, PX-55.75, 13.17, PZ+61.22, 1.13, 0.61, 2.15, 0.00, false);
    B(M.signalHousing, PX-56.31, 15.57, PZ+60.02, 3.98, 0.85, 5.10, 0.00, false);
    B(M.steel, PX-54.86, 19.65, PZ+59.30, 3.11, 2.53, 7.95, 0.00, false); // cornice/trim course 3
    B(M.concrete, PX-54.82, 8.40, PZ+60.19, 4.03, 0.34, 4.04, 0.00, false);
    B(M.signalHousing, PX-57.89, 21.12, PZ+58.13, 5.08, 0.83, 4.75, 0.79, false);
    B(M.steel, PX-59.93, 11.26, PZ+61.91, 0.34, 2.98, 4.53, 0.79, false);
    B(M.concrete, PX-55.43, 4.32, PZ+56.41, 3.74, 5.38, 2.68, 0.00, false); // railing baluster panel 3
    B(M.signalHousing, PX-60.84, 19.36, PZ+57.49, 4.91, 2.50, 1.56, 0.00, false);
    B(M.steel, PX-58.52, 1.85, PZ+56.39, 8.71, 4.24, 2.88, 1.57, false);
    B(M.concrete, PX-58.56, 22.88, PZ+56.40, 6.30, 3.71, 4.71, 0.79, false);
    B(M.signalHousing, PX-59.63, 3.17, PZ+56.26, 2.98, 4.32, 4.80, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-59.63, 3.77, PZ+56.26, 2.68, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-60.85, 24.53, PZ+61.42, 1.91, 0.87, 1.31, 0.00, false);
    B(M.concrete, PX-60.62, 19.64, PZ+60.41, 5.13, 0.68, 1.50, 0.00, true, { kind: 'floodSW' });
    B(M.signalHousing, PX-60.70, 1.62, PZ+58.90, 6.32, 3.32, 3.98, 1.57, false);
    B(M.steel, PX-55.05, 9.44, PZ+57.68, 4.08, 3.70, 5.96, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX-59.87, 3.91, PZ+63.49, 11.29, 0.79, 6.74, 1.57, false);
    B(M.signalHousing, PX-54.97, 8.13, PZ+58.83, 5.33, 5.20, 1.67, 0.79, false);
    B(M.steel, PX-58.21, 1.87, PZ+57.80, 3.84, 3.44, 1.64, 0.00, false);
    B(M.concrete, PX-54.91, 10.87, PZ+63.05, 3.60, 0.89, 1.66, 1.57, false); // railing baluster panel 4
    B(M.signalHousing, PX-59.79, 7.87, PZ+63.19, 0.38, 2.26, 5.32, 1.57, false);
    B(M.steel, PX-55.52, 12.29, PZ+59.59, 3.96, 0.67, 7.03, 0.00, false);
    B(M.concrete, PX-54.74, 6.63, PZ+56.31, 3.58, 2.80, 0.90, 0.00, false);
    B(M.signalHousing, PX-57.02, 23.44, PZ+60.28, 14.28, 2.43, 2.20, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-57.02, 24.04, PZ+60.28, 12.85, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-56.24, 24.57, PZ+62.30, 4.16, 2.13, 1.60, 0.00, false);
    B(M.concrete, PX-59.37, 20.23, PZ+57.17, 6.50, 2.72, 4.23, 0.39, false);
    B(M.signalHousing, PX-60.70, 13.64, PZ+61.07, 4.46, 3.62, 0.47, 0.39, false);
    B(M.steel, PX-55.90, 8.46, PZ+57.11, 1.59, 11.22, 6.68, 1.57, false); // cornice/trim course 5
    B(M.concrete, PX-60.02, 11.13, PZ+60.27, 3.22, 4.36, 4.49, 0.00, false);
    B(M.signalHousing, PX-55.71, 11.63, PZ+59.41, 2.07, 1.92, 3.08, 0.79, false);
    B(M.steel, PX-60.29, 5.55, PZ+60.06, 13.54, 3.37, 5.18, 0.79, false);
    C(M.steel, PX-58.32, 21.31, PZ+60.93, 2.00, 6.04, true); // pipe/column 0
    C(M.steel, PX-57.89, 9.21, PZ+60.27, 1.07, 8.25, false);
    C(M.steel, PX-56.77, 9.65, PZ+59.26, 1.95, 3.68, false);
    C(M.steel, PX-56.61, 1.21, PZ+60.00, 0.63, 3.19, false);
    C(M.steel, PX-58.96, 10.49, PZ+62.49, 3.42, 0.91, false);
    C(M.steel, PX-56.02, 1.58, PZ+58.33, 1.29, 8.46, false);
    C(M.steel, PX-56.56, 7.97, PZ+60.98, 2.03, 0.78, false);
    C(M.steel, PX-57.79, 13.31, PZ+57.38, 1.89, 8.12, false);
    C(M.steel, PX-59.11, 23.07, PZ+61.01, 0.73, 7.45, false); // pipe/column 8
    C(M.steel, PX-55.52, 12.01, PZ+63.88, 1.48, 1.42, false);
    C(M.steel, PX-58.41, 8.39, PZ+58.26, 0.74, 6.72, false);
    C(M.steel, PX-60.33, 18.85, PZ+59.59, 1.87, 1.33, false);
    C(M.steel, PX-56.24, 16.15, PZ+58.32, 1.43, 9.68, false);
    C(M.steel, PX-56.92, 8.47, PZ+60.94, 1.06, 5.46, false);
    C(M.steel, PX-57.84, 6.16, PZ+60.94, 0.92, 5.93, false);
    C(M.steel, PX-61.91, 10.97, PZ+59.21, 0.80, 1.84, false);
    C(M.steel, PX-61.92, 12.23, PZ+57.55, 2.05, 2.33, false); // pipe/column 16
    C(M.steel, PX-58.40, 4.79, PZ+63.33, 2.36, 2.90, false);
    C(M.steel, PX-58.75, 7.67, PZ+63.60, 1.09, 18.17, false);
    C(M.steel, PX-57.89, 23.03, PZ+62.09, 0.27, 5.10, true);
    C(M.steel, PX-61.26, 24.22, PZ+57.43, 1.64, 0.88, false);
    C(M.steel, PX-55.84, 7.73, PZ+59.76, 1.67, 7.77, false);
    _beacons.push(S(M.lampGlow, PX-57.54, 24.17, PZ+60.08, 1.99, 1.99, 1.99));
    _holo.push(S(M.winGold, PX-56.77, 26.47, PZ+59.99, 0.65, 0.65, 0.65));
    _beacons.push(S(M.lampGlow, PX-59.44, 21.57, PZ+57.94, 2.21, 2.21, 2.21));
    _holo.push(S(M.winGold, PX-57.48, 10.83, PZ+62.80, 0.41, 0.41, 0.41));
    _beacons.push(S(M.lampGlow, PX-58.69, 2.63, PZ+60.27, 1.35, 1.35, 1.35));
    _holo.push(S(M.winGold, PX-60.00, 14.60, PZ+62.10, 2.26, 2.26, 2.26));
    _beacons.push(S(M.lampGlow, PX-55.64, 3.85, PZ+58.12, 1.92, 1.92, 1.92));
    _holo.push(S(M.winGold, PX-58.82, 5.52, PZ+58.72, 0.91, 0.91, 0.91));
  }
  function floodlightT4() {
    // Floodlight tower SE + head frame � anchor offset (58,60), 64 boxes / 22 cyls / 8 spheres.
    B(M.steel, PX+56.14, 24.32, PZ+56.69, 9.99, 6.13, 10.39, 0.00, true, { kind: 'floodSE' }); // cornice/trim course 0
    B(M.concrete, PX+61.82, 16.65, PZ+57.18, 1.96, 0.80, 3.59, 0.00, false);
    B(M.signalHousing, PX+56.12, 12.33, PZ+62.38, 2.13, 3.07, 5.97, 0.00, false);
    B(M.steel, PX+61.83, 1.02, PZ+58.70, 6.02, 3.22, 6.31, 0.00, false);
    B(M.concrete, PX+61.58, 3.04, PZ+57.87, 6.61, 0.40, 3.76, 1.57, false); // railing baluster panel 0
    B(M.signalHousing, PX+55.54, 1.78, PZ+63.69, 1.12, 4.99, 0.84, 0.00, false);
    B(M.steel, PX+57.11, 7.61, PZ+61.68, 6.25, 3.04, 4.90, 0.79, false);
    B(M.concrete, PX+57.49, 2.90, PZ+58.45, 5.05, 2.13, 1.38, 1.57, false);
    B(M.signalHousing, PX+54.69, 17.34, PZ+63.05, 6.09, 4.14, 5.83, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX+54.69, 17.94, PZ+63.05, 5.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+54.31, 11.30, PZ+57.16, 0.86, 1.04, 7.73, 0.00, false);
    B(M.concrete, PX+55.94, 8.55, PZ+57.80, 2.23, 5.53, 5.77, 0.00, false);
    B(M.signalHousing, PX+59.26, 19.07, PZ+61.58, 4.99, 1.02, 1.60, 0.00, false);
    B(M.steel, PX+55.92, 4.78, PZ+60.82, 1.62, 3.97, 3.08, 0.39, false); // cornice/trim course 1
    B(M.concrete, PX+61.57, 11.99, PZ+62.14, 5.02, 2.96, 1.61, 0.79, false);
    B(M.signalHousing, PX+54.32, 3.88, PZ+56.69, 12.29, 1.38, 4.80, 0.79, false);
    B(M.steel, PX+55.16, 26.40, PZ+59.77, 1.51, 2.14, 1.19, 0.00, false);
    B(M.concrete, PX+56.03, 15.12, PZ+56.56, 5.66, 1.89, 0.34, 1.57, false); // railing baluster panel 1
    B(M.signalHousing, PX+60.72, 18.09, PZ+62.33, 0.55, 2.30, 0.61, 0.00, false);
    B(M.steel, PX+58.95, 0.68, PZ+58.18, 2.83, 1.86, 5.49, 0.79, false);
    B(M.concrete, PX+61.59, 14.28, PZ+58.39, 1.81, 2.95, 2.04, 0.39, false);
    B(M.signalHousing, PX+57.09, 23.05, PZ+59.21, 5.17, 2.11, 3.99, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX+57.09, 23.65, PZ+59.21, 4.65, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+55.30, 18.65, PZ+62.34, 2.90, 0.87, 6.13, 0.39, false);
    B(M.concrete, PX+57.86, 3.82, PZ+59.85, 1.93, 3.12, 2.80, 1.57, false);
    B(M.signalHousing, PX+61.55, 15.62, PZ+63.62, 1.30, 0.41, 5.66, 0.79, true, { kind: 'floodSE' });
    B(M.steel, PX+60.37, 21.98, PZ+61.97, 4.66, 2.81, 4.21, 1.57, false); // cornice/trim course 2
    B(M.concrete, PX+54.53, 8.97, PZ+60.15, 0.81, 10.48, 4.52, 0.79, false);
    B(M.signalHousing, PX+58.75, 3.86, PZ+63.15, 6.69, 0.94, 5.08, 0.39, false);
    B(M.steel, PX+55.83, 14.08, PZ+61.70, 2.19, 3.31, 9.32, 0.39, false);
    B(M.concrete, PX+58.02, 12.26, PZ+60.51, 3.53, 1.41, 1.51, 0.00, false); // railing baluster panel 2
    B(M.signalHousing, PX+57.95, 13.57, PZ+60.82, 3.20, 0.63, 1.37, 0.39, false);
    B(M.steel, PX+61.52, 26.32, PZ+63.80, 4.43, 6.95, 2.25, 0.79, false);
    B(M.concrete, PX+54.22, 17.80, PZ+56.56, 4.88, 0.48, 0.77, 1.57, false);
    B(M.signalHousing, PX+60.36, 17.58, PZ+61.92, 5.59, 4.42, 1.59, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+60.36, 18.18, PZ+61.92, 5.03, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+56.13, 3.92, PZ+61.97, 6.61, 1.12, 3.25, 0.00, false);
    B(M.concrete, PX+61.22, 9.98, PZ+59.88, 1.39, 2.66, 5.51, 1.57, false);
    B(M.signalHousing, PX+55.93, 8.40, PZ+59.54, 8.91, 1.43, 6.40, 1.57, false);
    B(M.steel, PX+61.69, 19.17, PZ+56.55, 3.59, 1.19, 7.48, 1.57, false); // cornice/trim course 3
    B(M.concrete, PX+60.53, 13.70, PZ+57.95, 5.40, 3.41, 6.15, 0.39, false);
    B(M.signalHousing, PX+60.51, 18.10, PZ+56.56, 3.72, 0.68, 3.79, 0.00, false);
    B(M.steel, PX+60.27, 19.26, PZ+63.46, 1.76, 4.68, 2.99, 1.57, false);
    B(M.concrete, PX+54.34, 10.01, PZ+63.85, 3.35, 4.72, 2.04, 0.00, false); // railing baluster panel 3
    B(M.signalHousing, PX+55.42, 11.21, PZ+56.10, 1.61, 2.59, 1.30, 0.00, false);
    B(M.steel, PX+61.23, 24.87, PZ+62.89, 2.86, 1.69, 5.93, 0.79, false);
    B(M.concrete, PX+61.01, 12.15, PZ+58.12, 5.34, 3.18, 0.74, 0.79, false);
    B(M.signalHousing, PX+59.42, 5.05, PZ+63.50, 4.76, 1.20, 6.00, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+59.42, 5.65, PZ+63.50, 4.28, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+60.21, 13.09, PZ+56.08, 6.77, 1.71, 10.16, 0.00, false);
    B(M.concrete, PX+54.76, 21.38, PZ+62.11, 5.61, 2.24, 2.11, 0.00, true, { kind: 'floodSE' });
    B(M.signalHousing, PX+55.66, 10.21, PZ+60.65, 5.27, 3.48, 0.53, 1.57, false);
    B(M.steel, PX+55.30, 20.69, PZ+57.13, 4.20, 2.74, 1.65, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX+56.65, 19.65, PZ+62.49, 9.53, 2.31, 1.82, 0.00, false);
    B(M.signalHousing, PX+57.37, 11.48, PZ+63.43, 2.11, 4.76, 3.35, 1.57, false);
    B(M.steel, PX+60.83, 19.06, PZ+56.12, 3.06, 0.54, 6.69, 0.00, false);
    B(M.concrete, PX+59.97, 3.03, PZ+56.97, 4.89, 2.36, 1.24, 0.00, false); // railing baluster panel 4
    B(M.signalHousing, PX+57.42, 4.62, PZ+61.38, 1.67, 2.04, 1.20, 0.00, false);
    B(M.steel, PX+56.29, 21.65, PZ+62.53, 1.95, 1.93, 2.66, 0.00, false);
    B(M.concrete, PX+59.88, 12.22, PZ+56.12, 6.41, 2.48, 0.90, 0.00, false);
    B(M.signalHousing, PX+61.97, 4.43, PZ+56.91, 12.85, 2.69, 2.34, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX+61.97, 5.03, PZ+56.91, 11.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+61.02, 20.58, PZ+63.71, 4.60, 3.02, 6.73, 0.79, false);
    B(M.concrete, PX+57.61, 0.63, PZ+56.12, 3.30, 0.63, 0.38, 0.00, false);
    B(M.signalHousing, PX+58.26, 16.61, PZ+57.03, 1.25, 2.78, 5.56, 0.39, false);
    B(M.steel, PX+61.58, 15.16, PZ+62.76, 1.72, 0.71, 6.11, 1.57, false); // cornice/trim course 5
    B(M.concrete, PX+55.74, 12.54, PZ+61.68, 2.03, 0.41, 5.54, 0.00, false);
    B(M.signalHousing, PX+55.16, 15.03, PZ+63.91, 5.07, 3.44, 3.15, 0.79, false);
    B(M.steel, PX+56.70, 21.74, PZ+59.86, 10.11, 3.35, 5.63, 0.39, false);
    C(M.steel, PX+56.68, 16.44, PZ+57.76, 0.65, 0.61, true); // pipe/column 0
    C(M.steel, PX+58.95, 18.17, PZ+59.71, 1.55, 1.82, false);
    C(M.steel, PX+58.81, 8.84, PZ+60.30, 0.79, 5.13, false);
    C(M.steel, PX+61.70, 2.10, PZ+63.36, 2.29, 9.37, false);
    C(M.steel, PX+54.18, 5.33, PZ+56.29, 5.58, 5.58, false);
    C(M.steel, PX+61.78, 6.58, PZ+56.85, 1.10, 5.30, false);
    C(M.steel, PX+60.17, 22.94, PZ+61.45, 1.91, 14.14, false);
    C(M.steel, PX+59.06, 7.51, PZ+63.68, 1.02, 7.60, false);
    C(M.steel, PX+54.46, 13.69, PZ+61.72, 1.88, 1.08, false); // pipe/column 8
    C(M.steel, PX+55.90, 17.63, PZ+60.03, 1.25, 5.45, false);
    C(M.steel, PX+55.89, 19.93, PZ+62.84, 1.21, 7.95, false);
    C(M.steel, PX+61.72, 15.20, PZ+60.94, 0.78, 0.65, false);
    C(M.steel, PX+59.85, 20.26, PZ+56.88, 3.25, 0.95, false);
    C(M.steel, PX+55.09, 12.27, PZ+57.52, 0.64, 5.58, false);
    C(M.steel, PX+59.95, 0.80, PZ+56.76, 0.68, 1.83, false);
    C(M.steel, PX+54.41, 22.65, PZ+57.25, 0.80, 3.25, false);
    C(M.steel, PX+56.66, 19.86, PZ+58.44, 0.72, 9.58, false); // pipe/column 16
    C(M.steel, PX+55.75, 21.74, PZ+58.55, 1.74, 4.90, false);
    C(M.steel, PX+54.10, 3.39, PZ+60.99, 0.46, 5.21, false);
    C(M.steel, PX+58.37, 18.10, PZ+63.42, 0.57, 2.34, true);
    C(M.steel, PX+56.34, 11.80, PZ+62.81, 4.66, 3.15, false);
    C(M.steel, PX+56.59, 10.96, PZ+63.13, 1.31, 4.94, false);
    _beacons.push(S(M.lampGlow, PX+55.58, 31.44, PZ+59.75, 0.67, 0.67, 0.67));
    _holo.push(S(M.winGold, PX+56.50, 24.27, PZ+59.03, 2.38, 2.38, 2.38));
    _beacons.push(S(M.lampGlow, PX+56.65, 31.49, PZ+58.11, 2.26, 2.26, 2.26));
    _holo.push(S(M.winGold, PX+59.56, 30.48, PZ+58.82, 2.78, 2.78, 2.78));
    _beacons.push(S(M.lampGlow, PX+55.95, 5.66, PZ+59.08, 2.62, 2.62, 2.62));
    _holo.push(S(M.winGold, PX+55.67, 2.71, PZ+61.29, 1.76, 1.76, 1.76));
    _beacons.push(S(M.lampGlow, PX+56.89, 24.05, PZ+61.53, 2.05, 2.05, 2.05));
    _holo.push(S(M.winGold, PX+57.74, 10.23, PZ+59.06, 0.90, 0.90, 0.90));
  }
  function lightningMasts() {
    // Lightning masts trio + ground wires � anchor offset (0,-58), 54 boxes / 30 cyls / 12 spheres.
    B(M.steel, PX-8.47, 7.65, PZ-56.36, 1.07, 3.47, 4.07, 0.00, true, { kind: 'masts' }); // cornice/trim course 0
    B(M.signalHousing, PX-27.78, 17.70, PZ-61.26, 3.83, 4.61, 6.68, 0.00, false);
    B(M.steel, PX-31.01, 0.58, PZ-56.60, 4.32, 1.51, 2.72, 0.00, false);
    B(M.signalHousing, PX+11.52, 15.33, PZ-56.05, 5.44, 4.38, 3.88, 0.00, false);
    B(M.steel, PX+24.53, 19.54, PZ-59.03, 3.85, 3.58, 5.74, 0.00, false); // railing baluster panel 0
    B(M.signalHousing, PX-0.41, 21.79, PZ-55.17, 2.49, 5.18, 2.19, 0.39, false);
    B(M.steel, PX-16.22, 1.92, PZ-54.17, 0.60, 0.90, 2.18, 0.79, false);
    B(M.signalHousing, PX+5.76, 23.47, PZ-57.05, 9.10, 3.22, 0.54, 0.00, false);
    B(M.steel, PX+0.85, 1.39, PZ-58.52, 1.07, 0.36, 2.16, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+0.85, 1.99, PZ-58.52, 0.96, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-13.38, 3.60, PZ-57.44, 5.83, 2.90, 8.23, 0.00, false);
    B(M.steel, PX-28.26, 23.64, PZ-59.14, 4.70, 5.03, 3.65, 1.57, false);
    B(M.signalHousing, PX-21.02, 23.01, PZ-56.09, 4.96, 2.04, 4.34, 0.00, false);
    B(M.steel, PX-18.35, 13.21, PZ-55.39, 4.70, 3.79, 1.03, 0.00, false); // cornice/trim course 1
    B(M.signalHousing, PX-31.78, 14.82, PZ-60.58, 0.66, 3.22, 0.91, 0.00, false);
    B(M.steel, PX+3.90, 16.11, PZ-59.40, 1.63, 0.29, 1.75, 0.00, false);
    B(M.signalHousing, PX-8.90, 26.29, PZ-59.95, 1.22, 6.95, 2.62, 0.00, false);
    B(M.steel, PX-3.34, 2.86, PZ-61.87, 2.88, 0.77, 4.29, 0.00, false); // railing baluster panel 1
    B(M.signalHousing, PX+19.04, 6.53, PZ-56.34, 1.34, 1.97, 4.20, 0.39, false);
    B(M.steel, PX+19.63, 11.49, PZ-60.61, 6.06, 3.21, 9.30, 0.79, false);
    B(M.signalHousing, PX-14.94, 25.29, PZ-56.74, 5.66, 4.20, 0.95, 0.00, false);
    B(M.steel, PX+1.11, 4.60, PZ-55.05, 0.41, 7.79, 4.54, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+1.11, 5.20, PZ-55.05, 0.37, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-0.42, 11.40, PZ-58.00, 14.27, 2.93, 6.08, 0.00, false);
    B(M.steel, PX-31.10, 24.19, PZ-55.59, 5.04, 4.68, 4.16, 0.39, false);
    B(M.signalHousing, PX-33.14, 18.49, PZ-57.61, 2.44, 3.45, 1.76, 1.57, true, { kind: 'masts' });
    B(M.steel, PX-21.67, 8.01, PZ-54.10, 2.00, 3.12, 0.44, 0.79, false); // cornice/trim course 2
    B(M.signalHousing, PX-8.83, 13.88, PZ-59.41, 2.54, 2.94, 1.65, 0.00, false);
    B(M.steel, PX-4.20, 21.74, PZ-61.24, 5.83, 0.92, 0.38, 0.39, false);
    B(M.signalHousing, PX+4.07, 23.37, PZ-54.85, 0.37, 3.58, 0.76, 0.79, false);
    B(M.steel, PX+13.55, 11.80, PZ-58.31, 5.89, 4.67, 5.76, 1.57, false); // railing baluster panel 2
    B(M.signalHousing, PX-19.25, 26.05, PZ-57.40, 4.48, 0.57, 1.63, 0.00, false);
    B(M.steel, PX-34.94, 3.65, PZ-59.86, 2.97, 10.39, 4.93, 0.00, false);
    B(M.signalHousing, PX-28.53, 7.66, PZ-60.75, 6.16, 2.59, 6.63, 0.00, false);
    B(M.steel, PX+30.05, 5.24, PZ-56.33, 5.91, 1.17, 6.43, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+30.05, 5.84, PZ-56.33, 5.32, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-13.69, 3.49, PZ-55.06, 0.86, 2.71, 5.97, 0.79, false);
    B(M.steel, PX-5.47, 11.85, PZ-55.84, 2.80, 1.05, 5.41, 0.39, false);
    B(M.signalHousing, PX-28.32, 2.36, PZ-60.74, 2.62, 0.81, 1.82, 0.39, false);
    B(M.steel, PX-5.89, 25.30, PZ-60.08, 4.28, 1.79, 5.98, 0.79, false); // cornice/trim course 3
    B(M.signalHousing, PX-3.62, 9.53, PZ-57.91, 4.53, 2.09, 1.62, 0.00, false);
    B(M.steel, PX-33.92, 15.90, PZ-61.18, 1.50, 4.47, 2.74, 0.39, false);
    B(M.signalHousing, PX-12.65, 0.84, PZ-60.40, 4.94, 2.96, 4.40, 0.00, false);
    B(M.steel, PX-12.66, 13.21, PZ-61.37, 2.25, 0.39, 0.46, 0.39, false); // railing baluster panel 3
    B(M.signalHousing, PX-24.30, 25.20, PZ-55.00, 6.50, 2.95, 1.28, 0.00, false);
    B(M.steel, PX+28.22, 8.62, PZ-59.01, 8.39, 3.26, 1.56, 0.79, false);
    B(M.signalHousing, PX+20.34, 13.17, PZ-60.30, 2.86, 2.59, 1.35, 0.00, false);
    B(M.steel, PX+23.26, 25.04, PZ-56.33, 6.07, 4.48, 2.79, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX+23.26, 25.64, PZ-56.33, 5.46, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-14.69, 15.26, PZ-56.99, 1.90, 7.12, 10.49, 0.00, false);
    B(M.steel, PX+11.02, 4.80, PZ-56.95, 4.84, 4.33, 1.35, 1.57, true, { kind: 'masts' });
    B(M.signalHousing, PX-18.49, 4.36, PZ-57.13, 2.61, 4.74, 0.32, 1.57, false);
    B(M.steel, PX-18.60, 24.06, PZ-55.09, 2.99, 2.99, 3.31, 0.39, false); // cornice/trim course 4
    B(M.signalHousing, PX+2.55, 23.61, PZ-58.28, 13.99, 2.56, 0.67, 0.00, false);
    B(M.steel, PX-6.64, 13.53, PZ-58.77, 2.72, 9.93, 1.54, 0.00, false);
    B(M.signalHousing, PX-30.32, 24.67, PZ-56.25, 4.98, 0.80, 0.92, 0.79, false);
    B(M.steel, PX-30.29, 22.22, PZ-58.39, 4.49, 2.01, 6.71, 0.79, false); // railing baluster panel 4
    B(M.signalHousing, PX-3.06, 13.25, PZ-57.28, 1.35, 4.42, 4.84, 1.57, false);
    C(M.steel, PX-15.02, 5.26, PZ-58.55, 4.22, 13.61, true); // pipe/column 0
    C(M.neonPurple, PX+1.89, 21.93, PZ-56.43, 2.15, 6.65, false);
    C(M.steel, PX+13.85, 20.46, PZ-61.16, 0.78, 7.91, false);
    C(M.neonPurple, PX-27.63, 6.69, PZ-55.71, 0.27, 7.95, false);
    C(M.steel, PX+30.39, 11.26, PZ-59.81, 4.80, 6.26, false);
    C(M.neonPurple, PX+16.11, 8.76, PZ-59.44, 1.94, 1.35, false);
    C(M.steel, PX-28.40, 6.01, PZ-57.81, 0.47, 3.99, false);
    C(M.neonPurple, PX+2.86, 21.70, PZ-56.25, 0.68, 7.07, false);
    C(M.steel, PX+33.60, 11.60, PZ-60.65, 5.65, 3.98, false); // pipe/column 8
    C(M.neonPurple, PX+29.04, 11.50, PZ-54.52, 2.39, 1.02, false);
    C(M.steel, PX+29.07, 15.11, PZ-58.33, 2.43, 1.59, false);
    C(M.neonPurple, PX+25.19, 5.54, PZ-56.42, 1.07, 8.37, false);
    C(M.steel, PX-0.19, 9.23, PZ-58.74, 0.30, 18.80, false);
    C(M.neonPurple, PX+6.11, 13.32, PZ-58.97, 0.87, 5.03, false);
    C(M.steel, PX-22.41, 14.94, PZ-57.98, 2.28, 8.47, false);
    C(M.neonPurple, PX+6.69, 6.70, PZ-61.60, 1.98, 6.33, false);
    C(M.steel, PX+33.22, 23.21, PZ-56.51, 4.41, 2.62, false); // pipe/column 16
    C(M.neonPurple, PX+0.64, 8.12, PZ-56.57, 1.79, 7.43, false);
    C(M.steel, PX-6.96, 11.21, PZ-54.34, 2.36, 2.22, false);
    C(M.neonPurple, PX+28.64, 11.54, PZ-60.03, 2.28, 1.54, true);
    C(M.steel, PX-31.22, 1.41, PZ-59.46, 0.59, 2.25, false);
    C(M.neonPurple, PX-30.86, 2.38, PZ-60.91, 1.45, 2.06, false);
    C(M.steel, PX-34.11, 0.57, PZ-61.48, 1.80, 3.76, false);
    C(M.neonPurple, PX+9.00, 19.07, PZ-61.73, 1.49, 1.77, false);
    C(M.steel, PX-6.83, 17.46, PZ-58.44, 2.05, 14.64, false); // pipe/column 24
    C(M.neonPurple, PX-32.92, 5.61, PZ-57.97, 0.76, 4.93, false);
    C(M.steel, PX+33.46, 17.03, PZ-59.36, 0.71, 7.66, false);
    C(M.neonPurple, PX-14.44, 2.28, PZ-60.42, 1.66, 5.36, false);
    C(M.steel, PX+31.92, 2.30, PZ-61.60, 1.92, 4.08, false);
    C(M.neonPurple, PX-26.46, 23.53, PZ-58.70, 2.28, 8.67, false);
    _beacons.push(S(M.neonPurple, PX-7.47, 6.29, PZ-59.93, 2.80, 2.80, 2.80));
    _beacons.push(S(M.lampGlow, PX-21.92, 3.49, PZ-58.43, 2.01, 2.01, 2.01));
    _beacons.push(S(M.neonPurple, PX-21.00, 15.32, PZ-55.59, 2.05, 2.05, 2.05));
    _beacons.push(S(M.lampGlow, PX-11.84, 22.93, PZ-55.40, 1.19, 1.19, 1.19));
    _beacons.push(S(M.neonPurple, PX-9.09, 7.75, PZ-58.25, 2.11, 2.11, 2.11));
    _beacons.push(S(M.lampGlow, PX+18.53, 10.73, PZ-60.72, 0.41, 0.41, 0.41));
    _beacons.push(S(M.neonPurple, PX+12.92, 5.95, PZ-56.92, 0.97, 0.97, 0.97));
    _beacons.push(S(M.lampGlow, PX+2.47, 25.96, PZ-59.95, 1.14, 1.14, 1.14));
    _beacons.push(S(M.neonPurple, PX-21.20, 19.30, PZ-55.42, 2.52, 2.52, 2.52));
    _beacons.push(S(M.lampGlow, PX-12.54, 19.84, PZ-60.09, 2.42, 2.42, 2.42));
    _beacons.push(S(M.neonPurple, PX+26.62, 26.78, PZ-60.28, 1.56, 1.56, 1.56));
    _beacons.push(S(M.lampGlow, PX-16.46, 18.56, PZ-57.60, 1.77, 1.77, 1.77));
  }
  function crawlerway() {
    // Crawlerway slabs + edge curbs � anchor offset (0,84), 84 boxes / 6 cyls / 0 spheres.
    B(M.asphalt, PX+32.05, 6.28, PZ+89.48, 1.92, 0.27, 4.02, 0.00, true, { kind: 'crawler' }); // cornice/trim course 0
    B(M.concrete, PX+41.24, 7.69, PZ+88.38, 5.93, 2.95, 4.44, 0.79, false);
    B(M.sidewalk, PX+32.55, 9.75, PZ+79.77, 6.68, 1.81, 1.06, 0.00, false);
    B(M.laneDash, PX-1.40, 7.05, PZ+87.67, 4.66, 4.15, 2.62, 1.57, false);
    B(M.asphalt, PX-9.33, 14.66, PZ+87.95, 0.89, 3.37, 5.07, 0.00, false); // railing baluster panel 0
    B(M.concrete, PX-2.29, 24.17, PZ+82.60, 5.00, 10.81, 4.37, 0.00, false);
    B(M.sidewalk, PX+22.84, 21.05, PZ+87.12, 1.12, 2.33, 3.28, 0.00, false);
    B(M.laneDash, PX-18.64, 9.50, PZ+84.13, 1.38, 0.59, 5.82, 0.79, false);
    B(M.asphalt, PX-10.70, 17.67, PZ+83.85, 5.70, 0.72, 1.62, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX-10.70, 18.27, PZ+83.85, 5.13, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+22.13, 24.34, PZ+86.48, 3.10, 0.29, 6.93, 0.00, false);
    B(M.sidewalk, PX+35.46, 4.54, PZ+85.26, 5.44, 5.08, 4.75, 0.79, false);
    B(M.laneDash, PX+36.89, 10.46, PZ+78.99, 5.41, 0.40, 0.65, 1.57, false);
    B(M.asphalt, PX-38.64, 6.91, PZ+90.08, 0.34, 1.51, 6.63, 0.00, false); // cornice/trim course 1
    B(M.concrete, PX-13.41, 9.78, PZ+78.05, 2.83, 1.97, 3.42, 0.79, false);
    B(M.sidewalk, PX+17.45, 7.92, PZ+78.78, 8.28, 1.74, 3.35, 0.79, false);
    B(M.laneDash, PX-26.66, 5.36, PZ+77.30, 3.76, 9.88, 4.84, 0.00, false);
    B(M.asphalt, PX+0.91, 9.72, PZ+81.52, 2.17, 1.89, 1.61, 0.00, false); // railing baluster panel 1
    B(M.concrete, PX-9.20, 5.33, PZ+86.76, 4.32, 4.43, 2.88, 1.57, false);
    B(M.sidewalk, PX-33.76, 7.42, PZ+80.08, 0.77, 2.87, 1.17, 0.00, false);
    B(M.laneDash, PX+19.70, 22.78, PZ+81.02, 6.53, 3.22, 4.26, 0.00, false);
    B(M.asphalt, PX-31.32, 13.97, PZ+87.59, 6.13, 0.82, 0.94, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-31.32, 14.57, PZ+87.59, 5.52, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-29.71, 25.05, PZ+78.36, 4.95, 4.38, 1.54, 0.00, false);
    B(M.sidewalk, PX-39.73, 19.60, PZ+78.39, 5.22, 4.31, 5.15, 0.00, false);
    B(M.laneDash, PX+32.02, 7.76, PZ+77.26, 3.68, 1.30, 5.19, 1.57, true, { kind: 'crawler' });
    B(M.asphalt, PX+24.60, 11.37, PZ+84.29, 3.36, 2.80, 6.34, 0.39, false); // cornice/trim course 2
    B(M.concrete, PX+6.57, 23.16, PZ+84.47, 4.27, 5.88, 2.90, 1.57, false);
    B(M.sidewalk, PX+4.79, 4.07, PZ+87.48, 5.62, 0.50, 3.18, 1.57, false);
    B(M.laneDash, PX-15.75, 1.06, PZ+88.15, 4.61, 1.53, 4.70, 0.00, false);
    B(M.asphalt, PX-28.76, 26.17, PZ+84.86, 3.05, 4.33, 0.72, 0.79, false); // railing baluster panel 2
    B(M.concrete, PX+3.48, 21.10, PZ+77.50, 0.66, 1.18, 6.31, 0.00, false);
    B(M.sidewalk, PX+19.42, 7.52, PZ+78.52, 2.88, 5.95, 6.41, 0.00, false);
    B(M.laneDash, PX-13.18, 24.33, PZ+77.48, 4.60, 4.08, 5.33, 0.00, false);
    B(M.asphalt, PX+3.78, 23.91, PZ+79.85, 0.63, 2.50, 5.49, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+3.78, 24.51, PZ+79.85, 0.57, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-8.83, 8.14, PZ+80.38, 0.45, 0.88, 1.55, 0.00, false);
    B(M.sidewalk, PX+18.42, 1.16, PZ+83.13, 0.81, 2.52, 0.95, 0.00, false);
    B(M.laneDash, PX-18.14, 15.19, PZ+79.73, 5.23, 8.27, 4.92, 1.57, false);
    B(M.asphalt, PX-42.52, 1.27, PZ+77.57, 4.74, 4.27, 10.75, 0.39, false); // cornice/trim course 3
    B(M.concrete, PX+10.97, 17.76, PZ+81.87, 2.17, 0.29, 3.23, 0.39, false);
    B(M.sidewalk, PX+33.20, 23.82, PZ+82.89, 3.06, 2.38, 5.34, 0.39, false);
    B(M.laneDash, PX-4.64, 15.66, PZ+85.62, 3.05, 4.44, 2.96, 1.57, false);
    B(M.asphalt, PX+43.20, 9.55, PZ+83.79, 6.74, 6.20, 2.13, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX+10.54, 10.54, PZ+86.22, 4.66, 0.68, 1.49, 1.57, false);
    B(M.sidewalk, PX-38.12, 0.66, PZ+80.40, 6.57, 1.92, 5.65, 0.00, false);
    B(M.laneDash, PX+1.98, 17.18, PZ+81.74, 5.17, 4.72, 0.95, 0.00, false);
    B(M.asphalt, PX-15.29, 24.34, PZ+90.89, 0.73, 1.77, 4.59, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-15.29, 24.94, PZ+90.89, 0.66, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-24.48, 15.22, PZ+86.99, 1.87, 9.01, 3.20, 0.39, false);
    B(M.sidewalk, PX-14.57, 18.31, PZ+87.24, 6.59, 3.20, 2.65, 0.00, true, { kind: 'crawler' });
    B(M.laneDash, PX+26.50, 7.12, PZ+88.20, 3.17, 1.79, 4.09, 1.57, false);
    B(M.asphalt, PX-8.13, 9.18, PZ+78.75, 1.18, 4.43, 0.33, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX+11.69, 12.10, PZ+83.57, 12.47, 1.32, 2.73, 0.00, false);
    B(M.sidewalk, PX-12.40, 5.71, PZ+87.32, 5.94, 7.04, 1.73, 0.39, false);
    B(M.laneDash, PX-0.35, 11.64, PZ+82.76, 3.18, 2.34, 5.34, 0.00, false);
    B(M.asphalt, PX-19.18, 22.85, PZ+89.14, 1.94, 1.85, 4.55, 0.39, false); // railing baluster panel 4
    B(M.concrete, PX-35.28, 9.41, PZ+85.99, 2.19, 2.21, 2.62, 0.00, false);
    B(M.sidewalk, PX+29.23, 25.13, PZ+89.43, 0.34, 1.67, 9.39, 1.57, false);
    B(M.laneDash, PX+11.79, 23.22, PZ+77.17, 0.83, 6.35, 4.54, 0.00, false);
    B(M.asphalt, PX+27.11, 1.00, PZ+84.78, 3.35, 1.72, 3.24, 1.57, false); // signage frame / fascia 4
    B(M.neonCyan, PX+27.11, 1.60, PZ+84.78, 3.02, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+8.90, 1.14, PZ+88.06, 1.36, 2.80, 3.02, 1.57, false);
    B(M.sidewalk, PX+26.94, 1.47, PZ+88.64, 4.48, 2.50, 1.09, 0.00, false);
    B(M.laneDash, PX+33.66, 2.82, PZ+81.37, 2.25, 3.43, 3.45, 0.00, false);
    B(M.asphalt, PX+38.96, 24.57, PZ+78.14, 2.74, 2.64, 5.47, 0.39, false); // cornice/trim course 5
    B(M.concrete, PX+35.73, 20.32, PZ+84.28, 2.66, 2.62, 5.49, 0.00, false);
    B(M.sidewalk, PX+16.18, 6.01, PZ+88.33, 6.68, 1.16, 2.84, 0.00, false);
    B(M.laneDash, PX-25.57, 25.08, PZ+83.33, 13.95, 4.37, 4.72, 0.00, false);
    B(M.asphalt, PX+23.59, 8.15, PZ+83.43, 4.42, 4.60, 0.48, 0.00, false); // railing baluster panel 5
    B(M.concrete, PX+10.52, 7.12, PZ+86.39, 2.81, 0.64, 4.83, 1.57, false);
    B(M.sidewalk, PX+40.41, 11.52, PZ+87.34, 4.77, 2.47, 4.14, 0.00, false);
    B(M.laneDash, PX-7.87, 24.25, PZ+82.33, 5.09, 3.91, 2.98, 0.00, false);
    B(M.asphalt, PX+26.08, 23.74, PZ+77.99, 4.09, 2.32, 2.86, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX+26.08, 24.34, PZ+77.99, 3.68, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+17.93, 18.04, PZ+80.87, 3.15, 2.72, 1.94, 1.57, true, { kind: 'crawler' });
    B(M.sidewalk, PX-13.51, 19.79, PZ+84.13, 13.33, 3.27, 6.27, 0.79, false);
    B(M.laneDash, PX-6.65, 12.72, PZ+78.99, 4.22, 4.06, 6.16, 0.79, false);
    B(M.asphalt, PX-36.05, 1.04, PZ+77.52, 6.19, 1.05, 3.44, 0.00, false); // cornice/trim course 6
    B(M.concrete, PX-6.84, 3.34, PZ+90.77, 4.84, 3.46, 1.15, 0.39, false);
    B(M.sidewalk, PX-17.06, 0.59, PZ+77.48, 3.14, 1.90, 2.63, 0.00, false);
    B(M.laneDash, PX+10.97, 24.71, PZ+79.48, 2.50, 10.63, 5.41, 0.00, false);
    B(M.asphalt, PX-3.63, 19.12, PZ+81.54, 5.56, 2.13, 4.69, 1.57, false); // railing baluster panel 6
    B(M.concrete, PX-9.83, 5.16, PZ+82.34, 12.41, 0.76, 6.48, 0.00, false);
    B(M.sidewalk, PX-25.05, 21.83, PZ+83.63, 5.54, 1.56, 1.31, 1.57, false);
    B(M.laneDash, PX+6.66, 23.35, PZ+88.35, 0.73, 4.07, 3.91, 0.79, false);
    B(M.asphalt, PX+33.11, 9.81, PZ+90.51, 2.97, 4.16, 2.87, 1.57, false); // signage frame / fascia 6
    B(M.neonCyan, PX+33.11, 10.41, PZ+90.51, 2.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+37.16, 26.39, PZ+78.28, 3.67, 3.75, 1.11, 0.00, false);
    B(M.sidewalk, PX+5.66, 15.00, PZ+83.78, 4.45, 3.69, 5.01, 0.00, false);
    B(M.laneDash, PX-24.00, 3.00, PZ+89.10, 3.51, 2.13, 5.93, 0.00, false);
    C(M.laneDash, PX-13.16, 16.76, PZ+82.06, 0.68, 10.21, true); // pipe/column 0
    C(M.laneDash, PX+0.74, 15.94, PZ+89.51, 2.28, 8.74, false);
    C(M.laneDash, PX-15.10, 3.85, PZ+78.70, 1.99, 3.84, false);
    C(M.laneDash, PX-37.97, 8.94, PZ+81.60, 1.56, 1.98, false);
    C(M.laneDash, PX+28.73, 12.75, PZ+89.59, 2.16, 5.88, false);
    C(M.laneDash, PX-38.25, 7.19, PZ+90.38, 1.89, 5.15, false);
  }
  function controlBunker() {
    // Launch control bunker + glazing band � anchor offset (-78,8), 96 boxes / 14 cyls / 6 spheres.
    B(M.concrete, PX-74.10, 15.57, PZ+11.98, 11.32, 4.15, 7.08, 0.39, true, { kind: 'bunker' }); // cornice/trim course 0
    B(M.pentagonWall, PX-73.76, 6.06, PZ+15.27, 1.75, 4.21, 5.44, 0.79, false);
    B(M.glassDark, PX-66.44, 4.14, PZ+3.48, 5.97, 4.36, 5.54, 0.39, false);
    B(M.marbleDark, PX-76.88, 21.05, PZ-0.87, 0.72, 1.89, 1.84, 0.00, false);
    B(M.concrete, PX-74.08, 5.09, PZ+14.23, 2.63, 3.61, 5.74, 0.00, false); // railing baluster panel 0
    B(M.pentagonWall, PX-81.45, 12.58, PZ+7.30, 2.47, 8.23, 3.98, 1.57, false);
    B(M.glassDark, PX-65.05, 23.24, PZ+16.03, 3.40, 2.24, 2.60, 1.57, false);
    B(M.marbleDark, PX-68.85, 4.49, PZ+13.47, 1.42, 4.02, 1.13, 1.57, false);
    B(M.concrete, PX-85.34, 12.01, PZ+3.55, 5.30, 1.74, 4.86, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-85.34, 12.61, PZ+3.55, 4.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-88.64, 5.93, PZ+6.14, 3.96, 3.56, 7.57, 0.00, false);
    B(M.glassDark, PX-67.20, 11.19, PZ+13.92, 4.29, 7.40, 5.69, 0.00, false);
    B(M.marbleDark, PX-75.54, 8.69, PZ+11.41, 0.51, 1.58, 5.75, 0.39, false);
    B(M.concrete, PX-80.46, 9.72, PZ+4.13, 5.18, 1.09, 4.88, 0.00, false); // cornice/trim course 1
    B(M.pentagonWall, PX-77.34, 14.69, PZ+0.05, 2.17, 1.88, 1.83, 0.00, false);
    B(M.glassDark, PX-88.49, 25.91, PZ+6.75, 6.64, 1.47, 5.54, 0.00, false);
    B(M.marbleDark, PX-68.71, 8.59, PZ+12.00, 0.38, 7.08, 5.58, 1.57, false);
    B(M.concrete, PX-77.93, 16.10, PZ+10.96, 5.06, 3.96, 2.83, 0.00, false); // railing baluster panel 1
    B(M.pentagonWall, PX-68.27, 11.26, PZ+4.68, 3.13, 0.55, 2.88, 0.79, false);
    B(M.glassDark, PX-70.17, 3.06, PZ+6.88, 6.61, 3.13, 1.39, 0.00, false);
    B(M.marbleDark, PX-87.06, 11.70, PZ+11.62, 3.81, 1.45, 6.35, 0.00, false);
    B(M.concrete, PX-85.57, 1.67, PZ-0.65, 3.03, 2.09, 5.57, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX-85.57, 2.27, PZ-0.65, 2.73, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-89.85, 15.10, PZ+5.06, 6.69, 3.89, 4.50, 0.00, false);
    B(M.glassDark, PX-69.14, 7.91, PZ+10.92, 3.51, 1.63, 4.02, 0.00, false);
    B(M.marbleDark, PX-70.53, 4.11, PZ+7.79, 6.80, 1.81, 5.46, 0.79, true, { kind: 'bunker' });
    B(M.concrete, PX-65.20, 7.85, PZ+7.35, 5.74, 2.79, 3.84, 0.00, false); // cornice/trim course 2
    B(M.pentagonWall, PX-83.13, 7.72, PZ+17.99, 6.72, 4.40, 1.94, 0.00, false);
    B(M.glassDark, PX-89.35, 11.71, PZ+17.59, 2.77, 3.57, 4.69, 0.00, false);
    B(M.marbleDark, PX-83.46, 20.96, PZ+1.42, 1.96, 4.08, 1.82, 0.00, false);
    B(M.concrete, PX-65.09, 24.45, PZ+1.06, 12.34, 4.45, 1.82, 0.79, false); // railing baluster panel 2
    B(M.pentagonWall, PX-66.25, 12.57, PZ+9.90, 0.49, 4.49, 2.68, 0.79, false);
    B(M.glassDark, PX-81.69, 16.86, PZ+10.27, 0.56, 5.53, 5.39, 0.00, false);
    B(M.marbleDark, PX-69.50, 23.25, PZ+13.98, 4.88, 2.18, 6.15, 0.00, false);
    B(M.concrete, PX-84.45, 12.25, PZ+9.76, 5.62, 0.40, 4.39, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-84.45, 12.85, PZ+9.76, 5.06, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-74.71, 18.90, PZ+13.66, 3.59, 2.16, 2.15, 0.00, false);
    B(M.glassDark, PX-77.30, 22.11, PZ+12.44, 4.31, 1.39, 2.43, 1.57, false);
    B(M.marbleDark, PX-71.82, 16.22, PZ+4.83, 4.94, 10.68, 6.07, 1.57, false);
    B(M.concrete, PX-70.42, 22.39, PZ+4.36, 1.03, 4.10, 12.22, 0.79, false); // cornice/trim course 3
    B(M.pentagonWall, PX-86.87, 22.15, PZ+16.22, 6.57, 1.87, 3.07, 0.00, false);
    B(M.glassDark, PX-88.31, 12.00, PZ+17.18, 6.45, 0.61, 5.62, 0.79, false);
    B(M.marbleDark, PX-80.82, 25.68, PZ+11.96, 3.11, 4.42, 2.26, 0.00, false);
    B(M.concrete, PX-84.75, 5.62, PZ+3.82, 2.03, 1.49, 2.13, 0.00, false); // railing baluster panel 3
    B(M.pentagonWall, PX-74.57, 21.56, PZ+6.59, 4.90, 4.50, 3.89, 1.57, false);
    B(M.glassDark, PX-67.91, 9.69, PZ+17.00, 14.03, 3.05, 1.51, 0.39, false);
    B(M.marbleDark, PX-72.11, 21.63, PZ+1.61, 4.16, 2.55, 5.93, 0.39, false);
    B(M.concrete, PX-87.65, 4.28, PZ+0.70, 4.67, 4.58, 5.88, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-87.65, 4.88, PZ+0.70, 4.20, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-69.34, 16.35, PZ+2.63, 3.69, 3.46, 0.75, 0.39, false);
    B(M.glassDark, PX-79.77, 11.88, PZ-0.96, 3.42, 3.28, 5.17, 0.00, true, { kind: 'bunker' });
    B(M.marbleDark, PX-78.94, 4.92, PZ+15.59, 0.59, 1.30, 6.26, 0.79, false);
    B(M.concrete, PX-78.64, 26.31, PZ+15.03, 0.45, 1.96, 2.73, 0.00, false); // cornice/trim course 4
    B(M.pentagonWall, PX-83.83, 0.95, PZ+17.86, 7.88, 2.67, 3.04, 0.00, false);
    B(M.glassDark, PX-69.75, 4.19, PZ+4.44, 2.10, 5.92, 0.34, 0.39, false);
    B(M.marbleDark, PX-90.82, 1.39, PZ+17.97, 5.99, 4.36, 1.11, 1.57, false);
    B(M.concrete, PX-67.23, 24.60, PZ+12.18, 6.60, 2.25, 5.93, 0.00, false); // railing baluster panel 4
    B(M.pentagonWall, PX-77.82, 11.06, PZ+6.04, 4.93, 3.91, 1.79, 0.39, false);
    B(M.glassDark, PX-89.32, 5.47, PZ+16.38, 3.48, 2.88, 5.50, 0.00, false);
    B(M.marbleDark, PX-73.16, 10.85, PZ+3.14, 4.86, 8.76, 1.57, 0.00, false);
    B(M.concrete, PX-88.89, 6.62, PZ+10.70, 13.07, 1.65, 4.56, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-88.89, 7.22, PZ+10.70, 11.76, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-68.22, 8.75, PZ+7.18, 2.43, 3.87, 3.24, 0.00, false);
    B(M.glassDark, PX-78.48, 12.66, PZ+17.44, 5.16, 1.99, 6.03, 0.39, false);
    B(M.marbleDark, PX-86.36, 3.49, PZ-0.56, 6.71, 4.10, 0.50, 0.00, false);
    B(M.concrete, PX-68.87, 5.18, PZ+13.37, 1.23, 5.60, 3.27, 0.79, false); // cornice/trim course 5
    B(M.pentagonWall, PX-78.26, 12.79, PZ+17.70, 1.93, 2.81, 2.79, 0.00, false);
    B(M.glassDark, PX-84.99, 22.71, PZ+17.31, 2.29, 2.66, 0.73, 0.39, false);
    B(M.marbleDark, PX-84.85, 8.04, PZ+15.14, 1.96, 4.75, 6.32, 0.00, false);
    B(M.concrete, PX-90.34, 3.77, PZ+14.83, 4.44, 1.42, 5.45, 0.79, false); // railing baluster panel 5
    B(M.pentagonWall, PX-80.36, 22.98, PZ+11.26, 1.72, 1.53, 0.50, 0.00, false);
    B(M.glassDark, PX-79.64, 13.09, PZ+11.89, 5.12, 2.93, 3.14, 0.00, false);
    B(M.marbleDark, PX-76.93, 21.49, PZ+17.41, 1.03, 1.56, 4.97, 0.00, false);
    B(M.concrete, PX-88.89, 7.62, PZ+15.37, 0.65, 3.22, 2.03, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX-88.89, 8.22, PZ+15.37, 0.59, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-88.56, 9.49, PZ+14.92, 6.36, 3.84, 5.77, 1.57, true, { kind: 'bunker' });
    B(M.glassDark, PX-72.42, 1.40, PZ+4.43, 10.34, 5.02, 1.04, 0.00, false);
    B(M.marbleDark, PX-76.64, 11.49, PZ+12.21, 2.84, 2.02, 4.27, 0.79, false);
    B(M.concrete, PX-87.71, 3.20, PZ+4.03, 5.69, 1.61, 12.19, 0.00, false); // cornice/trim course 6
    B(M.pentagonWall, PX-75.97, 17.00, PZ+3.33, 3.39, 1.61, 5.53, 0.39, false);
    B(M.glassDark, PX-72.73, 2.61, PZ+12.63, 3.82, 2.41, 1.68, 0.00, false);
    B(M.marbleDark, PX-67.51, 22.55, PZ+10.53, 1.48, 1.27, 2.29, 1.57, false);
    B(M.concrete, PX-75.01, 15.48, PZ+2.83, 0.73, 0.54, 2.78, 0.39, false); // railing baluster panel 6
    B(M.pentagonWall, PX-79.51, 7.24, PZ+7.33, 3.41, 3.38, 4.28, 0.79, false);
    B(M.glassDark, PX-83.02, 2.43, PZ+15.68, 5.60, 1.88, 6.04, 0.00, false);
    B(M.marbleDark, PX-77.41, 7.95, PZ+4.48, 1.98, 1.64, 6.38, 1.57, false);
    B(M.concrete, PX-74.16, 6.60, PZ+7.26, 3.94, 0.76, 4.88, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-74.16, 7.20, PZ+7.26, 3.55, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-89.61, 19.09, PZ+7.42, 4.87, 3.17, 6.10, 0.39, false);
    B(M.glassDark, PX-78.90, 1.67, PZ+16.37, 0.81, 2.58, 2.83, 1.57, false);
    B(M.marbleDark, PX-74.62, 22.68, PZ-0.53, 4.64, 4.38, 2.61, 0.00, false);
    B(M.concrete, PX-73.82, 21.31, PZ+14.63, 10.07, 2.41, 0.40, 0.00, false); // cornice/trim course 7
    B(M.pentagonWall, PX-75.93, 6.97, PZ+1.80, 5.08, 5.74, 3.07, 0.39, false);
    B(M.glassDark, PX-86.48, 21.69, PZ+17.07, 2.37, 1.02, 3.44, 0.39, false);
    B(M.marbleDark, PX-80.99, 5.28, PZ+12.57, 6.71, 0.35, 3.71, 0.00, false);
    B(M.concrete, PX-86.21, 5.73, PZ+16.84, 4.38, 1.49, 3.96, 0.00, false); // railing baluster panel 7
    B(M.pentagonWall, PX-82.92, 2.98, PZ+14.65, 3.59, 3.49, 5.98, 0.79, false);
    B(M.glassDark, PX-81.02, 21.60, PZ+12.91, 5.74, 3.73, 8.64, 0.00, false);
    B(M.marbleDark, PX-86.54, 10.75, PZ+7.18, 10.69, 4.34, 5.19, 0.39, false);
    B(M.concrete, PX-86.25, 6.98, PZ+6.27, 3.06, 1.32, 6.56, 0.39, true, { kind: 'bunker' }); // signage frame / fascia 7
    B(M.neonCyan, PX-86.25, 7.58, PZ+6.27, 2.75, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.pentagonWall, PX-79.00, 14.44, PZ+2.38, 2.56, 1.20, 4.75, 0.39, false);
    B(M.glassDark, PX-69.91, 12.26, PZ+15.57, 4.67, 2.75, 0.47, 0.00, false);
    B(M.marbleDark, PX-69.75, 15.56, PZ-1.50, 3.88, 8.36, 5.38, 0.79, false);
    C(M.steel, PX-73.37, 10.80, PZ+10.07, 0.84, 18.37, true); // pipe/column 0
    C(M.signalHousing, PX-66.91, 0.80, PZ+5.33, 1.15, 1.39, false);
    C(M.steel, PX-78.66, 3.62, PZ-0.75, 0.57, 7.99, false);
    C(M.signalHousing, PX-68.91, 23.00, PZ+7.98, 1.36, 4.44, false);
    C(M.steel, PX-89.25, 16.25, PZ+9.47, 1.93, 8.55, false);
    C(M.signalHousing, PX-72.62, 0.93, PZ+3.43, 0.36, 2.00, false);
    C(M.steel, PX-90.86, 24.16, PZ+9.95, 0.40, 15.47, false);
    C(M.signalHousing, PX-85.17, 21.97, PZ+12.75, 2.04, 4.38, false);
    C(M.steel, PX-86.79, 7.80, PZ+14.03, 4.20, 3.67, false); // pipe/column 8
    C(M.signalHousing, PX-67.49, 14.69, PZ+15.81, 1.48, 1.55, false);
    C(M.steel, PX-68.86, 18.69, PZ+3.04, 1.99, 9.14, false);
    C(M.signalHousing, PX-81.14, 1.44, PZ-1.44, 0.98, 1.11, false);
    C(M.steel, PX-82.82, 8.86, PZ+7.68, 1.66, 19.67, false);
    C(M.signalHousing, PX-67.80, 13.14, PZ+2.22, 1.41, 3.88, false);
    _holo.push(S(M.winCyan, PX-71.02, 3.66, PZ+11.86, 1.85, 1.85, 1.85));
    _holo.push(S(M.winCyan, PX-68.00, 24.29, PZ+5.25, 1.72, 1.72, 1.72));
    _holo.push(S(M.winCyan, PX-75.67, 8.53, PZ+13.97, 1.35, 1.35, 1.35));
    _holo.push(S(M.winCyan, PX-70.60, 22.48, PZ+13.85, 0.53, 0.53, 0.53));
    _holo.push(S(M.winCyan, PX-82.50, 3.11, PZ+0.58, 0.96, 0.96, 0.96));
    _holo.push(S(M.winCyan, PX-72.76, 20.65, PZ+5.52, 0.83, 0.83, 0.83));
  }
  function guardPosts() {
    // Gate guard posts x4 + barriers � anchor offset (-40,96), 72 boxes / 24 cyls / 4 spheres.
    B(M.concrete, PX-28.41, 1.28, PZ+96.53, 13.61, 10.77, 5.86, 1.57, true, { kind: 'guard' }); // cornice/trim course 0
    B(M.steel, PX-31.79, 25.83, PZ+92.80, 3.35, 2.95, 3.21, 0.00, false);
    B(M.neonOrange, PX-13.62, 2.00, PZ+98.86, 3.86, 1.68, 3.70, 0.00, false);
    B(M.glassDark, PX-23.03, 21.48, PZ+94.97, 1.52, 3.21, 1.43, 0.79, false);
    B(M.concrete, PX-56.65, 19.40, PZ+94.79, 0.77, 3.51, 6.55, 0.00, false); // railing baluster panel 0
    B(M.steel, PX-36.22, 21.17, PZ+95.04, 3.04, 2.20, 0.69, 0.39, false);
    B(M.neonOrange, PX-41.90, 6.14, PZ+91.54, 5.35, 3.06, 2.93, 0.00, false);
    B(M.glassDark, PX-78.41, 24.70, PZ+96.78, 8.59, 3.30, 3.23, 0.79, false);
    B(M.concrete, PX-68.57, 12.30, PZ+99.28, 0.85, 1.83, 4.59, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-68.57, 12.90, PZ+99.28, 0.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-45.22, 8.93, PZ+98.46, 4.80, 1.46, 11.97, 0.00, false);
    B(M.neonOrange, PX-7.80, 15.54, PZ+95.67, 2.24, 5.78, 3.49, 0.00, false);
    B(M.glassDark, PX-41.13, 13.37, PZ+100.28, 3.14, 4.24, 6.60, 0.00, false);
    B(M.concrete, PX-12.02, 24.51, PZ+100.44, 6.59, 3.49, 5.46, 0.00, false); // cornice/trim course 1
    B(M.steel, PX-51.69, 23.81, PZ+94.29, 0.83, 4.60, 2.48, 0.39, false);
    B(M.neonOrange, PX-20.72, 1.01, PZ+97.02, 8.93, 1.22, 2.59, 0.79, false);
    B(M.glassDark, PX-79.30, 18.82, PZ+91.59, 5.36, 5.34, 2.10, 0.00, false);
    B(M.concrete, PX-62.84, 5.58, PZ+95.26, 6.03, 4.22, 3.27, 0.39, false); // railing baluster panel 1
    B(M.steel, PX-31.71, 19.96, PZ+96.84, 5.11, 4.53, 0.51, 1.57, false);
    B(M.neonOrange, PX-43.38, 19.27, PZ+93.63, 1.77, 3.11, 8.38, 0.00, false);
    B(M.glassDark, PX-41.23, 3.66, PZ+91.16, 5.68, 2.80, 5.82, 0.79, false);
    B(M.concrete, PX-46.31, 5.79, PZ+91.45, 6.12, 10.30, 5.61, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX-46.31, 6.39, PZ+91.45, 5.51, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-3.41, 20.96, PZ+96.48, 7.96, 3.72, 5.42, 0.39, false);
    B(M.neonOrange, PX-58.38, 20.99, PZ+99.86, 1.84, 1.40, 3.25, 0.39, false);
    B(M.glassDark, PX-63.38, 4.58, PZ+94.75, 0.55, 2.17, 6.13, 0.00, true, { kind: 'guard' });
    B(M.concrete, PX-39.01, 21.13, PZ+100.92, 1.67, 2.42, 3.60, 0.00, false); // cornice/trim course 2
    B(M.steel, PX-12.55, 21.96, PZ+91.90, 3.10, 9.31, 0.46, 0.00, false);
    B(M.neonOrange, PX-61.63, 17.87, PZ+96.68, 1.49, 1.26, 4.70, 0.00, false);
    B(M.glassDark, PX-44.89, 4.53, PZ+94.55, 2.68, 3.86, 4.65, 0.39, false);
    B(M.concrete, PX-55.53, 2.69, PZ+99.77, 7.39, 3.86, 6.30, 0.39, false); // railing baluster panel 2
    B(M.steel, PX-55.19, 21.40, PZ+95.43, 2.52, 1.81, 4.45, 0.00, false);
    B(M.neonOrange, PX-25.74, 22.30, PZ+95.22, 2.71, 1.64, 5.74, 0.00, false);
    B(M.glassDark, PX-37.13, 23.25, PZ+95.20, 1.47, 4.50, 2.77, 0.00, false);
    B(M.concrete, PX-21.57, 11.54, PZ+94.75, 2.81, 1.14, 2.02, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-21.57, 12.14, PZ+94.75, 2.53, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-65.66, 25.09, PZ+93.08, 6.61, 3.19, 0.83, 1.57, false);
    B(M.neonOrange, PX-79.23, 26.25, PZ+92.90, 5.12, 0.62, 1.64, 1.57, false);
    B(M.glassDark, PX-39.75, 2.49, PZ+91.28, 3.69, 11.14, 2.02, 1.57, false);
    B(M.concrete, PX-34.19, 4.31, PZ+93.26, 6.00, 4.29, 1.50, 0.39, false); // cornice/trim course 3
    B(M.steel, PX-14.32, 1.28, PZ+100.81, 4.32, 0.42, 3.64, 0.39, false);
    B(M.neonOrange, PX-57.31, 22.19, PZ+99.04, 5.37, 2.86, 2.92, 0.00, false);
    B(M.glassDark, PX-39.51, 26.21, PZ+95.57, 0.90, 2.46, 0.84, 0.00, false);
    B(M.concrete, PX-30.61, 3.65, PZ+95.17, 5.25, 1.41, 1.67, 0.79, false); // railing baluster panel 3
    B(M.steel, PX-35.81, 21.56, PZ+93.95, 1.71, 4.11, 4.73, 0.79, false);
    B(M.neonOrange, PX-44.99, 9.88, PZ+97.06, 12.05, 0.36, 0.40, 1.57, false);
    B(M.glassDark, PX-51.46, 16.33, PZ+97.05, 5.18, 3.53, 1.50, 1.57, false);
    B(M.concrete, PX-71.44, 11.71, PZ+94.57, 3.92, 3.16, 4.63, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-71.44, 12.31, PZ+94.57, 3.53, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-58.20, 1.21, PZ+92.36, 4.65, 10.89, 3.18, 0.00, false);
    B(M.neonOrange, PX-20.47, 9.59, PZ+99.52, 0.55, 2.97, 1.93, 0.00, true, { kind: 'guard' });
    B(M.glassDark, PX-68.74, 25.51, PZ+98.57, 1.59, 3.32, 0.44, 1.57, false);
    B(M.concrete, PX-56.76, 10.26, PZ+97.46, 6.57, 4.31, 4.25, 1.57, false); // cornice/trim course 4
    B(M.steel, PX-38.11, 20.66, PZ+100.53, 2.71, 1.18, 0.82, 1.57, false);
    B(M.neonOrange, PX-57.31, 21.04, PZ+96.21, 4.30, 9.79, 6.64, 0.00, false);
    B(M.glassDark, PX-73.37, 15.30, PZ+94.04, 5.62, 2.51, 6.33, 0.79, false);
    B(M.concrete, PX-9.40, 15.73, PZ+93.31, 4.24, 0.94, 4.99, 0.00, false); // railing baluster panel 4
    B(M.steel, PX-27.11, 16.09, PZ+97.37, 5.46, 2.23, 0.40, 0.00, false);
    B(M.neonOrange, PX-4.61, 17.18, PZ+91.65, 2.54, 2.37, 4.55, 0.00, false);
    B(M.glassDark, PX-0.87, 15.12, PZ+98.00, 5.49, 9.39, 3.59, 0.79, false);
    B(M.concrete, PX-34.98, 5.53, PZ+92.19, 12.87, 3.09, 5.63, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX-34.98, 6.13, PZ+92.19, 11.58, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-39.86, 13.85, PZ+95.00, 4.88, 2.96, 5.97, 0.00, false);
    B(M.neonOrange, PX-65.79, 9.41, PZ+100.19, 2.27, 2.32, 2.45, 0.00, false);
    B(M.glassDark, PX-3.55, 17.96, PZ+92.66, 4.18, 4.54, 2.43, 0.00, false);
    B(M.concrete, PX-48.20, 0.62, PZ+91.60, 0.55, 0.52, 2.63, 0.79, false); // cornice/trim course 5
    B(M.steel, PX-49.62, 3.07, PZ+98.77, 6.06, 1.20, 4.81, 0.00, false);
    B(M.neonOrange, PX-38.56, 3.22, PZ+95.98, 4.89, 1.87, 6.51, 0.00, false);
    B(M.glassDark, PX-39.73, 1.69, PZ+99.48, 0.96, 0.97, 2.60, 0.39, false);
    B(M.concrete, PX-53.67, 20.04, PZ+92.82, 5.23, 2.35, 1.77, 0.79, false); // railing baluster panel 5
    B(M.steel, PX-17.36, 13.47, PZ+99.86, 3.44, 5.42, 3.95, 1.57, false);
    B(M.neonOrange, PX-3.84, 22.20, PZ+93.67, 0.49, 0.65, 2.46, 0.79, false);
    B(M.glassDark, PX-28.41, 15.79, PZ+91.02, 6.21, 4.51, 3.39, 0.00, false);
    B(M.concrete, PX-51.70, 25.61, PZ+100.26, 1.85, 0.63, 1.00, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-51.70, 26.21, PZ+100.26, 1.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-53.92, 2.58, PZ+95.52, 2.55, 3.33, 5.44, 0.00, true, { kind: 'guard' });
    B(M.neonOrange, PX-62.16, 15.09, PZ+93.08, 6.66, 3.34, 3.62, 0.00, false);
    B(M.glassDark, PX-72.78, 15.92, PZ+92.33, 1.39, 4.70, 4.81, 0.00, false);
    C(M.steel, PX-71.01, 8.11, PZ+91.55, 2.20, 10.22, true); // pipe/column 0
    C(M.neonOrange, PX-12.96, 6.25, PZ+98.03, 0.57, 9.49, false);
    C(M.steel, PX-59.56, 23.13, PZ+97.19, 0.99, 8.03, false);
    C(M.neonOrange, PX-3.13, 8.75, PZ+94.45, 2.10, 6.94, false);
    C(M.steel, PX-8.13, 19.40, PZ+99.21, 3.80, 8.92, false);
    C(M.neonOrange, PX-50.94, 9.50, PZ+97.21, 2.06, 7.68, false);
    C(M.steel, PX-20.43, 5.99, PZ+91.11, 0.41, 5.34, false);
    C(M.neonOrange, PX-4.40, 11.53, PZ+93.54, 1.39, 6.81, false);
    C(M.steel, PX-44.30, 6.97, PZ+97.16, 5.05, 4.75, false); // pipe/column 8
    C(M.neonOrange, PX-73.11, 20.15, PZ+94.74, 1.09, 3.94, false);
    C(M.steel, PX-26.33, 19.37, PZ+91.48, 1.66, 4.84, false);
    C(M.neonOrange, PX-63.83, 23.16, PZ+95.73, 1.32, 2.59, false);
    C(M.steel, PX-24.86, 11.66, PZ+99.98, 5.30, 6.71, false);
    C(M.neonOrange, PX-12.26, 4.09, PZ+95.79, 2.42, 2.42, false);
    C(M.steel, PX-17.96, 3.92, PZ+99.18, 0.69, 9.27, false);
    C(M.neonOrange, PX-48.34, 16.30, PZ+94.97, 0.41, 3.66, false);
    C(M.steel, PX-3.50, 22.07, PZ+99.46, 3.58, 4.23, false); // pipe/column 16
    C(M.neonOrange, PX-60.68, 7.88, PZ+99.86, 0.66, 8.88, false);
    C(M.steel, PX-55.47, 11.73, PZ+95.59, 1.22, 1.34, false);
    C(M.neonOrange, PX-3.49, 21.99, PZ+98.96, 0.44, 9.04, true);
    C(M.steel, PX-76.02, 20.49, PZ+97.10, 3.40, 8.99, false);
    C(M.neonOrange, PX-32.06, 9.06, PZ+99.21, 1.88, 0.96, false);
    C(M.steel, PX-27.00, 14.75, PZ+91.83, 1.20, 7.79, false);
    C(M.neonOrange, PX-6.28, 2.42, PZ+91.74, 2.03, 2.66, false);
    _beacons.push(S(M.lampGlow, PX-70.21, 21.03, PZ+93.90, 0.76, 0.76, 0.76));
    _beacons.push(S(M.lampGlow, PX-42.24, 30.88, PZ+96.23, 0.63, 0.63, 0.63));
    _beacons.push(S(M.lampGlow, PX-37.49, 17.73, PZ+98.82, 2.22, 2.22, 2.22));
    _beacons.push(S(M.lampGlow, PX-44.76, 28.17, PZ+97.78, 0.83, 0.83, 0.83));
  }
  function perimFence() {
    // Perimeter fence + razor ribbon posts � anchor offset (0,40), 120 boxes / 90 cyls / 0 spheres.
    B(M.steel, PX-38.15, 17.23, PZ+42.04, 2.90, 7.34, 8.87, 0.00, true, { kind: 'fence' }); // cornice/trim course 0
    B(M.signalHousing, PX-20.26, 12.52, PZ-27.89, 1.40, 0.64, 1.73, 0.00, false);
    B(M.steel, PX+16.56, 16.15, PZ+56.78, 0.32, 1.63, 3.40, 0.00, false);
    B(M.signalHousing, PX-22.64, 25.57, PZ-33.94, 0.65, 3.26, 3.11, 0.00, false);
    B(M.steel, PX-91.04, 0.60, PZ+63.08, 0.83, 4.69, 2.75, 1.57, false); // railing baluster panel 0
    B(M.signalHousing, PX-18.48, 4.01, PZ+31.71, 3.89, 7.07, 4.52, 0.79, false);
    B(M.steel, PX+59.02, 4.43, PZ+48.77, 4.60, 3.49, 1.16, 0.39, false);
    B(M.signalHousing, PX+27.32, 11.21, PZ+43.75, 9.09, 1.34, 5.48, 0.00, false);
    B(M.steel, PX+39.02, 22.39, PZ+85.56, 6.43, 1.99, 2.60, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX+39.02, 22.99, PZ+85.56, 5.79, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+70.91, 0.79, PZ+28.99, 5.44, 2.82, 8.45, 0.00, false);
    B(M.steel, PX+50.38, 18.22, PZ-29.59, 6.48, 0.74, 1.02, 0.00, false);
    B(M.signalHousing, PX+75.62, 22.22, PZ+16.45, 1.07, 2.86, 6.46, 1.57, false);
    B(M.steel, PX-20.81, 3.41, PZ+15.90, 3.47, 1.14, 1.75, 0.00, false); // cornice/trim course 1
    B(M.signalHousing, PX+75.56, 11.74, PZ+114.28, 1.40, 2.58, 4.58, 0.39, false);
    B(M.steel, PX+35.56, 19.76, PZ+86.22, 0.53, 3.04, 4.70, 0.00, false);
    B(M.signalHousing, PX+76.29, 15.51, PZ+109.57, 6.12, 0.48, 3.81, 0.00, false);
    B(M.steel, PX+56.13, 14.76, PZ-23.48, 1.49, 2.88, 3.39, 0.39, false); // railing baluster panel 1
    B(M.signalHousing, PX+12.61, 6.17, PZ+77.78, 3.89, 2.29, 0.50, 1.57, false);
    B(M.steel, PX-70.47, 3.68, PZ+34.86, 6.30, 1.24, 4.89, 0.00, false);
    B(M.signalHousing, PX-57.06, 6.51, PZ+10.36, 2.68, 2.88, 0.61, 0.00, false);
    B(M.steel, PX+56.94, 22.28, PZ+43.36, 0.42, 1.19, 2.87, 1.57, false); // signage frame / fascia 1
    B(M.neonCyan, PX+56.94, 22.88, PZ+43.36, 0.38, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+67.77, 10.64, PZ+35.05, 8.91, 3.80, 6.39, 0.79, false);
    B(M.steel, PX+31.69, 5.56, PZ+92.73, 5.57, 3.16, 3.06, 1.57, false);
    B(M.signalHousing, PX+64.26, 6.87, PZ+32.51, 1.89, 0.54, 1.69, 0.00, true, { kind: 'fence' });
    B(M.steel, PX-10.14, 8.30, PZ+37.04, 3.64, 1.65, 5.62, 0.39, false); // cornice/trim course 2
    B(M.signalHousing, PX+62.03, 11.37, PZ-19.12, 1.47, 10.89, 5.90, 0.00, false);
    B(M.steel, PX+85.74, 13.53, PZ+68.27, 2.72, 1.83, 2.98, 0.39, false);
    B(M.signalHousing, PX-54.99, 12.96, PZ+106.13, 4.29, 1.33, 11.15, 0.00, false);
    B(M.steel, PX+7.15, 19.27, PZ+42.31, 7.15, 1.52, 2.50, 1.57, false); // railing baluster panel 2
    B(M.signalHousing, PX+41.90, 15.35, PZ+11.61, 5.92, 3.00, 4.67, 0.00, false);
    B(M.steel, PX+45.39, 7.99, PZ-0.77, 4.37, 10.53, 5.75, 0.00, false);
    B(M.signalHousing, PX+22.86, 12.96, PZ+79.24, 1.25, 2.20, 0.31, 1.57, false);
    B(M.steel, PX+84.46, 19.66, PZ+88.32, 6.26, 1.82, 4.65, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+84.46, 20.26, PZ+88.32, 5.63, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-6.98, 3.67, PZ+10.17, 6.43, 1.01, 6.70, 0.00, false);
    B(M.steel, PX+88.42, 14.92, PZ+44.06, 2.79, 1.12, 1.16, 0.00, false);
    B(M.signalHousing, PX-21.27, 6.37, PZ+27.02, 10.32, 7.60, 4.96, 0.79, false);
    B(M.steel, PX-46.73, 17.03, PZ+0.71, 2.46, 3.68, 6.09, 0.00, false); // cornice/trim course 3
    B(M.signalHousing, PX-6.45, 20.09, PZ-5.59, 4.08, 3.01, 5.96, 0.00, false);
    B(M.steel, PX+82.46, 21.25, PZ+113.25, 6.37, 3.08, 6.47, 0.00, false);
    B(M.signalHousing, PX+21.45, 9.00, PZ+111.07, 1.04, 0.52, 2.00, 0.39, false);
    B(M.steel, PX-16.67, 5.24, PZ+25.00, 5.76, 1.79, 1.78, 0.00, false); // railing baluster panel 3
    B(M.signalHousing, PX-64.52, 13.44, PZ-22.28, 1.46, 3.34, 2.56, 0.00, false);
    B(M.steel, PX-73.98, 9.97, PZ+99.08, 14.20, 2.23, 4.27, 0.00, false);
    B(M.signalHousing, PX+50.58, 1.47, PZ+71.27, 1.44, 1.34, 3.60, 1.57, false);
    B(M.steel, PX-2.36, 4.87, PZ+10.82, 6.21, 0.83, 4.11, 0.39, false); // signage frame / fascia 3
    B(M.neonCyan, PX-2.36, 5.47, PZ+10.82, 5.59, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+5.70, 4.28, PZ+30.77, 4.67, 10.92, 7.99, 0.00, false);
    B(M.steel, PX-32.03, 12.74, PZ+94.52, 4.31, 1.90, 2.55, 1.57, true, { kind: 'fence' });
    B(M.signalHousing, PX+25.64, 17.47, PZ+76.20, 5.05, 1.97, 0.43, 0.00, false);
    B(M.steel, PX-89.65, 3.27, PZ+106.95, 2.56, 3.85, 1.40, 0.79, false); // cornice/trim course 4
    B(M.signalHousing, PX+62.75, 25.06, PZ+5.98, 9.51, 4.11, 4.65, 0.00, false);
    B(M.steel, PX-17.90, 18.07, PZ+2.77, 2.09, 6.98, 1.53, 0.00, false);
    B(M.signalHousing, PX+42.26, 15.83, PZ+14.53, 4.45, 0.36, 1.34, 0.00, false);
    B(M.steel, PX-2.48, 1.82, PZ+6.67, 2.52, 4.41, 3.63, 0.00, false); // railing baluster panel 4
    B(M.signalHousing, PX-31.52, 17.75, PZ+19.29, 3.88, 0.71, 2.66, 0.79, false);
    B(M.steel, PX+35.29, 20.92, PZ+2.82, 3.78, 4.28, 7.98, 0.79, false);
    B(M.signalHousing, PX-58.55, 20.27, PZ+17.97, 5.14, 0.54, 1.70, 0.79, false);
    B(M.steel, PX+46.14, 22.96, PZ+99.13, 13.60, 0.73, 4.53, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX+46.14, 23.56, PZ+99.13, 12.24, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+14.61, 8.98, PZ+27.53, 5.57, 0.59, 1.66, 0.79, false);
    B(M.steel, PX-18.40, 2.99, PZ+73.82, 4.88, 2.27, 0.46, 0.39, false);
    B(M.signalHousing, PX+12.30, 16.74, PZ-29.85, 5.70, 0.53, 4.38, 0.00, false);
    B(M.steel, PX+2.82, 22.61, PZ+18.80, 6.59, 3.27, 1.53, 0.00, false); // cornice/trim course 5
    B(M.signalHousing, PX-19.28, 11.27, PZ+89.52, 4.19, 0.67, 3.59, 0.39, false);
    B(M.steel, PX+44.48, 5.31, PZ-7.00, 4.39, 0.89, 3.10, 0.00, false);
    B(M.signalHousing, PX+41.24, 16.51, PZ+5.66, 1.33, 0.78, 9.33, 1.57, false);
    B(M.steel, PX+65.36, 6.89, PZ+4.57, 1.16, 0.46, 4.55, 0.00, false); // railing baluster panel 5
    B(M.signalHousing, PX+25.25, 23.93, PZ+51.64, 5.48, 10.41, 1.52, 0.00, false);
    B(M.steel, PX-48.32, 25.00, PZ-11.48, 4.80, 1.71, 0.91, 0.79, false);
    B(M.signalHousing, PX+58.20, 9.36, PZ+104.13, 1.60, 0.94, 2.42, 0.39, false);
    B(M.steel, PX-70.39, 26.02, PZ+62.89, 3.33, 1.82, 0.88, 0.79, false); // signage frame / fascia 5
    B(M.neonCyan, PX-70.39, 26.62, PZ+62.89, 3.00, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+64.44, 0.49, PZ+12.22, 1.83, 0.94, 6.62, 0.39, true, { kind: 'fence' });
    B(M.steel, PX-7.92, 5.13, PZ+80.51, 1.40, 2.42, 6.76, 0.00, false);
    B(M.signalHousing, PX+71.88, 19.92, PZ+66.10, 1.60, 2.53, 4.97, 0.00, false);
    B(M.steel, PX-72.51, 11.44, PZ+9.23, 3.88, 4.56, 6.72, 0.00, false); // cornice/trim course 6
    B(M.signalHousing, PX-6.38, 11.57, PZ+99.85, 5.79, 3.99, 3.33, 0.79, false);
    B(M.steel, PX+39.13, 15.70, PZ+77.26, 2.61, 1.67, 1.60, 1.57, false);
    B(M.signalHousing, PX-56.03, 18.69, PZ-21.17, 4.31, 9.53, 5.92, 0.00, false);
    B(M.steel, PX-19.02, 1.89, PZ+39.51, 1.04, 1.79, 2.26, 0.00, false); // railing baluster panel 6
    B(M.signalHousing, PX-36.96, 19.12, PZ-34.23, 8.77, 0.47, 6.32, 0.00, false);
    B(M.steel, PX-93.68, 12.81, PZ+27.86, 2.80, 3.24, 2.97, 0.00, false);
    B(M.signalHousing, PX-13.17, 22.98, PZ+77.13, 6.43, 3.03, 5.09, 0.00, false);
    B(M.steel, PX-93.04, 16.74, PZ+29.58, 2.47, 6.16, 2.68, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-93.04, 17.34, PZ+29.58, 2.22, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+71.91, 7.69, PZ+41.59, 4.43, 2.98, 11.05, 0.79, false);
    B(M.steel, PX-13.83, 0.88, PZ+100.29, 0.40, 0.75, 6.30, 0.39, false);
    B(M.signalHousing, PX-52.49, 0.68, PZ+77.96, 2.62, 2.19, 4.73, 0.00, false);
    B(M.steel, PX-78.85, 13.16, PZ+65.65, 11.63, 1.50, 4.05, 0.00, false); // cornice/trim course 7
    B(M.signalHousing, PX+45.52, 15.12, PZ+79.56, 3.08, 11.10, 5.46, 0.39, false);
    B(M.steel, PX+72.74, 12.57, PZ+33.16, 6.38, 4.03, 2.59, 0.00, false);
    B(M.signalHousing, PX+5.83, 18.74, PZ+100.82, 0.87, 1.73, 0.48, 0.79, false);
    B(M.steel, PX+79.32, 5.73, PZ+44.43, 0.63, 1.48, 6.25, 0.00, false); // railing baluster panel 7
    B(M.signalHousing, PX-37.58, 14.26, PZ+84.61, 3.66, 1.25, 1.47, 0.00, false);
    B(M.steel, PX-45.76, 6.25, PZ+103.62, 4.10, 2.93, 10.60, 0.00, false);
    B(M.signalHousing, PX-59.56, 2.80, PZ+111.30, 7.08, 2.18, 6.57, 0.79, false);
    B(M.steel, PX+3.15, 15.91, PZ+8.83, 2.01, 0.89, 4.76, 1.57, true, { kind: 'fence' }); // signage frame / fascia 7
    B(M.neonCyan, PX+3.15, 16.51, PZ+8.83, 1.81, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+41.81, 21.00, PZ+30.75, 2.37, 1.25, 3.58, 1.57, false);
    B(M.steel, PX+35.62, 9.72, PZ+22.65, 6.03, 0.87, 3.70, 0.00, false);
    B(M.signalHousing, PX-55.11, 14.77, PZ+4.16, 6.63, 10.25, 6.19, 1.57, false);
    B(M.steel, PX+72.17, 1.65, PZ+24.61, 1.27, 2.36, 4.93, 0.00, false); // cornice/trim course 8
    B(M.signalHousing, PX-9.40, 25.75, PZ+12.81, 2.54, 3.55, 2.97, 0.00, false);
    B(M.steel, PX+60.11, 12.57, PZ+110.48, 0.80, 4.04, 2.17, 0.00, false);
    B(M.signalHousing, PX+9.97, 13.99, PZ+96.16, 5.56, 2.54, 0.97, 0.79, false);
    B(M.steel, PX-21.83, 5.77, PZ+3.62, 6.10, 7.60, 1.00, 0.39, false); // railing baluster panel 8
    B(M.signalHousing, PX+93.08, 3.87, PZ+13.54, 6.04, 4.70, 3.13, 0.00, false);
    B(M.steel, PX-7.99, 9.56, PZ+32.49, 2.85, 2.46, 1.95, 0.00, false);
    B(M.signalHousing, PX+63.87, 8.35, PZ-5.97, 6.64, 1.83, 4.35, 0.79, false);
    B(M.steel, PX-30.62, 23.46, PZ+96.98, 6.76, 1.81, 1.20, 0.39, false); // signage frame / fascia 8
    B(M.neonCyan, PX-30.62, 24.06, PZ+96.98, 6.08, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-17.43, 2.45, PZ+88.97, 12.17, 9.68, 1.27, 0.00, false);
    B(M.steel, PX+17.89, 17.71, PZ+11.46, 1.25, 2.44, 2.17, 0.00, false);
    B(M.signalHousing, PX+50.35, 8.79, PZ+26.06, 2.03, 0.88, 4.98, 1.57, false);
    B(M.steel, PX-20.89, 1.22, PZ+27.62, 0.50, 3.84, 4.29, 0.00, false); // cornice/trim course 9
    B(M.signalHousing, PX+91.67, 23.41, PZ+101.48, 6.50, 1.17, 2.28, 0.79, false);
    B(M.steel, PX-94.65, 19.38, PZ+95.36, 5.19, 10.22, 1.67, 0.79, false);
    B(M.signalHousing, PX+80.49, 4.56, PZ+14.15, 1.11, 0.92, 0.74, 0.39, false);
    B(M.steel, PX-3.81, 18.43, PZ-22.74, 12.02, 2.53, 6.02, 0.00, false); // railing baluster panel 9
    B(M.signalHousing, PX-76.28, 4.19, PZ-30.90, 5.15, 1.79, 2.29, 0.79, false);
    B(M.steel, PX-48.22, 8.21, PZ-11.51, 2.29, 2.92, 5.93, 0.00, false);
    B(M.signalHousing, PX-72.67, 5.28, PZ+65.46, 2.84, 3.44, 3.82, 0.00, true, { kind: 'fence' });
    B(M.steel, PX-68.85, 1.65, PZ-10.50, 4.00, 1.90, 2.73, 0.00, false); // signage frame / fascia 9
    B(M.neonCyan, PX-68.85, 2.25, PZ-10.50, 3.60, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX-40.94, 25.64, PZ+6.26, 5.37, 0.26, 10.59, 0.00, false);
    B(M.steel, PX-31.92, 3.34, PZ-1.15, 5.08, 2.89, 3.70, 0.79, false);
    B(M.signalHousing, PX-58.15, 24.26, PZ+87.42, 12.53, 4.46, 5.60, 0.00, false);
    C(M.steel, PX+18.71, 14.27, PZ+84.97, 4.00, 8.77, true); // pipe/column 0
    C(M.steel, PX+52.76, 16.18, PZ+43.27, 2.04, 5.58, false);
    C(M.steel, PX-1.97, 14.56, PZ+100.56, 1.88, 3.30, false);
    C(M.steel, PX+38.65, 11.64, PZ+60.20, 2.08, 2.75, false);
    C(M.steel, PX-40.36, 5.36, PZ-29.23, 3.62, 9.40, false);
    C(M.steel, PX-48.44, 4.91, PZ+39.37, 1.76, 7.04, false);
    C(M.steel, PX-86.23, 16.57, PZ-34.95, 1.02, 10.54, false);
    C(M.steel, PX+56.95, 6.86, PZ+3.60, 0.78, 8.86, false);
    C(M.steel, PX-3.05, 15.05, PZ+46.23, 5.25, 1.15, false); // pipe/column 8
    C(M.steel, PX+3.91, 22.12, PZ+114.33, 1.80, 7.68, false);
    C(M.steel, PX+39.80, 23.87, PZ+10.78, 2.21, 3.35, false);
    C(M.steel, PX+81.31, 1.92, PZ+13.78, 1.20, 2.31, false);
    C(M.steel, PX-12.92, 13.67, PZ+61.48, 4.00, 17.97, false);
    C(M.steel, PX+46.35, 1.84, PZ+100.30, 0.86, 1.54, false);
    C(M.steel, PX-53.12, 11.47, PZ+97.96, 1.19, 1.62, false);
    C(M.steel, PX-56.47, 5.50, PZ+89.42, 0.63, 4.72, false);
    C(M.steel, PX-58.81, 14.89, PZ+111.50, 0.33, 7.11, false); // pipe/column 16
    C(M.steel, PX-41.94, 7.54, PZ+86.88, 1.68, 0.78, false);
    C(M.steel, PX+32.86, 0.78, PZ+15.80, 0.45, 1.52, false);
    C(M.steel, PX-17.41, 13.64, PZ+29.73, 0.79, 8.51, true);
    C(M.steel, PX-46.47, 21.58, PZ+96.38, 5.65, 7.33, false);
    C(M.steel, PX+15.68, 17.78, PZ+52.31, 1.89, 2.46, false);
    C(M.steel, PX+17.04, 15.05, PZ+20.82, 1.98, 4.91, false);
    C(M.steel, PX-61.32, 23.69, PZ+74.54, 1.95, 5.12, false);
    C(M.steel, PX-11.88, 21.26, PZ+76.14, 3.65, 20.70, false); // pipe/column 24
    C(M.steel, PX+19.96, 12.94, PZ+78.53, 1.94, 7.77, false);
    C(M.steel, PX+23.41, 14.28, PZ+45.03, 0.58, 2.79, false);
    C(M.steel, PX-11.55, 23.73, PZ+89.61, 0.85, 2.94, false);
    C(M.steel, PX+63.05, 9.26, PZ-22.34, 2.63, 3.18, false);
    C(M.steel, PX-92.36, 1.87, PZ+64.09, 2.12, 7.46, false);
    C(M.steel, PX-85.68, 15.49, PZ+64.98, 1.99, 2.57, false);
    C(M.steel, PX+69.20, 19.18, PZ+43.94, 2.24, 7.83, false);
    C(M.steel, PX+41.52, 14.20, PZ+109.48, 2.02, 1.50, false); // pipe/column 32
    C(M.steel, PX+46.73, 11.88, PZ+87.78, 1.18, 4.62, false);
    C(M.steel, PX-77.77, 15.03, PZ+44.08, 1.93, 3.95, false);
    C(M.steel, PX+59.74, 8.12, PZ+28.11, 1.51, 6.56, false);
    C(M.steel, PX-64.62, 24.42, PZ-34.35, 4.36, 18.48, false);
    C(M.steel, PX-44.21, 3.58, PZ+111.54, 0.54, 2.16, false);
    C(M.steel, PX-1.97, 7.76, PZ+47.72, 2.37, 5.53, true);
    C(M.steel, PX+31.75, 21.40, PZ+108.27, 1.62, 6.84, false);
    C(M.steel, PX+82.36, 15.89, PZ-29.22, 0.41, 8.92, false); // pipe/column 40
    C(M.steel, PX-17.40, 11.69, PZ+109.87, 1.72, 3.39, false);
    C(M.steel, PX-60.07, 17.13, PZ-33.33, 0.84, 12.31, false);
    C(M.steel, PX-78.24, 1.79, PZ+22.14, 0.71, 7.52, false);
    C(M.steel, PX+30.77, 14.01, PZ+98.32, 4.72, 1.04, false);
    C(M.steel, PX-62.80, 11.72, PZ+68.61, 1.23, 7.83, false);
    C(M.steel, PX-26.23, 19.73, PZ+81.38, 0.79, 3.03, false);
    C(M.steel, PX-22.62, 14.21, PZ+76.89, 0.90, 4.66, false);
    C(M.steel, PX-37.98, 6.90, PZ+46.65, 3.39, 22.06, false); // pipe/column 48
    C(M.steel, PX+64.83, 14.36, PZ+63.05, 2.31, 7.71, false);
    C(M.steel, PX+2.98, 13.72, PZ+10.40, 1.70, 7.25, false);
    C(M.steel, PX-88.86, 17.32, PZ+56.58, 2.02, 1.31, false);
    C(M.steel, PX-14.40, 0.88, PZ+104.27, 3.78, 5.54, false);
    C(M.steel, PX-69.42, 22.22, PZ-6.26, 0.85, 4.52, false);
    C(M.steel, PX+32.83, 1.46, PZ-11.84, 2.32, 19.97, false);
    C(M.steel, PX+84.81, 14.11, PZ+67.03, 1.07, 4.73, false);
    C(M.steel, PX-44.37, 5.30, PZ-20.42, 0.46, 6.03, false); // pipe/column 56
    C(M.steel, PX-58.11, 18.19, PZ+40.66, 1.50, 1.77, true);
    C(M.steel, PX-64.72, 10.16, PZ+88.37, 1.40, 1.01, false);
    C(M.steel, PX-80.93, 19.74, PZ+41.54, 1.46, 2.03, false);
    C(M.steel, PX+40.54, 4.49, PZ+43.37, 5.70, 16.94, false);
    C(M.steel, PX+27.06, 19.83, PZ+26.20, 0.54, 6.27, false);
    C(M.steel, PX+87.39, 23.86, PZ+102.31, 1.33, 3.81, false);
    C(M.steel, PX+14.98, 1.72, PZ-11.07, 1.12, 9.58, false);
    C(M.steel, PX-41.43, 12.24, PZ+112.42, 5.17, 4.10, false); // pipe/column 64
    C(M.steel, PX+47.54, 14.21, PZ+32.14, 2.19, 7.31, false);
    C(M.steel, PX-43.58, 16.87, PZ+2.38, 1.74, 10.39, false);
    C(M.steel, PX-81.97, 21.81, PZ+49.80, 2.03, 4.69, false);
    C(M.steel, PX+15.64, 7.54, PZ+42.79, 0.28, 5.61, false);
    C(M.steel, PX+65.74, 10.98, PZ+22.75, 0.70, 9.09, false);
    C(M.steel, PX+58.53, 13.19, PZ-2.42, 1.02, 7.21, false);
    C(M.steel, PX+21.78, 7.88, PZ+12.82, 1.95, 9.12, false);
    C(M.steel, PX-47.38, 17.34, PZ+17.72, 1.71, 20.94, false); // pipe/column 72
    C(M.steel, PX+53.69, 9.76, PZ-3.52, 0.71, 7.26, false);
    C(M.steel, PX-41.43, 20.87, PZ+5.76, 0.79, 5.31, false);
    C(M.steel, PX-88.23, 15.83, PZ+23.12, 0.68, 3.88, false);
    C(M.steel, PX+65.80, 11.29, PZ-15.54, 1.08, 6.38, true);
    C(M.steel, PX-71.86, 16.74, PZ+2.33, 0.46, 2.91, false);
    C(M.steel, PX+67.55, 0.77, PZ-5.72, 0.99, 19.90, false);
    C(M.steel, PX-15.92, 20.70, PZ+75.32, 1.24, 6.67, false);
    C(M.steel, PX+16.50, 17.46, PZ+25.77, 3.35, 7.13, false); // pipe/column 80
    C(M.steel, PX+54.80, 8.12, PZ+63.20, 0.44, 6.61, false);
    C(M.steel, PX+1.35, 10.82, PZ+72.25, 1.19, 8.40, false);
    C(M.steel, PX-22.06, 14.33, PZ+14.26, 1.73, 7.20, false);
    C(M.steel, PX+44.02, 3.01, PZ+100.62, 4.70, 15.39, false);
    C(M.steel, PX-49.59, 8.09, PZ+39.46, 1.71, 4.35, false);
    C(M.steel, PX+41.86, 6.80, PZ+99.13, 0.27, 6.50, false);
    C(M.steel, PX+25.88, 8.58, PZ+27.49, 1.11, 3.11, false);
    C(M.steel, PX-32.33, 0.60, PZ+87.34, 4.22, 8.11, false); // pipe/column 88
    C(M.steel, PX+9.39, 19.28, PZ+41.26, 2.37, 1.34, false);
  }
  function waterTower() {
    // Deluge water tower + downcomers � anchor offset (-84,-30), 66 boxes / 40 cyls / 10 spheres.
    B(M.steel, PX-76.28, 21.35, PZ-37.71, 1.30, 4.19, 7.52, 0.00, true, { kind: 'water' }); // cornice/trim course 0
    B(M.concrete, PX-85.34, 25.80, PZ-29.18, 5.49, 0.59, 2.52, 0.00, false);
    B(M.neonCyan, PX-81.21, 19.70, PZ-22.71, 5.53, 1.70, 4.21, 0.00, false);
    B(M.steel, PX-80.23, 18.19, PZ-29.66, 6.11, 3.77, 6.30, 0.00, false);
    B(M.concrete, PX-89.02, 23.12, PZ-22.09, 0.42, 4.20, 5.75, 0.00, false); // railing baluster panel 0
    B(M.neonCyan, PX-88.69, 12.27, PZ-30.90, 2.71, 8.69, 6.40, 0.00, false);
    B(M.steel, PX-87.65, 25.46, PZ-32.63, 4.71, 4.08, 6.67, 0.79, false);
    B(M.concrete, PX-91.49, 18.91, PZ-32.44, 6.18, 3.01, 0.81, 0.00, false);
    B(M.neonCyan, PX-82.02, 7.68, PZ-30.53, 0.86, 3.11, 5.68, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-82.02, 8.28, PZ-30.53, 0.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-89.52, 15.46, PZ-37.05, 6.20, 3.73, 6.84, 1.57, false);
    B(M.concrete, PX-82.28, 3.32, PZ-25.32, 4.35, 7.81, 0.77, 0.00, false);
    B(M.neonCyan, PX-88.61, 6.35, PZ-37.84, 1.13, 1.90, 4.24, 0.00, false);
    B(M.steel, PX-77.86, 12.52, PZ-23.06, 1.86, 0.57, 0.84, 0.39, false); // cornice/trim course 1
    B(M.concrete, PX-80.77, 19.00, PZ-33.51, 6.37, 2.34, 6.08, 0.39, false);
    B(M.neonCyan, PX-89.58, 23.14, PZ-32.81, 4.22, 1.59, 1.51, 1.57, false);
    B(M.steel, PX-79.50, 25.87, PZ-29.92, 3.65, 6.61, 3.57, 0.00, false);
    B(M.concrete, PX-89.17, 9.15, PZ-28.84, 5.83, 1.09, 6.39, 0.79, false); // railing baluster panel 1
    B(M.neonCyan, PX-80.94, 7.89, PZ-22.35, 5.43, 4.24, 0.32, 1.57, false);
    B(M.steel, PX-86.10, 15.46, PZ-21.83, 5.88, 2.16, 1.98, 0.00, false);
    B(M.concrete, PX-89.82, 21.92, PZ-24.32, 0.80, 2.96, 2.15, 0.39, false);
    B(M.neonCyan, PX-75.90, 18.13, PZ-37.66, 3.55, 2.30, 3.09, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX-75.90, 18.73, PZ-37.66, 3.19, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-92.61, 7.04, PZ-28.34, 1.94, 3.76, 6.19, 0.00, false);
    B(M.concrete, PX-89.13, 11.14, PZ-31.24, 1.24, 0.37, 3.85, 0.00, false);
    B(M.neonCyan, PX-92.60, 6.75, PZ-21.02, 5.96, 1.59, 4.43, 0.79, true, { kind: 'water' });
    B(M.steel, PX-90.44, 7.13, PZ-23.09, 2.57, 2.32, 2.70, 0.39, false); // cornice/trim course 2
    B(M.concrete, PX-82.08, 8.60, PZ-34.75, 4.59, 8.43, 4.39, 1.57, false);
    B(M.neonCyan, PX-81.98, 17.17, PZ-30.55, 2.43, 3.68, 2.88, 1.57, false);
    B(M.steel, PX-77.89, 0.68, PZ-32.26, 1.27, 1.85, 8.55, 1.57, false);
    B(M.concrete, PX-83.49, 5.11, PZ-36.28, 6.11, 0.57, 2.00, 0.39, false); // railing baluster panel 2
    B(M.neonCyan, PX-77.86, 0.74, PZ-32.75, 2.90, 4.35, 1.32, 0.00, false);
    B(M.steel, PX-88.33, 24.34, PZ-25.01, 2.96, 7.44, 6.67, 0.79, false);
    B(M.concrete, PX-83.80, 11.59, PZ-32.52, 5.35, 0.35, 2.85, 1.57, false);
    B(M.neonCyan, PX-82.38, 19.11, PZ-37.53, 2.14, 1.71, 4.69, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-82.38, 19.71, PZ-37.53, 1.93, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-91.85, 12.66, PZ-28.38, 4.22, 4.35, 6.73, 1.57, false);
    B(M.concrete, PX-83.08, 5.79, PZ-25.79, 5.16, 3.49, 2.76, 0.00, false);
    B(M.neonCyan, PX-85.98, 13.03, PZ-35.44, 10.08, 3.46, 2.54, 0.00, false);
    B(M.steel, PX-79.69, 13.66, PZ-36.88, 4.05, 4.47, 10.75, 1.57, false); // cornice/trim course 3
    B(M.concrete, PX-75.04, 24.76, PZ-31.44, 2.04, 2.09, 5.09, 0.79, false);
    B(M.neonCyan, PX-89.47, 12.67, PZ-23.60, 2.16, 0.47, 2.25, 0.00, false);
    B(M.steel, PX-77.70, 4.22, PZ-37.14, 3.58, 1.60, 4.35, 0.00, false);
    B(M.concrete, PX-86.75, 6.46, PZ-36.93, 6.58, 11.11, 2.65, 0.00, false); // railing baluster panel 3
    B(M.neonCyan, PX-77.86, 22.71, PZ-26.97, 4.35, 3.07, 4.02, 0.79, false);
    B(M.steel, PX-83.81, 23.99, PZ-31.35, 4.92, 1.78, 6.54, 0.00, false);
    B(M.concrete, PX-77.58, 11.19, PZ-26.17, 4.82, 4.73, 6.18, 0.00, false);
    B(M.neonCyan, PX-85.95, 8.56, PZ-30.04, 2.57, 3.47, 0.62, 0.39, false); // signage frame / fascia 3
    B(M.neonCyan, PX-85.95, 9.16, PZ-30.04, 2.31, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-88.39, 5.56, PZ-21.17, 3.10, 11.12, 11.00, 0.39, false);
    B(M.concrete, PX-82.30, 2.09, PZ-24.12, 1.44, 1.10, 6.66, 1.57, true, { kind: 'water' });
    B(M.neonCyan, PX-79.09, 21.30, PZ-29.02, 2.49, 4.58, 5.52, 0.00, false);
    B(M.steel, PX-77.50, 6.29, PZ-30.04, 2.81, 0.92, 1.75, 0.39, false); // cornice/trim course 4
    B(M.concrete, PX-89.34, 9.86, PZ-25.92, 11.61, 4.71, 6.23, 0.00, false);
    B(M.neonCyan, PX-79.54, 18.84, PZ-30.59, 4.78, 6.50, 2.17, 0.39, false);
    B(M.steel, PX-81.14, 4.96, PZ-26.73, 2.38, 3.22, 6.67, 0.00, false);
    B(M.concrete, PX-87.66, 23.44, PZ-30.68, 6.08, 1.57, 5.43, 0.39, false); // railing baluster panel 4
    B(M.neonCyan, PX-88.34, 23.54, PZ-27.16, 3.76, 1.78, 4.74, 0.00, false);
    B(M.steel, PX-76.68, 18.96, PZ-25.91, 1.82, 0.87, 6.58, 0.00, false);
    B(M.concrete, PX-83.70, 26.21, PZ-23.46, 6.74, 8.38, 3.58, 1.57, false);
    B(M.neonCyan, PX-82.59, 20.46, PZ-23.53, 5.19, 2.87, 5.05, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-82.59, 21.06, PZ-23.53, 4.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-84.03, 23.55, PZ-31.19, 3.17, 1.72, 4.48, 0.00, false);
    B(M.concrete, PX-77.04, 12.06, PZ-22.08, 5.33, 2.93, 6.69, 1.57, false);
    B(M.neonCyan, PX-84.44, 15.57, PZ-24.29, 4.58, 2.21, 3.26, 0.00, false);
    B(M.steel, PX-76.37, 6.57, PZ-36.66, 3.33, 5.23, 0.80, 0.39, false); // cornice/trim course 5
    B(M.concrete, PX-83.88, 16.36, PZ-31.06, 5.89, 2.78, 2.89, 1.57, false);
    B(M.neonCyan, PX-79.20, 3.24, PZ-30.11, 1.79, 3.47, 2.74, 0.39, false);
    B(M.steel, PX-79.55, 20.23, PZ-25.89, 1.81, 2.29, 11.05, 0.00, false);
    B(M.concrete, PX-83.74, 24.16, PZ-32.48, 6.37, 3.53, 1.73, 0.00, false); // railing baluster panel 5
    B(M.neonCyan, PX-83.47, 14.20, PZ-22.89, 0.71, 9.71, 2.01, 1.57, false);
    C(M.steel, PX-79.51, 9.57, PZ-25.01, 3.90, 3.27, true); // pipe/column 0
    C(M.neonCyan, PX-90.28, 8.35, PZ-30.44, 1.73, 5.01, false);
    C(M.steel, PX-91.27, 21.63, PZ-21.11, 1.81, 4.81, false);
    C(M.neonCyan, PX-90.43, 9.48, PZ-29.51, 0.60, 7.01, false);
    C(M.steel, PX-85.55, 11.36, PZ-36.41, 1.42, 8.42, false);
    C(M.neonCyan, PX-79.78, 6.76, PZ-35.62, 0.48, 1.38, false);
    C(M.steel, PX-92.45, 6.68, PZ-22.44, 0.48, 0.91, false);
    C(M.neonCyan, PX-82.99, 12.65, PZ-27.41, 2.35, 8.92, false);
    C(M.steel, PX-84.06, 2.30, PZ-32.99, 1.80, 7.47, false); // pipe/column 8
    C(M.neonCyan, PX-84.49, 24.31, PZ-35.67, 1.36, 8.95, false);
    C(M.steel, PX-91.85, 8.13, PZ-24.57, 2.39, 2.81, false);
    C(M.neonCyan, PX-88.44, 14.49, PZ-35.31, 0.84, 8.95, false);
    C(M.steel, PX-88.06, 24.17, PZ-32.61, 0.83, 2.33, false);
    C(M.neonCyan, PX-80.19, 21.17, PZ-31.00, 0.32, 7.49, false);
    C(M.steel, PX-89.70, 18.03, PZ-30.00, 2.37, 4.67, false);
    C(M.neonCyan, PX-77.41, 4.73, PZ-31.47, 0.62, 6.45, false);
    C(M.steel, PX-79.82, 0.72, PZ-32.89, 5.22, 6.46, false); // pipe/column 16
    C(M.neonCyan, PX-86.66, 14.62, PZ-30.75, 0.77, 2.48, false);
    C(M.steel, PX-82.94, 20.61, PZ-21.82, 0.98, 4.37, false);
    C(M.neonCyan, PX-90.74, 18.75, PZ-25.34, 1.13, 4.28, true);
    C(M.steel, PX-78.54, 17.45, PZ-31.98, 2.87, 3.93, false);
    C(M.neonCyan, PX-79.54, 12.37, PZ-29.09, 0.40, 6.93, false);
    C(M.steel, PX-78.17, 21.02, PZ-25.89, 1.02, 4.13, false);
    C(M.neonCyan, PX-82.05, 1.00, PZ-38.53, 1.96, 1.41, false);
    C(M.steel, PX-82.88, 24.21, PZ-21.55, 5.01, 9.97, false); // pipe/column 24
    C(M.neonCyan, PX-86.86, 17.23, PZ-29.49, 1.78, 2.67, false);
    C(M.steel, PX-80.05, 14.30, PZ-37.67, 1.53, 5.21, false);
    C(M.neonCyan, PX-85.79, 21.42, PZ-29.06, 1.91, 0.80, false);
    C(M.steel, PX-75.37, 11.18, PZ-31.93, 0.53, 4.90, false);
    C(M.neonCyan, PX-78.25, 12.94, PZ-30.52, 1.15, 1.38, false);
    C(M.steel, PX-82.97, 0.76, PZ-25.95, 0.41, 16.30, false);
    C(M.neonCyan, PX-91.29, 16.40, PZ-23.40, 1.32, 6.99, false);
    C(M.steel, PX-82.29, 15.14, PZ-25.38, 3.67, 4.40, false); // pipe/column 32
    C(M.neonCyan, PX-85.16, 22.96, PZ-29.49, 0.37, 2.59, false);
    C(M.steel, PX-79.92, 8.03, PZ-32.55, 0.50, 3.04, false);
    C(M.neonCyan, PX-80.52, 16.77, PZ-38.85, 2.23, 6.39, false);
    C(M.steel, PX-86.39, 22.73, PZ-33.87, 5.40, 11.24, false);
    C(M.neonCyan, PX-78.47, 15.04, PZ-24.74, 1.65, 3.52, false);
    C(M.steel, PX-86.07, 1.12, PZ-21.40, 0.54, 6.66, true);
    C(M.neonCyan, PX-87.48, 4.11, PZ-35.08, 0.72, 4.22, false);
    _holo.push(S(M.winCyan, PX-90.39, 3.16, PZ-27.99, 1.03, 1.03, 1.03));
    _holo.push(S(M.winCyan, PX-88.39, 12.22, PZ-35.80, 0.44, 0.44, 0.44));
    _holo.push(S(M.winCyan, PX-90.63, 20.27, PZ-26.23, 2.40, 2.40, 2.40));
    _holo.push(S(M.winCyan, PX-84.96, 9.34, PZ-23.26, 0.96, 0.96, 0.96));
    _holo.push(S(M.winCyan, PX-89.47, 5.30, PZ-25.05, 0.65, 0.65, 0.65));
    _holo.push(S(M.winCyan, PX-81.07, 7.56, PZ-24.85, 0.59, 0.59, 0.59));
    _holo.push(S(M.winCyan, PX-86.86, 3.49, PZ-36.34, 0.47, 0.47, 0.47));
    _holo.push(S(M.winCyan, PX-84.76, 25.82, PZ-30.94, 1.20, 1.20, 1.20));
    _holo.push(S(M.winCyan, PX-91.15, 16.28, PZ-23.94, 2.08, 2.08, 2.08));
    _holo.push(S(M.winCyan, PX-77.51, 23.53, PZ-25.67, 2.69, 2.69, 2.69));
  }
  function tankFarmAux() {
    // Aux propellant bullets + saddles � anchor offset (84,-30), 72 boxes / 44 cyls / 14 spheres.
    B(M.marble, PX+77.47, 9.47, PZ-23.04, 2.96, 6.85, 3.52, 0.39, true, { kind: 'bullets' }); // cornice/trim course 0
    B(M.steel, PX+80.53, 19.04, PZ-23.18, 3.21, 0.83, 5.66, 1.57, false);
    B(M.armorDeck, PX+76.58, 35.18, PZ-38.10, 3.30, 2.55, 6.64, 0.39, false);
    B(M.marble, PX+83.40, 3.85, PZ-32.83, 5.49, 3.98, 6.33, 1.57, false);
    B(M.steel, PX+93.33, 16.49, PZ-39.99, 4.34, 1.43, 3.99, 0.00, false); // railing baluster panel 0
    B(M.armorDeck, PX+75.35, 24.39, PZ-38.26, 6.07, 9.65, 5.72, 0.00, false);
    B(M.marble, PX+96.93, 6.62, PZ-21.41, 3.79, 1.44, 1.93, 0.00, false);
    B(M.steel, PX+83.74, 29.81, PZ-28.84, 5.61, 1.38, 1.08, 0.00, false);
    B(M.armorDeck, PX+77.05, 10.17, PZ-33.88, 1.88, 0.53, 6.62, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+77.05, 10.77, PZ-33.88, 1.69, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+85.68, 20.78, PZ-23.05, 6.52, 0.98, 5.54, 0.00, false);
    B(M.steel, PX+84.67, 21.97, PZ-24.09, 6.72, 9.80, 5.95, 0.00, false);
    B(M.armorDeck, PX+85.15, 2.69, PZ-25.26, 5.09, 2.08, 5.66, 0.00, false);
    B(M.marble, PX+91.25, 26.50, PZ-34.32, 0.42, 4.38, 3.54, 0.00, false); // cornice/trim course 1
    B(M.steel, PX+79.10, 17.43, PZ-24.43, 3.13, 3.51, 5.71, 0.00, false);
    B(M.armorDeck, PX+74.14, 9.66, PZ-22.32, 2.73, 2.11, 3.61, 1.57, false);
    B(M.marble, PX+75.80, 39.75, PZ-35.35, 3.67, 9.52, 2.00, 0.00, false);
    B(M.steel, PX+72.23, 1.22, PZ-24.78, 4.60, 2.73, 3.33, 0.00, false); // railing baluster panel 1
    B(M.armorDeck, PX+75.58, 27.88, PZ-30.23, 3.76, 3.65, 5.39, 0.00, false);
    B(M.marble, PX+76.40, 14.32, PZ-31.55, 6.22, 0.83, 2.38, 0.00, false);
    B(M.steel, PX+89.35, 40.17, PZ-27.10, 2.79, 4.11, 4.55, 0.79, false);
    B(M.armorDeck, PX+90.21, 34.99, PZ-25.22, 3.48, 10.53, 2.87, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX+90.21, 35.59, PZ-25.22, 3.13, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+88.07, 36.29, PZ-37.94, 0.58, 1.68, 4.48, 0.79, false);
    B(M.steel, PX+81.49, 17.21, PZ-27.01, 1.06, 4.07, 1.58, 0.79, false);
    B(M.armorDeck, PX+86.49, 35.37, PZ-23.71, 2.75, 3.95, 4.73, 0.79, true, { kind: 'bullets' });
    B(M.marble, PX+74.83, 21.79, PZ-32.21, 3.91, 4.45, 4.73, 0.00, false); // cornice/trim course 2
    B(M.steel, PX+94.39, 13.69, PZ-20.80, 0.69, 7.18, 3.72, 0.79, false);
    B(M.armorDeck, PX+71.15, 23.41, PZ-27.24, 0.89, 0.85, 5.03, 1.57, false);
    B(M.marble, PX+90.29, 19.33, PZ-36.15, 6.70, 3.27, 2.34, 0.00, false);
    B(M.steel, PX+89.48, 1.87, PZ-20.66, 8.31, 3.67, 1.13, 0.00, false); // railing baluster panel 2
    B(M.armorDeck, PX+79.41, 23.35, PZ-25.23, 1.37, 3.08, 0.59, 0.00, false);
    B(M.marble, PX+73.04, 18.67, PZ-34.51, 3.57, 6.61, 1.01, 0.00, false);
    B(M.steel, PX+89.29, 35.55, PZ-30.25, 4.60, 4.22, 5.89, 0.00, false);
    B(M.armorDeck, PX+96.85, 8.97, PZ-21.50, 5.18, 1.67, 1.45, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+96.85, 9.57, PZ-21.50, 4.66, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+93.01, 36.93, PZ-22.83, 2.35, 0.46, 6.60, 0.00, false);
    B(M.steel, PX+75.23, 18.44, PZ-29.37, 0.64, 0.67, 2.24, 0.00, false);
    B(M.armorDeck, PX+89.16, 22.18, PZ-30.52, 2.33, 8.38, 2.78, 0.79, false);
    B(M.marble, PX+76.54, 15.83, PZ-31.73, 5.53, 0.60, 4.42, 0.39, false); // cornice/trim course 3
    B(M.steel, PX+71.43, 19.13, PZ-27.28, 5.55, 2.71, 2.58, 0.00, false);
    B(M.armorDeck, PX+78.47, 19.59, PZ-34.08, 2.22, 2.41, 4.20, 0.00, false);
    B(M.marble, PX+87.99, 9.71, PZ-33.63, 4.70, 0.50, 1.41, 0.00, false);
    B(M.steel, PX+89.46, 2.62, PZ-27.79, 5.58, 3.10, 5.80, 0.00, false); // railing baluster panel 3
    B(M.armorDeck, PX+73.78, 33.61, PZ-37.11, 2.73, 0.35, 1.68, 0.39, false);
    B(M.marble, PX+86.37, 24.23, PZ-29.92, 9.42, 1.74, 2.99, 0.00, false);
    B(M.steel, PX+74.98, 0.76, PZ-20.62, 1.10, 3.78, 3.83, 0.79, false);
    B(M.armorDeck, PX+95.92, 4.92, PZ-37.58, 3.39, 3.71, 6.65, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+95.92, 5.52, PZ-37.58, 3.05, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+80.96, 36.28, PZ-24.30, 5.84, 8.28, 3.20, 0.39, false);
    B(M.steel, PX+83.61, 2.30, PZ-33.37, 0.61, 1.89, 3.45, 0.00, true, { kind: 'bullets' });
    B(M.armorDeck, PX+91.90, 16.81, PZ-30.89, 6.22, 3.16, 1.94, 0.39, false);
    B(M.marble, PX+71.98, 31.95, PZ-32.72, 5.40, 1.28, 2.53, 0.79, false); // cornice/trim course 4
    B(M.steel, PX+80.26, 30.20, PZ-30.29, 12.66, 0.62, 2.47, 0.00, false);
    B(M.armorDeck, PX+75.63, 20.92, PZ-21.98, 0.65, 6.66, 6.77, 1.57, false);
    B(M.marble, PX+76.28, 27.96, PZ-30.34, 4.67, 3.09, 2.99, 0.00, false);
    B(M.steel, PX+94.47, 27.67, PZ-31.88, 4.40, 3.69, 2.68, 0.39, false); // railing baluster panel 4
    B(M.armorDeck, PX+96.71, 9.59, PZ-29.24, 6.34, 0.93, 3.40, 0.00, false);
    B(M.marble, PX+74.33, 28.53, PZ-37.89, 5.28, 2.15, 9.62, 1.57, false);
    B(M.steel, PX+95.46, 19.48, PZ-39.41, 1.20, 8.83, 1.33, 0.79, false);
    B(M.armorDeck, PX+94.98, 12.11, PZ-29.26, 1.98, 3.77, 5.88, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+94.98, 12.71, PZ-29.26, 1.78, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+85.01, 9.43, PZ-34.52, 2.32, 2.88, 4.33, 0.39, false);
    B(M.steel, PX+77.09, 13.16, PZ-26.30, 4.06, 3.84, 1.60, 1.57, false);
    B(M.armorDeck, PX+74.56, 24.81, PZ-31.27, 4.18, 4.05, 6.23, 0.79, false);
    B(M.marble, PX+90.98, 1.89, PZ-24.27, 1.41, 4.86, 5.97, 0.00, false); // cornice/trim course 5
    B(M.steel, PX+94.81, 4.79, PZ-38.09, 3.29, 1.63, 3.95, 0.39, false);
    B(M.armorDeck, PX+78.35, 26.75, PZ-34.48, 1.58, 4.65, 1.58, 0.79, false);
    B(M.marble, PX+75.34, 0.56, PZ-32.73, 10.10, 4.55, 10.47, 0.79, false);
    B(M.steel, PX+83.50, 11.57, PZ-29.63, 5.00, 3.03, 0.81, 0.00, false); // railing baluster panel 5
    B(M.armorDeck, PX+74.25, 34.51, PZ-32.52, 1.26, 11.19, 2.04, 0.00, false);
    B(M.marble, PX+93.26, 29.82, PZ-32.86, 1.54, 0.27, 0.83, 0.00, false);
    B(M.steel, PX+73.82, 4.70, PZ-27.47, 3.05, 0.76, 5.22, 0.00, false);
    B(M.armorDeck, PX+90.94, 36.62, PZ-25.76, 6.74, 1.30, 4.58, 0.79, false); // signage frame / fascia 5
    B(M.neonCyan, PX+90.94, 37.22, PZ-25.76, 6.07, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+81.85, 16.23, PZ-21.51, 4.14, 1.47, 1.14, 0.39, true, { kind: 'bullets' });
    B(M.steel, PX+73.24, 13.57, PZ-21.23, 4.34, 5.99, 5.91, 0.00, false);
    B(M.armorDeck, PX+94.92, 25.30, PZ-23.42, 1.98, 3.35, 6.52, 0.00, false);
    C(M.steel, PX+95.99, 2.80, PZ-37.26, 1.28, 15.39, true); // pipe/column 0
    C(M.marble, PX+81.09, 23.72, PZ-30.52, 2.26, 1.07, false);
    C(M.steel, PX+91.39, 5.41, PZ-22.08, 1.79, 4.76, false);
    C(M.marble, PX+95.61, 14.45, PZ-26.82, 1.10, 4.70, false);
    C(M.steel, PX+83.86, 1.39, PZ-20.66, 4.16, 7.23, false);
    C(M.marble, PX+78.06, 10.16, PZ-37.62, 0.32, 9.15, false);
    C(M.steel, PX+93.27, 32.27, PZ-36.85, 1.10, 8.92, false);
    C(M.marble, PX+85.68, 5.00, PZ-39.17, 0.39, 1.46, false);
    C(M.steel, PX+84.35, 16.84, PZ-39.71, 4.35, 3.95, false); // pipe/column 8
    C(M.marble, PX+71.76, 32.83, PZ-25.04, 0.30, 6.27, false);
    C(M.steel, PX+76.34, 10.56, PZ-34.11, 0.73, 3.20, false);
    C(M.marble, PX+93.60, 16.08, PZ-39.09, 1.08, 2.56, false);
    C(M.steel, PX+96.63, 6.71, PZ-30.71, 5.30, 7.63, false);
    C(M.marble, PX+71.47, 2.98, PZ-27.43, 1.33, 5.42, false);
    C(M.steel, PX+72.32, 36.35, PZ-29.29, 1.29, 6.71, false);
    C(M.marble, PX+71.12, 3.74, PZ-20.90, 2.12, 8.65, false);
    C(M.steel, PX+79.56, 7.68, PZ-25.52, 0.95, 7.78, false); // pipe/column 16
    C(M.marble, PX+84.64, 18.30, PZ-20.58, 1.61, 7.42, false);
    C(M.steel, PX+85.91, 36.95, PZ-37.70, 1.13, 10.68, false);
    C(M.marble, PX+92.68, 21.98, PZ-24.15, 2.29, 7.91, true);
    C(M.steel, PX+90.15, 11.99, PZ-28.65, 4.01, 8.20, false);
    C(M.marble, PX+80.51, 8.31, PZ-37.75, 0.88, 7.82, false);
    C(M.steel, PX+83.46, 13.19, PZ-25.38, 2.03, 1.71, false);
    C(M.marble, PX+92.06, 7.77, PZ-29.12, 1.66, 7.49, false);
    C(M.steel, PX+77.10, 17.59, PZ-22.00, 1.25, 10.28, false); // pipe/column 24
    C(M.marble, PX+91.86, 15.75, PZ-22.39, 1.17, 7.98, false);
    C(M.steel, PX+76.47, 21.67, PZ-34.70, 1.46, 2.98, false);
    C(M.marble, PX+95.44, 6.02, PZ-27.01, 0.71, 3.11, false);
    C(M.steel, PX+74.47, 34.32, PZ-28.58, 3.31, 2.89, false);
    C(M.marble, PX+83.51, 1.84, PZ-23.28, 1.29, 2.99, false);
    C(M.steel, PX+81.08, 28.00, PZ-27.65, 1.73, 18.84, false);
    C(M.marble, PX+82.23, 26.41, PZ-29.07, 1.39, 9.24, false);
    C(M.steel, PX+78.66, 4.16, PZ-23.11, 1.74, 4.32, false); // pipe/column 32
    C(M.marble, PX+73.91, 9.95, PZ-37.76, 1.24, 5.19, false);
    C(M.steel, PX+74.83, 35.96, PZ-34.36, 1.68, 1.98, false);
    C(M.marble, PX+91.18, 13.79, PZ-26.29, 2.09, 1.90, false);
    C(M.steel, PX+88.36, 11.12, PZ-33.57, 0.39, 21.64, false);
    C(M.marble, PX+87.52, 14.89, PZ-23.99, 1.69, 7.56, false);
    C(M.steel, PX+72.89, 15.24, PZ-28.21, 0.46, 6.31, true);
    C(M.marble, PX+81.13, 6.19, PZ-33.22, 2.39, 0.91, false);
    C(M.steel, PX+86.64, 3.83, PZ-21.72, 1.59, 1.13, false); // pipe/column 40
    C(M.marble, PX+87.80, 32.95, PZ-30.39, 0.92, 2.21, false);
    C(M.steel, PX+92.55, 11.92, PZ-38.96, 1.82, 10.65, false);
    C(M.marble, PX+91.51, 12.85, PZ-33.00, 2.09, 4.80, false);
    _holo.push(S(M.marble, PX+75.62, 20.40, PZ-36.01, 1.27, 1.27, 1.27));
    _holo.push(S(M.marble, PX+78.18, 11.50, PZ-37.32, 2.80, 2.80, 2.80));
    _holo.push(S(M.marble, PX+91.94, 13.06, PZ-30.65, 2.51, 2.51, 2.51));
    _holo.push(S(M.marble, PX+83.48, 21.81, PZ-24.91, 0.89, 0.89, 0.89));
    _holo.push(S(M.marble, PX+93.37, 10.76, PZ-22.72, 1.73, 1.73, 1.73));
    _holo.push(S(M.marble, PX+85.38, 19.94, PZ-33.07, 2.55, 2.55, 2.55));
    _holo.push(S(M.marble, PX+74.10, 13.34, PZ-31.91, 2.59, 2.59, 2.59));
    _holo.push(S(M.marble, PX+91.80, 18.09, PZ-32.94, 1.11, 1.11, 1.11));
    _holo.push(S(M.marble, PX+78.36, 27.84, PZ-22.91, 1.92, 1.92, 1.92));
    _holo.push(S(M.marble, PX+80.10, 11.39, PZ-33.38, 0.73, 0.73, 0.73));
    _holo.push(S(M.marble, PX+83.81, 31.71, PZ-22.66, 0.58, 0.58, 0.58));
    _holo.push(S(M.marble, PX+88.40, 21.41, PZ-35.33, 0.94, 0.94, 0.94));
    _holo.push(S(M.marble, PX+84.99, 15.09, PZ-27.18, 0.77, 0.77, 0.77));
    _holo.push(S(M.marble, PX+83.09, 23.43, PZ-27.45, 1.75, 1.75, 1.75));
  }
  function compressorHall() {
    // Compressor hall + louvers � anchor offset (-84,40), 88 boxes / 20 cyls / 4 spheres.
    B(M.concrete, PX-79.80, 14.07, PZ+46.81, 12.93, 7.12, 3.07, 0.79, true, { kind: 'compressor' }); // cornice/trim course 0
    B(M.brickNeo, PX-73.14, 8.32, PZ+31.37, 2.40, 1.32, 4.23, 0.79, false);
    B(M.steel, PX-75.75, 32.66, PZ+44.75, 5.65, 4.12, 6.38, 0.00, false);
    B(M.glassDark, PX-92.36, 13.63, PZ+38.31, 1.13, 2.98, 2.17, 1.57, false);
    B(M.concrete, PX-87.86, 38.06, PZ+45.93, 5.36, 1.04, 3.63, 0.79, false); // railing baluster panel 0
    B(M.brickNeo, PX-88.90, 16.04, PZ+41.83, 3.46, 1.30, 5.31, 1.57, false);
    B(M.steel, PX-95.34, 8.87, PZ+35.26, 3.28, 0.34, 4.19, 0.00, false);
    B(M.glassDark, PX-73.16, 22.20, PZ+47.95, 13.96, 3.26, 0.63, 0.39, false);
    B(M.concrete, PX-93.27, 24.00, PZ+32.60, 4.47, 2.66, 6.12, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-93.27, 24.60, PZ+32.60, 4.02, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-84.85, 15.85, PZ+38.32, 0.59, 1.06, 2.76, 0.00, false);
    B(M.steel, PX-87.26, 16.25, PZ+37.43, 5.39, 6.16, 3.91, 0.00, false);
    B(M.glassDark, PX-87.23, 32.77, PZ+31.68, 3.86, 1.53, 4.36, 0.00, false);
    B(M.concrete, PX-94.78, 29.43, PZ+33.57, 0.79, 1.57, 6.09, 0.79, false); // cornice/trim course 1
    B(M.brickNeo, PX-88.59, 6.26, PZ+33.94, 3.12, 2.16, 5.80, 1.57, false);
    B(M.steel, PX-81.69, 35.44, PZ+47.54, 4.20, 0.87, 1.21, 1.57, false);
    B(M.glassDark, PX-94.77, 11.31, PZ+47.79, 0.61, 2.77, 0.45, 0.79, false);
    B(M.concrete, PX-95.85, 23.72, PZ+33.95, 6.28, 3.50, 5.55, 0.00, false); // railing baluster panel 1
    B(M.brickNeo, PX-92.70, 2.42, PZ+36.34, 2.38, 1.35, 3.96, 1.57, false);
    B(M.steel, PX-95.22, 21.70, PZ+34.19, 2.29, 2.95, 3.10, 0.79, false);
    B(M.glassDark, PX-72.59, 8.49, PZ+32.06, 6.64, 0.32, 2.15, 0.00, false);
    B(M.concrete, PX-90.96, 10.66, PZ+37.22, 6.42, 9.59, 2.70, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-90.96, 11.26, PZ+37.22, 5.78, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-81.76, 9.01, PZ+33.09, 2.50, 1.31, 2.63, 1.57, false);
    B(M.steel, PX-88.82, 37.80, PZ+34.23, 2.80, 1.83, 1.75, 0.00, false);
    B(M.glassDark, PX-95.89, 9.48, PZ+39.49, 1.66, 1.55, 4.73, 0.39, true, { kind: 'compressor' });
    B(M.concrete, PX-85.94, 35.60, PZ+40.10, 5.25, 4.64, 1.04, 0.79, false); // cornice/trim course 2
    B(M.brickNeo, PX-73.21, 5.56, PZ+35.65, 4.83, 7.55, 1.27, 0.79, false);
    B(M.steel, PX-84.81, 28.05, PZ+37.58, 5.59, 0.97, 2.28, 0.00, false);
    B(M.glassDark, PX-80.84, 36.36, PZ+38.61, 4.48, 3.65, 5.63, 1.57, false);
    B(M.concrete, PX-75.86, 33.51, PZ+34.89, 2.06, 1.81, 1.54, 0.00, false); // railing baluster panel 2
    B(M.brickNeo, PX-80.35, 34.30, PZ+39.59, 5.95, 4.13, 5.72, 0.39, false);
    B(M.steel, PX-87.81, 19.81, PZ+40.71, 3.96, 10.26, 6.41, 0.39, false);
    B(M.glassDark, PX-82.07, 24.62, PZ+41.62, 5.19, 0.55, 1.71, 0.00, false);
    B(M.concrete, PX-84.04, 27.61, PZ+41.19, 5.64, 2.59, 3.63, 0.39, false); // signage frame / fascia 2
    B(M.neonCyan, PX-84.04, 28.21, PZ+41.19, 5.08, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-87.68, 29.86, PZ+36.15, 0.44, 3.61, 1.80, 0.00, false);
    B(M.steel, PX-90.04, 36.37, PZ+40.63, 3.54, 1.86, 5.34, 0.00, false);
    B(M.glassDark, PX-89.30, 0.94, PZ+36.50, 6.74, 7.31, 6.48, 0.79, false);
    B(M.concrete, PX-74.12, 20.28, PZ+35.13, 6.63, 4.08, 1.59, 0.00, false); // cornice/trim course 3
    B(M.brickNeo, PX-81.82, 22.90, PZ+32.66, 5.09, 0.53, 5.27, 0.39, false);
    B(M.steel, PX-76.92, 13.97, PZ+47.45, 5.78, 4.53, 4.08, 0.00, false);
    B(M.glassDark, PX-90.70, 23.65, PZ+45.28, 1.39, 3.56, 0.47, 0.79, false);
    B(M.concrete, PX-90.52, 29.90, PZ+42.30, 3.13, 2.75, 3.97, 0.79, false); // railing baluster panel 3
    B(M.brickNeo, PX-83.48, 13.93, PZ+46.09, 2.17, 0.60, 3.97, 0.39, false);
    B(M.steel, PX-94.23, 16.47, PZ+44.12, 2.35, 3.20, 4.23, 0.00, false);
    B(M.glassDark, PX-93.16, 8.10, PZ+48.85, 3.33, 3.17, 6.68, 1.57, false);
    B(M.concrete, PX-86.79, 32.18, PZ+33.45, 4.85, 0.71, 5.10, 0.39, false); // signage frame / fascia 3
    B(M.neonCyan, PX-86.79, 32.78, PZ+33.45, 4.37, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-74.23, 12.96, PZ+37.23, 5.56, 5.16, 4.27, 0.00, false);
    B(M.steel, PX-73.68, 20.65, PZ+48.09, 0.74, 2.17, 3.83, 1.57, true, { kind: 'compressor' });
    B(M.glassDark, PX-78.76, 11.16, PZ+39.94, 4.40, 3.60, 4.87, 0.79, false);
    B(M.concrete, PX-74.00, 4.00, PZ+33.53, 4.70, 2.66, 6.35, 0.00, false); // cornice/trim course 4
    B(M.brickNeo, PX-72.74, 37.83, PZ+39.11, 8.34, 1.27, 5.51, 0.00, false);
    B(M.steel, PX-89.14, 24.90, PZ+39.59, 2.81, 6.78, 5.96, 0.79, false);
    B(M.glassDark, PX-88.98, 8.88, PZ+48.31, 4.75, 2.37, 6.53, 0.39, false);
    B(M.concrete, PX-83.36, 18.82, PZ+37.31, 5.05, 2.81, 1.51, 0.00, false); // railing baluster panel 4
    B(M.brickNeo, PX-95.29, 23.32, PZ+42.04, 0.79, 0.28, 5.50, 0.00, false);
    B(M.steel, PX-85.32, 28.25, PZ+46.61, 2.10, 3.17, 7.77, 1.57, false);
    B(M.glassDark, PX-92.83, 26.31, PZ+39.97, 2.18, 10.57, 2.76, 1.57, false);
    B(M.concrete, PX-88.65, 13.21, PZ+44.42, 8.36, 4.50, 0.52, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-88.65, 13.81, PZ+44.42, 7.52, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-92.30, 31.70, PZ+31.03, 4.62, 1.62, 0.64, 0.79, false);
    B(M.steel, PX-90.09, 3.88, PZ+35.10, 2.62, 0.36, 4.54, 0.00, false);
    B(M.glassDark, PX-76.52, 19.63, PZ+40.82, 4.30, 3.15, 5.69, 0.00, false);
    B(M.concrete, PX-93.45, 4.13, PZ+37.15, 4.62, 6.13, 1.96, 0.39, false); // cornice/trim course 5
    B(M.brickNeo, PX-74.34, 14.08, PZ+43.31, 1.94, 3.12, 0.71, 0.00, false);
    B(M.steel, PX-95.11, 21.28, PZ+36.55, 6.33, 1.74, 5.13, 0.79, false);
    B(M.glassDark, PX-76.66, 26.97, PZ+39.59, 5.79, 3.36, 6.92, 0.00, false);
    B(M.concrete, PX-74.21, 30.97, PZ+36.81, 0.89, 2.59, 0.32, 1.57, false); // railing baluster panel 5
    B(M.brickNeo, PX-76.63, 12.19, PZ+33.27, 0.92, 2.93, 5.58, 0.79, false);
    B(M.steel, PX-83.89, 29.04, PZ+43.57, 5.89, 3.12, 0.37, 0.00, false);
    B(M.glassDark, PX-72.85, 19.72, PZ+37.48, 5.50, 2.83, 5.43, 0.79, false);
    B(M.concrete, PX-92.38, 36.43, PZ+48.51, 2.76, 2.00, 5.94, 0.79, false); // signage frame / fascia 5
    B(M.neonCyan, PX-92.38, 37.03, PZ+48.51, 2.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-73.35, 25.06, PZ+32.97, 1.53, 1.93, 3.52, 0.00, true, { kind: 'compressor' });
    B(M.steel, PX-76.31, 5.33, PZ+35.94, 7.95, 3.15, 3.22, 0.00, false);
    B(M.glassDark, PX-73.05, 19.81, PZ+41.66, 0.50, 3.33, 2.38, 0.00, false);
    B(M.concrete, PX-74.18, 8.87, PZ+38.85, 2.73, 4.15, 4.97, 1.57, false); // cornice/trim course 6
    B(M.brickNeo, PX-75.37, 37.61, PZ+37.96, 5.25, 1.54, 4.23, 0.39, false);
    B(M.steel, PX-78.33, 13.90, PZ+45.14, 2.94, 1.07, 3.35, 0.79, false);
    B(M.glassDark, PX-83.72, 35.83, PZ+43.70, 1.64, 8.56, 5.63, 0.39, false);
    B(M.concrete, PX-78.87, 8.38, PZ+34.61, 2.04, 2.97, 6.45, 0.39, false); // railing baluster panel 6
    B(M.brickNeo, PX-91.60, 14.28, PZ+48.05, 5.80, 2.24, 5.23, 0.00, false);
    B(M.steel, PX-76.97, 26.94, PZ+36.09, 6.59, 4.02, 0.45, 0.00, false);
    B(M.glassDark, PX-74.38, 20.70, PZ+34.58, 0.42, 4.54, 0.88, 0.79, false);
    B(M.concrete, PX-82.20, 32.48, PZ+43.78, 6.68, 10.76, 5.91, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-82.20, 33.08, PZ+43.78, 6.01, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.brickNeo, PX-76.80, 37.94, PZ+44.02, 4.35, 0.93, 1.05, 0.39, false);
    B(M.steel, PX-73.62, 27.13, PZ+33.97, 2.47, 2.26, 2.42, 0.00, false);
    B(M.glassDark, PX-82.83, 18.28, PZ+31.49, 0.60, 4.11, 2.67, 0.00, false);
    B(M.concrete, PX-75.80, 12.60, PZ+46.98, 4.63, 1.54, 4.56, 0.00, false); // cornice/trim course 7
    B(M.brickNeo, PX-79.14, 17.72, PZ+38.13, 1.89, 2.10, 0.98, 0.79, false);
    B(M.steel, PX-76.86, 2.60, PZ+37.14, 1.37, 4.58, 5.18, 0.39, false);
    B(M.glassDark, PX-95.29, 36.08, PZ+37.38, 5.31, 2.59, 5.04, 0.39, false);
    C(M.steel, PX-75.38, 22.35, PZ+46.10, 5.17, 17.79, true); // pipe/column 0
    C(M.steel, PX-72.10, 24.39, PZ+34.47, 2.19, 2.08, false);
    C(M.steel, PX-80.90, 24.68, PZ+44.82, 0.85, 2.11, false);
    C(M.steel, PX-74.96, 3.72, PZ+45.56, 1.21, 5.58, false);
    C(M.steel, PX-87.36, 3.44, PZ+43.61, 3.76, 3.28, false);
    C(M.steel, PX-72.10, 19.06, PZ+33.63, 2.26, 1.87, false);
    C(M.steel, PX-86.87, 5.05, PZ+40.00, 0.72, 17.74, false);
    C(M.steel, PX-76.89, 28.45, PZ+48.96, 1.14, 2.23, false);
    C(M.steel, PX-79.71, 36.52, PZ+43.22, 3.65, 9.37, false); // pipe/column 8
    C(M.steel, PX-79.49, 3.36, PZ+48.87, 1.72, 9.60, false);
    C(M.steel, PX-73.24, 1.37, PZ+43.37, 1.97, 2.13, false);
    C(M.steel, PX-73.97, 20.15, PZ+48.54, 0.62, 8.00, false);
    C(M.steel, PX-72.61, 10.89, PZ+41.70, 0.86, 11.99, false);
    C(M.steel, PX-77.96, 15.02, PZ+47.64, 1.53, 2.54, false);
    C(M.steel, PX-90.26, 9.42, PZ+45.91, 1.53, 8.55, false);
    C(M.steel, PX-77.30, 24.96, PZ+46.10, 1.75, 8.50, false);
    C(M.steel, PX-84.40, 7.76, PZ+36.19, 5.72, 3.04, false); // pipe/column 16
    C(M.steel, PX-86.13, 23.21, PZ+31.17, 1.90, 2.43, false);
    C(M.steel, PX-95.05, 35.83, PZ+31.99, 1.70, 11.26, false);
    C(M.steel, PX-77.40, 21.42, PZ+43.63, 0.53, 3.24, true);
    _holo.push(S(M.winGold, PX-91.00, 9.25, PZ+37.13, 1.49, 1.49, 1.49));
    _holo.push(S(M.winGold, PX-86.87, 16.08, PZ+37.88, 2.28, 2.28, 2.28));
    _holo.push(S(M.winGold, PX-92.52, 12.97, PZ+32.90, 1.83, 1.83, 1.83));
    _holo.push(S(M.winGold, PX-81.13, 26.64, PZ+40.48, 1.75, 1.75, 1.75));
  }
  function powerSub() {
    // Pad substation + transformer bays � anchor offset (84,44), 80 boxes / 28 cyls / 6 spheres.
    B(M.concrete, PX+89.74, 17.77, PZ+35.12, 13.03, 10.71, 10.71, 0.79, true, { kind: 'substation' }); // cornice/trim course 0
    B(M.signalHousing, PX+83.93, 18.05, PZ+36.80, 0.98, 3.69, 3.54, 0.00, false);
    B(M.steel, PX+76.08, 32.54, PZ+38.33, 6.37, 3.91, 2.32, 0.00, false);
    B(M.neonPurple, PX+75.58, 2.58, PZ+38.48, 3.11, 1.71, 2.36, 1.57, false);
    B(M.concrete, PX+81.60, 35.71, PZ+45.95, 0.88, 1.88, 3.38, 0.00, false); // railing baluster panel 0
    B(M.signalHousing, PX+88.00, 39.43, PZ+50.35, 3.24, 7.36, 2.03, 1.57, false);
    B(M.steel, PX+92.72, 23.85, PZ+46.57, 2.70, 2.43, 6.79, 0.00, false);
    B(M.neonPurple, PX+85.09, 27.64, PZ+37.92, 2.40, 2.70, 0.95, 0.00, false);
    B(M.concrete, PX+74.56, 2.58, PZ+52.25, 1.80, 1.27, 1.51, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX+74.56, 3.18, PZ+52.25, 1.62, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+86.67, 30.02, PZ+41.07, 1.98, 1.48, 9.18, 0.79, false);
    B(M.steel, PX+95.08, 11.25, PZ+44.64, 6.39, 8.34, 1.14, 0.00, false);
    B(M.neonPurple, PX+77.33, 15.11, PZ+43.41, 3.04, 0.94, 2.57, 0.00, false);
    B(M.concrete, PX+85.15, 25.92, PZ+48.07, 0.73, 0.33, 1.71, 0.00, false); // cornice/trim course 1
    B(M.signalHousing, PX+82.11, 33.05, PZ+41.29, 1.99, 3.37, 2.81, 0.39, false);
    B(M.steel, PX+79.89, 3.24, PZ+49.19, 0.97, 0.88, 5.74, 0.79, false);
    B(M.neonPurple, PX+83.16, 37.87, PZ+37.50, 5.81, 6.87, 6.00, 0.00, false);
    B(M.concrete, PX+72.26, 14.88, PZ+48.75, 6.60, 3.08, 1.07, 0.79, false); // railing baluster panel 1
    B(M.signalHousing, PX+74.54, 22.15, PZ+40.84, 2.06, 2.08, 3.50, 0.79, false);
    B(M.steel, PX+72.88, 39.99, PZ+36.41, 0.46, 2.28, 1.60, 0.00, false);
    B(M.neonPurple, PX+74.49, 20.93, PZ+45.23, 5.59, 1.45, 0.38, 0.79, false);
    B(M.concrete, PX+85.28, 12.73, PZ+48.97, 0.41, 0.26, 2.57, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX+85.28, 13.33, PZ+48.97, 0.37, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+76.88, 14.00, PZ+44.64, 8.17, 3.83, 5.89, 0.00, false);
    B(M.steel, PX+87.72, 20.14, PZ+51.72, 4.69, 1.58, 0.70, 0.00, false);
    B(M.neonPurple, PX+81.44, 1.00, PZ+40.79, 4.66, 1.84, 2.80, 0.00, true, { kind: 'substation' });
    B(M.concrete, PX+94.47, 21.89, PZ+48.24, 3.90, 4.53, 2.43, 0.00, false); // cornice/trim course 2
    B(M.signalHousing, PX+90.83, 36.80, PZ+41.69, 4.93, 7.22, 1.00, 0.00, false);
    B(M.steel, PX+72.27, 13.20, PZ+43.69, 0.51, 2.70, 4.06, 1.57, false);
    B(M.neonPurple, PX+87.58, 24.42, PZ+36.46, 3.25, 1.04, 1.96, 0.00, false);
    B(M.concrete, PX+81.77, 24.98, PZ+43.00, 11.56, 1.61, 3.26, 1.57, false); // railing baluster panel 2
    B(M.signalHousing, PX+85.20, 6.66, PZ+36.24, 3.71, 3.74, 3.39, 1.57, false);
    B(M.steel, PX+82.62, 32.31, PZ+48.40, 2.94, 10.68, 0.41, 0.79, false);
    B(M.neonPurple, PX+88.04, 21.06, PZ+47.61, 0.72, 4.60, 3.47, 0.00, false);
    B(M.concrete, PX+83.24, 20.34, PZ+47.07, 2.99, 1.35, 5.84, 1.57, false); // signage frame / fascia 2
    B(M.neonCyan, PX+83.24, 20.94, PZ+47.07, 2.69, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+77.50, 26.55, PZ+39.30, 1.57, 1.20, 1.39, 1.57, false);
    B(M.steel, PX+93.26, 34.56, PZ+42.46, 0.34, 3.21, 5.65, 0.39, false);
    B(M.neonPurple, PX+95.31, 37.36, PZ+43.89, 8.07, 10.42, 1.21, 0.79, false);
    B(M.concrete, PX+81.67, 36.55, PZ+40.59, 2.68, 3.67, 4.39, 0.39, false); // cornice/trim course 3
    B(M.signalHousing, PX+85.59, 20.37, PZ+52.79, 4.64, 0.93, 2.22, 0.00, false);
    B(M.steel, PX+78.50, 28.56, PZ+39.89, 4.14, 0.49, 3.25, 0.79, false);
    B(M.neonPurple, PX+77.31, 31.80, PZ+43.37, 6.59, 0.36, 5.42, 0.39, false);
    B(M.concrete, PX+87.02, 39.54, PZ+42.17, 4.30, 10.44, 4.90, 0.00, false); // railing baluster panel 3
    B(M.signalHousing, PX+94.86, 6.42, PZ+42.64, 0.85, 0.56, 2.50, 0.00, false);
    B(M.steel, PX+92.20, 26.42, PZ+41.00, 4.75, 1.97, 3.56, 0.00, false);
    B(M.neonPurple, PX+75.22, 27.38, PZ+41.59, 5.61, 0.53, 4.90, 0.00, false);
    B(M.concrete, PX+82.34, 29.05, PZ+41.13, 0.59, 0.62, 2.39, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+82.34, 29.65, PZ+41.13, 0.53, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+80.84, 30.96, PZ+38.97, 0.49, 7.17, 10.54, 0.39, false);
    B(M.steel, PX+78.72, 20.95, PZ+48.15, 6.29, 2.32, 5.29, 0.39, true, { kind: 'substation' });
    B(M.neonPurple, PX+87.14, 1.59, PZ+38.28, 3.67, 3.68, 4.99, 1.57, false);
    B(M.concrete, PX+92.30, 12.23, PZ+50.89, 5.33, 1.38, 2.85, 0.00, false); // cornice/trim course 4
    B(M.signalHousing, PX+74.00, 34.23, PZ+35.05, 4.20, 2.51, 2.77, 0.00, false);
    B(M.steel, PX+83.70, 30.05, PZ+36.98, 5.71, 7.67, 6.70, 0.00, false);
    B(M.neonPurple, PX+91.57, 12.73, PZ+37.85, 2.79, 2.60, 1.45, 0.00, false);
    B(M.concrete, PX+72.28, 19.78, PZ+50.36, 2.88, 2.75, 0.83, 1.57, false); // railing baluster panel 4
    B(M.signalHousing, PX+90.23, 26.56, PZ+39.28, 2.41, 2.28, 5.23, 0.39, false);
    B(M.steel, PX+91.72, 15.75, PZ+40.49, 2.08, 1.77, 8.70, 0.39, false);
    B(M.neonPurple, PX+79.22, 19.45, PZ+44.25, 6.78, 0.77, 3.78, 0.00, false);
    B(M.concrete, PX+75.78, 6.51, PZ+47.90, 6.06, 1.71, 2.65, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+75.78, 7.11, PZ+47.90, 5.45, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+84.77, 16.68, PZ+47.64, 0.93, 4.12, 4.50, 0.00, false);
    B(M.steel, PX+91.84, 13.49, PZ+51.81, 3.75, 0.65, 1.44, 1.57, false);
    B(M.neonPurple, PX+83.57, 8.19, PZ+38.43, 5.18, 1.01, 0.38, 0.39, false);
    B(M.concrete, PX+91.25, 23.36, PZ+51.84, 4.37, 7.37, 1.20, 0.00, false); // cornice/trim course 5
    B(M.signalHousing, PX+82.24, 29.68, PZ+46.38, 2.98, 1.89, 4.15, 1.57, false);
    B(M.steel, PX+89.71, 19.46, PZ+40.93, 3.03, 4.32, 3.54, 1.57, false);
    B(M.neonPurple, PX+90.87, 17.69, PZ+52.96, 6.17, 3.57, 9.82, 0.00, false);
    B(M.concrete, PX+95.49, 32.40, PZ+47.93, 3.17, 3.22, 5.59, 0.00, false); // railing baluster panel 5
    B(M.signalHousing, PX+82.03, 9.21, PZ+51.28, 1.00, 1.90, 1.93, 0.79, false);
    B(M.steel, PX+88.60, 27.33, PZ+50.93, 0.60, 1.09, 3.63, 0.00, false);
    B(M.neonPurple, PX+77.46, 10.98, PZ+48.67, 2.77, 1.44, 5.68, 1.57, false);
    B(M.concrete, PX+74.16, 22.36, PZ+41.64, 2.08, 2.12, 6.51, 0.79, false); // signage frame / fascia 5
    B(M.neonCyan, PX+74.16, 22.96, PZ+41.64, 1.87, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.signalHousing, PX+91.83, 9.88, PZ+49.39, 6.44, 3.16, 3.55, 1.57, true, { kind: 'substation' });
    B(M.steel, PX+76.60, 18.64, PZ+37.60, 14.27, 10.84, 1.68, 1.57, false);
    B(M.neonPurple, PX+88.52, 1.39, PZ+50.48, 1.63, 4.05, 4.84, 0.00, false);
    B(M.concrete, PX+92.21, 11.53, PZ+46.09, 0.43, 3.71, 1.04, 0.79, false); // cornice/trim course 6
    B(M.signalHousing, PX+89.92, 2.05, PZ+46.75, 0.88, 0.50, 2.50, 0.79, false);
    B(M.steel, PX+80.47, 38.41, PZ+38.64, 1.68, 3.01, 3.06, 0.00, false);
    B(M.neonPurple, PX+79.14, 24.17, PZ+43.86, 0.39, 2.72, 1.92, 0.79, false);
    B(M.concrete, PX+87.73, 6.56, PZ+45.01, 6.54, 4.21, 1.56, 0.00, false); // railing baluster panel 6
    B(M.signalHousing, PX+94.81, 21.31, PZ+49.41, 7.12, 0.93, 4.65, 0.00, false);
    B(M.steel, PX+72.04, 12.60, PZ+44.91, 2.85, 4.49, 4.35, 0.00, false);
    B(M.neonPurple, PX+83.72, 17.92, PZ+49.86, 4.29, 2.68, 3.39, 1.57, false);
    C(M.steel, PX+80.66, 10.60, PZ+44.40, 2.93, 1.79, true); // pipe/column 0
    C(M.neonPurple, PX+72.96, 5.08, PZ+47.44, 0.32, 3.98, false);
    C(M.steel, PX+79.11, 13.19, PZ+41.23, 1.83, 3.53, false);
    C(M.neonPurple, PX+92.87, 3.14, PZ+45.30, 0.86, 9.40, false);
    C(M.steel, PX+80.06, 38.48, PZ+39.89, 5.30, 6.29, false);
    C(M.neonPurple, PX+81.04, 2.53, PZ+40.78, 0.27, 6.01, false);
    C(M.steel, PX+84.48, 35.85, PZ+51.87, 1.04, 7.90, false);
    C(M.neonPurple, PX+77.82, 24.62, PZ+37.87, 0.76, 4.93, false);
    C(M.steel, PX+95.10, 6.94, PZ+35.33, 1.03, 7.63, false); // pipe/column 8
    C(M.neonPurple, PX+94.14, 28.62, PZ+39.66, 1.02, 3.37, false);
    C(M.steel, PX+79.67, 31.02, PZ+41.06, 1.02, 5.95, false);
    C(M.neonPurple, PX+86.99, 11.78, PZ+38.85, 1.77, 7.28, false);
    C(M.steel, PX+77.54, 14.82, PZ+43.67, 5.20, 5.06, false);
    C(M.neonPurple, PX+92.38, 26.63, PZ+52.32, 0.91, 6.73, false);
    C(M.steel, PX+93.96, 32.19, PZ+44.87, 0.37, 8.82, false);
    C(M.neonPurple, PX+76.34, 4.20, PZ+44.80, 2.29, 3.71, false);
    C(M.steel, PX+80.98, 3.98, PZ+42.83, 3.59, 6.08, false); // pipe/column 16
    C(M.neonPurple, PX+85.96, 16.64, PZ+37.86, 1.60, 9.13, false);
    C(M.steel, PX+92.69, 23.80, PZ+48.61, 1.74, 9.84, false);
    C(M.neonPurple, PX+95.81, 31.88, PZ+36.79, 1.56, 8.90, true);
    C(M.steel, PX+93.98, 17.60, PZ+50.23, 5.54, 6.21, false);
    C(M.neonPurple, PX+95.68, 0.55, PZ+47.35, 0.31, 5.85, false);
    C(M.steel, PX+95.10, 23.30, PZ+50.15, 1.61, 7.91, false);
    C(M.neonPurple, PX+72.17, 32.85, PZ+51.46, 2.04, 1.14, false);
    C(M.steel, PX+80.26, 36.63, PZ+42.42, 4.67, 9.31, false); // pipe/column 24
    C(M.neonPurple, PX+83.25, 10.49, PZ+49.71, 1.04, 7.01, false);
    C(M.steel, PX+79.67, 9.49, PZ+40.61, 2.18, 4.34, false);
    C(M.neonPurple, PX+84.99, 9.96, PZ+38.86, 0.70, 9.53, false);
    _beacons.push(S(M.neonPurple, PX+87.65, 28.82, PZ+47.64, 1.02, 1.02, 1.02));
    _beacons.push(S(M.neonPurple, PX+81.56, 10.65, PZ+51.09, 2.17, 2.17, 2.17));
    _beacons.push(S(M.neonPurple, PX+89.36, 27.32, PZ+39.41, 0.65, 0.65, 0.65));
    _beacons.push(S(M.neonPurple, PX+85.16, 21.50, PZ+42.26, 2.07, 2.07, 2.07));
    _beacons.push(S(M.neonPurple, PX+90.32, 10.20, PZ+37.43, 2.77, 2.77, 2.77));
    _beacons.push(S(M.neonPurple, PX+87.73, 13.85, PZ+42.15, 1.75, 1.75, 1.75));
  }
  function heliumFarm() {
    // Helium bottle farm + manifold � anchor offset (-40,-72), 60 boxes / 52 cyls / 8 spheres.
    B(M.steel, PX-49.50, 35.67, PZ-75.56, 9.92, 4.22, 11.24, 0.00, true, { kind: 'helium' }); // cornice/trim course 0
    B(M.neonGreen, PX-35.72, 21.36, PZ-78.47, 1.25, 4.24, 2.02, 0.00, false);
    B(M.concrete, PX-35.11, 8.38, PZ-76.55, 1.50, 4.32, 4.86, 0.79, false);
    B(M.steel, PX-45.34, 26.43, PZ-78.39, 2.10, 4.72, 4.73, 0.39, false);
    B(M.neonGreen, PX-36.47, 18.48, PZ-74.07, 2.36, 2.56, 6.35, 0.00, false); // railing baluster panel 0
    B(M.concrete, PX-49.16, 27.40, PZ-75.22, 5.34, 10.84, 4.88, 0.79, false);
    B(M.steel, PX-51.88, 26.19, PZ-66.04, 6.21, 3.15, 3.45, 1.57, false);
    B(M.neonGreen, PX-31.11, 28.82, PZ-68.57, 3.97, 1.87, 3.99, 0.79, false);
    B(M.concrete, PX-46.36, 39.75, PZ-78.98, 4.44, 1.75, 6.10, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX-46.36, 40.35, PZ-78.98, 4.00, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-25.91, 26.79, PZ-78.97, 1.00, 3.57, 0.71, 0.79, false);
    B(M.neonGreen, PX-27.62, 12.97, PZ-74.99, 6.73, 7.64, 1.61, 1.57, false);
    B(M.concrete, PX-33.95, 11.64, PZ-65.31, 4.80, 2.33, 3.16, 0.00, false);
    B(M.steel, PX-34.31, 35.42, PZ-73.69, 4.65, 1.10, 5.76, 0.00, false); // cornice/trim course 1
    B(M.neonGreen, PX-40.97, 4.92, PZ-65.12, 3.82, 4.16, 2.73, 0.39, false);
    B(M.concrete, PX-29.08, 6.64, PZ-72.32, 13.26, 2.43, 3.77, 0.39, false);
    B(M.steel, PX-49.90, 37.02, PZ-71.12, 3.50, 2.89, 3.70, 0.79, false);
    B(M.neonGreen, PX-45.20, 13.71, PZ-68.84, 5.50, 1.80, 6.37, 0.00, false); // railing baluster panel 1
    B(M.concrete, PX-35.03, 12.87, PZ-75.01, 0.71, 1.53, 3.45, 0.00, false);
    B(M.steel, PX-27.24, 11.04, PZ-70.28, 4.35, 2.43, 8.28, 0.00, false);
    B(M.neonGreen, PX-26.71, 13.12, PZ-65.45, 1.87, 1.07, 3.47, 0.79, false);
    B(M.concrete, PX-45.26, 21.56, PZ-65.37, 2.96, 1.93, 0.69, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-45.26, 22.16, PZ-65.37, 2.66, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-53.24, 29.44, PZ-70.59, 0.57, 0.53, 1.75, 0.39, false);
    B(M.neonGreen, PX-30.45, 29.52, PZ-76.54, 6.50, 0.48, 2.51, 1.57, false);
    B(M.concrete, PX-35.19, 37.66, PZ-75.00, 2.67, 3.41, 5.55, 1.57, true, { kind: 'helium' });
    B(M.steel, PX-50.06, 30.56, PZ-71.41, 6.37, 2.65, 6.57, 0.39, false); // cornice/trim course 2
    B(M.neonGreen, PX-36.37, 37.24, PZ-69.54, 2.57, 3.38, 6.11, 0.00, false);
    B(M.concrete, PX-51.93, 31.10, PZ-68.29, 2.22, 0.26, 2.88, 0.00, false);
    B(M.steel, PX-49.98, 0.92, PZ-75.10, 1.31, 2.62, 8.72, 0.00, false);
    B(M.neonGreen, PX-45.16, 35.51, PZ-74.53, 13.62, 3.88, 2.90, 0.79, false); // railing baluster panel 2
    B(M.concrete, PX-49.22, 3.94, PZ-66.60, 3.40, 4.49, 1.50, 1.57, false);
    B(M.steel, PX-44.63, 19.60, PZ-72.03, 0.57, 1.23, 4.45, 0.00, false);
    B(M.neonGreen, PX-39.10, 27.56, PZ-76.30, 4.59, 3.45, 2.25, 0.79, false);
    B(M.concrete, PX-42.91, 37.59, PZ-66.89, 2.30, 1.01, 6.12, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-42.91, 38.19, PZ-66.89, 2.07, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-29.19, 4.04, PZ-70.40, 6.51, 4.29, 2.67, 0.39, false);
    B(M.neonGreen, PX-45.60, 8.50, PZ-76.56, 0.34, 0.35, 5.79, 0.79, false);
    B(M.concrete, PX-28.04, 32.31, PZ-78.57, 0.56, 9.65, 4.85, 0.00, false);
    B(M.steel, PX-47.59, 5.64, PZ-77.82, 2.05, 2.43, 10.43, 0.00, false); // cornice/trim course 3
    B(M.neonGreen, PX-35.35, 5.36, PZ-74.39, 1.48, 4.49, 4.58, 0.00, false);
    B(M.concrete, PX-28.40, 14.02, PZ-65.92, 5.97, 1.86, 6.56, 0.79, false);
    B(M.steel, PX-27.68, 29.49, PZ-69.12, 5.73, 1.91, 6.40, 0.00, false);
    B(M.neonGreen, PX-37.75, 24.63, PZ-69.53, 3.70, 4.99, 5.20, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX-33.87, 37.72, PZ-66.87, 0.36, 1.38, 3.42, 0.39, false);
    B(M.steel, PX-43.63, 14.68, PZ-70.17, 13.52, 4.43, 2.32, 0.39, false);
    B(M.neonGreen, PX-39.64, 12.48, PZ-76.49, 2.37, 2.82, 2.28, 1.57, false);
    B(M.concrete, PX-47.46, 14.26, PZ-74.15, 3.53, 1.30, 4.45, 1.57, false); // signage frame / fascia 3
    B(M.neonCyan, PX-47.46, 14.86, PZ-74.15, 3.18, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-50.35, 8.91, PZ-78.96, 6.57, 0.59, 0.84, 0.79, false);
    B(M.neonGreen, PX-36.80, 17.26, PZ-77.90, 5.25, 2.26, 5.10, 0.79, true, { kind: 'helium' });
    B(M.concrete, PX-38.74, 24.76, PZ-66.57, 2.37, 4.04, 2.79, 0.79, false);
    B(M.steel, PX-48.24, 8.68, PZ-69.39, 2.48, 2.41, 1.98, 0.00, false); // cornice/trim course 4
    B(M.neonGreen, PX-42.78, 31.24, PZ-78.37, 6.28, 3.00, 3.42, 0.79, false);
    B(M.concrete, PX-53.78, 16.76, PZ-72.39, 0.32, 2.46, 5.83, 0.00, false);
    B(M.steel, PX-29.78, 25.27, PZ-76.08, 0.77, 2.53, 1.80, 1.57, false);
    B(M.neonGreen, PX-43.66, 8.08, PZ-67.41, 0.94, 3.65, 3.54, 0.00, false); // railing baluster panel 4
    B(M.concrete, PX-36.46, 8.17, PZ-78.13, 3.89, 2.25, 2.54, 0.00, false);
    B(M.steel, PX-30.75, 6.50, PZ-68.04, 3.31, 2.99, 4.22, 0.00, false);
    B(M.neonGreen, PX-47.24, 35.94, PZ-69.78, 4.42, 6.02, 3.78, 0.00, false);
    B(M.concrete, PX-46.64, 39.63, PZ-70.60, 1.99, 2.43, 2.78, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-46.64, 40.23, PZ-70.60, 1.79, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-31.48, 6.62, PZ-65.73, 6.39, 1.80, 4.87, 0.00, false);
    B(M.neonGreen, PX-51.06, 4.28, PZ-66.02, 3.64, 3.50, 0.66, 0.00, false);
    B(M.concrete, PX-51.56, 11.65, PZ-66.96, 4.60, 0.61, 5.53, 0.00, false);
    C(M.steel, PX-36.46, 29.32, PZ-69.13, 4.22, 9.16, true); // pipe/column 0
    C(M.neonGreen, PX-28.66, 37.25, PZ-71.52, 2.34, 2.59, false);
    C(M.steel, PX-38.61, 32.11, PZ-67.41, 0.32, 6.34, false);
    C(M.neonGreen, PX-34.43, 3.26, PZ-78.03, 1.82, 0.65, false);
    C(M.steel, PX-26.61, 15.39, PZ-76.13, 1.08, 2.94, false);
    C(M.neonGreen, PX-50.22, 29.86, PZ-74.23, 1.32, 4.83, false);
    C(M.steel, PX-32.73, 11.14, PZ-72.40, 2.10, 18.50, false);
    C(M.neonGreen, PX-52.74, 30.38, PZ-67.75, 0.59, 6.03, false);
    C(M.steel, PX-40.08, 35.61, PZ-77.70, 4.99, 0.72, false); // pipe/column 8
    C(M.neonGreen, PX-33.02, 21.73, PZ-67.17, 1.95, 4.83, false);
    C(M.steel, PX-44.96, 8.30, PZ-71.37, 1.64, 6.85, false);
    C(M.neonGreen, PX-52.41, 1.27, PZ-75.79, 0.97, 7.48, false);
    C(M.steel, PX-43.42, 3.11, PZ-76.69, 2.25, 7.66, false);
    C(M.neonGreen, PX-40.60, 21.29, PZ-72.04, 1.38, 8.59, false);
    C(M.steel, PX-51.97, 37.41, PZ-65.73, 2.03, 5.78, false);
    C(M.neonGreen, PX-53.28, 28.44, PZ-68.58, 1.29, 9.57, false);
    C(M.steel, PX-27.65, 1.09, PZ-74.92, 3.93, 4.52, false); // pipe/column 16
    C(M.neonGreen, PX-33.26, 19.61, PZ-74.53, 1.25, 9.55, false);
    C(M.steel, PX-30.46, 4.10, PZ-76.58, 2.33, 12.90, false);
    C(M.neonGreen, PX-43.84, 18.41, PZ-77.47, 1.07, 5.85, true);
    C(M.steel, PX-47.69, 23.06, PZ-67.46, 4.69, 4.22, false);
    C(M.neonGreen, PX-48.44, 19.15, PZ-67.59, 2.43, 6.87, false);
    C(M.steel, PX-50.88, 0.68, PZ-71.59, 1.81, 1.66, false);
    C(M.neonGreen, PX-42.55, 11.66, PZ-69.51, 1.44, 6.48, false);
    C(M.steel, PX-28.40, 20.83, PZ-66.78, 5.59, 6.29, false); // pipe/column 24
    C(M.neonGreen, PX-34.13, 37.87, PZ-69.18, 1.24, 8.29, false);
    C(M.steel, PX-27.43, 17.14, PZ-73.22, 1.77, 6.70, false);
    C(M.neonGreen, PX-34.43, 29.08, PZ-73.64, 1.64, 5.66, false);
    C(M.steel, PX-47.01, 24.89, PZ-66.64, 0.41, 0.95, false);
    C(M.neonGreen, PX-32.20, 1.38, PZ-69.08, 0.40, 2.37, false);
    C(M.steel, PX-32.03, 33.42, PZ-68.05, 1.58, 14.69, false);
    C(M.neonGreen, PX-32.98, 18.62, PZ-67.88, 2.30, 3.47, false);
    C(M.steel, PX-25.77, 36.85, PZ-68.25, 4.77, 8.41, false); // pipe/column 32
    C(M.neonGreen, PX-41.92, 8.43, PZ-70.50, 2.01, 8.27, false);
    C(M.steel, PX-52.56, 21.13, PZ-75.82, 0.95, 5.84, false);
    C(M.neonGreen, PX-27.55, 28.73, PZ-65.02, 2.44, 2.22, false);
    C(M.steel, PX-44.73, 24.90, PZ-77.95, 4.49, 20.01, false);
    C(M.neonGreen, PX-28.59, 22.39, PZ-71.28, 1.57, 0.86, false);
    C(M.steel, PX-36.16, 9.31, PZ-68.79, 1.30, 6.42, true);
    C(M.neonGreen, PX-36.40, 6.36, PZ-65.11, 1.81, 1.80, false);
    C(M.steel, PX-46.89, 36.55, PZ-77.01, 4.53, 8.05, false); // pipe/column 40
    C(M.neonGreen, PX-41.39, 21.54, PZ-70.60, 1.20, 6.11, false);
    C(M.steel, PX-47.15, 2.26, PZ-77.34, 2.42, 9.40, false);
    C(M.neonGreen, PX-48.11, 36.93, PZ-71.06, 2.18, 8.68, false);
    C(M.steel, PX-39.77, 23.85, PZ-69.99, 1.10, 2.11, false);
    C(M.neonGreen, PX-46.86, 14.97, PZ-67.88, 0.52, 4.06, false);
    C(M.steel, PX-41.34, 16.24, PZ-70.76, 1.08, 7.07, false);
    C(M.neonGreen, PX-38.90, 8.37, PZ-69.47, 1.34, 1.41, false);
    C(M.steel, PX-25.06, 19.71, PZ-77.11, 0.46, 14.12, false); // pipe/column 48
    C(M.neonGreen, PX-36.38, 26.94, PZ-69.59, 2.22, 6.89, false);
    C(M.steel, PX-54.71, 12.29, PZ-75.77, 0.33, 6.90, false);
    C(M.neonGreen, PX-49.36, 9.49, PZ-67.43, 1.44, 6.40, false);
    _holo.push(S(M.winCyan, PX-31.58, 22.56, PZ-72.66, 2.59, 2.59, 2.59));
    _holo.push(S(M.winCyan, PX-38.65, 10.01, PZ-72.18, 1.43, 1.43, 1.43));
    _holo.push(S(M.winCyan, PX-51.41, 4.00, PZ-71.09, 0.46, 0.46, 0.46));
    _holo.push(S(M.winCyan, PX-28.90, 10.08, PZ-73.09, 0.81, 0.81, 0.81));
    _holo.push(S(M.winCyan, PX-29.53, 4.53, PZ-69.11, 1.62, 1.62, 1.62));
    _holo.push(S(M.winCyan, PX-28.13, 27.81, PZ-72.78, 2.19, 2.19, 2.19));
    _holo.push(S(M.winCyan, PX-42.70, 2.19, PZ-68.89, 2.37, 2.37, 2.37));
    _holo.push(S(M.winCyan, PX-41.22, 21.08, PZ-69.21, 1.94, 1.94, 1.94));
  }
  function signageRow() {
    // Pad signage frames row + totems � anchor offset (0,104), 76 boxes / 18 cyls / 6 spheres.
    B(M.steel, PX+7.94, 7.22, PZ+101.47, 12.30, 3.50, 4.28, 0.00, true, { kind: 'signs' }); // cornice/trim course 0
    B(M.neonCyan, PX-25.39, 7.44, PZ+101.03, 3.65, 1.81, 2.19, 0.00, false);
    B(M.neonGold, PX+19.00, 0.89, PZ+103.35, 1.62, 2.13, 5.05, 0.00, false);
    B(M.neonPink, PX+36.72, 17.38, PZ+106.66, 3.22, 4.65, 0.82, 1.57, false);
    B(M.concrete, PX+41.04, 23.32, PZ+101.10, 3.42, 0.64, 3.63, 0.00, false); // railing baluster panel 0
    B(M.steel, PX+44.52, 17.94, PZ+106.29, 4.22, 9.63, 6.16, 0.39, false);
    B(M.neonCyan, PX-30.28, 10.62, PZ+101.98, 0.48, 2.75, 1.33, 0.00, false);
    B(M.neonGold, PX+0.58, 0.72, PZ+106.51, 9.08, 3.19, 2.12, 1.57, false);
    B(M.neonPink, PX+30.73, 9.14, PZ+105.08, 0.62, 2.26, 1.36, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+30.73, 9.74, PZ+105.08, 0.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+46.78, 26.12, PZ+103.05, 2.22, 3.97, 3.96, 0.39, false);
    B(M.steel, PX+12.61, 15.30, PZ+104.05, 3.35, 5.60, 6.37, 1.57, false);
    B(M.neonCyan, PX+5.40, 4.62, PZ+102.08, 1.10, 1.05, 1.74, 0.00, false);
    B(M.neonGold, PX-44.07, 21.74, PZ+106.90, 0.66, 4.68, 6.08, 1.57, false); // cornice/trim course 1
    B(M.neonPink, PX+15.00, 24.60, PZ+106.08, 4.85, 3.87, 0.92, 0.79, false);
    B(M.concrete, PX+17.12, 6.30, PZ+103.10, 9.39, 2.38, 5.83, 0.00, false);
    B(M.steel, PX+36.16, 15.94, PZ+106.01, 1.90, 8.17, 0.56, 0.79, false);
    B(M.neonCyan, PX-36.81, 7.09, PZ+102.27, 3.03, 4.20, 0.57, 0.00, false); // railing baluster panel 1
    B(M.neonGold, PX-47.96, 22.14, PZ+102.72, 0.93, 2.51, 0.59, 0.00, false);
    B(M.neonPink, PX-5.83, 26.38, PZ+103.16, 5.89, 4.43, 11.39, 1.57, false);
    B(M.concrete, PX-43.53, 9.91, PZ+106.52, 1.44, 2.54, 1.27, 0.00, false);
    B(M.steel, PX+7.72, 20.34, PZ+101.16, 6.69, 5.23, 1.74, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX+7.72, 20.94, PZ+101.16, 6.02, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.neonCyan, PX-25.20, 16.55, PZ+106.96, 12.23, 2.09, 6.08, 0.00, false);
    B(M.neonGold, PX+49.53, 13.23, PZ+104.55, 5.82, 2.41, 6.21, 0.00, false);
    B(M.neonPink, PX-48.28, 9.37, PZ+101.46, 1.14, 1.58, 4.43, 0.00, true, { kind: 'signs' });
    B(M.concrete, PX-49.63, 16.82, PZ+104.52, 3.27, 3.30, 4.33, 0.00, false); // cornice/trim course 2
    B(M.steel, PX-5.83, 3.95, PZ+105.87, 3.93, 2.07, 6.26, 0.39, false);
    B(M.neonCyan, PX-7.16, 4.05, PZ+101.41, 2.16, 2.08, 6.19, 0.79, false);
    B(M.neonGold, PX+16.95, 16.90, PZ+104.03, 3.69, 1.04, 5.92, 0.39, false);
    B(M.neonPink, PX-26.98, 3.29, PZ+106.64, 14.03, 2.60, 4.92, 0.00, false); // railing baluster panel 2
    B(M.concrete, PX+1.25, 20.48, PZ+104.33, 6.55, 1.33, 5.96, 0.00, false);
    B(M.steel, PX-32.57, 16.85, PZ+105.99, 3.29, 9.08, 4.43, 0.00, false);
    B(M.neonCyan, PX-19.37, 14.65, PZ+103.84, 5.88, 2.84, 4.44, 0.00, false);
    B(M.neonGold, PX-4.66, 3.69, PZ+101.43, 3.07, 3.91, 5.74, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-4.66, 4.29, PZ+101.43, 2.76, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.neonPink, PX-34.13, 9.71, PZ+105.51, 2.27, 2.10, 4.64, 1.57, false);
    B(M.concrete, PX-25.21, 17.47, PZ+104.04, 2.52, 0.30, 2.37, 0.39, false);
    B(M.steel, PX+29.68, 11.96, PZ+103.68, 3.51, 9.70, 1.54, 0.00, false);
    B(M.neonCyan, PX+8.07, 5.59, PZ+101.08, 6.40, 2.68, 4.52, 0.00, false); // cornice/trim course 3
    B(M.neonGold, PX+22.54, 7.05, PZ+103.94, 5.54, 1.08, 0.66, 0.39, false);
    B(M.neonPink, PX+34.01, 25.84, PZ+102.94, 2.93, 4.38, 5.93, 0.00, false);
    B(M.concrete, PX-40.62, 12.88, PZ+106.80, 4.88, 2.80, 3.53, 0.00, false);
    B(M.steel, PX-28.78, 13.23, PZ+105.22, 4.28, 2.67, 2.86, 0.39, false); // railing baluster panel 3
    B(M.neonCyan, PX+12.93, 12.12, PZ+105.45, 0.71, 4.51, 5.53, 0.39, false);
    B(M.neonGold, PX-1.13, 11.27, PZ+102.81, 10.93, 0.39, 2.08, 0.00, false);
    B(M.neonPink, PX-31.16, 9.26, PZ+101.76, 1.62, 0.29, 4.41, 0.39, false);
    B(M.concrete, PX+18.13, 6.10, PZ+105.71, 4.35, 1.60, 5.77, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX+18.13, 6.70, PZ+105.71, 3.91, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+19.86, 2.14, PZ+102.10, 1.46, 0.47, 7.44, 0.00, false);
    B(M.neonCyan, PX+6.88, 22.59, PZ+101.90, 1.26, 4.55, 1.02, 0.00, true, { kind: 'signs' });
    B(M.neonGold, PX+19.23, 19.70, PZ+105.54, 4.43, 2.51, 4.88, 0.79, false);
    B(M.neonPink, PX+14.82, 2.44, PZ+102.53, 4.15, 2.54, 2.26, 0.79, false); // cornice/trim course 4
    B(M.concrete, PX+37.00, 21.94, PZ+102.51, 3.68, 4.57, 1.33, 0.79, false);
    B(M.steel, PX+23.57, 13.45, PZ+106.59, 3.30, 0.56, 1.03, 1.57, false);
    B(M.neonCyan, PX-13.06, 18.06, PZ+104.34, 1.98, 1.68, 3.73, 0.39, false);
    B(M.neonGold, PX+49.21, 14.04, PZ+104.37, 2.08, 4.14, 1.71, 0.39, false); // railing baluster panel 4
    B(M.neonPink, PX-30.18, 14.55, PZ+101.71, 0.99, 4.10, 6.15, 0.39, false);
    B(M.concrete, PX-7.09, 15.81, PZ+104.75, 3.97, 0.96, 11.60, 0.00, false);
    B(M.steel, PX-1.49, 6.59, PZ+105.68, 2.26, 1.18, 5.35, 0.00, false);
    B(M.neonCyan, PX+35.74, 2.02, PZ+104.08, 4.79, 4.27, 6.77, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX+35.74, 2.62, PZ+104.08, 4.31, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.neonGold, PX+15.53, 11.49, PZ+101.64, 2.61, 3.98, 5.74, 0.00, false);
    B(M.neonPink, PX-25.00, 5.64, PZ+103.54, 4.48, 4.03, 4.89, 0.00, false);
    B(M.concrete, PX+48.16, 3.31, PZ+101.93, 4.70, 2.91, 6.23, 1.57, false);
    B(M.steel, PX-27.37, 6.54, PZ+106.54, 2.34, 3.49, 2.26, 0.00, false); // cornice/trim course 5
    B(M.neonCyan, PX-4.33, 19.22, PZ+103.81, 4.51, 2.55, 1.77, 0.00, false);
    B(M.neonGold, PX-15.19, 6.27, PZ+102.05, 3.10, 4.20, 3.59, 0.00, false);
    B(M.neonPink, PX+8.40, 1.88, PZ+103.36, 12.51, 3.27, 4.47, 1.57, false);
    B(M.concrete, PX+3.19, 10.20, PZ+105.89, 4.97, 3.08, 3.80, 0.39, false); // railing baluster panel 5
    B(M.steel, PX+7.22, 7.32, PZ+102.60, 2.26, 8.48, 1.33, 0.79, false);
    B(M.neonCyan, PX+2.77, 2.96, PZ+105.50, 0.71, 2.73, 1.75, 0.79, false);
    B(M.neonGold, PX-16.18, 8.95, PZ+105.82, 1.65, 0.41, 4.80, 0.79, false);
    B(M.neonPink, PX+26.42, 2.73, PZ+106.64, 0.79, 0.58, 1.66, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+26.42, 3.33, PZ+106.64, 0.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-18.97, 7.68, PZ+104.13, 3.42, 2.33, 4.62, 0.00, true, { kind: 'signs' });
    B(M.steel, PX+37.58, 5.03, PZ+102.81, 14.22, 6.52, 3.09, 0.00, false);
    B(M.neonCyan, PX+35.89, 8.22, PZ+106.85, 3.78, 3.94, 5.81, 0.39, false);
    B(M.neonGold, PX+34.76, 16.44, PZ+104.58, 1.21, 0.58, 8.84, 0.79, false); // cornice/trim course 6
    B(M.neonPink, PX-39.48, 10.72, PZ+106.60, 1.28, 4.49, 4.39, 0.39, false);
    B(M.concrete, PX+3.57, 20.55, PZ+103.04, 2.11, 3.37, 4.78, 0.00, false);
    B(M.steel, PX-10.13, 17.24, PZ+101.11, 5.77, 0.41, 1.27, 0.39, false);
    C(M.steel, PX+31.16, 7.65, PZ+101.76, 2.47, 9.60, true); // pipe/column 0
    C(M.steel, PX-27.08, 14.41, PZ+103.55, 2.21, 8.62, false);
    C(M.steel, PX-4.27, 23.88, PZ+101.77, 1.41, 3.58, false);
    C(M.steel, PX-38.93, 8.70, PZ+102.81, 1.91, 9.38, false);
    C(M.steel, PX+41.08, 2.53, PZ+101.09, 0.88, 9.05, false);
    C(M.steel, PX-21.32, 4.75, PZ+103.29, 0.41, 8.59, false);
    C(M.steel, PX-46.13, 11.39, PZ+101.70, 2.37, 7.23, false);
    C(M.steel, PX-37.90, 3.43, PZ+105.50, 1.06, 1.51, false);
    C(M.steel, PX+34.12, 15.26, PZ+104.60, 5.28, 4.99, false); // pipe/column 8
    C(M.steel, PX+42.14, 11.82, PZ+101.14, 1.33, 6.86, false);
    C(M.steel, PX-19.65, 5.91, PZ+102.58, 1.74, 1.36, false);
    C(M.steel, PX+30.34, 23.38, PZ+103.05, 1.76, 2.87, false);
    C(M.steel, PX-10.81, 6.43, PZ+103.39, 3.51, 4.22, false);
    C(M.steel, PX+12.21, 5.18, PZ+104.96, 2.27, 3.42, false);
    C(M.steel, PX-14.06, 2.07, PZ+102.76, 1.36, 8.97, false);
    C(M.steel, PX+41.45, 8.28, PZ+104.58, 1.64, 3.10, false);
    C(M.steel, PX+46.21, 4.07, PZ+105.06, 4.24, 1.34, false); // pipe/column 16
    C(M.steel, PX+1.78, 2.79, PZ+105.04, 0.46, 4.15, false);
    _beacons.push(S(M.lampGlow, PX+38.72, 5.34, PZ+101.95, 1.17, 1.17, 1.17));
    _beacons.push(S(M.lampGlow, PX-3.97, 23.55, PZ+102.65, 0.78, 0.78, 0.78));
    _beacons.push(S(M.lampGlow, PX-26.78, 31.46, PZ+104.72, 0.72, 0.72, 0.72));
    _beacons.push(S(M.lampGlow, PX+18.65, 7.24, PZ+105.63, 0.62, 0.62, 0.62));
    _beacons.push(S(M.lampGlow, PX+31.09, 8.52, PZ+106.08, 1.65, 1.65, 1.65));
    _beacons.push(S(M.lampGlow, PX-29.68, 29.87, PZ+102.60, 1.95, 1.95, 1.95));
  }
  function railingsTrim() {
    // Gantry railing + cornice trim kit � anchor offset (0,-14), 120 boxes / 40 cyls / 0 spheres.
    B(M.steel, PX+20.29, 57.95, PZ-9.72, 7.81, 4.38, 11.26, 0.39, true, { kind: 'trim' }); // cornice/trim course 0
    B(M.neonCyan, PX-15.58, 51.47, PZ-24.32, 6.58, 3.13, 4.98, 0.39, false);
    B(M.armorDeck, PX+27.64, 44.16, PZ-15.51, 6.64, 2.59, 6.19, 0.00, false);
    B(M.steel, PX+18.64, 49.29, PZ-25.73, 1.14, 2.15, 1.20, 1.57, false);
    B(M.neonCyan, PX+10.24, 60.48, PZ-9.53, 4.26, 0.70, 5.34, 0.39, false); // railing baluster panel 0
    B(M.armorDeck, PX-1.30, 57.50, PZ-5.60, 3.88, 1.88, 4.09, 1.57, false);
    B(M.steel, PX+14.55, 34.99, PZ-4.07, 2.22, 1.78, 5.46, 0.00, false);
    B(M.neonCyan, PX+6.87, 49.24, PZ-5.17, 6.23, 2.09, 5.26, 1.57, false);
    B(M.armorDeck, PX-4.23, 54.33, PZ-10.02, 6.60, 1.71, 6.69, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX-4.23, 54.93, PZ-10.02, 5.94, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+22.22, 55.00, PZ-9.52, 4.35, 2.90, 7.59, 0.00, false);
    B(M.neonCyan, PX-0.08, 46.13, PZ-26.58, 0.61, 7.40, 6.18, 0.79, false);
    B(M.armorDeck, PX+2.30, 70.10, PZ+0.47, 3.75, 1.22, 6.61, 0.00, false);
    B(M.steel, PX-4.12, 61.52, PZ-18.68, 3.89, 2.51, 6.43, 0.79, false); // cornice/trim course 1
    B(M.neonCyan, PX+2.08, 30.48, PZ-15.92, 4.56, 2.65, 1.74, 0.39, false);
    B(M.armorDeck, PX-17.93, 59.23, PZ-22.46, 11.67, 0.66, 5.22, 0.00, false);
    B(M.steel, PX+27.50, 31.47, PZ-27.65, 3.61, 10.45, 1.73, 0.00, false);
    B(M.neonCyan, PX-14.55, 40.70, PZ-18.64, 2.08, 1.58, 5.61, 0.39, false); // railing baluster panel 1
    B(M.armorDeck, PX+6.96, 39.34, PZ-1.95, 3.60, 1.39, 4.79, 0.79, false);
    B(M.steel, PX-10.43, 66.72, PZ-15.53, 5.63, 3.06, 7.26, 0.00, false);
    B(M.neonCyan, PX+17.21, 45.65, PZ-11.65, 1.10, 3.65, 0.43, 1.57, false);
    B(M.armorDeck, PX+7.63, 64.13, PZ-14.49, 0.47, 7.24, 6.23, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX+7.63, 64.73, PZ-14.49, 0.42, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+25.42, 44.08, PZ-28.09, 11.59, 1.34, 1.86, 0.00, false);
    B(M.neonCyan, PX+19.70, 39.38, PZ-17.32, 0.72, 4.39, 6.25, 0.39, false);
    B(M.armorDeck, PX-28.79, 61.42, PZ-5.87, 1.74, 3.98, 2.12, 0.00, true, { kind: 'trim' });
    B(M.steel, PX+4.35, 47.70, PZ-12.78, 5.26, 3.03, 1.33, 1.57, false); // cornice/trim course 2
    B(M.neonCyan, PX+13.81, 34.06, PZ-2.65, 1.35, 4.00, 5.81, 0.00, false);
    B(M.armorDeck, PX+29.70, 41.85, PZ-17.87, 5.14, 1.88, 1.50, 1.57, false);
    B(M.steel, PX+12.87, 65.73, PZ-13.41, 1.87, 0.44, 11.22, 0.79, false);
    B(M.neonCyan, PX-4.39, 59.80, PZ-18.15, 2.45, 2.06, 1.59, 0.00, false); // railing baluster panel 2
    B(M.armorDeck, PX+9.01, 65.25, PZ-20.64, 0.39, 0.32, 4.10, 0.79, false);
    B(M.steel, PX+3.97, 42.47, PZ-22.48, 1.24, 10.76, 4.02, 0.00, false);
    B(M.neonCyan, PX+23.37, 41.40, PZ-1.10, 0.75, 2.43, 4.02, 0.00, false);
    B(M.armorDeck, PX+13.95, 36.92, PZ-10.26, 0.82, 1.23, 5.57, 0.39, false); // signage frame / fascia 2
    B(M.neonCyan, PX+13.95, 37.52, PZ-10.26, 0.74, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-10.89, 40.49, PZ-13.55, 3.23, 2.27, 5.79, 0.00, false);
    B(M.neonCyan, PX-18.34, 58.74, PZ-22.33, 1.12, 0.58, 0.96, 0.39, false);
    B(M.armorDeck, PX+20.95, 50.72, PZ-26.56, 14.19, 9.38, 1.95, 0.39, false);
    B(M.steel, PX+19.77, 47.45, PZ-3.35, 4.35, 4.68, 5.25, 0.00, false); // cornice/trim course 3
    B(M.neonCyan, PX+13.90, 35.11, PZ-24.26, 6.09, 0.91, 5.35, 0.00, false);
    B(M.armorDeck, PX-22.18, 57.45, PZ-17.27, 5.24, 0.70, 2.38, 1.57, false);
    B(M.steel, PX-12.04, 38.13, PZ-3.12, 1.23, 4.15, 5.05, 0.00, false);
    B(M.neonCyan, PX-0.65, 47.16, PZ-22.49, 1.85, 7.68, 4.17, 0.39, false); // railing baluster panel 3
    B(M.armorDeck, PX-1.77, 60.16, PZ-16.52, 5.88, 2.80, 5.72, 0.00, false);
    B(M.steel, PX+9.34, 66.10, PZ-3.63, 1.04, 0.94, 2.41, 0.00, false);
    B(M.neonCyan, PX+10.69, 43.34, PZ-27.62, 5.24, 3.63, 5.73, 1.57, false);
    B(M.armorDeck, PX+23.70, 51.98, PZ-4.68, 1.26, 2.80, 3.53, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+23.70, 52.58, PZ-4.68, 1.13, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+14.43, 53.25, PZ-14.42, 1.32, 8.16, 7.66, 0.00, false);
    B(M.neonCyan, PX+8.23, 48.13, PZ-25.52, 5.50, 0.93, 3.73, 0.00, true, { kind: 'trim' });
    B(M.armorDeck, PX-7.92, 32.00, PZ-19.11, 3.65, 1.15, 1.45, 0.79, false);
    B(M.steel, PX+24.51, 33.05, PZ-2.80, 6.00, 0.44, 2.68, 1.57, false); // cornice/trim course 4
    B(M.neonCyan, PX+5.31, 36.59, PZ-18.38, 6.27, 0.83, 1.49, 0.00, false);
    B(M.armorDeck, PX-13.05, 38.86, PZ-28.02, 0.34, 1.80, 1.11, 1.57, false);
    B(M.steel, PX-13.80, 63.07, PZ-10.21, 6.09, 1.32, 2.91, 0.00, false);
    B(M.neonCyan, PX-26.12, 68.82, PZ-24.11, 1.12, 2.70, 3.30, 1.57, false); // railing baluster panel 4
    B(M.armorDeck, PX-2.67, 65.31, PZ-19.19, 3.79, 3.28, 4.69, 0.00, false);
    B(M.steel, PX+12.69, 32.60, PZ-22.33, 6.38, 1.20, 4.90, 0.00, false);
    B(M.neonCyan, PX-11.90, 47.56, PZ-6.57, 5.60, 5.73, 1.77, 0.00, false);
    B(M.armorDeck, PX+6.16, 44.46, PZ-11.04, 10.00, 4.31, 3.11, 1.57, false); // signage frame / fascia 4
    B(M.neonCyan, PX+6.16, 45.06, PZ-11.04, 9.00, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+8.71, 42.59, PZ-28.91, 0.38, 3.93, 6.07, 0.00, false);
    B(M.neonCyan, PX-15.83, 62.12, PZ-12.64, 3.68, 2.75, 1.09, 0.79, false);
    B(M.armorDeck, PX+14.56, 33.72, PZ-5.81, 3.82, 0.94, 4.19, 0.00, false);
    B(M.steel, PX-24.86, 58.04, PZ-3.34, 5.48, 5.31, 5.67, 0.00, false); // cornice/trim course 5
    B(M.neonCyan, PX+19.26, 59.85, PZ-14.29, 6.12, 1.23, 4.49, 0.00, false);
    B(M.armorDeck, PX-11.46, 69.32, PZ-6.07, 5.95, 2.16, 3.20, 0.00, false);
    B(M.steel, PX-25.95, 66.71, PZ-20.14, 10.26, 2.79, 6.79, 0.00, false);
    B(M.neonCyan, PX-29.10, 55.24, PZ-27.84, 3.83, 4.57, 5.46, 1.57, false); // railing baluster panel 5
    B(M.armorDeck, PX-26.68, 57.08, PZ-3.66, 3.69, 3.68, 6.59, 0.39, false);
    B(M.steel, PX+0.38, 62.74, PZ-26.92, 3.05, 1.52, 6.70, 1.57, false);
    B(M.neonCyan, PX-2.34, 60.19, PZ-25.01, 4.66, 2.80, 3.50, 0.00, false);
    B(M.armorDeck, PX+6.36, 34.51, PZ-22.03, 4.73, 0.58, 0.62, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+6.36, 35.11, PZ-22.03, 4.26, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+14.36, 32.56, PZ-4.77, 1.04, 3.34, 0.93, 0.00, true, { kind: 'trim' });
    B(M.neonCyan, PX-10.85, 65.37, PZ-9.31, 9.57, 3.86, 3.37, 0.00, false);
    B(M.armorDeck, PX+24.67, 35.67, PZ-27.59, 0.77, 1.66, 6.64, 0.00, false);
    B(M.steel, PX+16.76, 68.27, PZ-7.99, 6.23, 1.53, 2.67, 1.57, false); // cornice/trim course 6
    B(M.neonCyan, PX+26.39, 32.35, PZ-12.47, 3.50, 2.20, 0.74, 0.00, false);
    B(M.armorDeck, PX-19.85, 52.07, PZ-5.82, 1.10, 2.03, 3.37, 0.00, false);
    B(M.steel, PX-8.55, 44.11, PZ-15.02, 0.39, 0.87, 4.88, 0.00, false);
    B(M.neonCyan, PX+8.42, 40.92, PZ-4.07, 4.33, 4.33, 4.28, 0.79, false); // railing baluster panel 6
    B(M.armorDeck, PX-11.54, 58.77, PZ-12.02, 13.56, 2.48, 3.16, 0.39, false);
    B(M.steel, PX-20.49, 69.89, PZ-17.52, 2.44, 3.19, 0.40, 0.79, false);
    B(M.neonCyan, PX-0.26, 37.91, PZ-1.89, 4.71, 0.36, 1.76, 1.57, false);
    B(M.armorDeck, PX+0.47, 42.51, PZ-4.81, 1.87, 6.51, 1.63, 1.57, false); // signage frame / fascia 6
    B(M.neonCyan, PX+0.47, 43.11, PZ-4.81, 1.68, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+4.82, 63.18, PZ-20.09, 4.95, 0.88, 7.07, 0.79, false);
    B(M.neonCyan, PX+29.11, 55.37, PZ-18.23, 4.91, 1.32, 6.25, 1.57, false);
    B(M.armorDeck, PX+23.13, 38.11, PZ-17.88, 2.89, 1.26, 5.08, 0.39, false);
    B(M.steel, PX-0.17, 47.80, PZ-2.97, 10.06, 3.07, 3.71, 0.00, false); // cornice/trim course 7
    B(M.neonCyan, PX-8.90, 67.56, PZ-27.90, 0.34, 4.94, 4.62, 1.57, false);
    B(M.armorDeck, PX+20.14, 31.32, PZ-24.98, 1.38, 4.39, 5.43, 0.79, false);
    B(M.steel, PX+17.70, 47.25, PZ-3.47, 4.56, 4.37, 0.70, 0.00, false);
    B(M.neonCyan, PX-24.22, 50.20, PZ-8.16, 4.66, 0.85, 4.87, 1.57, false); // railing baluster panel 7
    B(M.armorDeck, PX+27.68, 36.20, PZ-19.61, 1.70, 1.21, 5.80, 0.39, false);
    B(M.steel, PX-3.60, 52.19, PZ-27.25, 1.18, 2.38, 4.21, 0.00, false);
    B(M.neonCyan, PX-29.56, 43.85, PZ-7.91, 13.95, 4.34, 5.35, 0.39, false);
    B(M.armorDeck, PX-26.67, 58.75, PZ-5.60, 1.32, 2.10, 1.31, 0.00, true, { kind: 'trim' }); // signage frame / fascia 7
    B(M.neonCyan, PX-26.67, 59.35, PZ-5.60, 1.19, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-15.50, 63.64, PZ-8.20, 6.29, 3.39, 3.01, 1.57, false);
    B(M.neonCyan, PX+17.18, 49.33, PZ-1.45, 5.73, 3.24, 0.59, 0.79, false);
    B(M.armorDeck, PX+6.22, 49.33, PZ-23.80, 5.63, 7.74, 0.86, 0.00, false);
    B(M.steel, PX-8.82, 47.17, PZ-6.67, 1.27, 4.03, 3.01, 0.00, false); // cornice/trim course 8
    B(M.neonCyan, PX-18.22, 42.32, PZ-7.39, 3.83, 2.90, 1.44, 0.00, false);
    B(M.armorDeck, PX-7.79, 65.33, PZ-17.82, 6.15, 3.56, 4.33, 0.79, false);
    B(M.steel, PX+20.08, 32.50, PZ-3.98, 3.09, 1.38, 0.99, 0.00, false);
    B(M.neonCyan, PX+2.33, 31.95, PZ-3.22, 3.37, 10.04, 3.01, 0.79, false); // railing baluster panel 8
    B(M.armorDeck, PX-26.08, 35.64, PZ-5.72, 4.96, 4.49, 2.85, 0.79, false);
    B(M.steel, PX+19.91, 63.76, PZ-22.88, 5.19, 1.07, 5.88, 0.79, false);
    B(M.neonCyan, PX-9.91, 50.16, PZ-21.16, 2.23, 2.67, 6.78, 0.00, false);
    B(M.armorDeck, PX+0.06, 32.79, PZ-10.10, 5.14, 1.54, 2.28, 0.00, false); // signage frame / fascia 8
    B(M.neonCyan, PX+0.06, 33.39, PZ-10.10, 4.63, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-22.66, 60.07, PZ-28.59, 7.40, 2.98, 1.87, 0.00, false);
    B(M.neonCyan, PX-7.90, 69.01, PZ-25.54, 6.61, 4.01, 1.46, 0.79, false);
    B(M.armorDeck, PX+8.98, 44.33, PZ-8.46, 1.89, 0.54, 4.75, 0.79, false);
    B(M.steel, PX-13.57, 49.35, PZ-8.59, 6.23, 4.25, 4.98, 1.57, false); // cornice/trim course 9
    B(M.neonCyan, PX-5.94, 30.76, PZ-20.33, 4.03, 0.58, 3.21, 0.39, false);
    B(M.armorDeck, PX+6.58, 67.92, PZ-9.43, 4.03, 2.78, 5.74, 1.57, false);
    B(M.steel, PX+15.74, 62.72, PZ-17.25, 0.38, 0.67, 2.28, 0.00, false);
    B(M.neonCyan, PX+7.96, 44.38, PZ+0.39, 2.01, 0.44, 6.78, 0.00, false); // railing baluster panel 9
    B(M.armorDeck, PX+15.67, 40.00, PZ-5.76, 2.43, 0.62, 6.00, 0.00, false);
    B(M.steel, PX+2.34, 56.34, PZ-20.63, 1.24, 2.46, 1.31, 1.57, false);
    B(M.neonCyan, PX-26.95, 51.24, PZ-18.51, 0.52, 11.16, 1.63, 0.00, true, { kind: 'trim' });
    B(M.armorDeck, PX-6.59, 60.15, PZ-10.80, 1.73, 0.47, 6.30, 0.00, false); // signage frame / fascia 9
    B(M.neonCyan, PX-6.59, 60.75, PZ-10.80, 1.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-6.41, 61.18, PZ-24.97, 3.47, 2.23, 4.32, 0.00, false);
    B(M.neonCyan, PX+11.40, 32.06, PZ-0.71, 1.22, 1.08, 4.55, 0.00, false);
    B(M.armorDeck, PX-5.74, 43.64, PZ-16.66, 7.24, 4.41, 3.76, 1.57, false);
    C(M.steel, PX-9.72, 61.87, PZ-13.88, 1.98, 4.84, true); // pipe/column 0
    C(M.steel, PX+14.22, 40.23, PZ-24.48, 1.43, 7.22, false);
    C(M.steel, PX-18.54, 48.71, PZ-27.71, 2.39, 2.00, false);
    C(M.steel, PX-20.43, 59.82, PZ-12.89, 0.67, 7.88, false);
    C(M.steel, PX+12.64, 61.70, PZ-5.29, 2.51, 3.53, false);
    C(M.steel, PX+0.93, 36.23, PZ-28.29, 0.79, 8.28, false);
    C(M.steel, PX+11.25, 54.19, PZ-16.12, 1.71, 9.02, false);
    C(M.steel, PX-7.11, 42.23, PZ+0.48, 0.25, 4.85, false);
    C(M.steel, PX+24.06, 61.88, PZ-27.48, 1.06, 3.64, false); // pipe/column 8
    C(M.steel, PX+13.87, 61.89, PZ+0.06, 1.14, 5.04, false);
    C(M.steel, PX-19.96, 46.05, PZ-13.90, 0.26, 9.15, false);
    C(M.steel, PX-16.40, 59.10, PZ-3.55, 0.86, 8.79, false);
    C(M.steel, PX-9.36, 33.08, PZ-27.36, 1.50, 6.71, false);
    C(M.steel, PX-17.62, 31.99, PZ-10.87, 1.22, 5.00, false);
    C(M.steel, PX-17.03, 67.01, PZ-23.25, 2.21, 5.00, false);
    C(M.steel, PX+27.85, 40.41, PZ-11.07, 1.86, 2.82, false);
    C(M.steel, PX+21.09, 37.37, PZ-5.39, 1.99, 4.91, false); // pipe/column 16
    C(M.steel, PX-20.34, 45.79, PZ-14.38, 2.01, 8.79, false);
    C(M.steel, PX+5.66, 44.29, PZ+0.91, 1.20, 11.13, false);
    C(M.steel, PX-26.84, 64.79, PZ-1.61, 0.26, 2.12, true);
    C(M.steel, PX-16.00, 55.73, PZ-19.90, 1.32, 4.50, false);
    C(M.steel, PX+11.22, 51.28, PZ-10.59, 0.97, 1.20, false);
    C(M.steel, PX+14.00, 49.34, PZ-14.37, 2.04, 0.77, false);
    C(M.steel, PX+24.07, 31.26, PZ-0.36, 1.40, 1.29, false);
    C(M.steel, PX-20.86, 30.60, PZ-4.78, 2.52, 14.99, false); // pipe/column 24
    C(M.steel, PX-2.40, 57.47, PZ-11.70, 0.38, 7.84, false);
    C(M.steel, PX-11.69, 59.95, PZ-16.52, 1.06, 6.19, false);
    C(M.steel, PX+27.40, 65.91, PZ-9.26, 2.13, 3.19, false);
    C(M.steel, PX-5.68, 60.07, PZ-8.96, 4.31, 3.22, false);
    C(M.steel, PX+28.06, 66.39, PZ-15.97, 1.78, 7.55, false);
    C(M.steel, PX+0.07, 42.84, PZ-20.05, 2.04, 3.71, false);
    C(M.steel, PX-16.27, 61.04, PZ-9.86, 1.63, 2.99, false);
    C(M.steel, PX-28.36, 35.89, PZ-25.34, 5.20, 7.45, false); // pipe/column 32
    C(M.steel, PX+19.73, 64.84, PZ-26.15, 2.10, 4.91, false);
    C(M.steel, PX-14.45, 58.03, PZ-28.96, 0.66, 4.41, false);
    C(M.steel, PX-0.33, 49.14, PZ-19.71, 0.32, 5.68, false);
    C(M.steel, PX+12.70, 64.11, PZ-6.90, 3.71, 12.53, false);
    C(M.steel, PX-13.93, 41.96, PZ-25.75, 1.31, 1.22, false);
    C(M.steel, PX+5.41, 57.09, PZ-12.38, 1.79, 2.15, true);
    C(M.steel, PX-17.14, 58.31, PZ-18.38, 0.72, 8.10, false);
  }
  function glazingBars() {
    // Glazing bars + mullion kit � anchor offset (-22,-14), 110 boxes / 10 cyls / 0 spheres.
    B(M.glassDark, PX-14.54, 30.34, PZ-22.58, 2.40, 5.99, 7.14, 0.00, true, { kind: 'glazing' }); // cornice/trim course 0
    B(M.steel, PX-1.20, 50.92, PZ-11.33, 2.78, 3.43, 2.19, 0.00, false);
    B(M.winCyan, PX+1.10, 23.21, PZ-6.98, 1.81, 1.62, 4.93, 0.00, false);
    B(M.glassDark, PX-14.47, 25.71, PZ-15.17, 6.47, 0.73, 2.15, 0.00, false);
    B(M.steel, PX-40.66, 18.28, PZ-8.74, 5.06, 0.45, 5.80, 0.00, false); // railing baluster panel 0
    B(M.winCyan, PX-46.46, 24.71, PZ-7.38, 5.24, 8.46, 6.72, 1.57, false);
    B(M.glassDark, PX-20.12, 36.18, PZ-8.97, 0.55, 4.53, 1.78, 0.39, false);
    B(M.steel, PX-16.29, 46.59, PZ-9.80, 6.27, 4.65, 2.03, 0.00, false);
    B(M.winCyan, PX-16.30, 46.50, PZ-18.28, 4.82, 2.57, 6.56, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-16.30, 47.10, PZ-18.28, 4.34, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-1.89, 37.14, PZ-18.43, 4.16, 3.09, 2.74, 1.57, false);
    B(M.steel, PX-33.05, 18.84, PZ-22.67, 3.97, 3.30, 1.44, 0.39, false);
    B(M.winCyan, PX-9.48, 37.29, PZ-12.44, 3.35, 0.96, 4.38, 0.00, false);
    B(M.glassDark, PX-7.19, 50.57, PZ-5.60, 3.14, 3.99, 4.84, 0.00, false); // cornice/trim course 1
    B(M.steel, PX-21.36, 20.77, PZ-9.59, 4.86, 1.05, 4.14, 0.39, false);
    B(M.winCyan, PX-39.81, 24.44, PZ-17.91, 8.40, 1.09, 3.67, 0.39, false);
    B(M.glassDark, PX-49.10, 36.46, PZ-14.59, 2.55, 5.16, 2.30, 0.39, false);
    B(M.steel, PX-24.98, 42.67, PZ-19.79, 4.26, 0.59, 5.07, 0.00, false); // railing baluster panel 1
    B(M.winCyan, PX-27.15, 44.36, PZ-17.11, 2.35, 1.90, 3.08, 0.00, false);
    B(M.glassDark, PX-32.95, 16.93, PZ-20.99, 1.72, 2.18, 7.11, 0.00, false);
    B(M.steel, PX-21.99, 42.55, PZ-22.74, 2.50, 0.31, 4.99, 0.79, false);
    B(M.winCyan, PX-51.07, 26.98, PZ-20.34, 4.34, 4.32, 2.35, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-51.07, 27.58, PZ-20.34, 3.91, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-12.72, 18.88, PZ-21.34, 2.80, 4.56, 5.73, 0.79, false);
    B(M.steel, PX-21.31, 35.71, PZ-20.34, 3.82, 1.44, 1.31, 1.57, false);
    B(M.winCyan, PX+7.52, 13.88, PZ-8.80, 3.91, 3.01, 3.55, 0.00, true, { kind: 'glazing' });
    B(M.glassDark, PX-1.23, 46.98, PZ-11.87, 6.38, 3.81, 1.05, 1.57, false); // cornice/trim course 2
    B(M.steel, PX-1.20, 32.95, PZ-11.95, 3.76, 8.02, 5.03, 0.00, false);
    B(M.winCyan, PX-47.45, 28.73, PZ-17.63, 4.07, 1.68, 5.16, 0.00, false);
    B(M.glassDark, PX-45.38, 25.63, PZ-23.82, 4.74, 0.80, 8.60, 0.00, false);
    B(M.steel, PX-29.52, 26.66, PZ-7.69, 14.19, 4.18, 1.76, 0.00, false); // railing baluster panel 2
    B(M.winCyan, PX-39.84, 26.63, PZ-22.13, 3.38, 1.26, 4.87, 0.00, false);
    B(M.glassDark, PX-41.20, 50.06, PZ-16.68, 4.00, 7.47, 3.03, 0.00, false);
    B(M.steel, PX-38.06, 49.90, PZ-10.74, 6.60, 2.33, 6.49, 1.57, false);
    B(M.winCyan, PX-46.94, 26.68, PZ-19.29, 1.91, 0.48, 2.77, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX-46.94, 27.28, PZ-19.29, 1.72, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX+7.82, 36.99, PZ-5.24, 2.48, 2.08, 0.83, 0.79, false);
    B(M.steel, PX-34.77, 41.71, PZ-21.95, 5.35, 3.13, 2.13, 0.39, false);
    B(M.winCyan, PX-33.89, 20.23, PZ-6.06, 11.16, 4.51, 0.69, 0.39, false);
    B(M.glassDark, PX-10.53, 21.34, PZ-7.80, 5.22, 3.58, 4.67, 1.57, false); // cornice/trim course 3
    B(M.steel, PX-37.99, 20.63, PZ-21.02, 1.35, 0.92, 0.83, 1.57, false);
    B(M.winCyan, PX-17.79, 35.99, PZ-10.11, 2.52, 3.68, 1.08, 0.00, false);
    B(M.glassDark, PX+5.13, 26.02, PZ-19.68, 2.63, 0.48, 4.81, 0.79, false);
    B(M.steel, PX+0.55, 29.11, PZ-5.25, 4.91, 8.69, 6.01, 1.57, false); // railing baluster panel 3
    B(M.winCyan, PX-6.24, 36.81, PZ-17.88, 3.47, 3.44, 3.85, 0.79, false);
    B(M.glassDark, PX+2.60, 38.85, PZ-7.74, 3.67, 3.05, 0.67, 0.00, false);
    B(M.steel, PX-35.06, 20.46, PZ-20.58, 1.29, 1.16, 0.93, 0.00, false);
    B(M.winCyan, PX-18.04, 26.07, PZ-4.22, 0.74, 3.33, 6.49, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX-18.04, 26.67, PZ-4.22, 0.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-51.62, 43.53, PZ-23.97, 5.57, 5.89, 2.23, 1.57, false);
    B(M.steel, PX-42.14, 14.02, PZ-11.23, 3.57, 2.44, 5.97, 0.00, true, { kind: 'glazing' });
    B(M.winCyan, PX-29.81, 48.23, PZ-19.14, 3.43, 4.58, 3.18, 1.57, false);
    B(M.glassDark, PX+0.51, 15.77, PZ-7.31, 4.76, 0.56, 6.39, 0.00, false); // cornice/trim course 4
    B(M.steel, PX-44.09, 27.60, PZ-20.45, 6.99, 4.12, 3.44, 0.00, false);
    B(M.winCyan, PX-16.40, 20.62, PZ-16.50, 4.46, 8.00, 5.91, 0.79, false);
    B(M.glassDark, PX-41.57, 46.32, PZ-5.90, 4.63, 3.35, 5.59, 0.39, false);
    B(M.steel, PX+2.01, 38.94, PZ-5.59, 0.97, 4.17, 5.99, 0.00, false); // railing baluster panel 4
    B(M.winCyan, PX-35.60, 27.78, PZ-13.36, 1.18, 1.35, 1.97, 1.57, false);
    B(M.glassDark, PX-51.72, 22.23, PZ-10.06, 2.64, 4.47, 9.81, 0.00, false);
    B(M.steel, PX-15.24, 38.91, PZ-18.43, 5.93, 5.04, 5.97, 0.00, false);
    B(M.winCyan, PX-5.32, 40.33, PZ-16.76, 7.96, 1.45, 0.75, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX-5.32, 40.93, PZ-16.76, 7.16, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-15.21, 46.90, PZ-5.94, 1.23, 3.39, 3.46, 1.57, false);
    B(M.steel, PX-26.21, 40.35, PZ-18.56, 2.17, 3.53, 4.22, 0.79, false);
    B(M.winCyan, PX-4.04, 22.32, PZ-8.88, 6.07, 0.30, 3.39, 0.39, false);
    B(M.glassDark, PX-6.50, 41.12, PZ-9.89, 1.47, 5.75, 2.53, 0.00, false); // cornice/trim course 5
    B(M.steel, PX-31.65, 22.23, PZ-8.99, 1.24, 2.65, 4.06, 1.57, false);
    B(M.winCyan, PX-11.10, 24.35, PZ-23.85, 6.35, 4.46, 2.83, 0.39, false);
    B(M.glassDark, PX-39.83, 20.37, PZ-15.84, 8.77, 1.98, 5.22, 0.00, false);
    B(M.steel, PX-47.48, 16.20, PZ-14.87, 5.30, 2.75, 0.71, 0.79, false); // railing baluster panel 5
    B(M.winCyan, PX+0.84, 20.60, PZ-14.00, 4.44, 3.95, 2.79, 0.79, false);
    B(M.glassDark, PX-4.15, 35.49, PZ-7.35, 5.82, 2.64, 2.77, 1.57, false);
    B(M.steel, PX-15.20, 30.48, PZ-10.37, 1.49, 0.96, 0.68, 0.00, false);
    B(M.winCyan, PX-11.25, 46.81, PZ-12.78, 6.41, 4.65, 4.95, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-11.25, 47.41, PZ-12.78, 5.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-35.31, 32.07, PZ-18.12, 1.04, 3.67, 2.01, 0.00, true, { kind: 'glazing' });
    B(M.steel, PX-42.25, 38.06, PZ-22.98, 7.48, 0.82, 3.96, 0.00, false);
    B(M.winCyan, PX+3.93, 49.60, PZ-23.50, 1.67, 1.25, 0.70, 1.57, false);
    B(M.glassDark, PX-33.46, 25.65, PZ-17.94, 5.57, 1.09, 7.49, 0.79, false); // cornice/trim course 6
    B(M.steel, PX-7.57, 41.32, PZ-9.84, 0.85, 4.53, 2.94, 1.57, false);
    B(M.winCyan, PX-50.63, 41.95, PZ-21.20, 0.69, 3.83, 1.60, 0.00, false);
    B(M.glassDark, PX-27.93, 18.52, PZ-13.49, 2.17, 10.99, 6.59, 0.00, false);
    B(M.steel, PX-26.02, 20.49, PZ-5.31, 3.35, 0.93, 3.52, 1.57, false); // railing baluster panel 6
    B(M.winCyan, PX-26.75, 34.61, PZ-23.48, 3.64, 1.78, 6.55, 0.00, false);
    B(M.glassDark, PX-31.00, 37.95, PZ-12.86, 5.70, 0.59, 4.39, 0.39, false);
    B(M.steel, PX-38.17, 37.54, PZ-10.87, 4.44, 3.97, 2.93, 0.00, false);
    B(M.winCyan, PX-14.17, 31.84, PZ-21.72, 2.97, 8.27, 1.24, 0.39, false); // signage frame / fascia 6
    B(M.neonCyan, PX-14.17, 32.44, PZ-21.72, 2.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-22.68, 48.78, PZ-13.60, 4.13, 2.17, 6.89, 1.57, false);
    B(M.steel, PX-0.31, 35.39, PZ-13.48, 0.70, 1.32, 5.43, 0.00, false);
    B(M.winCyan, PX+0.28, 18.38, PZ-10.16, 1.86, 3.37, 5.14, 1.57, false);
    B(M.glassDark, PX-10.58, 42.88, PZ-10.39, 11.19, 1.00, 4.11, 0.00, false); // cornice/trim course 7
    B(M.steel, PX-24.87, 38.90, PZ-10.50, 5.42, 11.16, 6.52, 0.00, false);
    B(M.winCyan, PX-5.80, 39.88, PZ-16.69, 1.43, 4.04, 3.90, 0.00, false);
    B(M.glassDark, PX-29.45, 24.84, PZ-23.97, 3.88, 0.34, 2.87, 1.57, false);
    B(M.steel, PX-11.77, 26.71, PZ-4.38, 1.16, 1.92, 5.64, 0.79, false); // railing baluster panel 7
    B(M.winCyan, PX-46.10, 23.52, PZ-20.48, 4.36, 1.69, 5.30, 0.00, false);
    B(M.glassDark, PX-1.55, 18.01, PZ-15.96, 5.76, 5.05, 11.93, 0.00, false);
    B(M.steel, PX-14.12, 42.83, PZ-15.42, 7.51, 3.80, 5.13, 0.39, false);
    B(M.winCyan, PX-45.43, 27.24, PZ-18.51, 3.89, 1.42, 3.23, 0.39, true, { kind: 'glazing' }); // signage frame / fascia 7
    B(M.neonCyan, PX-45.43, 27.84, PZ-18.51, 3.50, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-39.06, 41.58, PZ-5.11, 6.21, 2.14, 6.73, 0.00, false);
    B(M.steel, PX-43.96, 13.60, PZ-20.13, 1.25, 4.11, 1.70, 1.57, false);
    B(M.winCyan, PX-41.25, 13.24, PZ-13.08, 2.35, 5.38, 1.70, 0.00, false);
    B(M.glassDark, PX-32.61, 41.17, PZ-6.68, 5.84, 1.11, 1.65, 0.39, false); // cornice/trim course 8
    B(M.steel, PX-17.77, 18.33, PZ-15.97, 5.69, 1.79, 0.75, 0.00, false);
    B(M.winCyan, PX-6.38, 14.13, PZ-11.50, 3.56, 3.39, 2.82, 0.00, false);
    B(M.glassDark, PX-12.17, 38.48, PZ-18.80, 3.33, 4.30, 8.60, 0.00, false);
    B(M.steel, PX-35.24, 50.04, PZ-23.03, 6.42, 4.42, 4.31, 0.79, false); // railing baluster panel 8
    B(M.winCyan, PX-20.51, 28.56, PZ-19.07, 1.32, 0.70, 3.51, 0.79, false);
    B(M.glassDark, PX-13.86, 28.96, PZ-13.26, 5.44, 4.14, 4.78, 0.00, false);
    B(M.steel, PX-1.74, 48.03, PZ-8.84, 3.68, 3.17, 4.25, 1.57, false);
    B(M.winCyan, PX-2.02, 39.55, PZ-5.05, 1.53, 2.10, 6.61, 0.39, false); // signage frame / fascia 8
    B(M.neonCyan, PX-2.02, 40.15, PZ-5.05, 1.38, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.glassDark, PX-8.62, 23.57, PZ-13.92, 5.47, 9.66, 5.24, 0.00, false);
    B(M.steel, PX-6.34, 31.67, PZ-12.11, 1.27, 2.29, 6.09, 0.79, false);
    B(M.winCyan, PX-48.52, 51.03, PZ-15.23, 1.40, 3.12, 3.71, 0.79, false);
    B(M.glassDark, PX-19.07, 27.47, PZ-15.14, 2.63, 4.52, 3.72, 1.57, false); // cornice/trim course 9
    B(M.steel, PX-10.07, 36.23, PZ-15.19, 5.42, 1.71, 0.90, 0.00, false);
    C(M.steel, PX-9.62, 23.12, PZ-7.66, 4.92, 16.76, true); // pipe/column 0
    C(M.steel, PX-26.85, 27.88, PZ-21.72, 0.86, 2.96, false);
    C(M.steel, PX-26.59, 35.98, PZ-19.21, 0.70, 5.98, false);
    C(M.steel, PX-5.65, 26.18, PZ-12.02, 0.29, 1.54, false);
    C(M.steel, PX-1.37, 35.94, PZ-22.99, 2.03, 4.45, false);
    C(M.steel, PX-29.07, 39.83, PZ-10.56, 1.44, 1.14, false);
    C(M.steel, PX-26.42, 40.53, PZ-8.46, 1.97, 1.46, false);
    C(M.steel, PX-48.01, 36.35, PZ-12.42, 1.57, 1.70, false);
    C(M.steel, PX-46.67, 28.28, PZ-15.06, 5.45, 3.22, false); // pipe/column 8
    C(M.steel, PX-0.12, 48.15, PZ-14.40, 2.37, 5.75, false);
  }
  function catwalks() {
    // Catwalk decks + stair strings � anchor offset (0,0), 120 boxes / 34 cyls / 0 spheres.
    B(M.armorDeck, PX-7.85, 19.44, PZ-0.23, 10.02, 10.55, 6.21, 0.39, true, { kind: 'catwalk' }); // cornice/trim course 0
    B(M.steel, PX-21.07, 36.54, PZ+7.15, 2.79, 2.72, 6.12, 0.00, false);
    B(M.laneDash, PX+3.15, 19.42, PZ-19.41, 5.83, 0.49, 1.81, 0.39, false);
    B(M.armorDeck, PX+32.42, 39.06, PZ-18.61, 1.29, 2.03, 5.23, 0.39, false);
    B(M.steel, PX+9.67, 18.47, PZ-23.83, 6.09, 2.22, 3.37, 1.57, false); // railing baluster panel 0
    B(M.laneDash, PX+21.87, 39.49, PZ+16.19, 4.49, 3.51, 1.06, 0.79, false);
    B(M.armorDeck, PX+1.36, 8.62, PZ-23.34, 1.04, 1.27, 4.79, 0.00, false);
    B(M.steel, PX-12.37, 17.47, PZ-7.05, 5.27, 3.30, 1.81, 0.00, false);
    B(M.laneDash, PX+11.78, 32.01, PZ+21.87, 2.32, 0.31, 5.09, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+11.78, 32.61, PZ+21.87, 2.09, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-23.97, 43.70, PZ-13.90, 0.79, 4.43, 5.24, 0.79, false);
    B(M.steel, PX-18.00, 46.15, PZ+23.62, 2.52, 2.32, 4.26, 0.00, false);
    B(M.laneDash, PX-31.74, 46.17, PZ+5.19, 4.10, 0.63, 3.57, 0.00, false);
    B(M.armorDeck, PX+10.61, 46.97, PZ+7.50, 0.43, 4.50, 1.63, 0.00, false); // cornice/trim course 1
    B(M.steel, PX-8.25, 38.99, PZ+14.37, 4.63, 2.87, 4.39, 0.39, false);
    B(M.laneDash, PX-13.00, 20.00, PZ-10.04, 0.68, 4.68, 0.66, 1.57, false);
    B(M.armorDeck, PX-28.47, 22.46, PZ-9.85, 1.76, 10.11, 3.90, 1.57, false);
    B(M.steel, PX+5.10, 46.59, PZ+12.63, 3.18, 1.56, 5.47, 0.79, false); // railing baluster panel 1
    B(M.laneDash, PX-19.51, 23.44, PZ+12.42, 1.20, 2.51, 0.31, 0.00, false);
    B(M.armorDeck, PX-15.29, 27.10, PZ-15.92, 2.15, 2.11, 2.94, 0.39, false);
    B(M.steel, PX+0.03, 17.00, PZ-24.25, 2.49, 3.79, 4.28, 0.79, false);
    B(M.laneDash, PX-9.86, 12.97, PZ-21.44, 4.58, 10.69, 1.93, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX-9.86, 13.57, PZ-21.44, 4.12, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-17.95, 39.99, PZ-7.75, 11.61, 2.53, 0.51, 0.00, false);
    B(M.steel, PX-28.33, 23.06, PZ-23.84, 5.39, 0.34, 6.21, 1.57, false);
    B(M.laneDash, PX-26.34, 8.72, PZ-20.14, 0.85, 4.63, 3.87, 0.39, true, { kind: 'catwalk' });
    B(M.armorDeck, PX+33.41, 17.72, PZ+11.51, 1.48, 4.62, 3.26, 0.79, false); // cornice/trim course 2
    B(M.steel, PX-5.13, 31.93, PZ-11.86, 5.18, 11.23, 3.20, 1.57, false);
    B(M.laneDash, PX-30.32, 26.87, PZ+4.07, 3.55, 3.40, 5.52, 0.00, false);
    B(M.armorDeck, PX-10.38, 12.63, PZ+24.64, 5.19, 1.92, 4.15, 1.57, false);
    B(M.steel, PX+6.58, 15.48, PZ-0.31, 13.79, 2.78, 5.95, 0.79, false); // railing baluster panel 2
    B(M.laneDash, PX-2.84, 15.33, PZ+10.55, 4.42, 2.26, 1.84, 0.79, false);
    B(M.armorDeck, PX+8.97, 9.24, PZ-8.26, 3.64, 1.70, 0.64, 1.57, false);
    B(M.steel, PX-19.88, 25.47, PZ+18.25, 1.07, 2.45, 2.28, 0.39, false);
    B(M.laneDash, PX+18.57, 38.12, PZ+9.57, 4.88, 1.10, 5.62, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+18.57, 38.72, PZ+9.57, 4.39, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-8.04, 27.01, PZ+0.35, 6.02, 0.90, 2.38, 0.00, false);
    B(M.steel, PX-17.81, 45.97, PZ-15.88, 6.20, 2.40, 6.21, 0.39, false);
    B(M.laneDash, PX+14.61, 13.29, PZ+16.19, 3.09, 0.78, 3.39, 0.79, false);
    B(M.armorDeck, PX-13.32, 20.50, PZ-3.09, 3.31, 2.53, 7.68, 0.00, false); // cornice/trim course 3
    B(M.steel, PX+1.15, 12.14, PZ-21.01, 4.96, 2.36, 6.74, 0.79, false);
    B(M.laneDash, PX-32.17, 44.14, PZ-21.95, 1.16, 2.00, 4.08, 0.00, false);
    B(M.armorDeck, PX+20.61, 30.12, PZ-14.56, 6.65, 0.91, 3.59, 0.79, false);
    B(M.steel, PX+33.45, 10.14, PZ-14.69, 6.11, 8.28, 1.28, 0.00, false); // railing baluster panel 3
    B(M.laneDash, PX-32.37, 25.08, PZ-21.85, 3.34, 2.00, 0.98, 0.79, false);
    B(M.armorDeck, PX-31.06, 47.69, PZ+19.12, 13.47, 3.09, 4.25, 0.39, false);
    B(M.steel, PX+34.27, 20.16, PZ+17.71, 6.73, 2.77, 4.19, 0.00, false);
    B(M.laneDash, PX-31.38, 39.29, PZ-20.12, 4.18, 1.68, 1.76, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-31.38, 39.89, PZ-20.12, 3.76, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-18.59, 11.74, PZ-10.09, 1.79, 3.08, 1.76, 1.57, false);
    B(M.steel, PX+32.08, 41.88, PZ+13.60, 2.25, 0.72, 4.86, 0.00, true, { kind: 'catwalk' });
    B(M.laneDash, PX+26.35, 18.62, PZ+22.58, 5.06, 2.02, 5.69, 0.00, false);
    B(M.armorDeck, PX+26.49, 32.57, PZ-5.79, 3.10, 0.79, 4.35, 0.39, false); // cornice/trim course 4
    B(M.steel, PX-28.19, 16.74, PZ+9.04, 6.01, 2.06, 1.78, 0.00, false);
    B(M.laneDash, PX-5.94, 28.62, PZ-21.94, 2.26, 4.84, 2.69, 0.79, false);
    B(M.armorDeck, PX+6.51, 32.35, PZ-7.73, 3.01, 0.50, 2.41, 0.00, false);
    B(M.steel, PX+9.18, 25.20, PZ+17.55, 2.23, 4.73, 4.36, 0.00, false); // railing baluster panel 4
    B(M.laneDash, PX-21.74, 17.50, PZ-3.68, 0.40, 1.36, 0.31, 0.79, false);
    B(M.armorDeck, PX-25.04, 28.79, PZ-22.94, 6.23, 0.85, 9.65, 0.00, false);
    B(M.steel, PX+1.19, 45.69, PZ+10.84, 6.75, 7.01, 4.84, 1.57, false);
    B(M.laneDash, PX+16.62, 13.47, PZ+3.13, 8.04, 4.37, 0.72, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+16.62, 14.07, PZ+3.13, 7.24, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-14.39, 41.27, PZ-24.08, 5.60, 2.11, 1.96, 1.57, false);
    B(M.steel, PX-4.96, 14.12, PZ+15.61, 0.69, 2.44, 6.77, 1.57, false);
    B(M.laneDash, PX+18.57, 22.86, PZ+19.16, 1.53, 0.83, 5.81, 0.00, false);
    B(M.armorDeck, PX-7.11, 42.56, PZ-13.87, 6.73, 10.47, 1.43, 0.79, false); // cornice/trim course 5
    B(M.steel, PX-2.46, 27.32, PZ+19.88, 5.64, 2.28, 1.42, 0.00, false);
    B(M.laneDash, PX+2.59, 27.92, PZ-4.13, 1.24, 1.04, 6.56, 0.39, false);
    B(M.armorDeck, PX-33.17, 8.74, PZ+2.00, 10.21, 2.11, 7.79, 1.57, false);
    B(M.steel, PX+12.64, 8.81, PZ-23.29, 3.85, 3.07, 6.17, 0.00, false); // railing baluster panel 5
    B(M.laneDash, PX-19.67, 45.96, PZ-12.87, 0.61, 3.60, 5.40, 0.00, false);
    B(M.armorDeck, PX+32.70, 20.14, PZ+9.70, 1.47, 1.16, 6.29, 0.00, false);
    B(M.steel, PX+13.64, 26.64, PZ-6.77, 3.05, 2.90, 0.83, 0.00, false);
    B(M.laneDash, PX+19.96, 9.56, PZ+23.90, 2.70, 4.55, 5.09, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX+19.96, 10.16, PZ+23.90, 2.43, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-16.11, 33.24, PZ+0.16, 2.45, 3.75, 3.47, 0.39, true, { kind: 'catwalk' });
    B(M.steel, PX+10.33, 36.47, PZ+11.24, 2.97, 5.54, 3.32, 0.00, false);
    B(M.laneDash, PX+2.66, 30.98, PZ-2.47, 4.95, 3.00, 2.11, 0.79, false);
    B(M.armorDeck, PX+17.82, 40.80, PZ+22.41, 1.45, 4.71, 7.85, 0.00, false); // cornice/trim course 6
    B(M.steel, PX+14.11, 33.18, PZ-16.25, 4.40, 4.56, 6.51, 0.00, false);
    B(M.laneDash, PX-10.99, 47.31, PZ+16.79, 5.03, 3.81, 1.52, 0.79, false);
    B(M.armorDeck, PX+10.80, 17.95, PZ+5.24, 1.78, 0.65, 6.80, 0.39, false);
    B(M.steel, PX+32.14, 12.42, PZ-0.62, 2.49, 3.31, 6.73, 0.39, false); // railing baluster panel 6
    B(M.laneDash, PX+7.09, 34.66, PZ-19.66, 9.27, 2.62, 1.76, 0.00, false);
    B(M.armorDeck, PX-30.69, 32.73, PZ+16.77, 5.78, 2.99, 5.45, 0.39, false);
    B(M.steel, PX+10.96, 10.80, PZ+24.56, 1.19, 4.36, 0.93, 0.00, false);
    B(M.laneDash, PX-24.66, 24.76, PZ+1.19, 4.19, 7.44, 6.33, 0.79, false); // signage frame / fascia 6
    B(M.neonCyan, PX-24.66, 25.36, PZ+1.19, 3.77, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX-28.83, 34.47, PZ+19.65, 2.31, 0.87, 4.58, 0.39, false);
    B(M.steel, PX+26.17, 33.00, PZ-13.50, 2.20, 1.14, 3.30, 0.00, false);
    B(M.laneDash, PX+30.54, 33.24, PZ+7.84, 3.87, 1.20, 2.99, 0.00, false);
    B(M.armorDeck, PX+19.19, 28.04, PZ-18.32, 2.50, 1.50, 1.69, 0.00, false); // cornice/trim course 7
    B(M.steel, PX+34.93, 17.01, PZ-7.06, 5.66, 8.15, 3.26, 0.79, false);
    B(M.laneDash, PX-13.88, 24.91, PZ+18.99, 3.65, 3.71, 6.35, 0.39, false);
    B(M.armorDeck, PX+12.95, 12.46, PZ-4.90, 5.18, 1.31, 6.31, 1.57, false);
    B(M.steel, PX+29.07, 26.08, PZ+22.53, 3.21, 3.16, 1.02, 1.57, false); // railing baluster panel 7
    B(M.laneDash, PX-7.41, 36.33, PZ-5.26, 5.24, 3.43, 1.42, 0.79, false);
    B(M.armorDeck, PX-0.84, 46.67, PZ-21.53, 5.01, 6.64, 4.00, 0.79, false);
    B(M.steel, PX+33.70, 44.72, PZ+22.02, 5.95, 2.79, 5.29, 0.00, false);
    B(M.laneDash, PX-19.51, 44.27, PZ-9.55, 2.49, 3.12, 2.54, 0.00, true, { kind: 'catwalk' }); // signage frame / fascia 7
    B(M.neonCyan, PX-19.51, 44.87, PZ-9.55, 2.24, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+10.87, 27.56, PZ-3.63, 5.74, 3.79, 4.62, 0.00, false);
    B(M.steel, PX+15.14, 15.85, PZ-19.60, 6.39, 0.66, 1.25, 0.00, false);
    B(M.laneDash, PX-22.45, 31.84, PZ+0.62, 3.39, 6.22, 0.56, 0.39, false);
    B(M.armorDeck, PX-25.67, 27.03, PZ-21.29, 2.85, 3.79, 3.70, 0.00, false); // cornice/trim course 8
    B(M.steel, PX+27.49, 24.55, PZ-15.10, 1.89, 3.83, 3.34, 0.79, false);
    B(M.laneDash, PX+21.01, 36.05, PZ-10.01, 6.51, 2.89, 3.42, 0.39, false);
    B(M.armorDeck, PX-27.48, 35.01, PZ+0.39, 2.26, 4.58, 3.24, 0.79, false);
    B(M.steel, PX-4.90, 13.99, PZ-10.95, 3.89, 0.58, 6.11, 0.00, false); // railing baluster panel 8
    B(M.laneDash, PX+18.16, 27.51, PZ-15.21, 0.85, 3.95, 4.91, 0.39, false);
    B(M.armorDeck, PX-28.45, 33.75, PZ-2.18, 5.38, 2.33, 4.53, 0.79, false);
    B(M.steel, PX-5.93, 44.44, PZ+1.12, 0.69, 2.13, 5.17, 0.00, false);
    B(M.laneDash, PX+15.25, 44.68, PZ+0.81, 5.66, 1.67, 5.54, 0.00, false); // signage frame / fascia 8
    B(M.neonCyan, PX+15.25, 45.28, PZ+0.81, 5.09, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+5.75, 43.54, PZ+7.52, 11.37, 2.19, 3.09, 0.00, false);
    B(M.steel, PX-7.79, 17.17, PZ+6.46, 1.22, 2.90, 6.13, 0.00, false);
    B(M.laneDash, PX-11.48, 34.75, PZ+21.42, 1.45, 0.63, 0.81, 0.00, false);
    B(M.armorDeck, PX-29.24, 47.40, PZ-9.52, 4.86, 2.07, 0.68, 0.39, false); // cornice/trim course 9
    B(M.steel, PX-28.00, 42.70, PZ+19.48, 5.76, 3.54, 5.84, 1.57, false);
    B(M.laneDash, PX-19.67, 28.74, PZ-7.98, 2.32, 10.92, 1.68, 0.39, false);
    B(M.armorDeck, PX-0.27, 37.26, PZ+3.82, 5.37, 3.31, 1.16, 0.39, false);
    B(M.steel, PX+14.26, 18.33, PZ+3.26, 14.21, 1.01, 5.87, 0.00, false); // railing baluster panel 9
    B(M.laneDash, PX+2.00, 23.37, PZ+21.08, 1.84, 4.10, 3.20, 0.00, false);
    B(M.armorDeck, PX-18.60, 10.78, PZ+23.66, 5.08, 3.29, 5.62, 1.57, false);
    B(M.steel, PX+8.15, 44.31, PZ+7.06, 2.34, 7.95, 5.35, 0.00, true, { kind: 'catwalk' });
    B(M.laneDash, PX+4.99, 16.57, PZ-9.81, 3.21, 3.11, 6.42, 0.00, false); // signage frame / fascia 9
    B(M.neonCyan, PX+4.99, 17.17, PZ-9.81, 2.89, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.armorDeck, PX+14.75, 25.32, PZ+10.93, 5.89, 0.76, 6.76, 0.00, false);
    B(M.steel, PX-12.57, 15.49, PZ-24.85, 6.44, 2.81, 2.88, 0.79, false);
    B(M.laneDash, PX+8.40, 27.06, PZ+19.73, 7.81, 2.25, 4.12, 1.57, false);
    C(M.steel, PX-0.44, 42.05, PZ+3.91, 3.43, 4.97, true); // pipe/column 0
    C(M.steel, PX-32.34, 35.00, PZ+22.94, 2.12, 6.65, false);
    C(M.steel, PX-7.45, 16.42, PZ-13.64, 2.16, 7.23, false);
    C(M.steel, PX-2.73, 39.28, PZ-3.99, 1.93, 3.21, false);
    C(M.steel, PX-17.53, 23.33, PZ+16.81, 2.44, 3.62, false);
    C(M.steel, PX+21.69, 21.43, PZ-5.21, 1.10, 7.21, false);
    C(M.steel, PX+32.25, 13.31, PZ-9.88, 2.26, 19.20, false);
    C(M.steel, PX+4.39, 19.53, PZ+22.24, 1.46, 6.95, false);
    C(M.steel, PX+24.51, 19.57, PZ-22.58, 3.76, 7.25, false); // pipe/column 8
    C(M.steel, PX+32.31, 34.95, PZ+10.31, 1.30, 1.75, false);
    C(M.steel, PX-31.24, 23.83, PZ+10.22, 0.88, 4.63, false);
    C(M.steel, PX+13.74, 31.51, PZ+5.35, 1.60, 4.05, false);
    C(M.steel, PX+32.75, 39.70, PZ-20.61, 4.20, 1.49, false);
    C(M.steel, PX+0.47, 37.99, PZ-10.72, 1.45, 7.22, false);
    C(M.steel, PX+27.18, 24.92, PZ-22.60, 1.35, 2.45, false);
    C(M.steel, PX-28.34, 25.58, PZ+22.71, 1.33, 3.93, false);
    C(M.steel, PX+1.50, 40.47, PZ-3.39, 4.76, 9.16, false); // pipe/column 16
    C(M.steel, PX+20.40, 21.89, PZ-6.84, 1.01, 4.03, false);
    C(M.steel, PX-8.37, 14.42, PZ+16.55, 0.71, 18.43, false);
    C(M.steel, PX+29.33, 38.97, PZ+10.96, 0.69, 7.43, true);
    C(M.steel, PX-0.38, 37.82, PZ-4.08, 3.91, 2.48, false);
    C(M.steel, PX+5.45, 30.84, PZ+16.85, 0.75, 6.97, false);
    C(M.steel, PX+15.03, 32.51, PZ+8.56, 0.34, 6.33, false);
    C(M.steel, PX+17.39, 32.29, PZ-3.66, 0.90, 5.61, false);
    C(M.steel, PX-34.41, 37.33, PZ+15.20, 0.41, 7.23, false); // pipe/column 24
    C(M.steel, PX+18.71, 8.97, PZ+21.04, 0.43, 5.67, false);
    C(M.steel, PX-7.12, 35.25, PZ+2.19, 1.41, 9.24, false);
    C(M.steel, PX-13.85, 15.49, PZ-12.40, 1.50, 4.79, false);
    C(M.steel, PX-22.18, 11.46, PZ-11.24, 4.77, 8.83, false);
    C(M.steel, PX+25.38, 22.13, PZ+8.47, 2.41, 6.35, false);
    C(M.steel, PX-2.83, 15.99, PZ+8.44, 2.13, 10.03, false);
    C(M.steel, PX-24.10, 22.76, PZ-2.17, 1.59, 3.21, false);
    C(M.steel, PX-0.01, 40.97, PZ-15.24, 1.35, 4.51, false); // pipe/column 32
    C(M.steel, PX-14.91, 34.81, PZ+3.04, 0.42, 8.24, false);
  }
  function fuelFarmTrim() {
    // Sphere stair spirals + handrail kit � anchor offset (-52,18), 110 boxes / 50 cyls / 6 spheres.
    B(M.steel, PX-56.94, 17.30, PZ+26.03, 13.28, 3.40, 2.35, 0.00, true, { kind: 'sphTrim' }); // cornice/trim course 0
    B(M.marble, PX-22.04, 9.24, PZ+28.17, 2.14, 0.83, 6.50, 0.00, false);
    B(M.neonOrange, PX-33.44, 34.59, PZ+18.52, 1.80, 1.86, 6.42, 0.00, false);
    B(M.steel, PX-78.56, 16.78, PZ+19.51, 0.61, 2.91, 5.54, 1.57, false);
    B(M.marble, PX-53.38, 12.43, PZ+19.32, 1.30, 4.38, 2.29, 0.00, false); // railing baluster panel 0
    B(M.neonOrange, PX-32.38, 0.74, PZ+18.40, 2.88, 3.00, 1.59, 0.00, false);
    B(M.steel, PX-4.80, 35.41, PZ+16.25, 5.31, 1.93, 3.86, 1.57, false);
    B(M.marble, PX-64.02, 13.40, PZ+15.77, 5.64, 2.68, 5.06, 0.00, false);
    B(M.neonOrange, PX+1.05, 10.22, PZ+11.63, 4.40, 3.00, 3.41, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX+1.05, 10.82, PZ+11.63, 3.96, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-36.04, 31.54, PZ+10.35, 0.93, 2.29, 4.41, 0.79, false);
    B(M.marble, PX-69.00, 23.13, PZ+20.23, 2.87, 9.53, 1.66, 1.57, false);
    B(M.neonOrange, PX-63.48, 8.34, PZ+14.82, 6.56, 1.13, 1.32, 0.79, false);
    B(M.steel, PX-35.00, 3.53, PZ+14.32, 1.68, 3.94, 4.27, 0.00, false); // cornice/trim course 1
    B(M.marble, PX-10.36, 30.60, PZ+11.25, 4.76, 0.39, 2.56, 0.00, false);
    B(M.neonOrange, PX-9.95, 30.86, PZ+18.64, 12.96, 2.12, 6.14, 0.79, false);
    B(M.steel, PX-87.10, 23.55, PZ+20.88, 4.77, 6.05, 6.52, 0.00, false);
    B(M.marble, PX-28.89, 38.02, PZ+23.32, 4.68, 1.35, 2.95, 0.00, false); // railing baluster panel 1
    B(M.neonOrange, PX-90.68, 19.73, PZ+14.53, 1.42, 1.31, 5.22, 0.00, false);
    B(M.steel, PX-23.51, 33.96, PZ+16.52, 1.23, 4.72, 5.10, 0.00, false);
    B(M.marble, PX-2.77, 39.93, PZ+20.50, 2.86, 2.37, 3.28, 0.00, false);
    B(M.neonOrange, PX-1.41, 24.86, PZ+17.31, 2.23, 4.10, 4.03, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-1.41, 25.46, PZ+17.31, 2.01, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-6.64, 11.95, PZ+23.91, 12.97, 3.98, 1.29, 0.39, false);
    B(M.marble, PX-98.93, 22.43, PZ+20.18, 1.14, 3.36, 5.91, 0.00, false);
    B(M.neonOrange, PX-29.40, 26.37, PZ+27.66, 1.19, 0.96, 5.44, 0.00, true, { kind: 'sphTrim' });
    B(M.steel, PX-56.28, 3.89, PZ+29.37, 5.35, 3.22, 1.82, 0.00, false); // cornice/trim course 2
    B(M.marble, PX-67.16, 4.39, PZ+11.90, 0.47, 3.01, 3.96, 0.00, false);
    B(M.neonOrange, PX-45.78, 32.90, PZ+23.46, 6.71, 0.38, 6.36, 0.00, false);
    B(M.steel, PX-101.29, 38.64, PZ+8.21, 3.82, 1.43, 7.67, 0.39, false);
    B(M.marble, PX-92.37, 18.18, PZ+20.35, 0.61, 3.82, 1.38, 0.39, false); // railing baluster panel 2
    B(M.neonOrange, PX+1.18, 40.10, PZ+24.90, 6.74, 3.22, 5.26, 0.00, false);
    B(M.steel, PX-85.82, 35.44, PZ+12.49, 4.77, 7.81, 4.36, 0.00, false);
    B(M.marble, PX-81.17, 37.84, PZ+28.91, 5.82, 1.83, 1.33, 0.00, false);
    B(M.neonOrange, PX-58.26, 12.54, PZ+11.75, 5.76, 1.86, 0.77, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-58.26, 13.14, PZ+11.75, 5.18, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-27.21, 32.33, PZ+8.65, 2.02, 1.31, 2.60, 0.79, false);
    B(M.marble, PX-71.92, 19.01, PZ+17.25, 5.61, 2.33, 6.22, 0.00, false);
    B(M.neonOrange, PX-44.92, 25.78, PZ+24.71, 1.54, 9.85, 0.58, 0.79, false);
    B(M.steel, PX-2.50, 38.34, PZ+12.81, 4.00, 2.80, 10.77, 0.39, false); // cornice/trim course 3
    B(M.marble, PX-10.79, 33.31, PZ+7.58, 4.09, 1.54, 4.88, 0.00, false);
    B(M.neonOrange, PX+0.48, 2.69, PZ+18.65, 5.66, 0.42, 4.23, 0.79, false);
    B(M.steel, PX-12.49, 13.71, PZ+22.18, 5.79, 2.04, 2.41, 1.57, false);
    B(M.marble, PX-24.72, 34.50, PZ+13.54, 1.74, 10.90, 1.48, 0.00, false); // railing baluster panel 3
    B(M.neonOrange, PX-50.15, 25.80, PZ+25.51, 6.07, 3.18, 6.53, 0.00, false);
    B(M.steel, PX-45.46, 31.97, PZ+9.06, 1.49, 4.58, 5.32, 0.00, false);
    B(M.marble, PX-23.95, 23.97, PZ+16.82, 1.18, 1.39, 3.51, 0.39, false);
    B(M.neonOrange, PX-13.01, 24.48, PZ+8.09, 4.12, 1.78, 4.62, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-13.01, 25.08, PZ+8.09, 3.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-0.12, 38.65, PZ+14.64, 3.94, 6.84, 9.34, 0.39, false);
    B(M.marble, PX-95.96, 5.01, PZ+19.27, 4.55, 3.23, 5.75, 0.00, true, { kind: 'sphTrim' });
    B(M.neonOrange, PX-8.23, 16.38, PZ+11.10, 6.58, 2.69, 6.62, 0.39, false);
    B(M.steel, PX-5.32, 27.33, PZ+15.57, 6.57, 4.43, 0.60, 0.39, false); // cornice/trim course 4
    B(M.marble, PX-44.37, 1.56, PZ+7.46, 9.49, 1.27, 4.16, 0.79, false);
    B(M.neonOrange, PX-79.29, 39.43, PZ+11.21, 4.16, 6.77, 3.48, 0.39, false);
    B(M.steel, PX-94.77, 29.65, PZ+23.91, 5.31, 0.67, 5.09, 0.00, false);
    B(M.marble, PX-75.42, 10.90, PZ+25.91, 0.73, 3.89, 2.28, 0.39, false); // railing baluster panel 4
    B(M.neonOrange, PX-49.33, 23.31, PZ+11.00, 4.65, 0.71, 2.81, 0.00, false);
    B(M.steel, PX-25.16, 39.96, PZ+15.12, 3.47, 4.66, 7.82, 0.79, false);
    B(M.marble, PX-62.71, 2.02, PZ+6.56, 6.42, 7.78, 2.87, 0.79, false);
    B(M.neonOrange, PX-87.46, 19.44, PZ+27.80, 5.92, 3.19, 5.05, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-87.46, 20.04, PZ+27.80, 5.33, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-74.35, 9.44, PZ+7.64, 6.75, 4.51, 3.45, 0.00, false);
    B(M.marble, PX-5.86, 4.96, PZ+26.19, 6.15, 2.57, 5.82, 0.39, false);
    B(M.neonOrange, PX-45.08, 26.59, PZ+7.52, 1.67, 4.74, 6.27, 0.39, false);
    B(M.steel, PX-90.07, 8.66, PZ+13.47, 5.82, 3.70, 6.11, 0.79, false); // cornice/trim course 5
    B(M.marble, PX-34.55, 2.06, PZ+13.65, 6.53, 3.84, 2.49, 1.57, false);
    B(M.neonOrange, PX-76.56, 11.46, PZ+24.79, 2.04, 1.79, 1.02, 0.39, false);
    B(M.steel, PX-27.10, 13.26, PZ+22.54, 4.44, 3.40, 0.36, 0.00, false);
    B(M.marble, PX-36.75, 17.71, PZ+8.36, 3.05, 3.83, 6.14, 0.00, false); // railing baluster panel 5
    B(M.neonOrange, PX-46.10, 26.01, PZ+15.58, 4.76, 7.52, 1.13, 1.57, false);
    B(M.steel, PX-38.49, 22.79, PZ+7.72, 3.50, 1.74, 2.90, 0.00, false);
    B(M.marble, PX-96.14, 22.16, PZ+19.15, 2.24, 1.97, 2.23, 1.57, false);
    B(M.neonOrange, PX-49.23, 23.59, PZ+26.40, 5.29, 1.19, 0.61, 1.57, false); // signage frame / fascia 5
    B(M.neonCyan, PX-49.23, 24.19, PZ+26.40, 4.76, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-68.52, 35.28, PZ+15.15, 1.63, 1.88, 0.61, 0.79, true, { kind: 'sphTrim' });
    B(M.marble, PX+2.34, 24.96, PZ+10.89, 14.25, 1.79, 1.67, 0.39, false);
    B(M.neonOrange, PX-48.69, 21.71, PZ+17.81, 5.41, 3.77, 1.60, 0.00, false);
    B(M.steel, PX-17.54, 22.33, PZ+24.53, 3.55, 4.10, 10.23, 0.39, false); // cornice/trim course 6
    B(M.marble, PX-36.28, 13.87, PZ+27.61, 0.45, 3.61, 2.25, 0.00, false);
    B(M.neonOrange, PX-73.46, 3.81, PZ+6.07, 2.36, 2.50, 5.50, 0.00, false);
    B(M.steel, PX-36.80, 16.99, PZ+11.71, 5.77, 5.65, 5.74, 0.00, false);
    B(M.marble, PX-73.37, 7.95, PZ+26.32, 2.20, 1.15, 0.49, 1.57, false); // railing baluster panel 6
    B(M.neonOrange, PX-70.19, 5.27, PZ+11.12, 4.51, 3.05, 0.78, 0.79, false);
    B(M.steel, PX-32.09, 14.16, PZ+16.99, 0.77, 1.08, 6.24, 0.79, false);
    B(M.marble, PX-72.86, 12.44, PZ+13.06, 0.59, 3.81, 3.08, 0.79, false);
    B(M.neonOrange, PX-54.32, 37.93, PZ+12.96, 1.11, 2.33, 4.74, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-54.32, 38.53, PZ+12.96, 1.00, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-46.51, 26.37, PZ+10.45, 3.63, 1.61, 7.94, 0.79, false);
    B(M.marble, PX-2.09, 6.14, PZ+10.12, 6.78, 0.47, 1.28, 0.00, false);
    B(M.neonOrange, PX-10.17, 2.48, PZ+26.25, 0.55, 0.96, 3.35, 0.79, false);
    B(M.steel, PX-0.12, 30.14, PZ+6.19, 8.90, 3.07, 3.45, 1.57, false); // cornice/trim course 7
    B(M.marble, PX-100.44, 25.93, PZ+23.51, 4.41, 9.30, 4.19, 1.57, false);
    B(M.neonOrange, PX-73.59, 35.83, PZ+12.18, 5.74, 3.16, 1.65, 0.00, false);
    B(M.steel, PX-101.29, 11.19, PZ+15.89, 4.29, 4.44, 0.63, 0.79, false);
    B(M.marble, PX-27.15, 7.37, PZ+12.01, 2.10, 3.41, 6.16, 1.57, false); // railing baluster panel 7
    B(M.neonOrange, PX-38.51, 1.87, PZ+22.15, 4.16, 3.03, 5.46, 0.39, false);
    B(M.steel, PX-98.43, 30.16, PZ+22.17, 4.63, 0.51, 0.53, 0.39, false);
    B(M.marble, PX-5.94, 12.88, PZ+13.91, 3.01, 3.55, 3.31, 0.39, false);
    B(M.neonOrange, PX-39.74, 18.64, PZ+16.91, 1.71, 4.42, 4.81, 0.00, true, { kind: 'sphTrim' }); // signage frame / fascia 7
    B(M.neonCyan, PX-39.74, 19.24, PZ+16.91, 1.54, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-74.83, 15.52, PZ+23.68, 1.77, 2.55, 4.36, 0.39, false);
    B(M.marble, PX-91.53, 13.57, PZ+10.70, 4.60, 0.88, 2.20, 1.57, false);
    B(M.neonOrange, PX-99.96, 38.93, PZ+24.20, 6.51, 8.96, 5.51, 0.39, false);
    B(M.steel, PX-4.11, 1.62, PZ+24.38, 0.91, 1.11, 2.40, 0.00, false); // cornice/trim course 8
    B(M.marble, PX-50.49, 37.75, PZ+20.60, 1.69, 4.32, 0.69, 1.57, false);
    B(M.neonOrange, PX-62.88, 5.64, PZ+17.81, 8.51, 4.38, 1.85, 0.00, false);
    B(M.steel, PX-8.04, 5.10, PZ+23.53, 0.48, 2.90, 4.96, 0.79, false);
    B(M.marble, PX-77.10, 19.36, PZ+9.52, 3.83, 4.39, 1.69, 1.57, false); // railing baluster panel 8
    B(M.neonOrange, PX-34.33, 31.12, PZ+10.18, 4.73, 3.04, 2.43, 0.79, false);
    B(M.steel, PX-28.43, 32.33, PZ+15.41, 4.91, 0.70, 3.46, 0.79, false);
    B(M.marble, PX-92.21, 12.72, PZ+7.25, 5.75, 4.12, 2.80, 0.00, false);
    B(M.neonOrange, PX-98.75, 13.50, PZ+10.18, 5.97, 4.12, 2.84, 0.39, false); // signage frame / fascia 8
    B(M.neonCyan, PX-98.75, 14.10, PZ+10.18, 5.37, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-69.53, 11.28, PZ+9.83, 5.85, 3.76, 4.40, 0.00, false);
    B(M.marble, PX-94.69, 17.57, PZ+22.17, 5.27, 3.83, 6.31, 0.00, false);
    B(M.neonOrange, PX-23.60, 27.51, PZ+18.31, 6.22, 1.38, 5.80, 0.79, false);
    B(M.steel, PX-40.59, 28.39, PZ+20.55, 1.89, 4.32, 11.01, 0.00, false); // cornice/trim course 9
    B(M.marble, PX-87.68, 12.62, PZ+14.22, 4.62, 0.74, 1.14, 0.00, false);
    C(M.steel, PX-93.35, 15.87, PZ+27.72, 5.30, 19.48, true); // pipe/column 0
    C(M.steel, PX-40.20, 14.30, PZ+7.12, 2.29, 2.44, false);
    C(M.steel, PX-42.10, 6.33, PZ+21.81, 1.17, 2.55, false);
    C(M.steel, PX-34.98, 23.45, PZ+11.84, 0.41, 2.59, false);
    C(M.steel, PX-99.15, 7.72, PZ+7.44, 3.77, 5.55, false);
    C(M.steel, PX-58.25, 25.26, PZ+13.52, 1.02, 3.36, false);
    C(M.steel, PX-18.11, 21.11, PZ+19.04, 2.13, 1.83, false);
    C(M.steel, PX-20.35, 37.24, PZ+12.08, 0.98, 3.09, false);
    C(M.steel, PX-15.01, 28.50, PZ+11.31, 3.75, 6.94, false); // pipe/column 8
    C(M.steel, PX-97.29, 33.55, PZ+15.86, 0.58, 1.03, false);
    C(M.steel, PX-18.21, 25.13, PZ+7.38, 1.96, 3.83, false);
    C(M.steel, PX-104.30, 17.78, PZ+9.15, 0.95, 4.01, false);
    C(M.steel, PX-22.70, 23.96, PZ+23.95, 3.94, 12.93, false);
    C(M.steel, PX-83.46, 29.39, PZ+14.64, 1.86, 3.31, false);
    C(M.steel, PX-49.72, 33.34, PZ+26.94, 1.64, 7.76, false);
    C(M.steel, PX-83.33, 37.39, PZ+27.05, 1.15, 5.04, false);
    C(M.steel, PX-72.59, 34.29, PZ+10.36, 0.67, 2.36, false); // pipe/column 16
    C(M.steel, PX-88.64, 17.56, PZ+22.86, 1.18, 3.95, false);
    C(M.steel, PX-64.56, 3.72, PZ+11.15, 0.52, 19.77, false);
    C(M.steel, PX-64.73, 20.16, PZ+13.93, 0.63, 7.49, true);
    C(M.steel, PX-90.16, 25.60, PZ+17.72, 4.80, 6.17, false);
    C(M.steel, PX-5.52, 9.21, PZ+25.62, 0.33, 7.01, false);
    C(M.steel, PX-32.51, 4.37, PZ+25.91, 1.46, 1.17, false);
    C(M.steel, PX-5.30, 12.80, PZ+21.88, 2.44, 1.76, false);
    C(M.steel, PX-13.61, 5.81, PZ+19.54, 0.51, 2.36, false); // pipe/column 24
    C(M.steel, PX-13.15, 23.09, PZ+15.30, 1.76, 6.62, false);
    C(M.steel, PX-12.89, 17.96, PZ+22.24, 1.58, 4.93, false);
    C(M.steel, PX-29.17, 1.25, PZ+13.03, 0.53, 5.70, false);
    C(M.steel, PX-62.78, 9.89, PZ+22.76, 4.57, 3.21, false);
    C(M.steel, PX-16.81, 3.90, PZ+21.66, 0.45, 8.42, false);
    C(M.steel, PX-104.94, 15.42, PZ+25.23, 1.40, 15.86, false);
    C(M.steel, PX-102.89, 12.16, PZ+11.75, 2.13, 2.51, false);
    C(M.steel, PX-38.46, 23.48, PZ+27.06, 5.61, 4.64, false); // pipe/column 32
    C(M.steel, PX-75.43, 7.51, PZ+15.41, 1.14, 1.64, false);
    C(M.steel, PX-54.01, 21.00, PZ+28.08, 1.06, 3.93, false);
    C(M.steel, PX-81.14, 4.89, PZ+27.07, 0.76, 9.42, false);
    C(M.steel, PX-5.03, 18.44, PZ+26.72, 0.71, 9.43, false);
    C(M.steel, PX-81.03, 24.45, PZ+11.69, 2.36, 7.53, false);
    C(M.steel, PX-6.52, 13.36, PZ+14.94, 0.62, 4.53, true);
    C(M.steel, PX-31.28, 15.99, PZ+7.30, 0.79, 3.22, false);
    C(M.steel, PX-86.78, 6.31, PZ+15.89, 2.53, 3.26, false); // pipe/column 40
    C(M.steel, PX-92.72, 36.16, PZ+17.69, 1.93, 3.64, false);
    C(M.steel, PX-87.35, 12.38, PZ+7.51, 0.99, 16.37, false);
    C(M.steel, PX-56.04, 23.07, PZ+16.56, 1.74, 3.40, false);
    C(M.steel, PX-11.82, 12.09, PZ+7.39, 4.72, 7.82, false);
    C(M.steel, PX-35.43, 2.89, PZ+14.59, 1.83, 2.62, false);
    C(M.steel, PX-82.50, 32.28, PZ+6.34, 0.94, 5.20, false);
    C(M.steel, PX-81.01, 0.69, PZ+6.02, 0.73, 5.14, false);
    C(M.steel, PX-1.38, 18.16, PZ+20.49, 4.24, 16.38, false); // pipe/column 48
    C(M.steel, PX-90.05, 15.94, PZ+19.37, 1.99, 3.16, false);
    _beacons.push(S(M.lampGlow, PX-40.13, 17.47, PZ+15.70, 0.63, 0.63, 0.63));
    _beacons.push(S(M.lampGlow, PX-12.10, 5.79, PZ+13.66, 1.59, 1.59, 1.59));
    _beacons.push(S(M.lampGlow, PX-40.07, 11.43, PZ+16.71, 2.51, 2.51, 2.51));
    _beacons.push(S(M.lampGlow, PX-22.11, 9.21, PZ+8.41, 2.28, 2.28, 2.28));
    _beacons.push(S(M.lampGlow, PX-75.17, 21.60, PZ+9.82, 2.03, 2.03, 2.03));
    _beacons.push(S(M.lampGlow, PX-75.09, 29.86, PZ+26.20, 2.07, 2.07, 2.07));
  }
  function mastAntennae() {
    // Comms antennae + dishes row � anchor offset (70,-70), 56 boxes / 36 cyls / 10 spheres.
    B(M.steel, PX+74.54, 38.68, PZ-69.45, 0.63, 4.39, 5.35, 0.79, true, { kind: 'comms' }); // cornice/trim course 0
    B(M.signalHousing, PX+56.02, 36.11, PZ-70.46, 2.65, 1.03, 1.79, 0.00, false);
    B(M.glassDark, PX+57.13, 39.59, PZ-64.35, 3.29, 4.43, 3.17, 0.00, false);
    B(M.steel, PX+59.69, 7.10, PZ-73.74, 3.27, 1.37, 5.07, 0.79, false);
    B(M.signalHousing, PX+63.40, 28.43, PZ-75.86, 3.32, 3.14, 2.33, 0.39, false); // railing baluster panel 0
    B(M.glassDark, PX+63.75, 26.71, PZ-70.88, 4.37, 5.31, 2.92, 0.39, false);
    B(M.steel, PX+55.43, 5.01, PZ-65.03, 5.58, 1.67, 0.52, 1.57, false);
    B(M.signalHousing, PX+58.57, 18.70, PZ-69.80, 9.24, 3.19, 6.01, 1.57, false);
    B(M.glassDark, PX+76.58, 23.71, PZ-70.54, 2.85, 4.23, 4.13, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX+76.58, 24.31, PZ-70.54, 2.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+70.68, 12.86, PZ-74.08, 2.22, 2.97, 5.80, 0.00, false);
    B(M.signalHousing, PX+60.89, 35.23, PZ-66.43, 3.61, 8.19, 6.15, 0.00, false);
    B(M.glassDark, PX+63.99, 38.30, PZ-75.67, 5.84, 2.69, 3.09, 0.79, false);
    B(M.steel, PX+67.72, 30.10, PZ-73.68, 1.64, 1.41, 4.24, 1.57, false); // cornice/trim course 1
    B(M.signalHousing, PX+58.38, 37.16, PZ-65.62, 4.43, 0.95, 2.00, 0.00, false);
    B(M.glassDark, PX+79.20, 11.06, PZ-65.49, 11.27, 2.34, 1.20, 0.79, false);
    B(M.steel, PX+64.26, 7.80, PZ-66.07, 5.93, 5.97, 6.02, 1.57, false);
    B(M.signalHousing, PX+75.39, 17.41, PZ-73.80, 0.77, 2.56, 4.20, 0.79, false); // railing baluster panel 1
    B(M.glassDark, PX+84.57, 15.71, PZ-69.82, 1.37, 3.48, 6.22, 0.39, false);
    B(M.steel, PX+76.93, 7.94, PZ-72.79, 2.33, 3.60, 11.35, 0.00, false);
    B(M.signalHousing, PX+77.22, 14.25, PZ-69.93, 3.03, 2.96, 5.03, 0.00, false);
    B(M.glassDark, PX+61.13, 12.27, PZ-69.55, 0.33, 2.10, 5.15, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+61.13, 12.87, PZ-69.55, 0.30, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+57.86, 7.58, PZ-70.81, 12.91, 0.40, 5.11, 0.00, false);
    B(M.signalHousing, PX+56.38, 14.01, PZ-67.01, 6.52, 3.42, 3.13, 0.00, false);
    B(M.glassDark, PX+57.99, 11.20, PZ-75.29, 6.26, 3.98, 2.68, 0.00, true, { kind: 'comms' });
    B(M.steel, PX+63.66, 25.99, PZ-73.25, 6.30, 2.97, 1.83, 0.00, false); // cornice/trim course 2
    B(M.signalHousing, PX+56.17, 8.63, PZ-65.15, 6.11, 10.10, 1.84, 1.57, false);
    B(M.glassDark, PX+61.54, 27.33, PZ-69.53, 4.34, 3.86, 2.05, 0.79, false);
    B(M.steel, PX+56.55, 7.44, PZ-69.35, 1.22, 4.68, 3.39, 0.79, false);
    B(M.signalHousing, PX+66.79, 6.86, PZ-68.21, 8.07, 1.02, 6.06, 0.00, false); // railing baluster panel 2
    B(M.glassDark, PX+63.43, 2.86, PZ-69.57, 1.81, 0.84, 5.44, 0.00, false);
    B(M.steel, PX+57.89, 13.79, PZ-66.86, 4.39, 9.86, 4.30, 0.79, false);
    B(M.signalHousing, PX+55.49, 28.33, PZ-72.31, 1.78, 2.81, 6.58, 1.57, false);
    B(M.glassDark, PX+70.59, 23.23, PZ-72.99, 6.51, 2.34, 5.27, 1.57, false); // signage frame / fascia 2
    B(M.neonCyan, PX+70.59, 23.83, PZ-72.99, 5.86, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+67.26, 20.48, PZ-73.23, 2.28, 1.22, 0.54, 0.79, false);
    B(M.signalHousing, PX+61.29, 18.79, PZ-73.06, 2.99, 2.74, 6.05, 0.39, false);
    B(M.glassDark, PX+82.86, 12.00, PZ-66.73, 6.79, 2.79, 0.81, 0.00, false);
    B(M.steel, PX+84.20, 27.86, PZ-67.42, 0.73, 2.72, 1.15, 0.00, false); // cornice/trim course 3
    B(M.signalHousing, PX+68.30, 19.73, PZ-75.96, 5.58, 3.63, 5.47, 0.00, false);
    B(M.glassDark, PX+79.15, 9.43, PZ-71.18, 2.44, 1.17, 0.84, 1.57, false);
    B(M.steel, PX+69.88, 8.45, PZ-64.48, 4.27, 1.58, 0.67, 0.00, false);
    B(M.signalHousing, PX+76.75, 24.21, PZ-64.16, 4.64, 10.36, 2.70, 0.79, false); // railing baluster panel 3
    B(M.glassDark, PX+68.89, 4.93, PZ-74.81, 5.75, 1.92, 3.14, 0.00, false);
    B(M.steel, PX+71.71, 31.09, PZ-64.80, 7.60, 0.29, 3.37, 0.00, false);
    B(M.signalHousing, PX+84.17, 11.92, PZ-73.22, 6.35, 3.99, 0.79, 0.00, false);
    B(M.glassDark, PX+83.59, 33.24, PZ-75.22, 4.81, 1.64, 1.64, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+83.59, 33.84, PZ-75.22, 4.33, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+82.96, 38.34, PZ-68.20, 0.77, 0.32, 6.37, 0.39, false);
    B(M.signalHousing, PX+83.95, 6.99, PZ-71.36, 3.25, 1.23, 0.68, 1.57, true, { kind: 'comms' });
    B(M.glassDark, PX+66.73, 15.03, PZ-67.86, 5.54, 2.93, 6.09, 1.57, false);
    B(M.steel, PX+68.75, 26.24, PZ-64.60, 6.12, 2.80, 3.81, 0.39, false); // cornice/trim course 4
    B(M.signalHousing, PX+60.76, 24.85, PZ-69.64, 13.78, 3.27, 6.08, 0.00, false);
    B(M.glassDark, PX+66.99, 31.01, PZ-70.41, 3.53, 5.95, 3.37, 0.39, false);
    B(M.steel, PX+63.18, 15.70, PZ-75.04, 3.26, 3.40, 4.11, 1.57, false);
    B(M.signalHousing, PX+55.53, 37.59, PZ-70.13, 5.53, 0.45, 1.73, 0.00, false); // railing baluster panel 4
    B(M.glassDark, PX+68.70, 17.98, PZ-66.10, 2.78, 3.25, 1.66, 0.00, false);
    B(M.steel, PX+58.38, 36.35, PZ-75.13, 4.75, 4.23, 4.59, 0.79, false);
    B(M.signalHousing, PX+75.01, 9.09, PZ-69.98, 6.29, 5.95, 6.38, 0.00, false);
    C(M.steel, PX+68.89, 32.47, PZ-65.01, 2.47, 18.03, true); // pipe/column 0
    C(M.steel, PX+83.65, 4.54, PZ-70.57, 2.20, 4.99, false);
    C(M.steel, PX+61.22, 26.53, PZ-74.30, 0.99, 3.75, false);
    C(M.steel, PX+62.14, 25.04, PZ-67.46, 2.05, 1.39, false);
    C(M.steel, PX+65.16, 33.22, PZ-66.71, 0.33, 3.45, false);
    C(M.steel, PX+81.16, 37.48, PZ-75.75, 1.81, 1.82, false);
    C(M.steel, PX+68.16, 19.51, PZ-64.95, 1.06, 20.44, false);
    C(M.steel, PX+77.93, 32.19, PZ-71.54, 2.18, 2.07, false);
    C(M.steel, PX+83.84, 26.25, PZ-68.60, 3.66, 7.86, false); // pipe/column 8
    C(M.steel, PX+72.31, 19.19, PZ-66.81, 1.76, 8.23, false);
    C(M.steel, PX+59.00, 16.03, PZ-64.18, 1.75, 7.88, false);
    C(M.steel, PX+63.90, 4.52, PZ-66.21, 2.17, 4.53, false);
    C(M.steel, PX+69.56, 17.98, PZ-72.78, 3.50, 21.00, false);
    C(M.steel, PX+62.59, 8.46, PZ-75.74, 0.84, 7.76, false);
    C(M.steel, PX+81.07, 34.88, PZ-70.86, 0.37, 3.14, false);
    C(M.steel, PX+61.04, 5.12, PZ-73.96, 0.63, 8.06, false);
    C(M.steel, PX+65.44, 37.78, PZ-73.61, 4.14, 0.90, false); // pipe/column 16
    C(M.steel, PX+58.98, 38.49, PZ-66.64, 2.24, 3.71, false);
    C(M.steel, PX+65.15, 35.46, PZ-71.60, 1.76, 13.14, false);
    C(M.steel, PX+69.38, 24.60, PZ-73.57, 1.86, 4.54, true);
    C(M.steel, PX+76.92, 33.28, PZ-66.03, 2.95, 2.68, false);
    C(M.steel, PX+60.66, 19.19, PZ-65.13, 0.39, 1.84, false);
    C(M.steel, PX+56.55, 13.42, PZ-73.08, 1.61, 8.69, false);
    C(M.steel, PX+60.20, 0.86, PZ-73.19, 0.94, 4.01, false);
    C(M.steel, PX+81.00, 21.62, PZ-67.15, 4.24, 4.43, false); // pipe/column 24
    C(M.steel, PX+55.03, 5.47, PZ-66.94, 1.66, 1.10, false);
    C(M.steel, PX+76.58, 24.96, PZ-66.69, 0.29, 4.93, false);
    C(M.steel, PX+72.76, 27.91, PZ-73.66, 0.27, 8.19, false);
    C(M.steel, PX+80.24, 1.65, PZ-66.71, 5.06, 4.99, false);
    C(M.steel, PX+61.62, 28.64, PZ-74.61, 0.68, 2.40, false);
    C(M.steel, PX+56.15, 24.73, PZ-70.05, 1.73, 1.05, false);
    C(M.steel, PX+59.27, 27.28, PZ-75.47, 1.93, 7.14, false);
    C(M.steel, PX+57.18, 27.05, PZ-75.15, 0.68, 6.26, false); // pipe/column 32
    C(M.steel, PX+76.57, 11.82, PZ-70.89, 1.86, 1.48, false);
    C(M.steel, PX+70.69, 4.30, PZ-73.85, 1.80, 8.80, false);
    C(M.steel, PX+62.24, 30.58, PZ-68.47, 0.66, 4.96, false);
    _holo.push(S(M.winPink, PX+65.08, 5.10, PZ-66.04, 0.99, 0.99, 0.99));
    _holo.push(S(M.holoBlue, PX+63.67, 3.40, PZ-67.50, 1.22, 1.22, 1.22));
    _holo.push(S(M.winPink, PX+81.05, 29.77, PZ-74.47, 1.55, 1.55, 1.55));
    _holo.push(S(M.holoBlue, PX+62.89, 20.24, PZ-71.78, 1.93, 1.93, 1.93));
    _holo.push(S(M.winPink, PX+66.14, 21.49, PZ-65.59, 1.75, 1.75, 1.75));
    _holo.push(S(M.holoBlue, PX+78.34, 14.80, PZ-69.92, 1.80, 1.80, 1.80));
    _holo.push(S(M.winPink, PX+81.60, 5.60, PZ-65.45, 2.32, 2.32, 2.32));
    _holo.push(S(M.holoBlue, PX+64.99, 22.15, PZ-67.75, 2.21, 2.21, 2.21));
    _holo.push(S(M.winPink, PX+72.95, 7.16, PZ-73.96, 2.28, 2.28, 2.28));
    _holo.push(S(M.holoBlue, PX+74.41, 2.29, PZ-74.31, 1.48, 1.48, 1.48));
  }
  function weatherStn() {
    // Weather station + sensor booms � anchor offset (-70,-70), 52 boxes / 26 cyls / 8 spheres.
    B(M.steel, PX-72.81, 28.07, PZ-75.46, 4.80, 2.98, 7.97, 0.79, true, { kind: 'weather' }); // cornice/trim course 0
    B(M.concrete, PX-73.02, 34.56, PZ-65.54, 6.22, 0.59, 2.96, 1.57, false);
    B(M.neonGreen, PX-70.65, 28.17, PZ-66.80, 2.23, 1.68, 5.33, 0.00, false);
    B(M.steel, PX-69.73, 17.81, PZ-63.27, 2.41, 3.29, 2.56, 0.00, false);
    B(M.concrete, PX-63.42, 16.37, PZ-71.84, 1.93, 3.92, 1.63, 0.39, false); // railing baluster panel 0
    B(M.neonGreen, PX-76.98, 19.70, PZ-66.86, 6.62, 1.35, 4.47, 0.00, false);
    B(M.steel, PX-68.95, 32.50, PZ-63.14, 6.65, 1.59, 2.16, 0.79, false);
    B(M.concrete, PX-64.50, 8.39, PZ-73.40, 6.48, 4.61, 2.43, 1.57, false);
    B(M.neonGreen, PX-75.18, 2.09, PZ-70.62, 2.83, 2.24, 1.77, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-75.18, 2.69, PZ-70.62, 2.55, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-73.59, 0.42, PZ-63.16, 4.97, 0.86, 9.57, 0.00, false);
    B(M.concrete, PX-66.20, 18.55, PZ-76.39, 3.12, 2.53, 4.61, 0.00, false);
    B(M.neonGreen, PX-75.17, 31.20, PZ-73.62, 6.17, 4.32, 4.61, 0.00, false);
    B(M.steel, PX-75.74, 5.54, PZ-71.28, 6.32, 0.96, 6.07, 0.79, false); // cornice/trim course 1
    B(M.concrete, PX-65.32, 33.92, PZ-69.45, 5.98, 2.62, 3.09, 0.39, false);
    B(M.neonGreen, PX-74.16, 6.67, PZ-74.43, 4.75, 4.04, 6.12, 0.79, false);
    B(M.steel, PX-63.81, 9.70, PZ-65.72, 2.61, 6.98, 0.47, 0.79, false);
    B(M.concrete, PX-71.47, 6.03, PZ-67.60, 5.15, 4.64, 4.37, 0.00, false); // railing baluster panel 1
    B(M.neonGreen, PX-76.39, 15.84, PZ-75.91, 5.87, 2.83, 6.10, 0.39, false);
    B(M.steel, PX-68.45, 38.08, PZ-74.58, 4.61, 3.73, 8.52, 0.00, false);
    B(M.concrete, PX-71.87, 1.12, PZ-66.63, 2.70, 2.39, 0.67, 0.00, false);
    B(M.neonGreen, PX-67.77, 15.88, PZ-70.31, 6.11, 5.52, 0.42, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX-67.77, 16.48, PZ-70.31, 5.50, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-69.81, 27.51, PZ-66.42, 6.10, 4.15, 1.56, 0.00, false);
    B(M.concrete, PX-66.40, 14.98, PZ-66.84, 1.51, 3.43, 5.42, 1.57, false);
    B(M.neonGreen, PX-75.08, 36.67, PZ-72.90, 2.31, 3.09, 4.37, 1.57, true, { kind: 'weather' });
    B(M.steel, PX-75.75, 26.96, PZ-73.25, 2.09, 1.45, 3.67, 0.00, false); // cornice/trim course 2
    B(M.concrete, PX-66.99, 4.64, PZ-66.39, 3.79, 0.41, 4.31, 0.00, false);
    B(M.neonGreen, PX-69.14, 27.21, PZ-75.27, 5.61, 3.45, 0.75, 0.00, false);
    B(M.steel, PX-76.63, 29.38, PZ-66.78, 4.90, 2.01, 3.63, 1.57, false);
    B(M.concrete, PX-65.61, 30.99, PZ-68.60, 3.37, 3.97, 4.85, 0.00, false); // railing baluster panel 2
    B(M.neonGreen, PX-70.86, 17.98, PZ-65.24, 5.38, 0.98, 0.39, 0.39, false);
    B(M.steel, PX-63.35, 8.26, PZ-71.10, 5.09, 2.37, 0.63, 0.00, false);
    B(M.concrete, PX-68.44, 32.38, PZ-74.26, 3.79, 1.69, 1.69, 0.39, false);
    B(M.neonGreen, PX-68.88, 40.00, PZ-63.94, 0.32, 1.77, 3.64, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-68.88, 40.60, PZ-63.94, 0.29, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-68.54, 40.33, PZ-70.87, 1.13, 4.41, 1.79, 0.39, false);
    B(M.concrete, PX-71.49, 24.47, PZ-70.18, 6.76, 3.36, 2.41, 0.39, false);
    B(M.neonGreen, PX-69.37, 15.97, PZ-69.76, 7.83, 7.46, 1.53, 0.39, false);
    B(M.steel, PX-73.31, 18.35, PZ-73.25, 6.12, 3.81, 9.82, 0.39, false); // cornice/trim course 3
    B(M.concrete, PX-71.80, 38.18, PZ-69.32, 1.36, 1.38, 3.88, 0.79, false);
    B(M.neonGreen, PX-72.97, 26.67, PZ-63.21, 6.46, 1.18, 2.41, 0.79, false);
    B(M.steel, PX-67.39, 6.66, PZ-74.83, 3.95, 0.81, 2.78, 0.00, false);
    B(M.concrete, PX-68.24, 18.57, PZ-73.15, 4.29, 8.54, 4.47, 0.79, false); // railing baluster panel 3
    B(M.neonGreen, PX-76.97, 22.17, PZ-69.73, 6.26, 2.52, 0.56, 0.79, false);
    B(M.steel, PX-73.71, 23.98, PZ-63.62, 13.99, 2.27, 5.00, 0.00, false);
    B(M.concrete, PX-65.26, 35.62, PZ-63.77, 4.48, 4.38, 0.79, 1.57, false);
    B(M.neonGreen, PX-64.20, 0.59, PZ-75.79, 2.30, 4.30, 6.43, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX-64.20, 1.19, PZ-75.79, 2.07, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-75.69, 17.84, PZ-66.96, 1.66, 10.65, 9.98, 0.79, false);
    B(M.concrete, PX-73.75, 9.60, PZ-66.86, 4.58, 3.78, 3.84, 0.39, true, { kind: 'weather' });
    B(M.neonGreen, PX-65.79, 18.88, PZ-66.69, 3.32, 2.05, 5.29, 0.00, false);
    B(M.steel, PX-70.51, 32.58, PZ-69.88, 5.78, 0.74, 3.25, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX-72.32, 22.81, PZ-70.56, 5.54, 1.89, 4.14, 0.39, false);
    B(M.neonGreen, PX-73.29, 36.48, PZ-70.40, 1.61, 4.94, 5.96, 0.79, false);
    B(M.steel, PX-64.03, 22.74, PZ-73.95, 6.28, 4.19, 6.59, 0.00, false);
    C(M.steel, PX-65.47, 12.23, PZ-68.16, 2.38, 12.10, true); // pipe/column 0
    C(M.steel, PX-73.96, 26.02, PZ-71.32, 1.67, 4.21, false);
    C(M.steel, PX-64.03, 4.72, PZ-65.64, 1.86, 7.43, false);
    C(M.steel, PX-69.57, 23.56, PZ-73.97, 1.11, 4.72, false);
    C(M.steel, PX-66.09, 28.34, PZ-67.38, 3.31, 9.40, false);
    C(M.steel, PX-68.73, 10.33, PZ-67.42, 0.33, 6.18, false);
    C(M.steel, PX-67.88, 28.71, PZ-66.45, 1.84, 13.26, false);
    C(M.steel, PX-64.81, 19.80, PZ-63.86, 2.41, 0.98, false);
    C(M.steel, PX-70.50, 8.52, PZ-66.76, 2.65, 0.81, false); // pipe/column 8
    C(M.steel, PX-76.65, 28.31, PZ-71.71, 0.71, 8.30, false);
    C(M.steel, PX-73.57, 30.82, PZ-68.23, 1.91, 3.65, false);
    C(M.steel, PX-75.51, 29.99, PZ-76.64, 0.92, 1.02, false);
    C(M.steel, PX-73.50, 13.76, PZ-73.75, 5.57, 19.27, false);
    C(M.steel, PX-73.18, 7.70, PZ-67.20, 0.57, 6.18, false);
    C(M.steel, PX-71.89, 2.11, PZ-67.99, 1.36, 7.50, false);
    C(M.steel, PX-76.95, 5.33, PZ-64.69, 2.34, 2.25, false);
    C(M.steel, PX-72.83, 4.48, PZ-74.81, 3.56, 5.32, false); // pipe/column 16
    C(M.steel, PX-76.32, 31.14, PZ-76.43, 0.55, 5.18, false);
    C(M.steel, PX-70.44, 29.17, PZ-67.36, 1.14, 17.26, false);
    C(M.steel, PX-68.27, 35.75, PZ-68.83, 0.39, 6.63, true);
    C(M.steel, PX-63.92, 11.04, PZ-65.83, 3.04, 0.74, false);
    C(M.steel, PX-74.17, 16.42, PZ-75.33, 1.55, 6.06, false);
    C(M.steel, PX-63.92, 2.55, PZ-68.73, 0.74, 9.24, false);
    C(M.steel, PX-71.94, 8.51, PZ-74.69, 0.45, 1.78, false);
    C(M.steel, PX-74.73, 12.61, PZ-76.22, 3.44, 20.77, false); // pipe/column 24
    C(M.steel, PX-69.79, 28.31, PZ-76.99, 1.44, 4.59, false);
    _holo.push(S(M.winCyan, PX-64.58, 12.95, PZ-72.21, 2.66, 2.66, 2.66));
    _holo.push(S(M.winCyan, PX-65.67, 25.39, PZ-66.97, 2.29, 2.29, 2.29));
    _holo.push(S(M.winCyan, PX-74.48, 12.86, PZ-64.85, 2.01, 2.01, 2.01));
    _holo.push(S(M.winCyan, PX-68.55, 7.84, PZ-71.71, 1.18, 1.18, 1.18));
    _holo.push(S(M.winCyan, PX-72.09, 23.87, PZ-71.37, 2.53, 2.53, 2.53));
    _holo.push(S(M.winCyan, PX-71.36, 14.14, PZ-64.66, 1.91, 1.91, 1.91));
    _holo.push(S(M.winCyan, PX-71.15, 13.27, PZ-70.39, 0.68, 0.68, 0.68));
    _holo.push(S(M.winCyan, PX-70.46, 13.65, PZ-72.15, 1.56, 1.56, 1.56));
  }
  function fireStation() {
    // Pad fire station + hose dryer tower � anchor offset (-100,70), 92 boxes / 22 cyls / 4 spheres.
    B(M.brickNeo, PX-98.64, 11.24, PZ+64.02, 2.95, 9.45, 0.98, 1.57, true, { kind: 'fire' }); // cornice/trim course 0
    B(M.concrete, PX-105.81, 1.75, PZ+73.96, 1.60, 4.19, 4.59, 0.79, false);
    B(M.glassDark, PX-97.09, 15.05, PZ+70.09, 3.43, 1.11, 2.64, 0.39, false);
    B(M.neonOrange, PX-108.80, 11.33, PZ+77.32, 3.68, 4.00, 3.65, 1.57, false);
    B(M.brickNeo, PX-102.16, 20.52, PZ+65.21, 1.74, 0.87, 5.33, 0.39, false); // railing baluster panel 0
    B(M.concrete, PX-100.06, 1.51, PZ+75.71, 1.47, 4.90, 0.76, 0.79, false);
    B(M.glassDark, PX-88.17, 7.22, PZ+62.31, 6.13, 0.55, 5.30, 0.00, false);
    B(M.neonOrange, PX-98.60, 31.71, PZ+78.60, 7.64, 3.85, 5.00, 0.00, false);
    B(M.brickNeo, PX-98.07, 8.97, PZ+75.86, 4.28, 2.96, 3.01, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX-98.07, 9.57, PZ+75.86, 3.85, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-102.91, 34.06, PZ+63.45, 0.94, 3.24, 8.11, 0.00, false);
    B(M.glassDark, PX-100.83, 13.10, PZ+64.69, 4.35, 9.44, 3.84, 0.00, false);
    B(M.neonOrange, PX-111.91, 32.24, PZ+65.40, 5.94, 1.30, 3.25, 0.39, false);
    B(M.brickNeo, PX-92.77, 13.40, PZ+65.13, 2.77, 4.23, 3.13, 0.00, false); // cornice/trim course 1
    B(M.concrete, PX-89.86, 35.57, PZ+74.70, 1.35, 0.97, 4.40, 1.57, false);
    B(M.glassDark, PX-88.29, 33.00, PZ+70.42, 1.24, 3.91, 3.00, 0.00, false);
    B(M.neonOrange, PX-106.69, 15.21, PZ+72.90, 6.10, 0.76, 6.66, 0.00, false);
    B(M.brickNeo, PX-108.06, 20.90, PZ+67.88, 1.23, 2.73, 5.28, 0.00, false); // railing baluster panel 1
    B(M.concrete, PX-91.19, 26.24, PZ+65.83, 3.03, 1.10, 0.84, 0.00, false);
    B(M.glassDark, PX-107.41, 14.56, PZ+68.29, 0.35, 0.72, 0.91, 0.00, false);
    B(M.neonOrange, PX-90.50, 40.07, PZ+67.83, 6.04, 1.57, 3.64, 0.79, false);
    B(M.brickNeo, PX-112.95, 18.00, PZ+69.98, 5.17, 3.04, 3.11, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-112.95, 18.60, PZ+69.98, 4.65, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-108.04, 1.85, PZ+77.42, 5.85, 1.85, 4.23, 0.00, false);
    B(M.glassDark, PX-99.53, 20.19, PZ+61.47, 6.74, 2.02, 0.93, 1.57, false);
    B(M.neonOrange, PX-95.80, 5.70, PZ+68.65, 0.47, 3.94, 5.13, 1.57, true, { kind: 'fire' });
    B(M.brickNeo, PX-91.60, 0.93, PZ+65.55, 5.71, 1.03, 0.71, 0.79, false); // cornice/trim course 2
    B(M.concrete, PX-102.99, 24.05, PZ+79.33, 1.13, 6.54, 5.15, 1.57, false);
    B(M.glassDark, PX-109.92, 5.21, PZ+70.74, 0.92, 2.91, 3.87, 0.79, false);
    B(M.neonOrange, PX-98.48, 9.71, PZ+78.04, 2.97, 0.58, 3.30, 0.00, false);
    B(M.brickNeo, PX-96.10, 16.98, PZ+73.08, 9.20, 1.84, 3.08, 0.39, false); // railing baluster panel 2
    B(M.concrete, PX-89.72, 32.45, PZ+66.98, 2.40, 1.76, 3.47, 0.39, false);
    B(M.glassDark, PX-87.25, 4.38, PZ+78.64, 0.98, 5.79, 2.94, 1.57, false);
    B(M.neonOrange, PX-101.43, 6.39, PZ+72.37, 2.82, 3.17, 0.59, 0.79, false);
    B(M.brickNeo, PX-101.47, 15.72, PZ+68.71, 3.88, 1.62, 0.86, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-101.47, 16.32, PZ+68.71, 3.49, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-91.86, 3.54, PZ+63.75, 6.27, 4.57, 0.52, 0.00, false);
    B(M.glassDark, PX-103.03, 40.22, PZ+68.72, 5.51, 1.54, 2.08, 0.00, false);
    B(M.neonOrange, PX-91.37, 37.50, PZ+68.53, 10.18, 8.58, 5.92, 0.39, false);
    B(M.brickNeo, PX-104.68, 22.46, PZ+73.77, 5.31, 2.53, 7.75, 0.79, false); // cornice/trim course 3
    B(M.concrete, PX-90.04, 23.32, PZ+76.12, 6.58, 1.17, 1.27, 0.00, false);
    B(M.glassDark, PX-111.17, 35.90, PZ+65.40, 2.44, 2.65, 3.90, 0.00, false);
    B(M.neonOrange, PX-87.54, 27.01, PZ+69.31, 1.13, 2.16, 3.60, 0.00, false);
    B(M.brickNeo, PX-93.06, 29.82, PZ+69.36, 3.56, 5.78, 4.58, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX-102.70, 25.94, PZ+63.76, 3.91, 1.61, 3.44, 0.00, false);
    B(M.glassDark, PX-107.83, 30.34, PZ+68.93, 5.15, 3.04, 1.83, 0.00, false);
    B(M.neonOrange, PX-110.65, 22.29, PZ+62.54, 6.31, 1.01, 3.13, 1.57, false);
    B(M.brickNeo, PX-107.69, 14.79, PZ+62.91, 3.87, 1.88, 4.18, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-107.69, 15.39, PZ+62.91, 3.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-108.85, 11.16, PZ+66.58, 4.55, 5.93, 7.84, 0.00, false);
    B(M.glassDark, PX-92.80, 27.30, PZ+69.48, 0.61, 0.28, 5.09, 0.00, true, { kind: 'fire' });
    B(M.neonOrange, PX-109.98, 16.03, PZ+70.76, 2.83, 4.33, 3.43, 1.57, false);
    B(M.brickNeo, PX-102.74, 1.09, PZ+70.90, 3.42, 1.82, 5.37, 0.79, false); // cornice/trim course 4
    B(M.concrete, PX-93.65, 22.04, PZ+79.69, 8.20, 2.18, 1.87, 0.39, false);
    B(M.glassDark, PX-97.05, 22.96, PZ+72.61, 2.39, 1.87, 3.23, 0.00, false);
    B(M.neonOrange, PX-96.53, 23.71, PZ+62.06, 1.08, 4.10, 3.88, 0.39, false);
    B(M.brickNeo, PX-108.60, 8.21, PZ+78.50, 3.38, 1.48, 0.98, 0.00, false); // railing baluster panel 4
    B(M.concrete, PX-103.98, 4.03, PZ+69.46, 2.47, 1.36, 3.51, 0.00, false);
    B(M.glassDark, PX-94.89, 36.32, PZ+67.61, 3.67, 3.77, 5.95, 0.39, false);
    B(M.neonOrange, PX-107.23, 30.58, PZ+67.69, 5.00, 10.98, 1.90, 0.79, false);
    B(M.brickNeo, PX-93.65, 14.79, PZ+69.99, 6.43, 1.56, 2.31, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-93.65, 15.39, PZ+69.99, 5.79, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-88.42, 17.06, PZ+78.84, 5.27, 2.59, 2.30, 1.57, false);
    B(M.glassDark, PX-92.86, 38.94, PZ+68.31, 1.36, 0.28, 1.02, 0.39, false);
    B(M.neonOrange, PX-97.75, 13.39, PZ+78.14, 0.58, 2.30, 1.85, 0.00, false);
    B(M.brickNeo, PX-101.97, 38.97, PZ+61.64, 3.23, 6.10, 3.39, 0.00, false); // cornice/trim course 5
    B(M.concrete, PX-111.20, 39.70, PZ+63.02, 3.24, 0.66, 1.95, 0.00, false);
    B(M.glassDark, PX-96.08, 33.48, PZ+71.63, 4.85, 2.31, 6.31, 0.79, false);
    B(M.neonOrange, PX-97.54, 16.77, PZ+61.34, 7.38, 3.57, 1.37, 1.57, false);
    B(M.brickNeo, PX-88.08, 11.90, PZ+77.26, 4.86, 3.98, 3.99, 1.57, false); // railing baluster panel 5
    B(M.concrete, PX-88.80, 37.44, PZ+75.80, 0.84, 7.22, 1.92, 0.39, false);
    B(M.glassDark, PX-102.71, 27.67, PZ+69.95, 1.91, 0.30, 1.35, 0.00, false);
    B(M.neonOrange, PX-100.77, 24.52, PZ+62.57, 1.77, 2.82, 2.15, 0.00, false);
    B(M.brickNeo, PX-99.12, 5.14, PZ+67.36, 3.00, 0.53, 6.73, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-99.12, 5.74, PZ+67.36, 2.70, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-91.62, 7.77, PZ+73.83, 1.70, 3.99, 2.91, 0.00, true, { kind: 'fire' });
    B(M.glassDark, PX-107.70, 36.54, PZ+79.66, 4.19, 9.36, 0.34, 0.00, false);
    B(M.neonOrange, PX-92.10, 13.77, PZ+62.78, 3.55, 1.19, 3.29, 1.57, false);
    B(M.brickNeo, PX-102.68, 2.97, PZ+69.74, 3.30, 3.37, 3.19, 0.00, false); // cornice/trim course 6
    B(M.concrete, PX-103.96, 18.48, PZ+67.51, 2.58, 4.27, 1.37, 0.00, false);
    B(M.glassDark, PX-109.55, 3.63, PZ+60.07, 2.03, 0.50, 1.55, 0.00, false);
    B(M.neonOrange, PX-98.60, 29.51, PZ+74.44, 5.69, 6.76, 6.39, 1.57, false);
    B(M.brickNeo, PX-103.83, 19.12, PZ+75.48, 4.86, 1.35, 5.93, 0.00, false); // railing baluster panel 6
    B(M.concrete, PX-104.96, 3.14, PZ+75.99, 14.12, 2.60, 1.04, 1.57, false);
    B(M.glassDark, PX-98.71, 24.77, PZ+67.48, 2.43, 1.47, 5.47, 0.79, false);
    B(M.neonOrange, PX-93.30, 0.76, PZ+74.57, 1.80, 3.69, 4.22, 1.57, false);
    B(M.brickNeo, PX-105.00, 18.49, PZ+67.47, 1.02, 5.15, 6.04, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-105.00, 19.09, PZ+67.47, 0.92, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-106.10, 13.74, PZ+63.02, 4.91, 1.64, 7.25, 0.39, false);
    B(M.glassDark, PX-91.25, 1.97, PZ+70.27, 5.96, 1.24, 1.06, 0.39, false);
    B(M.neonOrange, PX-109.26, 14.76, PZ+73.73, 1.85, 3.19, 6.31, 0.79, false);
    B(M.brickNeo, PX-109.91, 13.76, PZ+69.37, 2.55, 1.62, 0.64, 0.39, false); // cornice/trim course 7
    B(M.concrete, PX-99.72, 11.82, PZ+68.81, 4.97, 6.52, 4.78, 0.79, false);
    B(M.glassDark, PX-104.98, 18.65, PZ+72.81, 4.27, 1.84, 1.18, 0.00, false);
    B(M.neonOrange, PX-106.13, 27.66, PZ+74.57, 2.73, 4.01, 0.96, 0.39, false);
    B(M.brickNeo, PX-98.57, 34.87, PZ+70.05, 0.98, 3.31, 3.05, 1.57, false); // railing baluster panel 7
    B(M.concrete, PX-92.78, 40.16, PZ+63.19, 0.41, 0.43, 5.88, 0.39, false);
    B(M.glassDark, PX-98.01, 13.58, PZ+61.97, 6.05, 2.73, 1.96, 1.57, false);
    B(M.neonOrange, PX-105.75, 39.12, PZ+77.59, 10.71, 2.11, 4.20, 0.79, false);
    C(M.steel, PX-100.46, 7.32, PZ+64.58, 1.42, 9.62, true); // pipe/column 0
    C(M.steel, PX-102.13, 25.62, PZ+67.04, 0.32, 6.72, false);
    C(M.steel, PX-109.34, 7.92, PZ+74.24, 1.28, 6.58, false);
    C(M.steel, PX-100.56, 11.95, PZ+68.65, 1.97, 4.28, false);
    C(M.steel, PX-92.89, 1.14, PZ+63.73, 0.46, 1.28, false);
    C(M.steel, PX-96.94, 8.26, PZ+72.59, 2.08, 7.62, false);
    C(M.steel, PX-109.53, 21.24, PZ+64.92, 1.98, 6.39, false);
    C(M.steel, PX-89.86, 30.65, PZ+79.03, 1.18, 8.56, false);
    C(M.steel, PX-89.85, 7.13, PZ+76.88, 4.20, 4.82, false); // pipe/column 8
    C(M.steel, PX-107.97, 33.42, PZ+77.13, 2.37, 3.51, false);
    C(M.steel, PX-96.38, 34.33, PZ+60.56, 1.28, 4.54, false);
    C(M.steel, PX-89.06, 1.39, PZ+65.41, 0.35, 3.92, false);
    C(M.steel, PX-89.80, 26.27, PZ+72.25, 4.36, 8.06, false);
    C(M.steel, PX-109.60, 15.14, PZ+65.68, 0.93, 1.11, false);
    C(M.steel, PX-96.02, 6.02, PZ+76.98, 0.29, 6.08, false);
    C(M.steel, PX-88.69, 10.63, PZ+70.09, 0.45, 4.81, false);
    C(M.steel, PX-87.02, 7.66, PZ+69.26, 2.77, 0.93, false); // pipe/column 16
    C(M.steel, PX-90.15, 26.12, PZ+70.88, 1.13, 7.35, false);
    C(M.steel, PX-103.44, 25.75, PZ+80.00, 0.65, 13.90, false);
    C(M.steel, PX-94.99, 12.96, PZ+77.24, 1.82, 7.43, true);
    C(M.steel, PX-110.89, 15.18, PZ+73.09, 1.09, 8.66, false);
    C(M.steel, PX-99.23, 16.62, PZ+68.68, 0.89, 4.70, false);
    _holo.push(S(M.winGold, PX-96.65, 30.10, PZ+65.64, 1.42, 1.42, 1.42));
    _holo.push(S(M.winGold, PX-97.99, 30.91, PZ+74.48, 2.32, 2.32, 2.32));
    _holo.push(S(M.winGold, PX-106.08, 30.83, PZ+74.72, 2.34, 2.34, 2.34));
    _holo.push(S(M.winGold, PX-108.99, 5.98, PZ+67.81, 2.20, 2.20, 2.20));
  }
  function crewQuarters() {
    // Crew ready rooms + canopy � anchor offset (100,70), 92 boxes / 22 cyls / 4 spheres.
    B(M.concrete, PX+87.94, 12.90, PZ+78.92, 13.88, 1.79, 0.33, 1.57, true, { kind: 'crew' }); // cornice/trim course 0
    B(M.marble, PX+96.74, 21.84, PZ+75.74, 1.73, 1.31, 2.85, 0.00, false);
    B(M.glassDark, PX+93.02, 39.74, PZ+72.12, 1.22, 2.63, 2.48, 0.79, false);
    B(M.brickNeo, PX+99.48, 31.94, PZ+61.64, 3.39, 3.11, 5.28, 1.57, false);
    B(M.concrete, PX+112.74, 14.09, PZ+61.11, 1.78, 1.95, 3.57, 0.00, false); // railing baluster panel 0
    B(M.marble, PX+99.69, 0.59, PZ+68.88, 5.62, 4.42, 0.99, 0.00, false);
    B(M.glassDark, PX+111.05, 30.84, PZ+79.49, 1.49, 2.74, 1.06, 0.00, false);
    B(M.brickNeo, PX+96.11, 8.42, PZ+76.78, 0.81, 2.60, 4.87, 1.57, false);
    B(M.concrete, PX+88.27, 23.28, PZ+76.62, 5.43, 2.87, 5.83, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+88.27, 23.88, PZ+76.62, 4.89, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+88.73, 10.49, PZ+76.79, 1.37, 2.26, 5.77, 0.79, false);
    B(M.glassDark, PX+100.21, 5.50, PZ+67.98, 1.67, 5.83, 1.63, 0.00, false);
    B(M.brickNeo, PX+112.45, 29.86, PZ+72.46, 1.20, 0.58, 6.41, 0.39, false);
    B(M.concrete, PX+98.49, 2.09, PZ+69.82, 4.15, 0.78, 3.37, 0.00, false); // cornice/trim course 1
    B(M.marble, PX+91.83, 26.23, PZ+67.99, 5.97, 3.75, 1.91, 1.57, false);
    B(M.glassDark, PX+97.90, 10.28, PZ+77.35, 2.80, 4.30, 3.70, 0.39, false);
    B(M.brickNeo, PX+102.27, 33.93, PZ+70.29, 2.57, 3.87, 5.80, 0.79, false);
    B(M.concrete, PX+103.82, 4.93, PZ+67.62, 2.46, 3.11, 4.24, 0.00, false); // railing baluster panel 1
    B(M.marble, PX+97.06, 20.56, PZ+71.05, 1.70, 4.38, 4.65, 0.00, false);
    B(M.glassDark, PX+103.30, 1.09, PZ+60.08, 5.32, 3.86, 6.16, 0.00, false);
    B(M.brickNeo, PX+106.11, 23.63, PZ+69.68, 0.57, 3.71, 5.84, 1.57, false);
    B(M.concrete, PX+88.66, 27.56, PZ+65.14, 5.08, 8.89, 4.92, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX+88.66, 28.16, PZ+65.14, 4.57, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+103.19, 30.45, PZ+70.67, 11.25, 1.22, 0.33, 1.57, false);
    B(M.glassDark, PX+102.42, 19.34, PZ+66.34, 4.32, 4.53, 4.45, 0.00, false);
    B(M.brickNeo, PX+87.63, 23.80, PZ+79.09, 3.50, 1.64, 0.61, 0.00, true, { kind: 'crew' });
    B(M.concrete, PX+94.20, 29.73, PZ+74.50, 4.30, 0.48, 4.05, 0.00, false); // cornice/trim course 2
    B(M.marble, PX+101.15, 37.93, PZ+60.73, 0.60, 6.60, 6.04, 0.39, false);
    B(M.glassDark, PX+105.44, 1.96, PZ+78.71, 6.66, 3.84, 2.18, 0.00, false);
    B(M.brickNeo, PX+110.70, 5.04, PZ+75.21, 1.39, 4.44, 8.70, 1.57, false);
    B(M.concrete, PX+112.65, 22.68, PZ+62.48, 1.95, 1.87, 2.40, 0.79, false); // railing baluster panel 2
    B(M.marble, PX+110.27, 26.18, PZ+77.32, 6.20, 2.71, 2.24, 0.00, false);
    B(M.glassDark, PX+91.52, 8.14, PZ+70.95, 1.01, 3.82, 5.22, 0.00, false);
    B(M.brickNeo, PX+110.27, 32.51, PZ+64.26, 4.70, 1.11, 5.95, 0.00, false);
    B(M.concrete, PX+104.38, 27.45, PZ+66.34, 5.09, 4.74, 0.64, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+104.38, 28.05, PZ+66.34, 4.58, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+87.43, 35.76, PZ+65.96, 5.33, 1.85, 0.69, 0.79, false);
    B(M.glassDark, PX+111.74, 30.21, PZ+70.01, 1.77, 2.99, 1.85, 0.00, false);
    B(M.brickNeo, PX+107.72, 26.93, PZ+61.01, 0.72, 3.44, 3.23, 1.57, false);
    B(M.concrete, PX+98.11, 27.04, PZ+75.88, 1.59, 1.19, 6.79, 0.39, false); // cornice/trim course 3
    B(M.marble, PX+95.39, 17.04, PZ+60.85, 3.68, 2.48, 2.23, 0.79, false);
    B(M.glassDark, PX+93.44, 24.57, PZ+75.70, 4.76, 1.78, 0.57, 0.00, false);
    B(M.brickNeo, PX+105.19, 12.41, PZ+76.80, 3.69, 2.89, 5.22, 0.79, false);
    B(M.concrete, PX+107.52, 38.71, PZ+74.42, 2.17, 0.27, 1.58, 0.00, false); // railing baluster panel 3
    B(M.marble, PX+95.62, 38.95, PZ+79.40, 1.46, 3.80, 1.86, 0.00, false);
    B(M.glassDark, PX+90.32, 28.58, PZ+69.02, 7.07, 1.71, 5.66, 0.00, false);
    B(M.brickNeo, PX+96.11, 40.28, PZ+75.85, 2.34, 3.58, 6.77, 0.00, false);
    B(M.concrete, PX+109.73, 12.94, PZ+62.19, 3.19, 1.08, 3.72, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+109.73, 13.54, PZ+62.19, 2.87, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+89.37, 39.95, PZ+78.54, 2.96, 5.47, 10.94, 0.00, false);
    B(M.glassDark, PX+88.26, 19.84, PZ+64.39, 3.23, 1.60, 3.86, 0.00, true, { kind: 'crew' });
    B(M.brickNeo, PX+98.08, 19.40, PZ+72.38, 2.98, 4.62, 3.29, 1.57, false);
    B(M.concrete, PX+91.48, 22.79, PZ+78.67, 3.01, 1.69, 4.83, 0.00, false); // cornice/trim course 4
    B(M.marble, PX+90.47, 39.71, PZ+69.22, 1.85, 3.44, 3.41, 1.57, false);
    B(M.glassDark, PX+98.33, 3.83, PZ+66.84, 4.55, 7.27, 2.27, 0.00, false);
    B(M.brickNeo, PX+105.01, 22.63, PZ+61.25, 3.05, 3.78, 2.71, 0.00, false);
    B(M.concrete, PX+96.10, 39.37, PZ+73.44, 2.24, 4.44, 4.46, 1.57, false); // railing baluster panel 4
    B(M.marble, PX+92.56, 27.29, PZ+66.37, 2.31, 2.27, 1.41, 0.00, false);
    B(M.glassDark, PX+112.02, 24.31, PZ+74.16, 5.23, 1.69, 3.69, 0.00, false);
    B(M.brickNeo, PX+112.40, 38.25, PZ+76.80, 1.86, 5.37, 1.44, 0.00, false);
    B(M.concrete, PX+101.97, 10.67, PZ+71.58, 9.57, 1.17, 5.12, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+101.97, 11.27, PZ+71.58, 8.61, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+105.23, 20.09, PZ+74.25, 1.37, 4.09, 2.24, 0.39, false);
    B(M.glassDark, PX+89.99, 18.73, PZ+64.36, 0.82, 3.08, 6.16, 0.00, false);
    B(M.brickNeo, PX+101.82, 28.81, PZ+61.49, 3.23, 2.44, 2.60, 0.00, false);
    B(M.concrete, PX+112.53, 39.24, PZ+67.36, 3.07, 8.85, 4.09, 0.00, false); // cornice/trim course 5
    B(M.marble, PX+106.66, 13.80, PZ+74.46, 3.90, 2.06, 4.89, 0.39, false);
    B(M.glassDark, PX+107.76, 16.24, PZ+72.84, 4.14, 4.07, 4.65, 0.00, false);
    B(M.brickNeo, PX+112.38, 29.13, PZ+62.79, 6.28, 2.93, 8.78, 0.79, false);
    B(M.concrete, PX+111.92, 13.07, PZ+76.17, 1.90, 0.26, 1.56, 0.39, false); // railing baluster panel 5
    B(M.marble, PX+95.80, 31.08, PZ+77.42, 0.60, 2.76, 3.40, 0.39, false);
    B(M.glassDark, PX+106.77, 2.94, PZ+68.87, 0.41, 0.48, 2.14, 1.57, false);
    B(M.brickNeo, PX+98.61, 15.69, PZ+75.66, 2.06, 0.52, 2.56, 0.00, false);
    B(M.concrete, PX+90.19, 18.75, PZ+78.32, 6.38, 4.56, 3.30, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+90.19, 19.35, PZ+78.32, 5.74, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+93.06, 4.12, PZ+74.06, 5.52, 0.61, 4.36, 0.00, true, { kind: 'crew' });
    B(M.glassDark, PX+99.76, 9.41, PZ+61.01, 12.62, 5.93, 5.08, 0.00, false);
    B(M.brickNeo, PX+91.53, 6.27, PZ+71.69, 5.94, 3.43, 5.88, 1.57, false);
    B(M.concrete, PX+87.93, 1.15, PZ+69.30, 3.84, 1.76, 4.26, 0.00, false); // cornice/trim course 6
    B(M.marble, PX+104.53, 31.38, PZ+78.99, 1.42, 3.39, 6.53, 1.57, false);
    B(M.glassDark, PX+108.87, 35.38, PZ+60.91, 6.27, 1.81, 2.32, 0.00, false);
    B(M.brickNeo, PX+93.62, 19.90, PZ+64.19, 0.72, 1.68, 5.33, 0.79, false);
    B(M.concrete, PX+106.38, 21.48, PZ+76.44, 0.66, 3.82, 6.35, 0.00, false); // railing baluster panel 6
    B(M.marble, PX+97.56, 19.93, PZ+64.35, 5.77, 0.51, 6.66, 1.57, false);
    B(M.glassDark, PX+96.70, 38.76, PZ+63.34, 5.85, 1.64, 6.34, 0.79, false);
    B(M.brickNeo, PX+101.52, 15.72, PZ+65.20, 5.21, 3.22, 2.20, 1.57, false);
    B(M.concrete, PX+95.24, 1.84, PZ+63.32, 0.37, 11.14, 6.09, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX+95.24, 2.44, PZ+63.32, 0.33, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.marble, PX+100.02, 11.59, PZ+65.27, 3.28, 3.14, 9.40, 0.00, false);
    B(M.glassDark, PX+88.09, 9.22, PZ+77.02, 3.83, 4.63, 5.66, 0.00, false);
    B(M.brickNeo, PX+93.56, 26.61, PZ+71.98, 4.51, 1.71, 3.89, 0.79, false);
    B(M.concrete, PX+91.98, 4.18, PZ+75.05, 7.87, 4.19, 4.24, 0.00, false); // cornice/trim course 7
    B(M.marble, PX+97.13, 3.77, PZ+62.00, 2.04, 3.43, 2.19, 0.79, false);
    B(M.glassDark, PX+93.13, 16.79, PZ+69.86, 6.25, 0.72, 2.14, 0.00, false);
    B(M.brickNeo, PX+95.64, 3.34, PZ+69.84, 4.29, 3.26, 3.36, 0.79, false);
    B(M.concrete, PX+111.97, 36.35, PZ+61.32, 4.75, 2.83, 6.28, 0.00, false); // railing baluster panel 7
    B(M.marble, PX+112.11, 29.72, PZ+62.87, 4.61, 4.44, 3.89, 1.57, false);
    B(M.glassDark, PX+102.51, 20.19, PZ+73.26, 4.54, 4.33, 3.50, 0.39, false);
    B(M.brickNeo, PX+96.08, 10.84, PZ+75.34, 2.04, 4.14, 4.17, 0.00, false);
    C(M.steel, PX+89.60, 27.63, PZ+74.13, 4.13, 8.99, true); // pipe/column 0
    C(M.steel, PX+93.94, 16.17, PZ+61.57, 1.94, 6.79, false);
    C(M.steel, PX+87.26, 24.73, PZ+72.22, 0.64, 0.84, false);
    C(M.steel, PX+112.30, 28.01, PZ+79.96, 1.58, 3.67, false);
    C(M.steel, PX+98.52, 27.31, PZ+70.67, 3.69, 1.26, false);
    C(M.steel, PX+109.76, 24.01, PZ+76.89, 1.89, 6.37, false);
    C(M.steel, PX+112.70, 19.36, PZ+78.01, 1.56, 14.90, false);
    C(M.steel, PX+87.77, 10.69, PZ+60.03, 0.63, 4.87, false);
    C(M.steel, PX+93.52, 5.90, PZ+62.24, 5.23, 3.71, false); // pipe/column 8
    C(M.steel, PX+108.79, 35.86, PZ+74.64, 1.01, 9.47, false);
    C(M.steel, PX+105.18, 12.42, PZ+66.79, 1.09, 8.30, false);
    C(M.steel, PX+89.82, 7.49, PZ+70.64, 0.35, 8.90, false);
    C(M.steel, PX+109.41, 0.99, PZ+61.25, 1.02, 13.85, false);
    C(M.steel, PX+105.04, 3.19, PZ+61.27, 0.54, 4.95, false);
    C(M.steel, PX+111.11, 29.80, PZ+71.00, 1.20, 8.60, false);
    C(M.steel, PX+104.92, 20.66, PZ+71.47, 1.27, 1.65, false);
    C(M.steel, PX+87.96, 22.46, PZ+63.69, 1.26, 8.96, false); // pipe/column 16
    C(M.steel, PX+108.43, 9.62, PZ+73.61, 2.45, 8.71, false);
    C(M.steel, PX+103.58, 3.27, PZ+67.64, 0.29, 16.11, false);
    C(M.steel, PX+110.32, 6.95, PZ+71.42, 1.88, 1.89, true);
    C(M.steel, PX+91.39, 33.16, PZ+78.87, 2.75, 0.87, false);
    C(M.steel, PX+90.25, 9.11, PZ+68.09, 2.06, 5.88, false);
    _holo.push(S(M.winGold, PX+105.07, 14.61, PZ+68.98, 1.95, 1.95, 1.95));
    _holo.push(S(M.winGold, PX+104.20, 15.83, PZ+75.07, 1.82, 1.82, 1.82));
    _holo.push(S(M.winGold, PX+103.50, 7.94, PZ+76.23, 2.62, 2.62, 2.62));
    _holo.push(S(M.winGold, PX+109.29, 11.93, PZ+62.81, 1.06, 1.06, 1.06));
  }
  function cryoPlant() {
    // Cryo plant + cold boxes � anchor offset (-104,-52), 88 boxes / 34 cyls / 8 spheres.
    B(M.concrete, PX-113.90, 6.25, PZ-55.69, 4.83, 7.51, 3.96, 0.00, true, { kind: 'cryo' }); // cornice/trim course 0
    B(M.steel, PX-115.78, 36.26, PZ-55.36, 0.94, 4.03, 0.68, 0.39, false);
    B(M.neonCyan, PX-107.85, 17.84, PZ-61.95, 4.10, 3.92, 3.59, 0.00, false);
    B(M.armorDeck, PX-99.15, 2.19, PZ-58.08, 1.49, 0.45, 1.30, 1.57, false);
    B(M.concrete, PX-104.45, 10.14, PZ-55.46, 5.66, 2.30, 3.47, 0.39, false); // railing baluster panel 0
    B(M.steel, PX-103.21, 38.15, PZ-51.38, 1.57, 7.52, 4.90, 1.57, false);
    B(M.neonCyan, PX-103.87, 25.05, PZ-54.27, 4.20, 4.24, 1.23, 0.00, false);
    B(M.armorDeck, PX-107.76, 32.19, PZ-56.98, 12.61, 0.44, 1.94, 0.00, false);
    B(M.concrete, PX-114.66, 8.36, PZ-51.93, 4.08, 1.86, 2.77, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-114.66, 8.96, PZ-51.93, 3.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-111.51, 22.98, PZ-50.18, 2.45, 2.19, 4.72, 0.00, false);
    B(M.neonCyan, PX-109.59, 4.95, PZ-56.59, 4.12, 10.17, 2.75, 0.00, false);
    B(M.armorDeck, PX-93.05, 21.76, PZ-52.79, 2.25, 1.24, 0.54, 0.00, false);
    B(M.concrete, PX-106.01, 5.12, PZ-61.28, 0.31, 1.75, 6.59, 0.79, false); // cornice/trim course 1
    B(M.steel, PX-99.68, 22.48, PZ-46.08, 0.62, 3.12, 3.59, 0.00, false);
    B(M.neonCyan, PX-100.58, 20.36, PZ-59.59, 5.10, 1.62, 3.26, 0.00, false);
    B(M.armorDeck, PX-103.80, 12.37, PZ-55.59, 6.36, 9.85, 2.88, 0.39, false);
    B(M.concrete, PX-107.72, 22.72, PZ-56.26, 0.76, 3.93, 4.12, 0.39, false); // railing baluster panel 1
    B(M.steel, PX-102.19, 28.70, PZ-52.70, 2.16, 1.45, 3.40, 0.00, false);
    B(M.neonCyan, PX-116.37, 32.19, PZ-59.40, 1.57, 1.53, 5.44, 0.00, false);
    B(M.armorDeck, PX-97.12, 33.09, PZ-46.55, 1.68, 1.09, 4.15, 0.00, false);
    B(M.concrete, PX-113.36, 5.97, PZ-60.15, 5.21, 3.40, 4.02, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX-113.36, 6.57, PZ-60.15, 4.69, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-92.55, 29.14, PZ-57.32, 3.01, 0.42, 3.59, 0.00, false);
    B(M.neonCyan, PX-112.34, 8.29, PZ-50.59, 4.23, 2.57, 1.86, 0.00, false);
    B(M.armorDeck, PX-97.50, 30.50, PZ-54.46, 5.85, 4.34, 4.11, 0.00, true, { kind: 'cryo' });
    B(M.concrete, PX-103.67, 22.60, PZ-52.49, 0.61, 4.19, 4.46, 1.57, false); // cornice/trim course 2
    B(M.steel, PX-104.89, 2.56, PZ-44.15, 1.35, 10.19, 5.40, 0.79, false);
    B(M.neonCyan, PX-114.84, 16.18, PZ-53.09, 6.74, 4.30, 4.24, 0.79, false);
    B(M.armorDeck, PX-96.36, 8.71, PZ-55.99, 6.07, 2.98, 7.85, 0.00, false);
    B(M.concrete, PX-114.48, 10.84, PZ-51.32, 5.52, 1.07, 4.68, 1.57, false); // railing baluster panel 2
    B(M.steel, PX-98.75, 14.52, PZ-56.56, 5.42, 1.04, 3.74, 0.00, false);
    B(M.neonCyan, PX-106.48, 31.99, PZ-42.17, 2.79, 10.57, 0.77, 0.00, false);
    B(M.armorDeck, PX-92.00, 14.37, PZ-55.27, 2.49, 3.10, 2.17, 1.57, false);
    B(M.concrete, PX-100.41, 39.29, PZ-47.14, 5.70, 0.29, 1.58, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX-100.41, 39.89, PZ-47.14, 5.13, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-105.78, 35.47, PZ-61.92, 3.91, 1.57, 3.68, 1.57, false);
    B(M.neonCyan, PX-104.74, 35.68, PZ-44.62, 4.31, 0.30, 1.96, 0.00, false);
    B(M.armorDeck, PX-100.87, 10.74, PZ-58.07, 13.41, 4.04, 5.23, 0.00, false);
    B(M.concrete, PX-111.87, 35.91, PZ-61.93, 4.23, 1.62, 7.74, 0.79, false); // cornice/trim course 3
    B(M.steel, PX-99.42, 7.01, PZ-55.45, 1.96, 2.55, 3.86, 0.00, false);
    B(M.neonCyan, PX-96.44, 28.42, PZ-51.47, 1.59, 4.38, 1.51, 0.39, false);
    B(M.armorDeck, PX-116.55, 14.45, PZ-59.97, 0.95, 2.07, 1.61, 0.39, false);
    B(M.concrete, PX-100.92, 32.42, PZ-49.81, 2.49, 2.51, 2.11, 0.00, false); // railing baluster panel 3
    B(M.steel, PX-115.02, 6.21, PZ-54.42, 4.48, 1.19, 2.02, 1.57, false);
    B(M.neonCyan, PX-103.40, 25.83, PZ-43.81, 12.55, 1.14, 2.50, 0.39, false);
    B(M.armorDeck, PX-111.75, 13.88, PZ-46.51, 5.83, 3.91, 5.65, 0.00, false);
    B(M.concrete, PX-115.04, 31.29, PZ-56.89, 6.34, 0.34, 3.29, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-115.04, 31.89, PZ-56.89, 5.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-107.40, 31.56, PZ-42.68, 2.81, 1.65, 5.70, 1.57, false);
    B(M.neonCyan, PX-115.06, 5.63, PZ-52.64, 6.23, 2.00, 6.30, 0.00, true, { kind: 'cryo' });
    B(M.armorDeck, PX-113.71, 15.44, PZ-42.37, 4.60, 3.58, 6.41, 0.00, false);
    B(M.concrete, PX-112.94, 35.63, PZ-48.18, 6.71, 0.71, 1.42, 0.00, false); // cornice/trim course 4
    B(M.steel, PX-92.81, 5.08, PZ-44.86, 0.37, 0.88, 4.51, 0.00, false);
    B(M.neonCyan, PX-116.50, 29.96, PZ-47.10, 6.76, 3.61, 2.51, 0.00, false);
    B(M.armorDeck, PX-114.98, 30.12, PZ-44.37, 1.61, 4.03, 5.47, 0.00, false);
    B(M.concrete, PX-102.34, 38.65, PZ-54.87, 1.59, 0.55, 2.44, 0.00, false); // railing baluster panel 4
    B(M.steel, PX-100.28, 6.18, PZ-52.93, 3.59, 2.05, 2.42, 0.00, false);
    B(M.neonCyan, PX-97.73, 9.84, PZ-57.03, 5.29, 2.93, 7.40, 0.79, false);
    B(M.armorDeck, PX-103.05, 12.00, PZ-58.44, 4.43, 10.46, 5.91, 0.39, false);
    B(M.concrete, PX-94.96, 10.03, PZ-48.97, 0.93, 3.21, 4.98, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-94.96, 10.63, PZ-48.97, 0.84, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-98.85, 4.78, PZ-54.73, 5.81, 1.77, 1.43, 1.57, false);
    B(M.neonCyan, PX-102.13, 24.06, PZ-50.44, 3.26, 4.00, 0.63, 1.57, false);
    B(M.armorDeck, PX-103.25, 36.97, PZ-54.42, 0.33, 3.69, 1.68, 0.00, false);
    B(M.concrete, PX-108.73, 35.75, PZ-55.49, 3.85, 1.12, 4.27, 0.39, false); // cornice/trim course 5
    B(M.steel, PX-95.90, 14.74, PZ-55.89, 4.56, 3.04, 5.67, 0.00, false);
    B(M.neonCyan, PX-112.61, 1.31, PZ-49.09, 4.64, 1.80, 2.03, 0.00, false);
    B(M.armorDeck, PX-108.74, 4.71, PZ-58.79, 7.34, 4.29, 7.90, 0.39, false);
    B(M.concrete, PX-113.09, 24.90, PZ-45.12, 2.29, 2.06, 2.19, 0.00, false); // railing baluster panel 5
    B(M.steel, PX-102.64, 4.58, PZ-53.13, 6.62, 5.13, 4.88, 0.00, false);
    B(M.neonCyan, PX-109.45, 27.97, PZ-43.00, 3.68, 4.10, 5.86, 0.00, false);
    B(M.armorDeck, PX-105.57, 21.94, PZ-57.14, 1.85, 3.57, 1.59, 0.00, false);
    B(M.concrete, PX-95.17, 7.53, PZ-55.48, 1.06, 0.96, 5.85, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-95.17, 8.13, PZ-55.48, 0.95, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-101.16, 29.82, PZ-48.35, 1.53, 3.57, 4.92, 0.39, true, { kind: 'cryo' });
    B(M.neonCyan, PX-98.08, 12.26, PZ-44.12, 5.63, 3.69, 0.70, 0.00, false);
    B(M.armorDeck, PX-94.99, 16.34, PZ-61.36, 2.27, 0.29, 0.83, 1.57, false);
    B(M.concrete, PX-107.84, 35.90, PZ-59.18, 4.53, 3.90, 4.17, 0.00, false); // cornice/trim course 6
    B(M.steel, PX-115.10, 17.49, PZ-42.19, 5.01, 0.66, 3.80, 0.00, false);
    B(M.neonCyan, PX-111.77, 15.59, PZ-43.10, 1.30, 0.28, 3.04, 0.79, false);
    B(M.armorDeck, PX-114.76, 15.59, PZ-42.91, 4.95, 6.16, 1.97, 0.00, false);
    B(M.concrete, PX-103.94, 34.77, PZ-57.06, 5.41, 3.77, 0.80, 0.79, false); // railing baluster panel 6
    B(M.steel, PX-109.34, 16.12, PZ-57.53, 1.95, 0.53, 6.07, 1.57, false);
    B(M.neonCyan, PX-103.64, 18.53, PZ-54.74, 6.53, 3.12, 5.94, 0.00, false);
    B(M.armorDeck, PX-112.61, 39.49, PZ-49.73, 6.64, 1.10, 0.57, 0.79, false);
    B(M.concrete, PX-105.88, 32.55, PZ-42.60, 5.45, 10.76, 5.76, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX-105.88, 33.15, PZ-42.60, 4.91, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX-107.45, 22.29, PZ-49.52, 2.47, 2.80, 7.03, 0.79, false);
    B(M.neonCyan, PX-109.33, 1.24, PZ-50.67, 2.62, 4.56, 6.64, 0.79, false);
    B(M.armorDeck, PX-112.81, 25.86, PZ-43.77, 4.56, 1.91, 1.81, 0.00, false);
    B(M.concrete, PX-93.01, 19.52, PZ-61.91, 7.61, 3.55, 0.58, 0.79, false); // cornice/trim course 7
    B(M.steel, PX-113.29, 38.42, PZ-42.30, 3.54, 0.28, 4.69, 0.00, false);
    B(M.neonCyan, PX-96.17, 7.32, PZ-60.61, 2.91, 0.98, 4.18, 0.79, false);
    B(M.armorDeck, PX-92.10, 12.92, PZ-49.15, 3.06, 3.00, 0.34, 0.39, false);
    C(M.steel, PX-113.66, 27.12, PZ-52.85, 0.25, 10.50, true); // pipe/column 0
    C(M.neonCyan, PX-97.44, 29.44, PZ-60.19, 1.15, 3.00, false);
    C(M.steel, PX-98.78, 20.04, PZ-61.77, 2.01, 7.47, false);
    C(M.neonCyan, PX-108.58, 0.75, PZ-57.27, 0.73, 2.75, false);
    C(M.steel, PX-110.77, 35.30, PZ-55.39, 3.08, 6.96, false);
    C(M.neonCyan, PX-108.14, 14.81, PZ-61.38, 1.11, 6.95, false);
    C(M.steel, PX-104.15, 13.95, PZ-47.90, 0.69, 21.20, false);
    C(M.neonCyan, PX-95.19, 8.92, PZ-49.90, 1.54, 5.59, false);
    C(M.steel, PX-94.79, 24.10, PZ-52.95, 0.28, 8.93, false); // pipe/column 8
    C(M.neonCyan, PX-98.49, 27.48, PZ-55.82, 2.39, 0.61, false);
    C(M.steel, PX-109.08, 25.36, PZ-56.74, 1.32, 2.85, false);
    C(M.neonCyan, PX-114.67, 10.13, PZ-53.11, 1.76, 7.34, false);
    C(M.steel, PX-93.76, 15.05, PZ-51.69, 0.79, 8.59, false);
    C(M.neonCyan, PX-103.49, 34.49, PZ-45.95, 1.08, 3.01, false);
    C(M.steel, PX-107.87, 3.51, PZ-60.48, 0.30, 3.15, false);
    C(M.neonCyan, PX-96.65, 23.87, PZ-55.73, 1.40, 8.22, false);
    C(M.steel, PX-114.52, 32.89, PZ-56.05, 0.97, 8.20, false); // pipe/column 16
    C(M.neonCyan, PX-101.55, 16.28, PZ-55.24, 1.80, 9.26, false);
    C(M.steel, PX-104.26, 15.43, PZ-49.04, 0.86, 20.41, false);
    C(M.neonCyan, PX-105.15, 32.65, PZ-42.94, 0.52, 8.60, true);
    C(M.steel, PX-111.40, 29.38, PZ-57.69, 1.45, 5.86, false);
    C(M.neonCyan, PX-110.83, 30.90, PZ-43.85, 2.22, 8.77, false);
    C(M.steel, PX-100.70, 10.45, PZ-56.41, 0.98, 1.96, false);
    C(M.neonCyan, PX-92.21, 31.61, PZ-46.94, 0.36, 1.15, false);
    C(M.steel, PX-103.96, 30.88, PZ-51.36, 0.55, 11.22, false); // pipe/column 24
    C(M.neonCyan, PX-100.50, 14.32, PZ-56.19, 0.64, 1.24, false);
    C(M.steel, PX-103.89, 25.00, PZ-56.76, 1.84, 4.28, false);
    C(M.neonCyan, PX-113.86, 7.04, PZ-58.09, 2.02, 3.77, false);
    C(M.steel, PX-104.71, 9.70, PZ-45.10, 2.91, 2.63, false);
    C(M.neonCyan, PX-91.44, 14.16, PZ-56.77, 0.95, 9.45, false);
    C(M.steel, PX-95.05, 8.97, PZ-49.94, 0.68, 14.95, false);
    C(M.neonCyan, PX-94.23, 28.89, PZ-51.23, 0.60, 8.57, false);
    C(M.steel, PX-114.14, 9.91, PZ-57.58, 3.20, 8.44, false); // pipe/column 32
    C(M.neonCyan, PX-108.69, 19.00, PZ-51.31, 1.66, 7.95, false);
    _holo.push(S(M.holoBlue, PX-94.30, 4.55, PZ-47.57, 1.42, 1.42, 1.42));
    _holo.push(S(M.holoBlue, PX-94.21, 6.43, PZ-53.27, 1.25, 1.25, 1.25));
    _holo.push(S(M.holoBlue, PX-102.16, 9.80, PZ-53.74, 1.12, 1.12, 1.12));
    _holo.push(S(M.holoBlue, PX-94.34, 30.51, PZ-58.32, 1.96, 1.96, 1.96));
    _holo.push(S(M.holoBlue, PX-113.63, 8.85, PZ-47.61, 1.85, 1.85, 1.85));
    _holo.push(S(M.holoBlue, PX-102.39, 25.01, PZ-56.87, 0.73, 0.73, 0.73));
    _holo.push(S(M.holoBlue, PX-114.18, 21.89, PZ-47.25, 1.75, 1.75, 1.75));
    _holo.push(S(M.holoBlue, PX-93.72, 26.14, PZ-48.37, 1.13, 1.13, 1.13));
  }
  function flareStack() {
    // Flare stack + pilot enclosure � anchor offset (104,-52), 48 boxes / 30 cyls / 6 spheres.
    B(M.steel, PX+104.06, 30.83, PZ-48.79, 8.50, 5.70, 10.81, 1.57, true, { kind: 'flare' }); // cornice/trim course 0
    B(M.neonOrange, PX+100.07, 38.54, PZ-51.19, 5.06, 1.34, 0.39, 0.00, false);
    B(M.concrete, PX+104.29, 6.55, PZ-48.69, 6.61, 1.52, 4.84, 0.39, false);
    B(M.steel, PX+100.50, 34.59, PZ-56.85, 3.89, 1.72, 1.23, 0.00, false);
    B(M.neonOrange, PX+100.51, 16.66, PZ-52.63, 5.73, 1.63, 0.51, 0.00, false); // railing baluster panel 0
    B(M.concrete, PX+100.36, 37.41, PZ-47.80, 2.12, 8.83, 3.22, 0.79, false);
    B(M.steel, PX+99.59, 17.14, PZ-46.65, 6.17, 4.19, 1.62, 0.00, false);
    B(M.neonOrange, PX+104.00, 19.22, PZ-48.14, 3.84, 3.11, 4.68, 0.39, false);
    B(M.concrete, PX+101.38, 13.44, PZ-50.72, 0.79, 1.83, 3.02, 0.79, false); // signage frame / fascia 0
    B(M.neonCyan, PX+101.38, 14.04, PZ-50.72, 0.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+104.03, 25.66, PZ-48.90, 0.62, 2.17, 11.48, 1.57, false);
    B(M.neonOrange, PX+101.22, 14.09, PZ-47.62, 1.86, 10.47, 5.48, 0.00, false);
    B(M.concrete, PX+103.52, 24.60, PZ-49.32, 4.08, 2.20, 5.46, 0.00, false);
    B(M.steel, PX+104.98, 16.38, PZ-57.57, 4.79, 4.46, 5.47, 0.00, false); // cornice/trim course 1
    B(M.neonOrange, PX+98.23, 29.70, PZ-53.26, 5.13, 0.85, 4.45, 0.79, false);
    B(M.concrete, PX+106.42, 1.55, PZ-46.15, 1.42, 1.58, 0.62, 0.00, false);
    B(M.steel, PX+105.04, 18.36, PZ-47.13, 3.38, 6.48, 2.07, 1.57, false);
    B(M.neonOrange, PX+107.06, 28.08, PZ-55.37, 4.59, 4.61, 2.55, 0.00, false); // railing baluster panel 1
    B(M.concrete, PX+101.14, 11.23, PZ-46.53, 4.66, 2.88, 1.41, 0.79, false);
    B(M.steel, PX+106.63, 36.00, PZ-57.99, 5.59, 2.27, 5.98, 1.57, false);
    B(M.neonOrange, PX+106.88, 30.19, PZ-51.81, 4.88, 0.89, 1.62, 0.00, false);
    B(M.concrete, PX+101.71, 5.93, PZ-57.49, 5.25, 2.56, 0.39, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX+101.71, 6.53, PZ-57.49, 4.73, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+104.71, 29.63, PZ-46.39, 5.05, 2.21, 0.33, 0.00, false);
    B(M.neonOrange, PX+105.84, 21.70, PZ-57.05, 4.34, 4.60, 1.12, 0.79, false);
    B(M.concrete, PX+102.03, 26.57, PZ-55.52, 5.18, 3.52, 0.95, 1.57, true, { kind: 'flare' });
    B(M.steel, PX+99.86, 18.82, PZ-49.96, 5.74, 2.81, 3.18, 0.00, false); // cornice/trim course 2
    B(M.neonOrange, PX+108.83, 9.96, PZ-55.81, 6.70, 4.97, 0.96, 0.39, false);
    B(M.concrete, PX+103.78, 39.85, PZ-51.84, 1.84, 4.14, 1.89, 0.39, false);
    B(M.steel, PX+107.80, 29.38, PZ-48.16, 1.78, 0.35, 7.19, 0.79, false);
    B(M.neonOrange, PX+105.53, 33.36, PZ-49.67, 7.37, 2.49, 3.53, 0.00, false); // railing baluster panel 2
    B(M.concrete, PX+101.16, 29.50, PZ-48.24, 5.71, 4.34, 5.92, 0.00, false);
    B(M.steel, PX+100.89, 2.03, PZ-53.62, 5.22, 1.14, 5.95, 0.00, false);
    B(M.neonOrange, PX+105.24, 23.49, PZ-56.65, 5.84, 0.64, 6.15, 0.79, false);
    B(M.concrete, PX+99.44, 5.14, PZ-47.34, 4.84, 2.06, 6.80, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+99.44, 5.74, PZ-47.34, 4.36, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+102.43, 22.95, PZ-57.92, 0.37, 0.34, 0.76, 0.00, false);
    B(M.neonOrange, PX+104.73, 36.72, PZ-56.35, 4.88, 4.67, 3.44, 0.00, false);
    B(M.concrete, PX+99.86, 19.34, PZ-47.53, 14.14, 3.76, 2.47, 0.00, false);
    B(M.steel, PX+103.73, 28.50, PZ-47.19, 1.40, 2.20, 11.31, 0.00, false); // cornice/trim course 3
    B(M.neonOrange, PX+100.06, 14.05, PZ-48.60, 1.51, 1.68, 3.59, 0.00, false);
    B(M.concrete, PX+105.85, 26.66, PZ-52.29, 3.76, 3.73, 1.66, 0.79, false);
    B(M.steel, PX+99.02, 6.15, PZ-47.73, 5.75, 3.89, 6.73, 1.57, false);
    B(M.neonOrange, PX+102.62, 18.68, PZ-52.42, 5.22, 6.59, 4.00, 0.79, false); // railing baluster panel 3
    B(M.concrete, PX+99.41, 10.59, PZ-50.28, 4.85, 2.01, 4.76, 0.79, false);
    B(M.steel, PX+101.05, 8.33, PZ-47.78, 10.22, 0.87, 2.76, 0.00, false);
    B(M.neonOrange, PX+107.94, 8.20, PZ-54.56, 2.51, 3.88, 4.88, 0.79, false);
    B(M.concrete, PX+102.03, 13.94, PZ-49.68, 1.21, 1.35, 2.71, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX+102.03, 14.54, PZ-49.68, 1.09, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+106.68, 24.06, PZ-48.29, 1.17, 3.37, 1.04, 0.00, false);
    B(M.neonOrange, PX+104.65, 38.44, PZ-51.01, 5.09, 1.09, 4.62, 1.57, true, { kind: 'flare' });
    B(M.concrete, PX+100.70, 23.91, PZ-46.52, 4.68, 1.76, 4.89, 0.00, false);
    C(M.steel, PX+109.67, 32.74, PZ-49.84, 1.36, 11.77, true); // pipe/column 0
    C(M.neonOrange, PX+99.42, 36.16, PZ-53.17, 1.61, 3.18, false);
    C(M.steel, PX+107.86, 9.85, PZ-48.68, 2.04, 7.93, false);
    C(M.neonOrange, PX+104.15, 15.13, PZ-55.91, 0.52, 3.05, false);
    C(M.steel, PX+108.83, 0.69, PZ-57.74, 0.78, 7.43, false);
    C(M.neonOrange, PX+104.90, 29.02, PZ-56.27, 1.93, 8.25, false);
    C(M.steel, PX+101.53, 10.41, PZ-56.79, 1.54, 7.55, false);
    C(M.neonOrange, PX+104.18, 27.02, PZ-57.58, 0.65, 6.67, false);
    C(M.steel, PX+105.80, 15.65, PZ-46.87, 2.52, 1.16, false); // pipe/column 8
    C(M.neonOrange, PX+106.21, 33.15, PZ-52.02, 0.56, 2.37, false);
    C(M.steel, PX+107.50, 6.28, PZ-51.64, 1.14, 5.26, false);
    C(M.neonOrange, PX+99.15, 12.30, PZ-53.68, 1.69, 1.90, false);
    C(M.steel, PX+103.62, 8.62, PZ-55.08, 4.36, 4.10, false);
    C(M.neonOrange, PX+105.24, 28.81, PZ-56.96, 2.28, 1.86, false);
    C(M.steel, PX+105.05, 3.93, PZ-56.77, 1.19, 1.16, false);
    C(M.neonOrange, PX+106.86, 5.17, PZ-47.82, 0.47, 1.50, false);
    C(M.steel, PX+98.85, 32.15, PZ-51.53, 3.03, 5.09, false); // pipe/column 16
    C(M.neonOrange, PX+105.30, 16.71, PZ-50.11, 2.00, 3.01, false);
    C(M.steel, PX+103.48, 6.70, PZ-52.96, 0.99, 10.86, false);
    C(M.neonOrange, PX+105.36, 24.58, PZ-49.40, 1.76, 6.59, true);
    C(M.steel, PX+108.22, 1.81, PZ-48.88, 3.83, 8.16, false);
    C(M.neonOrange, PX+108.62, 30.56, PZ-56.20, 0.30, 8.03, false);
    C(M.steel, PX+102.05, 7.94, PZ-55.06, 0.65, 1.93, false);
    C(M.neonOrange, PX+108.19, 3.47, PZ-51.74, 1.95, 5.37, false);
    C(M.steel, PX+101.65, 1.98, PZ-53.91, 2.48, 1.44, false); // pipe/column 24
    C(M.neonOrange, PX+100.22, 15.32, PZ-51.33, 0.44, 8.21, false);
    C(M.steel, PX+105.02, 20.48, PZ-52.02, 1.20, 0.68, false);
    C(M.neonOrange, PX+109.05, 24.93, PZ-46.93, 0.40, 9.40, false);
    C(M.steel, PX+101.00, 13.57, PZ-54.22, 1.41, 7.02, false);
    C(M.neonOrange, PX+108.08, 0.89, PZ-50.06, 1.45, 8.84, false);
    _beacons.push(S(M.neonOrange, PX+104.50, 10.86, PZ-48.69, 0.65, 0.65, 0.65));
    _beacons.push(S(M.neonOrange, PX+101.00, 3.72, PZ-47.66, 0.47, 0.47, 0.47));
    _beacons.push(S(M.neonOrange, PX+105.10, 17.92, PZ-53.76, 0.48, 0.48, 0.48));
    _beacons.push(S(M.neonOrange, PX+99.37, 2.80, PZ-48.94, 1.33, 1.33, 1.33));
    _beacons.push(S(M.neonOrange, PX+106.84, 6.06, PZ-51.87, 1.53, 1.53, 1.53));
    _beacons.push(S(M.neonOrange, PX+104.26, 3.08, PZ-55.72, 1.47, 1.47, 1.47));
  }
  function parkingApron() {
    // Staff parking apron + wheel stops � anchor offset (60,104), 70 boxes / 8 cyls / 0 spheres.
    B(M.asphalt, PX+61.88, 16.70, PZ+107.46, 3.89, 2.70, 7.31, 0.39, true, { kind: 'parking' }); // cornice/trim course 0
    B(M.crosswalk, PX+45.49, 9.96, PZ+106.99, 6.24, 4.31, 3.97, 1.57, false);
    B(M.sidewalk, PX+77.11, 5.56, PZ+107.17, 2.33, 4.66, 4.67, 0.00, false);
    B(M.laneDash, PX+42.23, 15.55, PZ+108.64, 2.44, 2.65, 0.48, 0.00, false);
    B(M.asphalt, PX+63.08, 17.08, PZ+100.45, 0.49, 2.23, 5.82, 0.39, false); // railing baluster panel 0
    B(M.crosswalk, PX+65.70, 12.16, PZ+98.91, 4.40, 5.03, 2.59, 0.00, false);
    B(M.sidewalk, PX+79.77, 28.79, PZ+110.70, 2.13, 3.84, 4.91, 0.00, false);
    B(M.laneDash, PX+63.07, 14.96, PZ+101.98, 13.61, 1.98, 0.50, 0.79, false);
    B(M.asphalt, PX+69.02, 1.70, PZ+112.29, 5.82, 0.43, 4.52, 0.39, false); // signage frame / fascia 0
    B(M.neonCyan, PX+69.02, 2.30, PZ+112.29, 5.24, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.crosswalk, PX+69.03, 33.15, PZ+106.67, 3.77, 0.86, 5.76, 0.39, false);
    B(M.sidewalk, PX+74.05, 1.40, PZ+106.11, 4.63, 6.62, 5.28, 0.00, false);
    B(M.laneDash, PX+79.30, 8.58, PZ+111.41, 4.66, 2.62, 3.06, 1.57, false);
    B(M.asphalt, PX+63.35, 17.27, PZ+103.39, 5.77, 2.29, 6.69, 0.39, false); // cornice/trim course 1
    B(M.crosswalk, PX+56.48, 33.44, PZ+99.46, 3.39, 1.90, 5.81, 1.57, false);
    B(M.sidewalk, PX+67.94, 39.96, PZ+98.03, 4.42, 2.30, 5.92, 0.79, false);
    B(M.laneDash, PX+49.91, 7.53, PZ+102.72, 1.41, 9.37, 3.59, 0.79, false);
    B(M.asphalt, PX+73.97, 31.58, PZ+112.18, 3.73, 2.76, 6.53, 0.39, false); // railing baluster panel 1
    B(M.crosswalk, PX+73.41, 16.61, PZ+105.92, 3.12, 3.77, 6.11, 0.39, false);
    B(M.sidewalk, PX+79.06, 12.64, PZ+102.25, 3.48, 2.65, 0.75, 0.79, false);
    B(M.laneDash, PX+52.20, 22.14, PZ+102.95, 2.49, 3.10, 2.50, 0.39, false);
    B(M.asphalt, PX+56.79, 34.77, PZ+108.27, 6.48, 2.56, 4.64, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+56.79, 35.37, PZ+108.27, 5.83, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.crosswalk, PX+43.04, 18.77, PZ+97.06, 10.79, 1.22, 1.74, 0.39, false);
    B(M.sidewalk, PX+75.07, 2.44, PZ+99.29, 6.71, 3.48, 0.32, 0.79, false);
    B(M.laneDash, PX+58.64, 35.16, PZ+107.58, 4.61, 1.99, 1.03, 0.00, true, { kind: 'parking' });
    B(M.asphalt, PX+60.20, 10.25, PZ+110.50, 2.84, 3.46, 6.19, 0.00, false); // cornice/trim course 2
    B(M.crosswalk, PX+64.11, 24.84, PZ+95.02, 3.46, 1.65, 4.90, 0.00, false);
    B(M.sidewalk, PX+61.06, 39.16, PZ+99.94, 1.79, 0.44, 5.17, 0.39, false);
    B(M.laneDash, PX+61.13, 16.60, PZ+108.73, 4.28, 0.57, 10.08, 0.00, false);
    B(M.asphalt, PX+80.35, 11.31, PZ+106.03, 9.67, 1.45, 3.45, 0.79, false); // railing baluster panel 2
    B(M.crosswalk, PX+60.53, 9.70, PZ+100.97, 6.08, 3.01, 6.29, 0.00, false);
    B(M.sidewalk, PX+54.91, 17.12, PZ+109.19, 5.74, 6.19, 2.67, 0.00, false);
    B(M.laneDash, PX+66.35, 21.37, PZ+96.37, 1.84, 0.68, 6.42, 0.39, false);
    B(M.asphalt, PX+70.64, 2.99, PZ+102.97, 2.02, 4.57, 4.16, 0.79, false); // signage frame / fascia 2
    B(M.neonCyan, PX+70.64, 3.59, PZ+102.97, 1.82, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.crosswalk, PX+43.24, 31.92, PZ+110.36, 3.41, 4.10, 1.66, 0.00, false);
    B(M.sidewalk, PX+43.23, 14.88, PZ+106.97, 1.14, 3.91, 5.92, 0.00, false);
    B(M.laneDash, PX+39.76, 25.11, PZ+96.90, 12.00, 2.96, 5.92, 0.39, false);
    B(M.asphalt, PX+41.53, 27.19, PZ+98.35, 1.92, 4.30, 8.24, 0.79, false); // cornice/trim course 3
    B(M.crosswalk, PX+68.73, 15.54, PZ+101.81, 4.47, 4.42, 3.12, 1.57, false);
    B(M.sidewalk, PX+56.82, 30.51, PZ+109.02, 3.42, 0.41, 6.13, 1.57, false);
    B(M.laneDash, PX+48.09, 34.23, PZ+97.85, 5.55, 3.71, 4.32, 0.00, false);
    B(M.asphalt, PX+81.82, 11.01, PZ+112.84, 3.96, 3.49, 0.88, 0.39, false); // railing baluster panel 3
    B(M.crosswalk, PX+47.83, 3.31, PZ+103.39, 4.66, 1.84, 1.45, 0.00, false);
    B(M.sidewalk, PX+52.88, 23.41, PZ+109.39, 11.63, 3.19, 0.72, 0.39, false);
    B(M.laneDash, PX+64.01, 13.44, PZ+103.25, 3.62, 0.47, 0.60, 0.00, false);
    B(M.asphalt, PX+48.63, 30.87, PZ+112.10, 1.58, 1.61, 3.45, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+48.63, 31.47, PZ+112.10, 1.42, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.crosswalk, PX+38.69, 12.20, PZ+102.74, 0.45, 5.56, 4.30, 0.79, false);
    B(M.sidewalk, PX+58.03, 33.80, PZ+107.52, 3.99, 2.65, 6.78, 0.00, true, { kind: 'parking' });
    B(M.laneDash, PX+44.26, 37.86, PZ+102.54, 3.38, 3.21, 3.95, 0.00, false);
    B(M.asphalt, PX+54.70, 22.60, PZ+103.41, 3.68, 1.71, 2.49, 1.57, false); // cornice/trim course 4
    B(M.crosswalk, PX+78.84, 24.20, PZ+104.68, 10.56, 0.98, 3.63, 0.00, false);
    B(M.sidewalk, PX+48.88, 36.54, PZ+104.27, 6.43, 10.55, 2.02, 0.79, false);
    B(M.laneDash, PX+69.98, 8.49, PZ+111.34, 3.56, 4.11, 6.58, 0.79, false);
    B(M.asphalt, PX+75.01, 32.39, PZ+103.74, 2.23, 4.32, 5.88, 0.00, false); // railing baluster panel 4
    B(M.crosswalk, PX+62.70, 5.22, PZ+101.51, 1.03, 1.03, 5.48, 0.39, false);
    B(M.sidewalk, PX+44.39, 4.84, PZ+112.73, 0.88, 4.30, 1.76, 1.57, false);
    B(M.laneDash, PX+66.17, 6.97, PZ+107.39, 1.01, 2.04, 1.96, 0.00, false);
    B(M.asphalt, PX+57.78, 38.85, PZ+95.54, 1.99, 0.86, 0.81, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX+57.78, 39.45, PZ+95.54, 1.79, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.crosswalk, PX+62.33, 24.88, PZ+107.27, 3.03, 2.55, 2.36, 1.57, false);
    B(M.sidewalk, PX+65.16, 26.72, PZ+101.93, 3.97, 3.53, 6.38, 0.00, false);
    B(M.laneDash, PX+42.38, 20.88, PZ+100.15, 2.94, 2.70, 6.41, 0.00, false);
    B(M.asphalt, PX+74.45, 22.41, PZ+104.82, 3.95, 8.31, 4.43, 0.00, false); // cornice/trim course 5
    B(M.crosswalk, PX+41.54, 9.65, PZ+99.70, 5.12, 2.74, 1.97, 0.00, false);
    B(M.sidewalk, PX+50.22, 39.28, PZ+96.28, 2.90, 4.12, 6.75, 0.79, false);
    B(M.laneDash, PX+38.25, 1.75, PZ+103.05, 2.88, 1.55, 3.41, 0.00, false);
    B(M.asphalt, PX+42.98, 7.94, PZ+109.87, 1.87, 4.44, 1.17, 0.00, false); // railing baluster panel 5
    B(M.crosswalk, PX+70.67, 13.93, PZ+105.08, 4.04, 10.43, 0.99, 0.00, false);
    B(M.sidewalk, PX+55.69, 15.76, PZ+95.87, 1.58, 1.44, 2.23, 0.39, false);
    B(M.laneDash, PX+56.88, 27.89, PZ+110.62, 1.39, 0.31, 3.97, 1.57, false);
    B(M.asphalt, PX+56.96, 31.82, PZ+100.49, 6.30, 4.30, 6.76, 0.79, false); // signage frame / fascia 5
    B(M.neonCyan, PX+56.96, 32.42, PZ+100.49, 5.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.crosswalk, PX+52.31, 14.29, PZ+110.16, 6.05, 1.02, 1.43, 0.00, true, { kind: 'parking' });
    C(M.laneDash, PX+78.50, 5.69, PZ+96.36, 3.48, 4.95, true); // pipe/column 0
    C(M.laneDash, PX+39.37, 3.07, PZ+99.41, 1.31, 0.78, false);
    C(M.laneDash, PX+61.20, 38.08, PZ+98.12, 1.97, 1.86, false);
    C(M.laneDash, PX+65.12, 7.22, PZ+96.73, 1.08, 1.75, false);
    C(M.laneDash, PX+47.32, 30.72, PZ+100.77, 5.16, 6.23, false);
    C(M.laneDash, PX+65.01, 5.16, PZ+97.06, 1.84, 0.91, false);
    C(M.laneDash, PX+73.25, 19.54, PZ+106.31, 0.96, 18.33, false);
    C(M.laneDash, PX+40.71, 35.24, PZ+101.44, 2.41, 7.49, false);
  }
  function heliPad() {
    // Helipad circle + windsock mast � anchor offset (-60,104), 58 boxes / 16 cyls / 4 spheres.
    B(M.concrete, PX-56.31, 39.10, PZ+100.45, 8.81, 3.78, 7.34, 0.39, true, { kind: 'heli' }); // cornice/trim course 0
    B(M.neonGreen, PX-55.99, 3.02, PZ+99.15, 4.14, 2.66, 2.16, 1.57, false);
    B(M.asphalt, PX-52.74, 35.92, PZ+111.58, 6.23, 4.46, 4.66, 1.57, false);
    B(M.concrete, PX-50.70, 28.58, PZ+112.62, 4.53, 4.49, 4.85, 0.39, false);
    B(M.neonGreen, PX-57.80, 25.07, PZ+113.09, 2.45, 4.38, 0.38, 0.00, false); // railing baluster panel 0
    B(M.asphalt, PX-58.66, 31.76, PZ+101.73, 5.50, 9.29, 2.76, 0.79, false);
    B(M.concrete, PX-65.34, 33.22, PZ+108.90, 1.80, 0.53, 6.15, 0.79, false);
    B(M.neonGreen, PX-57.80, 7.55, PZ+103.38, 3.16, 1.61, 3.99, 0.00, false);
    B(M.asphalt, PX-60.96, 12.30, PZ+95.53, 6.67, 4.11, 5.15, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-60.96, 12.90, PZ+95.53, 6.00, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-63.74, 3.49, PZ+98.62, 2.34, 1.02, 7.07, 0.39, false);
    B(M.neonGreen, PX-69.75, 12.76, PZ+113.74, 5.66, 4.88, 5.31, 0.39, false);
    B(M.asphalt, PX-60.17, 4.62, PZ+111.74, 0.50, 1.88, 5.03, 0.39, false);
    B(M.concrete, PX-50.45, 29.18, PZ+106.17, 4.50, 3.20, 2.66, 0.00, false); // cornice/trim course 1
    B(M.neonGreen, PX-59.43, 33.83, PZ+96.56, 4.11, 0.73, 5.90, 0.79, false);
    B(M.asphalt, PX-58.09, 36.20, PZ+105.46, 13.93, 2.08, 6.44, 0.79, false);
    B(M.concrete, PX-55.25, 29.88, PZ+109.65, 4.17, 5.77, 6.04, 0.00, false);
    B(M.neonGreen, PX-50.55, 37.06, PZ+107.91, 1.80, 1.12, 3.47, 0.00, false); // railing baluster panel 1
    B(M.asphalt, PX-52.24, 26.07, PZ+110.60, 1.53, 2.47, 4.90, 0.00, false);
    B(M.concrete, PX-55.67, 29.89, PZ+112.88, 0.59, 4.72, 1.18, 0.00, false);
    B(M.neonGreen, PX-61.81, 37.56, PZ+102.26, 3.87, 4.37, 5.75, 0.00, false);
    B(M.asphalt, PX-64.78, 18.33, PZ+110.77, 2.75, 6.87, 2.72, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX-64.78, 18.93, PZ+110.77, 2.48, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-52.89, 40.05, PZ+98.72, 6.41, 2.32, 4.15, 0.00, false);
    B(M.neonGreen, PX-50.51, 24.32, PZ+101.25, 2.27, 4.61, 6.51, 0.00, false);
    B(M.asphalt, PX-67.16, 7.68, PZ+110.95, 3.73, 3.95, 2.79, 0.39, true, { kind: 'heli' });
    B(M.concrete, PX-65.87, 21.66, PZ+112.76, 4.56, 1.43, 0.62, 0.00, false); // cornice/trim course 2
    B(M.neonGreen, PX-58.51, 23.09, PZ+107.80, 6.09, 5.02, 3.73, 0.39, false);
    B(M.asphalt, PX-60.61, 18.13, PZ+97.68, 6.35, 2.47, 5.57, 0.00, false);
    B(M.concrete, PX-52.70, 3.77, PZ+103.75, 4.38, 0.67, 10.63, 1.57, false);
    B(M.neonGreen, PX-62.01, 7.51, PZ+102.85, 7.24, 3.34, 1.05, 0.00, false); // railing baluster panel 2
    B(M.asphalt, PX-66.56, 33.25, PZ+106.69, 5.55, 3.52, 2.25, 0.00, false);
    B(M.concrete, PX-56.86, 38.14, PZ+95.32, 2.16, 7.77, 3.98, 0.00, false);
    B(M.neonGreen, PX-57.78, 31.14, PZ+108.87, 3.43, 0.74, 5.06, 0.39, false);
    B(M.asphalt, PX-57.62, 17.64, PZ+97.71, 4.25, 4.23, 3.53, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-57.62, 18.24, PZ+97.71, 3.83, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-51.14, 34.04, PZ+103.52, 3.20, 1.48, 3.75, 0.00, false);
    B(M.neonGreen, PX-60.83, 17.16, PZ+102.36, 2.99, 3.55, 0.50, 0.79, false);
    B(M.asphalt, PX-52.24, 6.01, PZ+96.23, 2.19, 3.89, 3.90, 0.00, false);
    B(M.concrete, PX-53.43, 22.47, PZ+102.80, 1.15, 3.80, 3.68, 0.00, false); // cornice/trim course 3
    B(M.neonGreen, PX-62.06, 7.75, PZ+107.97, 4.04, 2.38, 4.90, 0.39, false);
    B(M.asphalt, PX-61.89, 36.68, PZ+103.95, 3.25, 1.35, 6.55, 0.79, false);
    B(M.concrete, PX-60.78, 39.25, PZ+108.02, 2.59, 1.31, 1.72, 0.39, false);
    B(M.neonGreen, PX-59.17, 33.80, PZ+107.17, 4.48, 6.26, 3.01, 0.00, false); // railing baluster panel 3
    B(M.asphalt, PX-60.73, 0.65, PZ+98.88, 5.03, 1.22, 5.22, 1.57, false);
    B(M.concrete, PX-61.24, 24.98, PZ+113.10, 13.35, 3.22, 3.34, 0.39, false);
    B(M.neonGreen, PX-62.97, 33.33, PZ+104.43, 2.37, 4.31, 2.27, 0.00, false);
    B(M.asphalt, PX-53.36, 9.86, PZ+103.80, 4.92, 4.37, 5.20, 1.57, false); // signage frame / fascia 3
    B(M.neonCyan, PX-53.36, 10.46, PZ+103.80, 4.43, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-61.84, 10.94, PZ+102.22, 5.57, 0.27, 0.78, 0.00, false);
    B(M.neonGreen, PX-55.72, 15.90, PZ+100.76, 5.45, 3.22, 2.54, 0.79, true, { kind: 'heli' });
    B(M.asphalt, PX-64.53, 3.76, PZ+99.01, 4.34, 4.47, 3.55, 1.57, false);
    B(M.concrete, PX-60.47, 9.13, PZ+101.72, 2.26, 4.46, 5.89, 1.57, false); // cornice/trim course 4
    B(M.neonGreen, PX-55.63, 2.48, PZ+105.04, 2.91, 3.99, 4.38, 0.00, false);
    B(M.asphalt, PX-55.23, 24.89, PZ+105.93, 2.83, 7.58, 6.36, 0.00, false);
    B(M.concrete, PX-62.63, 38.24, PZ+102.25, 4.46, 1.08, 6.73, 0.39, false);
    B(M.neonGreen, PX-63.88, 8.68, PZ+110.16, 1.12, 3.63, 6.04, 0.79, false); // railing baluster panel 4
    B(M.asphalt, PX-60.43, 35.93, PZ+113.13, 4.32, 2.07, 4.03, 0.79, false);
    B(M.concrete, PX-68.67, 22.58, PZ+110.92, 4.28, 1.05, 12.00, 0.00, false);
    B(M.neonGreen, PX-58.11, 21.51, PZ+113.08, 6.78, 0.52, 6.09, 1.57, false);
    B(M.asphalt, PX-58.97, 3.50, PZ+101.46, 4.22, 1.34, 3.69, 0.00, false); // signage frame / fascia 4
    B(M.neonCyan, PX-58.97, 4.10, PZ+101.46, 3.80, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-63.05, 39.95, PZ+94.76, 6.28, 3.64, 6.26, 0.39, false);
    C(M.steel, PX-65.94, 6.30, PZ+95.21, 2.94, 2.37, true); // pipe/column 0
    C(M.neonGreen, PX-57.02, 1.58, PZ+95.70, 1.95, 4.25, false);
    C(M.steel, PX-66.68, 18.28, PZ+106.99, 1.07, 7.84, false);
    C(M.neonGreen, PX-69.83, 7.57, PZ+113.30, 2.31, 9.22, false);
    C(M.steel, PX-63.24, 26.26, PZ+108.43, 1.63, 6.22, false);
    C(M.neonGreen, PX-58.28, 23.82, PZ+107.42, 1.68, 3.58, false);
    C(M.steel, PX-60.73, 4.45, PZ+105.52, 0.89, 7.59, false);
    C(M.neonGreen, PX-60.27, 33.36, PZ+94.50, 0.68, 9.55, false);
    C(M.steel, PX-59.60, 32.94, PZ+103.00, 5.48, 1.27, false); // pipe/column 8
    C(M.neonGreen, PX-69.70, 0.63, PZ+101.73, 1.79, 4.70, false);
    C(M.steel, PX-64.02, 21.95, PZ+105.78, 1.37, 2.19, false);
    C(M.neonGreen, PX-66.04, 30.20, PZ+109.08, 1.68, 5.93, false);
    C(M.steel, PX-62.14, 26.01, PZ+112.10, 4.11, 5.36, false);
    C(M.neonGreen, PX-68.07, 33.17, PZ+94.92, 2.37, 9.51, false);
    C(M.steel, PX-54.86, 13.75, PZ+96.79, 0.73, 7.10, false);
    C(M.neonGreen, PX-67.01, 21.44, PZ+94.30, 2.41, 4.01, false);
    _beacons.push(S(M.lampGlow, PX-61.59, 8.84, PZ+98.25, 1.61, 1.61, 1.61));
    _beacons.push(S(M.lampGlow, PX-57.64, 24.75, PZ+106.58, 0.49, 0.49, 0.49));
    _beacons.push(S(M.lampGlow, PX-58.37, 2.52, PZ+104.97, 1.65, 1.65, 1.65));
    _beacons.push(S(M.lampGlow, PX-56.03, 22.47, PZ+102.17, 0.88, 0.88, 0.88));
  }
  function dockCanal() {
    // Deluge canal + sluice gates � anchor offset (0,120), 78 boxes / 20 cyls / 2 spheres.
    B(M.concrete, PX-0.90, 38.14, PZ+121.29, 1.33, 8.78, 6.48, 0.00, true, { kind: 'canal' }); // cornice/trim course 0
    B(M.blastPad, PX-53.78, 3.32, PZ+115.86, 5.61, 2.39, 5.82, 0.00, false);
    B(M.steel, PX-22.32, 2.02, PZ+115.48, 1.82, 1.45, 2.54, 0.00, false);
    B(M.concrete, PX+11.02, 19.30, PZ+124.45, 2.96, 2.36, 1.38, 0.00, false);
    B(M.blastPad, PX-48.62, 31.00, PZ+121.71, 1.58, 2.37, 1.91, 1.57, false); // railing baluster panel 0
    B(M.steel, PX-49.68, 7.35, PZ+119.89, 4.45, 6.54, 5.93, 0.79, false);
    B(M.concrete, PX+42.20, 34.84, PZ+120.29, 3.60, 0.54, 3.92, 0.00, false);
    B(M.blastPad, PX+6.98, 13.78, PZ+118.25, 6.27, 2.90, 6.09, 0.00, false);
    B(M.steel, PX+0.62, 26.98, PZ+122.61, 5.57, 2.70, 6.04, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX+0.62, 27.58, PZ+122.61, 5.01, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+33.96, 23.40, PZ+116.83, 4.44, 4.66, 7.76, 0.79, false);
    B(M.blastPad, PX+27.00, 1.87, PZ+115.35, 4.37, 3.58, 5.62, 0.79, false);
    B(M.steel, PX+9.92, 36.72, PZ+117.42, 2.92, 0.29, 2.03, 1.57, false);
    B(M.concrete, PX+44.56, 6.53, PZ+116.70, 3.30, 4.15, 1.94, 0.00, false); // cornice/trim course 1
    B(M.blastPad, PX-45.44, 7.56, PZ+124.81, 0.62, 2.48, 0.54, 0.00, false);
    B(M.steel, PX+19.16, 15.47, PZ+121.39, 5.16, 3.76, 6.09, 0.00, false);
    B(M.concrete, PX+0.49, 27.35, PZ+123.25, 3.00, 2.47, 0.70, 0.00, false);
    B(M.blastPad, PX+11.37, 16.68, PZ+117.77, 1.18, 2.42, 3.58, 0.79, false); // railing baluster panel 1
    B(M.steel, PX-26.03, 16.07, PZ+118.92, 3.61, 0.58, 3.67, 0.79, false);
    B(M.concrete, PX+33.16, 6.88, PZ+117.45, 5.32, 2.87, 9.75, 1.57, false);
    B(M.blastPad, PX-42.36, 24.15, PZ+124.37, 0.75, 4.25, 3.73, 0.00, false);
    B(M.steel, PX+53.94, 11.16, PZ+121.31, 6.13, 1.58, 0.43, 0.79, false); // signage frame / fascia 1
    B(M.neonCyan, PX+53.94, 11.76, PZ+121.31, 5.52, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+42.86, 7.62, PZ+119.92, 5.52, 1.20, 4.91, 1.57, false);
    B(M.blastPad, PX-34.42, 12.58, PZ+123.67, 6.75, 4.51, 6.07, 0.00, false);
    B(M.steel, PX+42.44, 19.23, PZ+116.95, 4.60, 1.39, 4.05, 0.00, true, { kind: 'canal' });
    B(M.concrete, PX-28.54, 33.06, PZ+117.05, 4.98, 4.24, 3.38, 0.79, false); // cornice/trim course 2
    B(M.blastPad, PX-16.33, 1.17, PZ+116.40, 4.52, 6.50, 5.08, 0.00, false);
    B(M.steel, PX+6.05, 40.07, PZ+121.82, 4.89, 4.34, 1.23, 0.39, false);
    B(M.concrete, PX+25.73, 10.28, PZ+122.47, 4.71, 3.74, 9.08, 1.57, false);
    B(M.blastPad, PX+10.62, 14.75, PZ+124.70, 1.07, 4.39, 4.72, 0.00, false); // railing baluster panel 2
    B(M.steel, PX-27.57, 9.45, PZ+119.23, 5.77, 3.26, 4.02, 0.79, false);
    B(M.concrete, PX-37.67, 9.15, PZ+121.54, 4.84, 4.00, 4.45, 0.79, false);
    B(M.blastPad, PX+16.15, 32.23, PZ+121.28, 6.70, 3.41, 1.22, 0.39, false);
    B(M.steel, PX-28.45, 21.68, PZ+119.63, 2.62, 4.52, 3.35, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-28.45, 22.28, PZ+119.63, 2.36, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-33.42, 26.67, PZ+119.67, 3.89, 2.06, 3.34, 0.39, false);
    B(M.blastPad, PX-3.18, 38.05, PZ+120.21, 1.09, 4.50, 2.78, 0.00, false);
    B(M.steel, PX-33.74, 15.08, PZ+122.64, 4.94, 9.58, 3.01, 0.79, false);
    B(M.concrete, PX+41.76, 9.44, PZ+123.54, 5.41, 0.67, 9.99, 0.79, false); // cornice/trim course 3
    B(M.blastPad, PX+34.56, 18.62, PZ+122.96, 1.68, 3.92, 6.77, 0.00, false);
    B(M.steel, PX+48.88, 26.63, PZ+124.16, 1.12, 0.69, 3.42, 0.00, false);
    B(M.concrete, PX-31.12, 25.31, PZ+123.69, 5.10, 0.34, 6.71, 0.39, false);
    B(M.blastPad, PX-32.75, 19.00, PZ+120.62, 3.18, 11.19, 5.93, 0.00, false); // railing baluster panel 3
    B(M.steel, PX-28.64, 7.76, PZ+116.82, 6.03, 3.76, 5.46, 0.39, false);
    B(M.concrete, PX+48.05, 36.91, PZ+118.04, 1.00, 4.67, 1.02, 1.57, false);
    B(M.blastPad, PX-51.92, 32.54, PZ+117.60, 4.46, 0.87, 3.04, 1.57, false);
    B(M.steel, PX-41.31, 36.33, PZ+119.40, 1.55, 2.29, 5.57, 0.79, false); // signage frame / fascia 3
    B(M.neonCyan, PX-41.31, 36.93, PZ+119.40, 1.40, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-44.59, 11.08, PZ+124.49, 2.77, 7.39, 12.10, 0.39, false);
    B(M.blastPad, PX+16.18, 5.76, PZ+124.50, 5.03, 4.26, 1.30, 0.79, true, { kind: 'canal' });
    B(M.steel, PX-39.16, 24.14, PZ+120.94, 0.96, 2.58, 6.63, 0.79, false);
    B(M.concrete, PX+35.95, 20.36, PZ+123.43, 0.62, 2.72, 0.63, 0.00, false); // cornice/trim course 4
    B(M.blastPad, PX+5.83, 24.36, PZ+115.74, 11.42, 2.53, 5.84, 0.79, false);
    B(M.steel, PX+11.53, 18.48, PZ+123.88, 4.16, 6.98, 2.81, 0.39, false);
    B(M.concrete, PX+36.99, 22.21, PZ+117.99, 2.79, 4.57, 5.98, 1.57, false);
    B(M.blastPad, PX-20.20, 24.42, PZ+119.19, 3.68, 2.54, 1.86, 0.00, false); // railing baluster panel 4
    B(M.steel, PX+16.73, 39.62, PZ+116.61, 2.72, 0.77, 3.89, 1.57, false);
    B(M.concrete, PX-11.18, 35.77, PZ+119.16, 3.62, 1.77, 1.08, 0.00, false);
    B(M.blastPad, PX+25.41, 19.66, PZ+120.11, 1.19, 1.71, 1.02, 0.00, false);
    B(M.steel, PX-48.10, 7.08, PZ+118.93, 3.29, 4.26, 4.23, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-48.10, 7.68, PZ+118.93, 2.96, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+9.75, 0.42, PZ+119.85, 1.67, 1.94, 2.12, 0.00, false);
    B(M.blastPad, PX+46.06, 11.15, PZ+119.80, 1.44, 1.26, 4.94, 0.39, false);
    B(M.steel, PX-54.97, 26.70, PZ+124.85, 3.71, 3.89, 3.45, 0.39, false);
    B(M.concrete, PX-12.78, 35.15, PZ+115.86, 2.71, 9.38, 4.66, 0.00, false); // cornice/trim course 5
    B(M.blastPad, PX-16.66, 31.45, PZ+119.45, 1.93, 0.67, 6.15, 0.79, false);
    B(M.steel, PX+1.36, 16.48, PZ+116.69, 1.61, 4.38, 2.58, 0.79, false);
    B(M.concrete, PX+25.25, 0.45, PZ+123.74, 6.45, 1.28, 1.44, 0.39, false);
    B(M.blastPad, PX+19.07, 38.26, PZ+119.67, 1.33, 0.75, 1.48, 1.57, false); // railing baluster panel 5
    B(M.steel, PX+36.28, 10.02, PZ+121.37, 5.76, 5.33, 0.72, 0.00, false);
    B(M.concrete, PX+20.02, 0.40, PZ+116.92, 3.87, 4.07, 4.41, 0.39, false);
    B(M.blastPad, PX-16.05, 32.53, PZ+120.91, 5.39, 3.99, 1.18, 0.00, false);
    B(M.steel, PX-29.44, 9.96, PZ+121.43, 3.52, 4.38, 1.07, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-29.44, 10.56, PZ+121.43, 3.17, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-28.54, 34.73, PZ+124.94, 1.80, 3.05, 6.48, 0.39, true, { kind: 'canal' });
    B(M.blastPad, PX+28.38, 22.00, PZ+117.08, 1.57, 11.22, 4.18, 1.57, false);
    B(M.steel, PX+38.08, 37.13, PZ+116.99, 0.52, 3.17, 5.49, 1.57, false);
    B(M.concrete, PX-36.38, 25.10, PZ+115.68, 5.18, 1.78, 3.49, 0.00, false); // cornice/trim course 6
    B(M.blastPad, PX+8.37, 10.46, PZ+115.66, 6.22, 3.63, 5.48, 1.57, false);
    B(M.steel, PX+32.92, 15.70, PZ+117.04, 4.17, 1.40, 4.96, 0.79, false);
    B(M.concrete, PX-21.89, 23.03, PZ+122.22, 2.39, 0.42, 0.47, 0.00, false);
    B(M.blastPad, PX+21.16, 35.55, PZ+118.20, 2.03, 0.80, 0.97, 0.39, false); // railing baluster panel 6
    B(M.steel, PX-33.75, 2.89, PZ+121.14, 4.15, 3.99, 2.50, 0.39, false);
    C(M.steel, PX+29.61, 20.09, PZ+119.22, 2.77, 15.02, true); // pipe/column 0
    C(M.steel, PX+39.29, 2.63, PZ+120.43, 0.30, 6.05, false);
    C(M.steel, PX+43.21, 13.14, PZ+117.59, 2.17, 0.94, false);
    C(M.steel, PX-46.97, 19.57, PZ+120.08, 2.42, 1.54, false);
    C(M.steel, PX+6.10, 31.67, PZ+119.95, 1.18, 5.01, false);
    C(M.steel, PX-6.26, 35.51, PZ+120.81, 1.34, 2.67, false);
    C(M.steel, PX+22.20, 18.50, PZ+122.08, 2.29, 8.34, false);
    C(M.steel, PX+0.92, 36.81, PZ+124.34, 2.32, 6.12, false);
    C(M.steel, PX+53.53, 29.48, PZ+122.10, 1.31, 8.62, false); // pipe/column 8
    C(M.steel, PX-11.64, 22.79, PZ+119.70, 0.40, 5.67, false);
    C(M.steel, PX+2.64, 32.83, PZ+122.73, 2.33, 7.45, false);
    C(M.steel, PX+42.76, 15.87, PZ+119.92, 0.84, 7.96, false);
    C(M.steel, PX-33.35, 27.21, PZ+123.08, 1.39, 14.48, false);
    C(M.steel, PX-9.10, 23.00, PZ+121.49, 0.59, 1.69, false);
    C(M.steel, PX+40.80, 28.58, PZ+124.37, 2.00, 5.74, false);
    C(M.steel, PX+22.05, 33.69, PZ+121.99, 2.22, 2.49, false);
    C(M.steel, PX-19.46, 18.41, PZ+120.82, 0.44, 3.53, false); // pipe/column 16
    C(M.steel, PX-47.71, 23.36, PZ+115.57, 1.84, 2.19, false);
    C(M.steel, PX+54.47, 33.85, PZ+120.62, 1.40, 17.10, false);
    C(M.steel, PX+42.29, 30.97, PZ+120.95, 2.23, 3.90, true);
    _holo.push(S(M.holoBlue, PX-14.41, 8.48, PZ+116.03, 2.05, 2.05, 2.05));
    _holo.push(S(M.holoBlue, PX+13.30, 10.87, PZ+119.63, 1.54, 1.54, 1.54));
  }
  function storageYard() {
    // Laydown yard + crate stacks � anchor offset (-110,10), 96 boxes / 16 cyls / 4 spheres.
    B(M.armorDeck, PX-121.00, 17.28, PZ+28.57, 11.55, 3.68, 5.64, 1.57, true, { kind: 'yard' }); // cornice/trim course 0
    B(M.concrete, PX-98.06, 18.73, PZ-1.24, 4.89, 3.59, 1.43, 0.00, false);
    B(M.steel, PX-120.75, 23.25, PZ+18.11, 2.02, 4.65, 4.71, 1.57, false);
    B(M.brickNeo, PX-121.68, 24.21, PZ+5.84, 5.28, 4.55, 4.33, 0.79, false);
    B(M.armorDeck, PX-109.82, 15.40, PZ+4.48, 5.19, 3.57, 1.91, 0.79, false); // railing baluster panel 0
    B(M.concrete, PX-102.98, 32.60, PZ+21.28, 0.93, 9.67, 5.45, 0.00, false);
    B(M.steel, PX-117.64, 27.41, PZ+13.97, 6.32, 4.05, 4.62, 0.00, false);
    B(M.brickNeo, PX-101.07, 0.56, PZ+17.16, 13.67, 2.62, 6.71, 0.79, false);
    B(M.armorDeck, PX-110.03, 23.26, PZ+7.89, 5.92, 2.64, 5.25, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX-110.03, 23.86, PZ+7.89, 5.33, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-121.76, 5.76, PZ-7.40, 2.54, 2.90, 6.91, 0.00, false);
    B(M.steel, PX-105.14, 8.44, PZ+20.13, 3.35, 10.81, 5.59, 0.79, false);
    B(M.brickNeo, PX-116.45, 20.73, PZ+5.25, 3.69, 4.73, 5.61, 0.00, false);
    B(M.armorDeck, PX-103.13, 32.78, PZ+8.94, 1.69, 3.71, 3.99, 0.00, false); // cornice/trim course 1
    B(M.concrete, PX-113.79, 26.51, PZ+26.73, 2.31, 0.34, 3.67, 0.39, false);
    B(M.steel, PX-105.91, 26.42, PZ+18.56, 8.90, 2.33, 1.16, 0.00, false);
    B(M.brickNeo, PX-103.85, 5.64, PZ+21.41, 2.00, 4.56, 4.63, 0.79, false);
    B(M.armorDeck, PX-115.46, 1.83, PZ+23.58, 4.82, 3.40, 5.89, 0.39, false); // railing baluster panel 1
    B(M.concrete, PX-103.86, 2.17, PZ+25.45, 4.40, 2.67, 3.64, 0.00, false);
    B(M.steel, PX-111.18, 8.62, PZ+12.44, 0.70, 0.70, 5.42, 0.00, false);
    B(M.brickNeo, PX-105.59, 5.26, PZ+6.63, 6.21, 1.44, 5.02, 0.79, false);
    B(M.armorDeck, PX-118.82, 6.63, PZ-7.09, 2.13, 9.87, 6.56, 0.00, false); // signage frame / fascia 1
    B(M.neonCyan, PX-118.82, 7.23, PZ-7.09, 1.92, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-98.92, 17.69, PZ-8.15, 6.50, 1.25, 6.59, 0.00, false);
    B(M.steel, PX-99.36, 12.69, PZ+8.46, 1.92, 2.01, 1.70, 0.00, false);
    B(M.brickNeo, PX-106.50, 35.85, PZ+17.22, 3.78, 2.59, 5.22, 0.79, true, { kind: 'yard' });
    B(M.armorDeck, PX-102.21, 36.41, PZ+22.02, 6.50, 3.87, 2.63, 0.39, false); // cornice/trim course 2
    B(M.concrete, PX-112.25, 34.03, PZ+16.93, 5.25, 7.55, 3.41, 0.00, false);
    B(M.steel, PX-107.80, 16.42, PZ+9.04, 6.71, 1.66, 3.29, 0.00, false);
    B(M.brickNeo, PX-111.03, 33.25, PZ-3.36, 6.32, 3.54, 2.33, 0.39, false);
    B(M.armorDeck, PX-118.58, 20.79, PZ+28.27, 11.07, 3.84, 0.54, 0.00, false); // railing baluster panel 2
    B(M.concrete, PX-106.78, 29.01, PZ+7.12, 5.42, 2.57, 3.05, 1.57, false);
    B(M.steel, PX-100.86, 14.58, PZ+7.42, 4.54, 0.60, 4.44, 0.39, false);
    B(M.brickNeo, PX-110.75, 9.24, PZ+13.47, 6.63, 2.42, 2.19, 1.57, false);
    B(M.armorDeck, PX-108.69, 37.67, PZ+17.18, 4.77, 3.62, 2.45, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX-108.69, 38.27, PZ+17.18, 4.29, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-105.79, 21.34, PZ+20.46, 6.13, 1.06, 2.81, 0.39, false);
    B(M.steel, PX-98.26, 5.53, PZ+14.05, 6.15, 3.64, 1.85, 1.57, false);
    B(M.brickNeo, PX-119.83, 16.73, PZ+10.73, 13.86, 7.47, 5.30, 0.00, false);
    B(M.armorDeck, PX-112.25, 29.25, PZ-8.87, 5.31, 0.59, 10.52, 0.00, false); // cornice/trim course 3
    B(M.concrete, PX-120.40, 3.78, PZ+26.64, 6.20, 0.72, 4.41, 0.79, false);
    B(M.steel, PX-117.09, 31.84, PZ+0.59, 3.00, 3.96, 2.25, 0.00, false);
    B(M.brickNeo, PX-120.96, 4.37, PZ+28.13, 2.62, 1.97, 6.13, 0.00, false);
    B(M.armorDeck, PX-116.28, 13.55, PZ+1.55, 0.90, 4.16, 6.64, 0.00, false); // railing baluster panel 3
    B(M.concrete, PX-117.39, 30.65, PZ+21.46, 5.77, 1.73, 5.68, 0.00, false);
    B(M.steel, PX-105.29, 22.43, PZ+15.54, 7.58, 2.68, 1.95, 0.00, false);
    B(M.brickNeo, PX-117.47, 3.61, PZ-6.77, 3.17, 3.13, 4.44, 0.79, false);
    B(M.armorDeck, PX-116.40, 18.19, PZ+13.86, 6.56, 4.61, 5.88, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX-116.40, 18.79, PZ+13.86, 5.90, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-112.47, 30.40, PZ+6.19, 2.51, 5.21, 7.35, 0.79, false);
    B(M.steel, PX-102.66, 21.29, PZ+16.75, 0.87, 2.28, 2.68, 0.00, true, { kind: 'yard' });
    B(M.brickNeo, PX-117.16, 22.76, PZ-5.84, 4.42, 1.18, 5.07, 0.39, false);
    B(M.armorDeck, PX-112.80, 40.20, PZ+28.12, 6.00, 4.67, 1.64, 0.00, false); // cornice/trim course 4
    B(M.concrete, PX-111.18, 28.32, PZ+11.63, 3.83, 2.44, 0.81, 0.79, false);
    B(M.steel, PX-114.75, 27.75, PZ+22.02, 4.56, 5.44, 5.06, 0.00, false);
    B(M.brickNeo, PX-121.70, 1.20, PZ+21.36, 1.09, 2.92, 1.79, 0.39, false);
    B(M.armorDeck, PX-100.37, 25.55, PZ+8.03, 4.28, 1.69, 5.94, 0.39, false); // railing baluster panel 4
    B(M.concrete, PX-114.63, 18.54, PZ+24.63, 5.06, 1.97, 5.39, 0.00, false);
    B(M.steel, PX-113.83, 39.35, PZ-2.42, 2.46, 4.24, 1.76, 1.57, false);
    B(M.brickNeo, PX-99.13, 8.90, PZ-3.51, 3.00, 5.66, 0.89, 0.00, false);
    B(M.armorDeck, PX-108.62, 8.21, PZ+12.15, 6.10, 0.46, 6.13, 0.39, false); // signage frame / fascia 4
    B(M.neonCyan, PX-108.62, 8.81, PZ+12.15, 5.49, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-112.47, 33.89, PZ-5.82, 4.92, 1.12, 2.57, 0.00, false);
    B(M.steel, PX-120.63, 21.46, PZ-9.54, 4.12, 2.47, 6.66, 0.79, false);
    B(M.brickNeo, PX-99.52, 30.71, PZ+6.78, 3.71, 2.97, 6.41, 0.79, false);
    B(M.armorDeck, PX-113.03, 11.71, PZ+15.03, 2.60, 6.35, 6.02, 0.00, false); // cornice/trim course 5
    B(M.concrete, PX-98.98, 40.15, PZ+11.24, 2.10, 0.47, 0.41, 1.57, false);
    B(M.steel, PX-115.80, 15.34, PZ+18.06, 1.77, 1.87, 6.02, 0.00, false);
    B(M.brickNeo, PX-113.34, 37.08, PZ+2.66, 8.30, 4.46, 6.66, 0.00, false);
    B(M.armorDeck, PX-108.60, 4.87, PZ+23.62, 2.68, 0.83, 4.47, 0.00, false); // railing baluster panel 5
    B(M.concrete, PX-104.94, 26.04, PZ+5.08, 0.33, 1.60, 6.36, 1.57, false);
    B(M.steel, PX-116.82, 21.95, PZ-7.68, 1.93, 1.40, 5.52, 0.39, false);
    B(M.brickNeo, PX-109.62, 26.85, PZ-1.06, 0.90, 1.14, 3.25, 0.00, false);
    B(M.armorDeck, PX-114.49, 9.66, PZ+20.31, 5.66, 3.68, 2.69, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX-114.49, 10.26, PZ+20.31, 5.09, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-100.54, 14.37, PZ-5.27, 5.90, 3.12, 1.57, 0.79, true, { kind: 'yard' });
    B(M.steel, PX-101.44, 5.03, PZ-9.51, 8.38, 8.69, 2.12, 1.57, false);
    B(M.brickNeo, PX-110.26, 34.22, PZ+16.50, 0.42, 2.38, 3.10, 1.57, false);
    B(M.armorDeck, PX-108.80, 36.05, PZ-0.19, 5.91, 3.40, 2.71, 0.79, false); // cornice/trim course 6
    B(M.concrete, PX-113.58, 22.70, PZ+13.07, 1.66, 4.11, 0.94, 1.57, false);
    B(M.steel, PX-98.92, 35.60, PZ+6.52, 6.15, 4.39, 6.74, 0.00, false);
    B(M.brickNeo, PX-101.23, 30.10, PZ+7.23, 3.28, 7.82, 4.46, 0.79, false);
    B(M.armorDeck, PX-116.88, 19.84, PZ+4.96, 5.70, 3.45, 2.66, 0.79, false); // railing baluster panel 6
    B(M.concrete, PX-113.01, 1.27, PZ-3.55, 10.26, 1.76, 3.37, 0.00, false);
    B(M.steel, PX-118.77, 38.59, PZ-9.41, 6.50, 4.59, 1.59, 0.39, false);
    B(M.brickNeo, PX-114.02, 34.19, PZ-7.34, 0.82, 3.78, 4.88, 1.57, false);
    B(M.armorDeck, PX-118.31, 13.89, PZ-3.71, 5.22, 10.79, 2.80, 0.79, false); // signage frame / fascia 6
    B(M.neonCyan, PX-118.31, 14.49, PZ-3.71, 4.70, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-119.17, 25.53, PZ-9.29, 4.82, 4.60, 2.99, 1.57, false);
    B(M.steel, PX-119.17, 7.33, PZ+4.46, 1.34, 2.95, 2.45, 0.79, false);
    B(M.brickNeo, PX-112.36, 20.93, PZ+8.87, 4.76, 4.71, 1.38, 0.00, false);
    B(M.armorDeck, PX-121.95, 2.83, PZ-9.06, 14.03, 2.61, 0.82, 0.39, false); // cornice/trim course 7
    B(M.concrete, PX-100.25, 5.85, PZ+6.58, 2.54, 4.64, 6.53, 0.00, false);
    B(M.steel, PX-111.16, 22.67, PZ+6.80, 4.96, 3.38, 4.00, 0.00, false);
    B(M.brickNeo, PX-110.12, 20.78, PZ-5.61, 6.54, 0.82, 6.26, 1.57, false);
    B(M.armorDeck, PX-121.50, 1.98, PZ+5.94, 5.13, 3.37, 2.37, 0.79, false); // railing baluster panel 7
    B(M.concrete, PX-118.84, 24.43, PZ+20.85, 4.33, 3.78, 2.22, 0.00, false);
    B(M.steel, PX-110.59, 4.12, PZ+6.04, 4.79, 5.75, 7.54, 0.00, false);
    B(M.brickNeo, PX-108.36, 23.38, PZ-8.91, 13.69, 0.80, 6.29, 0.79, false);
    B(M.armorDeck, PX-100.27, 4.87, PZ+27.28, 1.63, 3.49, 6.46, 0.00, true, { kind: 'yard' }); // signage frame / fascia 7
    B(M.neonCyan, PX-100.27, 5.47, PZ+27.28, 1.47, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX-118.55, 0.44, PZ-1.52, 0.94, 1.06, 5.89, 0.00, false);
    B(M.steel, PX-112.92, 34.04, PZ+7.21, 2.96, 3.09, 0.98, 0.00, false);
    B(M.brickNeo, PX-119.53, 37.58, PZ+16.13, 5.59, 1.01, 3.75, 0.39, false);
    C(M.steel, PX-115.74, 31.53, PZ+25.47, 2.78, 2.27, true); // pipe/column 0
    C(M.steel, PX-104.63, 37.77, PZ-9.71, 0.43, 5.19, false);
    C(M.steel, PX-117.02, 16.17, PZ+16.57, 1.99, 3.11, false);
    C(M.steel, PX-102.77, 7.94, PZ+10.44, 1.17, 1.78, false);
    C(M.steel, PX-118.73, 7.48, PZ+28.67, 1.01, 3.76, false);
    C(M.steel, PX-117.40, 14.50, PZ+7.33, 0.58, 3.62, false);
    C(M.steel, PX-104.99, 11.54, PZ-7.58, 1.63, 11.10, false);
    C(M.steel, PX-118.43, 38.17, PZ+16.61, 2.31, 3.18, false);
    C(M.steel, PX-108.51, 12.11, PZ+17.85, 0.89, 3.85, false); // pipe/column 8
    C(M.steel, PX-104.29, 0.72, PZ+14.46, 1.23, 9.29, false);
    C(M.steel, PX-111.48, 24.29, PZ-3.42, 2.15, 8.41, false);
    C(M.steel, PX-111.35, 23.87, PZ+13.92, 0.60, 3.57, false);
    C(M.steel, PX-117.71, 2.09, PZ+24.12, 3.17, 12.45, false);
    C(M.steel, PX-114.71, 22.67, PZ+16.63, 1.09, 1.36, false);
    C(M.steel, PX-118.69, 32.01, PZ+27.73, 1.29, 3.48, false);
    C(M.steel, PX-116.19, 36.17, PZ-6.79, 2.32, 3.71, false);
    _beacons.push(S(M.lampGlow, PX-103.08, 31.14, PZ+8.58, 1.46, 1.46, 1.46));
    _beacons.push(S(M.lampGlow, PX-112.65, 28.33, PZ+25.21, 0.58, 0.58, 0.58));
    _beacons.push(S(M.lampGlow, PX-118.61, 15.46, PZ-3.75, 1.11, 1.11, 1.11));
    _beacons.push(S(M.lampGlow, PX-108.84, 17.46, PZ+23.90, 1.83, 1.83, 1.83));
  }
  function solarCanopy() {
    // Solar canopy + inverter skids � anchor offset (110,10), 84 boxes / 24 cyls / 4 spheres.
    B(M.steel, PX+115.80, 18.53, PZ+12.41, 7.43, 8.33, 8.14, 0.79, true, { kind: 'solar' }); // cornice/trim course 0
    B(M.glassDark, PX+104.78, 12.11, PZ+20.09, 3.04, 0.82, 4.86, 1.57, false);
    B(M.signalHousing, PX+114.74, 19.68, PZ+7.65, 3.24, 2.03, 4.14, 0.00, false);
    B(M.steel, PX+102.58, 16.61, PZ-4.65, 3.23, 3.70, 4.81, 0.00, false);
    B(M.glassDark, PX+114.64, 16.01, PZ+20.51, 3.00, 2.39, 3.47, 0.00, false); // railing baluster panel 0
    B(M.signalHousing, PX+115.27, 4.87, PZ-3.52, 4.50, 2.72, 5.99, 0.00, false);
    B(M.steel, PX+99.92, 38.11, PZ+24.70, 1.22, 4.71, 5.94, 0.79, false);
    B(M.glassDark, PX+109.54, 34.65, PZ+15.22, 11.27, 1.62, 5.90, 0.00, false);
    B(M.signalHousing, PX+112.37, 20.40, PZ+0.47, 6.18, 2.84, 2.24, 0.00, false); // signage frame / fascia 0
    B(M.neonCyan, PX+112.37, 21.00, PZ+0.47, 5.56, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+113.28, 3.29, PZ+2.36, 3.11, 1.24, 2.58, 0.00, false);
    B(M.glassDark, PX+106.80, 0.45, PZ-7.91, 6.09, 5.09, 0.63, 0.79, false);
    B(M.signalHousing, PX+98.44, 35.20, PZ+6.34, 5.34, 2.39, 2.75, 0.00, false);
    B(M.steel, PX+110.98, 34.91, PZ+1.92, 6.44, 1.67, 3.70, 0.00, false); // cornice/trim course 1
    B(M.glassDark, PX+117.02, 3.77, PZ+3.69, 0.56, 0.70, 2.80, 1.57, false);
    B(M.signalHousing, PX+114.87, 13.28, PZ+27.91, 0.39, 3.95, 4.18, 0.79, false);
    B(M.steel, PX+118.59, 10.10, PZ-2.52, 4.69, 1.63, 1.73, 0.79, false);
    B(M.glassDark, PX+116.24, 15.13, PZ+21.80, 1.22, 2.61, 3.58, 0.79, false); // railing baluster panel 1
    B(M.signalHousing, PX+102.99, 32.68, PZ+17.59, 3.45, 4.43, 6.30, 0.00, false);
    B(M.steel, PX+101.68, 31.39, PZ+16.82, 6.01, 1.19, 4.31, 1.57, false);
    B(M.glassDark, PX+106.54, 34.55, PZ+7.71, 1.19, 4.29, 2.65, 0.39, false);
    B(M.signalHousing, PX+121.42, 21.91, PZ+14.18, 5.29, 3.15, 3.83, 0.39, false); // signage frame / fascia 1
    B(M.neonCyan, PX+121.42, 22.51, PZ+14.18, 4.76, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+115.84, 17.56, PZ+15.38, 7.98, 4.25, 4.35, 0.00, false);
    B(M.glassDark, PX+106.49, 39.52, PZ+19.51, 2.93, 4.20, 4.71, 0.00, false);
    B(M.signalHousing, PX+117.62, 35.68, PZ+2.08, 0.80, 3.97, 4.71, 0.79, true, { kind: 'solar' });
    B(M.steel, PX+100.53, 8.19, PZ+21.92, 3.30, 4.22, 3.31, 1.57, false); // cornice/trim course 2
    B(M.glassDark, PX+104.48, 18.98, PZ-0.34, 2.73, 7.73, 1.76, 0.39, false);
    B(M.signalHousing, PX+104.19, 38.08, PZ+4.87, 4.00, 3.93, 6.71, 1.57, false);
    B(M.steel, PX+121.08, 2.56, PZ+25.13, 2.12, 2.58, 1.66, 0.00, false);
    B(M.glassDark, PX+107.45, 24.54, PZ+17.63, 9.26, 0.72, 3.74, 0.00, false); // railing baluster panel 2
    B(M.signalHousing, PX+119.26, 23.87, PZ+10.53, 4.63, 4.49, 3.18, 0.00, false);
    B(M.steel, PX+100.95, 8.08, PZ+26.56, 5.72, 8.63, 0.86, 0.39, false);
    B(M.glassDark, PX+106.38, 26.80, PZ+2.59, 6.46, 2.99, 4.93, 0.79, false);
    B(M.signalHousing, PX+118.21, 33.48, PZ+25.70, 4.39, 0.56, 4.73, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+118.21, 34.08, PZ+25.70, 3.95, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+109.00, 18.45, PZ-6.32, 5.61, 3.58, 4.19, 0.00, false);
    B(M.glassDark, PX+112.86, 26.60, PZ+7.87, 2.42, 2.45, 2.43, 0.00, false);
    B(M.signalHousing, PX+119.60, 15.29, PZ+23.18, 0.94, 11.08, 6.65, 0.39, false);
    B(M.steel, PX+105.83, 28.64, PZ-5.18, 5.41, 1.06, 1.98, 1.57, false); // cornice/trim course 3
    B(M.glassDark, PX+118.88, 7.68, PZ-3.20, 2.71, 2.18, 3.28, 0.39, false);
    B(M.signalHousing, PX+100.13, 38.71, PZ+5.07, 5.02, 0.49, 5.54, 0.39, false);
    B(M.steel, PX+112.63, 20.73, PZ+20.26, 2.49, 1.53, 3.65, 0.00, false);
    B(M.glassDark, PX+114.08, 16.75, PZ+28.61, 1.86, 7.07, 1.86, 0.00, false); // railing baluster panel 3
    B(M.signalHousing, PX+99.34, 5.62, PZ-7.85, 2.70, 3.10, 1.01, 1.57, false);
    B(M.steel, PX+111.59, 37.85, PZ-6.78, 12.80, 0.84, 1.33, 0.00, false);
    B(M.glassDark, PX+119.91, 6.03, PZ+19.16, 2.25, 2.97, 6.10, 0.39, false);
    B(M.signalHousing, PX+98.97, 31.79, PZ+13.23, 6.58, 2.70, 1.17, 1.57, false); // signage frame / fascia 3
    B(M.neonCyan, PX+98.97, 32.39, PZ+13.23, 5.92, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+99.14, 3.24, PZ-1.51, 2.47, 5.50, 3.23, 1.57, false);
    B(M.glassDark, PX+108.31, 11.96, PZ+19.01, 4.37, 2.46, 2.62, 0.00, true, { kind: 'solar' });
    B(M.signalHousing, PX+119.68, 20.60, PZ-6.12, 5.82, 2.84, 3.00, 0.39, false);
    B(M.steel, PX+108.21, 32.85, PZ+22.31, 6.54, 2.82, 3.72, 0.39, false); // cornice/trim course 4
    B(M.glassDark, PX+109.81, 19.20, PZ+4.00, 6.34, 3.67, 5.00, 0.00, false);
    B(M.signalHousing, PX+108.18, 17.72, PZ+26.88, 2.32, 10.72, 1.41, 0.00, false);
    B(M.steel, PX+99.57, 14.33, PZ+3.32, 6.22, 1.29, 3.42, 0.00, false);
    B(M.glassDark, PX+118.49, 38.27, PZ+24.46, 1.07, 3.93, 5.15, 0.00, false); // railing baluster panel 4
    B(M.signalHousing, PX+99.06, 20.47, PZ+9.61, 2.21, 1.80, 6.77, 0.00, false);
    B(M.steel, PX+116.87, 9.39, PZ+21.94, 2.06, 1.07, 4.79, 1.57, false);
    B(M.glassDark, PX+102.44, 16.46, PZ-9.14, 5.36, 2.07, 1.64, 0.00, false);
    B(M.signalHousing, PX+99.29, 31.27, PZ+1.69, 0.92, 3.11, 1.51, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX+99.29, 31.87, PZ+1.69, 0.83, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+102.87, 30.06, PZ+10.70, 0.62, 1.80, 1.02, 1.57, false);
    B(M.glassDark, PX+98.61, 14.36, PZ+2.15, 3.67, 2.49, 6.57, 0.39, false);
    B(M.signalHousing, PX+101.52, 6.85, PZ-7.83, 1.87, 2.89, 4.57, 0.79, false);
    B(M.steel, PX+113.20, 20.95, PZ+9.25, 1.02, 7.18, 5.85, 1.57, false); // cornice/trim course 5
    B(M.glassDark, PX+109.40, 39.50, PZ+11.27, 2.46, 2.35, 2.81, 0.00, false);
    B(M.signalHousing, PX+107.85, 12.50, PZ+25.85, 2.96, 4.30, 2.62, 1.57, false);
    B(M.steel, PX+120.51, 16.74, PZ+1.66, 12.36, 1.96, 9.94, 0.00, false);
    B(M.glassDark, PX+108.58, 14.17, PZ+10.89, 3.81, 3.07, 5.46, 0.39, false); // railing baluster panel 5
    B(M.signalHousing, PX+103.30, 5.79, PZ+0.86, 5.93, 9.17, 2.31, 0.00, false);
    B(M.steel, PX+118.67, 27.94, PZ-3.50, 0.79, 4.14, 1.02, 1.57, false);
    B(M.glassDark, PX+113.51, 14.68, PZ-1.19, 0.74, 4.68, 3.65, 1.57, false);
    B(M.signalHousing, PX+110.53, 21.41, PZ+25.95, 0.57, 2.52, 5.76, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+110.53, 22.01, PZ+25.95, 0.51, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+119.99, 3.53, PZ+3.42, 3.84, 2.52, 4.99, 0.00, true, { kind: 'solar' });
    B(M.glassDark, PX+112.14, 6.48, PZ+12.55, 0.79, 7.64, 3.14, 0.00, false);
    B(M.signalHousing, PX+117.95, 37.26, PZ+9.59, 4.35, 2.88, 3.29, 0.00, false);
    B(M.steel, PX+119.17, 23.57, PZ+3.33, 1.59, 1.57, 10.11, 0.79, false); // cornice/trim course 6
    B(M.glassDark, PX+114.74, 18.31, PZ+4.17, 5.69, 3.70, 2.98, 0.39, false);
    B(M.signalHousing, PX+120.75, 22.79, PZ+17.75, 3.21, 1.11, 5.17, 1.57, false);
    B(M.steel, PX+115.87, 0.52, PZ+24.35, 3.14, 0.73, 3.19, 0.00, false);
    B(M.glassDark, PX+121.53, 36.19, PZ+10.43, 3.42, 2.95, 4.55, 0.00, false); // railing baluster panel 6
    B(M.signalHousing, PX+114.27, 5.87, PZ+17.23, 12.12, 1.05, 2.74, 0.39, false);
    B(M.steel, PX+110.94, 26.03, PZ-2.30, 2.37, 1.80, 3.38, 0.00, false);
    B(M.glassDark, PX+101.05, 12.16, PZ-9.46, 0.32, 3.71, 4.57, 1.57, false);
    B(M.signalHousing, PX+110.55, 39.57, PZ+20.37, 0.84, 6.55, 5.59, 0.00, false); // signage frame / fascia 6
    B(M.neonCyan, PX+110.55, 40.17, PZ+20.37, 0.76, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.steel, PX+99.25, 31.79, PZ+3.02, 2.14, 4.27, 0.81, 0.00, false);
    B(M.glassDark, PX+116.54, 4.66, PZ+26.23, 4.24, 4.69, 2.54, 0.39, false);
    B(M.signalHousing, PX+99.07, 35.86, PZ+2.72, 4.61, 3.79, 6.61, 0.79, false);
    C(M.steel, PX+104.21, 25.31, PZ-3.31, 3.40, 19.33, true); // pipe/column 0
    C(M.steel, PX+99.46, 7.96, PZ+0.15, 2.33, 3.94, false);
    C(M.steel, PX+117.00, 14.71, PZ+4.48, 2.42, 5.42, false);
    C(M.steel, PX+119.22, 33.41, PZ+3.12, 0.30, 8.22, false);
    C(M.steel, PX+100.82, 13.31, PZ+12.85, 4.17, 7.70, false);
    C(M.steel, PX+102.05, 2.43, PZ+10.38, 2.22, 4.58, false);
    C(M.steel, PX+116.96, 2.18, PZ-0.87, 0.82, 4.73, false);
    C(M.steel, PX+99.08, 33.91, PZ+13.21, 0.39, 5.83, false);
    C(M.steel, PX+113.06, 22.32, PZ+10.94, 2.29, 8.64, false); // pipe/column 8
    C(M.steel, PX+100.10, 19.72, PZ+29.34, 0.55, 5.25, false);
    C(M.steel, PX+100.99, 27.15, PZ+7.55, 0.42, 9.10, false);
    C(M.steel, PX+102.96, 21.20, PZ+10.29, 2.17, 4.99, false);
    C(M.steel, PX+115.28, 27.37, PZ+11.04, 4.76, 8.33, false);
    C(M.steel, PX+110.94, 3.89, PZ+1.68, 2.36, 5.81, false);
    C(M.steel, PX+105.29, 16.92, PZ-2.76, 1.83, 6.75, false);
    C(M.steel, PX+115.36, 12.98, PZ+15.69, 1.79, 7.99, false);
    C(M.steel, PX+99.12, 30.92, PZ+13.19, 5.44, 2.37, false); // pipe/column 16
    C(M.steel, PX+117.91, 20.05, PZ+10.10, 1.77, 4.28, false);
    C(M.steel, PX+104.43, 26.96, PZ+19.97, 0.74, 8.09, false);
    C(M.steel, PX+99.03, 27.12, PZ-0.87, 1.20, 2.69, true);
    C(M.steel, PX+104.25, 27.05, PZ+6.96, 0.63, 3.80, false);
    C(M.steel, PX+114.82, 30.51, PZ+3.49, 1.87, 0.63, false);
    C(M.steel, PX+109.80, 20.98, PZ+27.61, 2.07, 7.78, false);
    C(M.steel, PX+106.62, 22.79, PZ-5.67, 1.56, 7.88, false);
    _holo.push(S(M.winCyan, PX+119.34, 30.23, PZ+21.04, 2.08, 2.08, 2.08));
    _holo.push(S(M.winCyan, PX+102.32, 3.62, PZ+19.53, 1.50, 1.50, 1.50));
    _holo.push(S(M.winCyan, PX+110.03, 22.51, PZ-4.15, 1.80, 1.80, 1.80));
    _holo.push(S(M.winCyan, PX+107.45, 17.53, PZ-2.82, 1.62, 1.62, 1.62));
  }
  function opsAnnex() {
    // Range ops annex + dish pair � anchor offset (40,-100), 86 boxes / 30 cyls / 8 spheres.
    B(M.concrete, PX+37.14, 28.89, PZ-102.01, 0.70, 8.61, 10.48, 0.00, true, { kind: 'ops' }); // cornice/trim course 0
    B(M.pentagonWall, PX+30.46, 39.60, PZ-98.59, 6.64, 2.19, 3.98, 0.39, false);
    B(M.glassDark, PX+39.03, 22.14, PZ-96.65, 3.51, 0.94, 2.28, 0.79, false);
    B(M.concrete, PX+31.69, 35.64, PZ-101.03, 5.48, 1.00, 2.07, 0.79, false);
    B(M.pentagonWall, PX+49.50, 28.60, PZ-102.13, 5.14, 4.39, 0.37, 0.00, false); // railing baluster panel 0
    B(M.glassDark, PX+51.59, 26.22, PZ-93.27, 4.61, 0.50, 6.64, 0.39, false);
    B(M.concrete, PX+51.01, 7.89, PZ-96.09, 2.55, 1.85, 6.13, 0.00, false);
    B(M.pentagonWall, PX+27.91, 38.57, PZ-106.19, 3.91, 1.92, 1.51, 0.39, false);
    B(M.glassDark, PX+44.11, 18.07, PZ-96.75, 6.61, 3.93, 5.66, 1.57, false); // signage frame / fascia 0
    B(M.neonCyan, PX+44.11, 18.67, PZ-96.75, 5.95, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+37.17, 14.19, PZ-104.22, 6.05, 2.63, 8.13, 0.00, false);
    B(M.pentagonWall, PX+40.55, 40.28, PZ-92.64, 3.74, 7.41, 4.93, 0.00, false);
    B(M.glassDark, PX+31.77, 21.14, PZ-99.15, 5.36, 1.67, 5.58, 0.39, false);
    B(M.concrete, PX+45.85, 37.56, PZ-92.92, 2.55, 2.59, 5.63, 0.00, false); // cornice/trim course 1
    B(M.pentagonWall, PX+35.82, 21.55, PZ-92.66, 6.25, 4.71, 1.34, 0.00, false);
    B(M.glassDark, PX+36.63, 11.56, PZ-101.57, 10.16, 1.92, 4.27, 0.00, false);
    B(M.concrete, PX+33.14, 21.06, PZ-107.23, 4.48, 2.72, 6.44, 0.79, false);
    B(M.pentagonWall, PX+48.49, 22.56, PZ-100.11, 3.61, 2.34, 6.40, 0.00, false); // railing baluster panel 1
    B(M.glassDark, PX+41.91, 32.45, PZ-105.00, 4.49, 3.12, 1.73, 0.00, false);
    B(M.concrete, PX+25.24, 39.86, PZ-107.85, 4.84, 4.15, 4.24, 0.00, false);
    B(M.pentagonWall, PX+51.44, 22.93, PZ-94.18, 4.57, 3.97, 2.20, 1.57, false);
    B(M.glassDark, PX+44.78, 32.15, PZ-107.74, 6.30, 10.86, 3.71, 1.57, false); // signage frame / fascia 1
    B(M.neonCyan, PX+44.78, 32.75, PZ-107.74, 5.67, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+30.91, 8.48, PZ-107.56, 4.43, 0.35, 2.17, 1.57, false);
    B(M.pentagonWall, PX+35.64, 8.19, PZ-99.09, 6.70, 4.12, 4.73, 1.57, false);
    B(M.glassDark, PX+47.67, 9.75, PZ-92.73, 5.39, 1.34, 6.41, 1.57, true, { kind: 'ops' });
    B(M.concrete, PX+35.73, 10.64, PZ-99.09, 6.66, 1.41, 4.31, 1.57, false); // cornice/trim course 2
    B(M.pentagonWall, PX+50.81, 0.90, PZ-94.59, 3.10, 10.34, 3.95, 0.00, false);
    B(M.glassDark, PX+27.57, 6.09, PZ-101.90, 6.55, 0.59, 6.79, 0.00, false);
    B(M.concrete, PX+45.99, 20.21, PZ-94.83, 4.44, 1.04, 11.36, 0.00, false);
    B(M.pentagonWall, PX+25.35, 14.00, PZ-102.26, 6.85, 4.46, 4.38, 0.39, false); // railing baluster panel 2
    B(M.glassDark, PX+45.82, 14.91, PZ-94.78, 1.32, 0.71, 5.50, 0.00, false);
    B(M.concrete, PX+42.53, 4.08, PZ-92.39, 3.49, 2.98, 5.65, 0.00, false);
    B(M.pentagonWall, PX+44.17, 9.17, PZ-95.61, 6.11, 1.81, 5.87, 0.00, false);
    B(M.glassDark, PX+27.67, 26.01, PZ-94.96, 2.12, 0.37, 0.40, 0.00, false); // signage frame / fascia 2
    B(M.neonCyan, PX+27.67, 26.61, PZ-94.96, 1.91, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+51.05, 4.68, PZ-96.25, 1.09, 0.43, 3.08, 0.79, false);
    B(M.pentagonWall, PX+35.51, 37.83, PZ-93.31, 2.73, 4.30, 5.60, 0.79, false);
    B(M.glassDark, PX+25.43, 7.06, PZ-103.87, 12.81, 1.62, 5.81, 0.00, false);
    B(M.concrete, PX+54.78, 13.50, PZ-95.96, 4.25, 2.02, 10.92, 0.39, false); // cornice/trim course 3
    B(M.pentagonWall, PX+44.20, 19.55, PZ-102.91, 5.59, 4.41, 6.64, 0.39, false);
    B(M.glassDark, PX+33.34, 23.98, PZ-94.35, 4.22, 4.10, 5.73, 0.00, false);
    B(M.concrete, PX+54.31, 16.38, PZ-97.71, 1.29, 2.72, 4.71, 0.79, false);
    B(M.pentagonWall, PX+38.63, 12.78, PZ-97.79, 4.52, 7.18, 6.07, 0.00, false); // railing baluster panel 3
    B(M.glassDark, PX+41.72, 20.04, PZ-95.34, 0.69, 2.96, 1.98, 0.00, false);
    B(M.concrete, PX+39.67, 7.68, PZ-98.01, 8.18, 2.51, 5.73, 0.00, false);
    B(M.pentagonWall, PX+43.63, 4.30, PZ-95.74, 2.60, 1.22, 1.55, 0.79, false);
    B(M.glassDark, PX+26.58, 30.45, PZ-93.17, 6.12, 2.34, 6.20, 0.00, false); // signage frame / fascia 3
    B(M.neonCyan, PX+26.58, 31.05, PZ-93.17, 5.51, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+45.94, 37.16, PZ-95.98, 1.23, 5.31, 1.00, 0.00, false);
    B(M.pentagonWall, PX+29.12, 18.80, PZ-94.56, 1.34, 2.78, 5.49, 0.00, true, { kind: 'ops' });
    B(M.glassDark, PX+40.99, 14.32, PZ-102.78, 4.21, 2.36, 2.93, 0.00, false);
    B(M.concrete, PX+43.82, 40.19, PZ-106.95, 4.13, 2.86, 4.46, 0.00, false); // cornice/trim course 4
    B(M.pentagonWall, PX+26.43, 18.27, PZ-101.14, 8.54, 4.40, 6.01, 0.00, false);
    B(M.glassDark, PX+40.98, 10.44, PZ-94.41, 3.09, 1.52, 4.63, 0.00, false);
    B(M.concrete, PX+54.38, 0.89, PZ-99.73, 4.76, 4.22, 0.92, 0.79, false);
    B(M.pentagonWall, PX+41.38, 12.33, PZ-97.17, 2.65, 0.73, 3.11, 1.57, false); // railing baluster panel 4
    B(M.glassDark, PX+51.24, 33.59, PZ-95.12, 4.74, 1.91, 0.66, 0.00, false);
    B(M.concrete, PX+35.25, 4.91, PZ-105.53, 2.15, 0.47, 4.36, 0.00, false);
    B(M.pentagonWall, PX+45.80, 39.06, PZ-93.40, 6.49, 4.67, 1.34, 0.00, false);
    B(M.glassDark, PX+45.09, 26.46, PZ-107.06, 10.27, 0.52, 1.77, 0.79, false); // signage frame / fascia 4
    B(M.neonCyan, PX+45.09, 27.06, PZ-107.06, 9.24, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+42.04, 1.36, PZ-104.69, 5.42, 4.63, 3.99, 0.79, false);
    B(M.pentagonWall, PX+38.22, 10.21, PZ-93.80, 4.46, 1.78, 6.09, 0.00, false);
    B(M.glassDark, PX+28.22, 34.19, PZ-101.34, 4.80, 2.08, 1.43, 1.57, false);
    B(M.concrete, PX+46.14, 38.15, PZ-103.89, 3.77, 2.88, 1.17, 0.00, false); // cornice/trim course 5
    B(M.pentagonWall, PX+46.33, 4.63, PZ-93.70, 6.03, 1.87, 4.57, 0.39, false);
    B(M.glassDark, PX+32.90, 32.28, PZ-96.75, 5.74, 4.39, 2.65, 0.00, false);
    B(M.concrete, PX+48.26, 33.85, PZ-100.58, 6.93, 2.97, 9.46, 1.57, false);
    B(M.pentagonWall, PX+45.44, 13.49, PZ-104.63, 1.18, 2.65, 3.41, 0.79, false); // railing baluster panel 5
    B(M.glassDark, PX+30.35, 14.50, PZ-106.13, 0.87, 8.67, 4.39, 0.79, false);
    B(M.concrete, PX+45.92, 35.75, PZ-94.32, 1.80, 4.39, 2.78, 0.79, false);
    B(M.pentagonWall, PX+49.81, 31.20, PZ-95.61, 6.50, 4.42, 6.55, 1.57, false);
    B(M.glassDark, PX+27.79, 38.66, PZ-94.59, 0.79, 1.13, 0.83, 0.00, false); // signage frame / fascia 5
    B(M.neonCyan, PX+27.79, 39.26, PZ-94.59, 0.71, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+25.48, 37.27, PZ-101.24, 4.97, 3.38, 3.97, 0.39, true, { kind: 'ops' });
    B(M.pentagonWall, PX+34.27, 40.34, PZ-95.29, 11.36, 3.71, 1.15, 0.39, false);
    B(M.glassDark, PX+31.80, 36.67, PZ-101.65, 4.90, 2.52, 4.90, 0.39, false);
    B(M.concrete, PX+40.57, 26.73, PZ-93.87, 5.84, 4.48, 2.80, 0.00, false); // cornice/trim course 6
    B(M.pentagonWall, PX+44.60, 39.19, PZ-98.33, 1.73, 3.22, 1.59, 1.57, false);
    B(M.glassDark, PX+45.82, 22.14, PZ-98.51, 5.16, 4.23, 2.17, 1.57, false);
    B(M.concrete, PX+44.29, 7.92, PZ-96.75, 0.84, 9.70, 1.68, 1.57, false);
    B(M.pentagonWall, PX+34.74, 11.31, PZ-101.87, 1.84, 1.50, 4.74, 0.00, false); // railing baluster panel 6
    B(M.glassDark, PX+44.52, 22.31, PZ-101.52, 8.05, 2.19, 2.99, 1.57, false);
    B(M.concrete, PX+32.91, 39.89, PZ-102.03, 3.43, 2.29, 1.24, 0.39, false);
    B(M.pentagonWall, PX+34.27, 33.37, PZ-99.29, 5.45, 2.40, 6.06, 0.39, false);
    B(M.glassDark, PX+52.91, 28.67, PZ-103.42, 0.91, 5.61, 4.44, 1.57, false); // signage frame / fascia 6
    B(M.neonCyan, PX+52.91, 29.27, PZ-103.42, 0.82, 0.18, 0.18, 0, false); // glazing-bar tracer
    B(M.concrete, PX+43.50, 29.21, PZ-98.37, 3.60, 3.61, 1.77, 1.57, false);
    B(M.pentagonWall, PX+35.89, 0.86, PZ-99.18, 3.10, 1.37, 3.35, 0.79, false);
    B(M.glassDark, PX+34.22, 18.37, PZ-98.74, 6.61, 1.87, 3.65, 1.57, false);
    B(M.concrete, PX+45.45, 16.21, PZ-106.38, 13.64, 2.84, 4.43, 0.79, false); // cornice/trim course 7
    B(M.pentagonWall, PX+40.65, 31.80, PZ-94.35, 1.33, 7.41, 4.16, 0.00, false);
    C(M.steel, PX+37.78, 32.20, PZ-106.03, 5.05, 4.38, true); // pipe/column 0
    C(M.steel, PX+36.96, 8.50, PZ-103.28, 1.95, 9.24, false);
    C(M.steel, PX+54.19, 38.35, PZ-98.32, 0.40, 4.20, false);
    C(M.steel, PX+49.90, 2.34, PZ-98.53, 1.89, 1.58, false);
    C(M.steel, PX+25.16, 26.68, PZ-104.10, 4.02, 7.31, false);
    C(M.steel, PX+35.85, 17.60, PZ-96.25, 1.09, 0.99, false);
    C(M.steel, PX+46.95, 32.72, PZ-103.88, 1.25, 1.79, false);
    C(M.steel, PX+43.03, 38.16, PZ-98.86, 0.51, 6.47, false);
    C(M.steel, PX+29.58, 30.36, PZ-99.62, 5.64, 2.88, false); // pipe/column 8
    C(M.steel, PX+29.59, 23.40, PZ-106.80, 1.66, 6.66, false);
    C(M.steel, PX+46.44, 32.12, PZ-98.96, 0.93, 3.20, false);
    C(M.steel, PX+40.79, 17.87, PZ-103.22, 1.22, 4.48, false);
    C(M.steel, PX+25.82, 8.56, PZ-93.83, 1.36, 6.43, false);
    C(M.steel, PX+49.28, 36.78, PZ-107.06, 1.52, 7.76, false);
    C(M.steel, PX+37.72, 35.93, PZ-102.55, 1.63, 5.87, false);
    C(M.steel, PX+32.31, 24.99, PZ-94.82, 1.55, 8.70, false);
    C(M.steel, PX+46.86, 26.40, PZ-97.14, 4.37, 8.52, false); // pipe/column 16
    C(M.steel, PX+52.45, 25.92, PZ-106.12, 2.14, 5.93, false);
    C(M.steel, PX+30.06, 28.78, PZ-94.33, 1.76, 20.88, false);
    C(M.steel, PX+45.66, 19.37, PZ-92.55, 2.26, 7.19, true);
    C(M.steel, PX+35.96, 6.58, PZ-102.01, 0.52, 1.72, false);
    C(M.steel, PX+41.44, 8.28, PZ-101.98, 1.04, 5.67, false);
    C(M.steel, PX+54.27, 19.05, PZ-97.31, 1.55, 1.17, false);
    C(M.steel, PX+50.72, 36.62, PZ-101.60, 0.47, 3.51, false);
    C(M.steel, PX+42.60, 21.73, PZ-105.50, 5.40, 19.51, false); // pipe/column 24
    C(M.steel, PX+25.85, 9.59, PZ-99.52, 1.34, 2.71, false);
    C(M.steel, PX+45.18, 30.27, PZ-99.08, 0.74, 9.48, false);
    C(M.steel, PX+43.64, 19.12, PZ-98.15, 1.85, 4.74, false);
    C(M.steel, PX+51.22, 7.24, PZ-101.81, 0.72, 3.13, false);
    C(M.steel, PX+46.62, 31.62, PZ-105.94, 0.78, 6.67, false);
    _holo.push(S(M.winPink, PX+34.99, 31.66, PZ-105.01, 1.58, 1.58, 1.58));
    _holo.push(S(M.holoPink, PX+29.80, 12.52, PZ-99.81, 1.53, 1.53, 1.53));
    _holo.push(S(M.winPink, PX+36.61, 30.42, PZ-104.18, 0.66, 0.66, 0.66));
    _holo.push(S(M.holoPink, PX+46.44, 16.35, PZ-98.03, 1.84, 1.84, 1.84));
    _holo.push(S(M.winPink, PX+44.30, 8.32, PZ-101.05, 1.14, 1.14, 1.14));
    _holo.push(S(M.holoPink, PX+31.47, 10.67, PZ-100.72, 0.41, 0.41, 0.41));
    _holo.push(S(M.winPink, PX+48.14, 9.69, PZ-102.48, 1.13, 1.13, 1.13));
    _holo.push(S(M.holoPink, PX+37.27, 3.29, PZ-101.17, 0.45, 0.45, 0.45));
  }
  // ---- build order: L0 always, L1 detail>=1, L2 detail>=2, L3 detail>=3 ----
  padMountBase(); holdDownPosts(); flameDuctTrench(); serviceGantryA(); serviceGantryB();
  crawlerway(); controlBunker(); loxSpheres(); lh2Spheres(); pipeRackN();
  floodlightT1(); floodlightT2();
  if (D >= 1) { trenchDeflectors(); gantryBridge(); umbilicalTower(); fuelingArms(); pipeRackS();
    floodlightT3(); floodlightT4(); lightningMasts(); guardPosts(); perimFence(); waterTower(); signageRow(); }
  if (D >= 2) { tankFarmAux(); compressorHall(); powerSub(); heliumFarm(); railingsTrim(); glazingBars();
    catwalks(); fuelFarmTrim(); mastAntennae(); flareStack(); }
  if (D >= 3) { weatherStn(); fireStation(); crewQuarters(); cryoPlant(); parkingApron(); heliPad();
    dockCanal(); storageYard(); solarCanopy(); opsAnnex(); }
  // walkable decks + pad colliders (KIT surface/collider hooks).
  addSurfaceBox(PX, PY + 0.6, PZ, 46, 1.2, 46, 0, { kind: 'pad' });
  addSurfaceBox(PX, PY + 30.6, PZ - 14, 46, 1.0, 8, 0, { kind: 'bridge' });
  K(PX, PY + 6, PZ, 40, 12, 40, { kind: 'mount' });
  K(PX - 52, PY + 6, PZ + 18, 30, 14, 24, { kind: 'tank' });
  K(PX + 52, PY + 6, PZ + 18, 30, 14, 24, { kind: 'tank' });
  // per-frame: beacon blink + holo flicker (dynMat-free: visibility only, matrices stay frozen).
  animated.push((t) => { const s = (t % 1.4) < 0.8; for (let i = 0; i < _beacons.length; i++) _beacons[i].isVisible = s; });
  animated.push((t, dt) => { const s = (t % 2.7) < 2.4; for (let i = 0; i < _holo.length; i++) _holo[i].isVisible = s; });
  // ---- Iconic capstone: Exodus memorial wall + orbital tether mast (anchors city-builder holo ship) ----
  B(M.marbleDark, PX, 0.55, PZ + 28, 26, 1.15, 0.85, 0, true, { kind: 'memorial' });
  B(M.marble, PX, 1.05, PZ + 28, 24, 0.35, 0.6, 0, false);
  B(M.holoBlue, PX, 1.45, PZ + 28.22, 16, 1.7, 0.14, 0, false);
  B(M.neonCyan, PX - 6.5, 1.45, PZ + 28.26, 2.8, 0.24, 0.08, 0, false);
  B(M.neonCyan, PX + 6.5, 1.45, PZ + 28.26, 2.8, 0.24, 0.08, 0, false);
  B(M.neonGold, PX, 1.48, PZ + 28.26, 5.0, 0.28, 0.08, 0, false);
  addSurfaceBox(PX, 0.08, PZ + 26, 20, 0.18, 7, 0, { kind: 'plaza' });
  C(M.steel, PX, 48, PZ - 6, 1.35, 96, false);
  C(M.neonCyan, PX, 48, PZ - 6, 1.55, 96, false);
  for (let i = 0; i < 9; i++) {
    const ty = 14 + i * 9;
    B(M.neonOrange, PX, ty, PZ - 6, 0.4, 0.4, 0.4, 0, false);
    _beacons.push(S(M.lampGlow, PX, ty + 0.55, PZ - 6, 0.95, 0.95, 0.95));
  }
  B(M.neonGold, PX, 97, PZ - 6, 2.8, 0.55, 2.8, 0, false);
  _holo.push(S(M.holoBlue, PX, 26, PZ, 5.5, 5.5, 5.5));
  B(M.neonPink, PX, 32, PZ + 6, 8, 0.22, 0.22, 0, false);
  B(M.neonPink, PX, 32, PZ - 18, 8, 0.22, 0.22, 0, false);
  return { pad: 420, anchorX: PX, anchorZ: PZ, detail: D, boxes: stats.boxes, cyls: stats.cyls, spheres: stats.spheres, colliders: stats.colliders };
}
