import random, math
rng = random.Random(774411)
L = []
def E(s): L.append(s)
def f(x): return f"{x:.2f}"
seq = [0]
def tag(prefix):
    seq[0] += 1
    return f"{prefix}-{seq[0]:04d}"
def box(mat,x,y,z,w,h,d,heavy=False,comment='',collide=False,meta=None,rot=0):
    tail = ""
    if rot or collide or meta:
        tail = f", {rot}, {'true' if collide else 'false'}"
        if meta: tail += f", {meta}"
    call = f"addBox(M.{mat}, {f(x)}, {f(y)}, {f(z)}, {f(w)}, {f(h)}, {f(d)}{tail})"
    if heavy: call = f"H({call})"
    E(f"  {call}; // {tag('US')} {comment}")
def cyl(mat,x,y,z,diam,h,heavy=False,comment='',collide=False,meta=None):
    tail = f", {'true' if collide else 'false'}" if (collide or meta) else ""
    if meta: tail += f", {meta}"
    call = f"addCyl(M.{mat}, {f(x)}, {f(y)}, {f(z)}, {f(diam)}, {f(h)}{tail})"
    if heavy: call = f"H({call})"
    E(f"  {call}; // {tag('US')} {comment}")
def sph(mat,x,y,z,sx,sy,sz,heavy=False,comment=''):
    call = f"addSphere(M.{mat}, {f(x)}, {f(y)}, {f(z)}, {f(sx)}, {f(sy)}, {f(sz)})"
    if heavy: call = f"H({call})"
    E(f"  {call}; // {tag('US')} {comment}")

E("// GraveGain 3dD - Union Station megadetail (generated, deterministic seed 774411).")
E("// KIT contract: entry buildUnionStation(api) takes the applyHyperDensity api object;")
E("// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,")
E("// unpickable, chunk-registered); repeats via instancing; seeded rand() stream only;")
E("// per-frame work pushed into animated[]; DETAIL flag gates heavy trim at build + runtime.")
E("export function buildUnionStation(api) {")
E("  const { scene, BABYLON, M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,")
E("    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,")
E("    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,")
E("    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;")
E("  const R = () => rand();")
E("  const DETAIL = (api && typeof api.detail === 'number') ? api.detail : 3;")
E("  const heavyDetail = [];")
E("  const H = (m) => { heavyDetail.push(m); return m; };")
E("  const stats = { headhouse: 0, shed: 0, platforms: 0, guideways: 0, plaza: 0 };")
UX, UZ = 210.0, -250.0
SHX, SHZ = UX, UZ-60.0
PLX, PLZ = UX, UZ+110.0
E("  const flicker = [];")
E("  function skip(x, z) { return isWaterAt(x, z).inWater || isPointInAnyCircle(x, z); }")
E("  const UX = 210.0, UZ = -250.0;")
E("  if (!skip(UX, UZ)) {")
E("")
E("  // ================= A. HEADHOUSE (arch facade + clock + columns) ================")

# ---- A1. plinth steps + base block ----
for i in range(6):
    w = 150.0 - 3.0*i
    box('sidewalk' if i % 2 == 0 else 'capitolPlaza', UX, 0.20+0.30*i, UZ+46.0-1.5*i, w, 0.30, 14.0-2.0*i, comment=f"headhouse-plinth-step-{i} tread")
box('marble', UX, 4.60, UZ+30.0, 132.0, 7.0, 26.0, collide=True, meta="{ kind: 'civic', vaultable: false }", comment="headhouse-main-block mass")
box('marbleDark', UX, 8.40, UZ+30.0, 134.0, 0.9, 28.0, comment="headhouse-main-block cap-cornice")
box('marbleDark', UX, 1.60, UZ+30.0, 134.0, 0.9, 28.0, comment="headhouse-main-block base-cornice")
for i in range(8):
    box('marbleDark', UX, 2.60+0.75*i, UZ+43.10, 132.0, 0.28, 0.25, heavy=True, comment=f"headhouse-rustication-band-{i} groove")
# ---- A2. portico columns: 10 across facade ----
for ci in range(10):
    x = UX-58.5+ci*13.0
    cyl('marbleDark', x, 1.55, UZ+46.0, 3.4, 1.1, comment=f"portico-col-{ci:02d} plinth")
    cyl('marble', x, 2.35, UZ+46.0, 2.8, 0.9, comment=f"portico-col-{ci:02d} base-torus")
    cyl('marble', x, 8.60, UZ+46.0, 2.1, 11.6, comment=f"portico-col-{ci:02d} shaft-fluted")
    cyl('marbleDark', x, 14.70, UZ+46.0, 2.4, 0.7, heavy=True, comment=f"portico-col-{ci:02d} neck-ring")
    box('marble', x, 15.65, UZ+46.0, 3.1, 1.2, 3.1, comment=f"portico-col-{ci:02d} capital-echinus")
    box('marbleDark', x, 16.55, UZ+46.0, 3.5, 0.6, 3.5, comment=f"portico-col-{ci:02d} abacus")
for bi in range(9):
    x = UX-52.0+bi*13.0
    box('marble', x, 18.10, UZ+46.0, 13.6, 2.2, 4.0, comment=f"portico-architrave-bay-{bi:02d}")
    box('winGold', x, 19.45, UZ+48.10, 13.6, 0.6, 0.22, heavy=True, comment=f"portico-frieze-gilt-bay-{bi:02d}")
    box('marbleDark', x, 20.30, UZ+46.0, 14.4, 0.9, 4.8, comment=f"portico-cornice-bay-{bi:02d}")
    box('neonCyan', x, 20.95, UZ+46.0, 14.4, 0.22, 0.22, heavy=True, comment=f"portico-cornice-light-bay-{bi:02d}")
# ---- A3. central triumphal arch ----
box('marble', UX-9.5, 7.0, UZ+44.0, 7.0, 12.0, 6.0, collide=True, meta="{ kind: 'civic' }", comment="arch-pier-W mass")
box('marble', UX+9.5, 7.0, UZ+44.0, 7.0, 12.0, 6.0, collide=True, meta="{ kind: 'civic' }", comment="arch-pier-E mass")
for vi in range(15):
    a = math.pi*(vi/14.0)
    vx = UX+math.cos(a)*9.5
    vy = 13.0+math.sin(a)*9.5
    box('marbleDark', vx, vy, UZ+44.0, 2.2, 2.2, 6.2, heavy=True, comment=f"arch-voussoir-{vi:02d} ring-stone")
box('neonGold', UX, 23.60, UZ+44.0, 2.4, 3.0, 6.4, comment="arch-keystone-gilt")
box('marbleDark', UX, 24.90, UZ+44.0, 22.0, 1.0, 6.6, comment="arch-archivolt-cap")
box('marble', UX-9.5, 13.60, UZ+44.0, 7.4, 1.0, 6.4, comment="arch-impost-W")
box('marble', UX+9.5, 13.60, UZ+44.0, 7.4, 1.0, 6.4, comment="arch-impost-E")
box('holoBlue', UX, 9.00, UZ+44.0, 11.0, 7.0, 0.30, comment="arch-tympanum-holo")
box('glassDark', UX-4.0, 4.60, UZ+44.0, 4.6, 7.2, 0.30, comment="arch-door-leaf-W")
box('glassDark', UX+4.0, 4.60, UZ+44.0, 4.6, 7.2, 0.30, comment="arch-door-leaf-E")
box('steel', UX, 4.60, UZ+44.0, 0.5, 7.2, 0.5, comment="arch-door-mullion")
box('winGold', UX, 9.40, UZ+44.30, 12.0, 1.4, 0.20, heavy=True, comment="arch-transom-gilt")
# ---- A4. facade window bays with glazing bars (14 bays) ----
for wi in range(14):
    x = UX-58.5+wi*9.0
    if abs(x-UX) < 12.0: continue
    box('marbleDark', x, 3.30, UZ+43.15, 4.4, 0.5, 0.5, comment=f"facade-win-{wi:02d} sill")
    box('marble', x, 9.90, UZ+43.15, 4.8, 0.6, 0.6, comment=f"facade-win-{wi:02d} lintel")
    box('glassDark', x, 6.60, UZ+43.10, 3.6, 5.6, 0.25, comment=f"facade-win-{wi:02d} glazing")
    box('steel', x, 6.60, UZ+43.30, 0.28, 5.6, 0.20, heavy=True, comment=f"facade-win-{wi:02d} mullion-V")
    box('steel', x, 6.60, UZ+43.30, 3.6, 0.28, 0.20, heavy=True, comment=f"facade-win-{wi:02d} transom-H")
    box('winCyan', x, 6.60, UZ+42.95, 3.2, 1.2, 0.18, heavy=True, comment=f"facade-win-{wi:02d} glow-band")
E("  if (DETAIL >= 2) {")
for wi in range(14):
    x = UX-58.5+wi*9.0
    if abs(x-UX) < 12.0: continue
    for g in range(3):
        box('steel', x-1.2+g*1.2, 6.60, UZ+43.30, 0.16, 5.6, 0.16, heavy=True, comment=f"facade-glazingbar-{wi:02d}-{g} fine")
    for g in range(4):
        box('steel', x, 4.4+g*1.45, UZ+43.30, 3.6, 0.14, 0.14, heavy=True, comment=f"facade-glazingrail-{wi:02d}-{g} fine")
E("  }")
# ---- A5. attic story + cornice dentils + balustrade ----
box('marble', UX, 22.60, UZ+30.0, 120.0, 4.4, 24.0, comment="headhouse-attic mass")
box('marbleDark', UX, 25.10, UZ+30.0, 122.0, 0.8, 26.0, comment="headhouse-attic-cornice")
for di in range(60):
    x = UX-59.0+di*2.0
    box('marbleDark', x, 25.80, UZ+42.20, 0.9, 0.7, 0.9, heavy=True, comment=f"attic-dentil-{di:02d} tooth")
box('marble', UX, 27.20, UZ+42.20, 122.0, 0.5, 1.0, comment="attic-balustrade-rail")
for bi in range(40):
    x = UX-58.5+bi*3.0
    box('marble', x, 26.40, UZ+42.20, 0.4, 1.2, 0.4, heavy=True, comment=f"attic-baluster-{bi:02d}")
# ---- A6. inscription frieze letters UNION STATION ----
word = "UNIONSTATION"
for li, ch in enumerate(word):
    x = UX-33.0+li*6.0
    box('neonGold', x, 21.20, UZ+42.45, 3.4, 2.0, 0.35, heavy=True, comment=f"frieze-letter-{ch}-{li:02d} gilt-face")
    box('marbleDark', x, 21.20, UZ+42.20, 3.8, 2.4, 0.25, comment=f"frieze-letter-{ch}-{li:02d} plaque-back")
    box('steel', x, 22.50, UZ+42.45, 3.8, 0.25, 0.30, heavy=True, comment=f"frieze-letter-{ch}-{li:02d} cap-trim")
# ---- A7. clock tower ----
box('marble', UX, 30.0, UZ+30.0, 20.0, 10.0, 20.0, collide=True, meta="{ kind: 'civic' }", comment="clocktower-base mass")
box('marbleDark', UX, 35.4, UZ+30.0, 22.0, 0.9, 22.0, comment="clocktower-base-cornice")
for ti in range(6):
    w = 18.0-1.2*ti
    y = 36.5+ti*5.2
    box('marble' if ti % 2 == 0 else 'marbleDark', UX, y, UZ+30.0, w, 4.8, w, comment=f"clocktower-shaft-tier-{ti} setback")
    box('winGold', UX, y, UZ+30.0+w/2+0.12, w*0.5, 1.6, 0.22, heavy=True, comment=f"clocktower-shaft-slit-S-{ti}")
    box('winGold', UX, y, UZ+30.0-w/2-0.12, w*0.5, 1.6, 0.22, heavy=True, comment=f"clocktower-shaft-slit-N-{ti}")
box('marbleDark', UX, 68.40, UZ+30.0, 13.0, 1.0, 13.0, comment="clocktower-belfry-floor")
for c, (ox, oz) in enumerate([(5.5, 5.5), (5.5, -5.5), (-5.5, 5.5), (-5.5, -5.5)]):
    cyl('marble', UX+ox, 72.0, UZ+30.0+oz, 1.6, 7.0, comment=f"belfry-pier-{c} corner")
    box('marbleDark', UX+ox, 75.90, UZ+30.0+oz, 2.2, 0.8, 2.2, comment=f"belfry-pier-{c} cap")
box('marbleDark', UX, 76.60, UZ+30.0, 14.0, 1.0, 14.0, comment="belfry-entablature")
for di in range(4):
    box('neonCyan', UX-7.2+di*4.8, 77.30, UZ+30.0+7.05, 3.6, 0.5, 0.20, heavy=True, comment=f"belfry-frieze-light-S-{di}")
for si in range(8):
    w = 12.0-1.3*si
    box('marble', UX, 77.6+si*1.15, UZ+30.0, w, 1.1, w, comment=f"clocktower-dome-slab-{si}")
box('neonGold', UX, 87.30, UZ+30.0, 1.8, 1.8, 1.8, comment="clocktower-finial-orb")
cyl('steel', UX, 89.0, UZ+30.0, 0.5, 2.6, comment="clocktower-flagmast")
box('neonPink', UX+1.6, 89.6, UZ+30.0, 2.8, 1.6, 0.12, heavy=True, comment="clocktower-pennant")
# clock dials on 4 faces + animated hands
for fi, (dx, dz, ww, dd) in enumerate([(0, 7.35, 8.0, 0.3), (0, -7.35, 8.0, 0.3), (7.35, 0, 0.3, 8.0), (-7.35, 0, 0.3, 8.0)]):
    box('capitolPlaza', UX+dx, 62.0, UZ+30.0+dz, ww if ww > 1 else 0.6, 8.0, dd if dd > 1 else 0.6, comment=f"clock-dial-face-{fi}")
    box('steel', UX+dx, 62.0, UZ+30.0+dz, (ww+0.6) if ww > 1 else 0.8, 8.6, (dd+0.6) if dd > 1 else 0.8, heavy=True, comment=f"clock-dial-bezel-{fi}")
    box('lampGlow', UX+dx, 62.0, UZ+30.0+dz, (ww*0.7) if ww > 1 else 0.4, 5.6, (dd*0.7) if dd > 1 else 0.4, heavy=True, comment=f"clock-dial-glow-{fi}")
for ni in range(12):
    a = math.pi*2*ni/12
    box('steel', UX+math.cos(a)*3.0, 62.0+math.sin(a)*3.0, UZ+30.0+7.55, 0.5, 0.5, 0.18, heavy=True, comment=f"clock-numeral-S-{ni:02d}")
    box('steel', UX+math.cos(a)*3.0, 62.0+math.sin(a)*3.0, UZ+30.0-7.55, 0.5, 0.5, 0.18, heavy=True, comment=f"clock-numeral-N-{ni:02d}")
E("  const clockNode = new BABYLON.TransformNode('us-clock', scene);")
E(f"  clockNode.position.set({f(UX)}, 62.00, {f(UZ+30.0+7.80)});")
E("  const clockMin = addDynBox(M.steel, clockNode, 0, 1.6, 0, 0.35, 3.4, 0.20); // US minute-hand")
E("  const clockHr = addDynBox(M.neonGold, clockNode, 0, -1.0, 0, 0.45, 2.2, 0.20); // US hour-hand")
E("  addDynCyl(M.marbleDark, clockNode, 0, 0, -0.25, 1.2, 0.5); // US clock-hub")
E("  animated.push((t) => { const a = t * 0.05; clockMin.position.y = Math.cos(a) * 1.6; clockMin.position.x = Math.sin(a) * 1.6; clockMin.rotation.z = -a; const b = t * 0.004; clockHr.position.y = Math.cos(b) * 1.0; clockHr.position.x = Math.sin(b) * 1.0; clockHr.rotation.z = -b; });")
# ---- A8. side wings + pavilions ----
for side, sx in [('W', UX-78.0), ('E', UX+78.0)]:
    box('marble', sx, 3.80, UZ+30.0, 26.0, 6.0, 24.0, collide=True, meta="{ kind: 'civic' }", comment=f"wing-{side} mass")
    box('marbleDark', sx, 7.10, UZ+30.0, 28.0, 0.8, 26.0, comment=f"wing-{side} cornice")
    box('marble', sx, 8.60, UZ+30.0, 24.0, 2.4, 22.0, comment=f"wing-{side} parapet")
    box('neonCyan', sx, 7.70, UZ+30.0+13.05, 24.0, 0.25, 0.20, heavy=True, comment=f"wing-{side} cornice-light")
    for wi in range(5):
        x = sx-10.0+wi*5.0
        box('glassDark', x, 4.20, UZ+30.0+12.10, 3.0, 4.4, 0.25, comment=f"wing-{side}-win-{wi} glazing")
        box('steel', x, 4.20, UZ+30.0+12.25, 0.22, 4.4, 0.16, heavy=True, comment=f"wing-{side}-win-{wi} mullion")
        box('marbleDark', x, 2.10, UZ+30.0+12.10, 3.4, 0.4, 0.4, comment=f"wing-{side}-win-{wi} sill")
        box('marble', x, 6.60, UZ+30.0+12.10, 3.4, 0.5, 0.5, comment=f"wing-{side}-win-{wi} lintel")
    box('holoPink', sx, 5.00, UZ+30.0+12.35, 10.0, 2.2, 0.20, heavy=True, comment=f"wing-{side} holo-sign")
    box('steel', sx, 6.50, UZ+30.0+12.35, 10.6, 0.25, 0.25, heavy=True, comment=f"wing-{side} sign-frame-top")
    box('steel', sx, 3.50, UZ+30.0+12.35, 10.6, 0.25, 0.25, heavy=True, comment=f"wing-{side} sign-frame-bottom")
# ---- A9. statues, lanterns, flags, entry signage ----
for si, sx in enumerate([UX-40.0, UX-24.0, UX+24.0, UX+40.0]):
    box('marbleDark', sx, 1.0, UZ+52.0, 3.0, 2.0, 3.0, comment=f"statue-pedestal-{si}")
    cyl('marble', sx, 3.40, UZ+52.0, 1.4, 2.8, comment=f"statue-torso-{si}")
    sph('marble', sx, 5.30, UZ+52.0, 1.5, 1.7, 1.5, heavy=True, comment=f"statue-head-{si}")
    box('neonGold', sx, 6.50, UZ+52.0, 2.0, 0.3, 0.3, heavy=True, comment=f"statue-wreath-{si}")
for li in range(6):
    x = UX-45.0+li*18.0
    cyl('steel', x, 2.20, UZ+56.0, 0.5, 4.4, comment=f"entry-lantern-{li} post")
    box('steel', x, 4.60, UZ+56.0, 1.2, 1.0, 1.2, heavy=True, comment=f"entry-lantern-{li} cage")
    sph('lampGlow', x, 4.60, UZ+56.0, 1.0, 1.0, 1.0, heavy=True, comment=f"entry-lantern-{li} globe")
    box('marbleDark', x, 0.30, UZ+56.0, 1.0, 0.6, 1.0, comment=f"entry-lantern-{li} base")
for fi in range(3):
    x = UX-20.0+fi*20.0
    cyl('steel', x, 6.0, UZ+60.0, 0.35, 12.0, comment=f"flag-pole-{fi}")
    box('neonCyan' if fi == 0 else ('neonPink' if fi == 1 else 'neonGold'), x+1.4, 10.6, UZ+60.0, 2.6, 1.5, 0.12, heavy=True, comment=f"flag-cloth-{fi}")
for gi in range(6):
    x = UX-50.0+gi*20.0
    box('steel', x-2.2, 3.40, UZ+49.0, 0.35, 3.4, 0.35, comment=f"gate-sign-post-{gi} L")
    box('steel', x+2.2, 3.40, UZ+49.0, 0.35, 3.4, 0.35, comment=f"gate-sign-post-{gi} R")
    box('holoBlue', x, 4.20, UZ+49.0, 5.0, 2.0, 0.18, comment=f"gate-sign-panel-{gi} holo")
    box('neonCyan', x, 5.45, UZ+49.0, 5.4, 0.28, 0.28, heavy=True, comment=f"gate-sign-header-{gi}")
    box('marbleDark', x, 1.30, UZ+49.0, 5.2, 0.5, 0.8, comment=f"gate-sign-base-{gi}")
E("  stats.headhouse = 1;")
E("")
E("  // ================= B. TRAIN SHED (vault + trusses + glazing) ================")
SHX, SHZ = UX, UZ-60.0
# ---- B1. side walls with pilasters + clerestory ----
for side, wx in [('W', SHX-46.0), ('E', SHX+46.0)]:
    box('brickNeo', wx, 5.0, SHZ, 3.0, 10.0, 150.0, collide=True, meta="{ kind: 'shed_wall' }", comment=f"shed-sidewall-{side} mass")
    box('concrete', wx, 10.40, SHZ, 3.6, 0.9, 152.0, comment=f"shed-sidewall-{side} cornice")
    box('concrete', wx, 0.60, SHZ, 4.0, 1.2, 152.0, comment=f"shed-sidewall-{side} footing")
    for pi in range(12):
        z = SHZ-69.0+pi*12.545
        box('marbleDark', wx, 5.0, z, 3.8, 10.0, 1.6, comment=f"shed-pilaster-{side}-{pi:02d}")
        box('marble', wx, 10.30, z, 4.0, 0.6, 1.8, comment=f"shed-pilaster-{side}-{pi:02d} capital")
        box('winCyan', wx, 7.60, z+2.6, 0.30, 3.4, 3.2, heavy=True, comment=f"shed-clerestory-{side}-{pi:02d} glass")
        box('steel', wx, 7.60, z+2.6, 0.22, 3.4, 0.24, heavy=True, comment=f"shed-clerestory-{side}-{pi:02d} mullion")
        box('marbleDark', wx, 5.70, z+2.6, 0.35, 0.4, 3.6, comment=f"shed-clerestory-{side}-{pi:02d} sill")
    for gi in range(11):
        z = SHZ-62.7+gi*12.545
        box('glassDark', wx, 4.20, z, 0.30, 5.2, 8.0, comment=f"shed-wallglass-{side}-{gi:02d}")
        box('steel', wx, 4.20, z, 0.22, 5.2, 0.24, heavy=True, comment=f"shed-wallglass-{side}-{gi:02d} mullion")
        box('winGold', wx, 7.20, z, 0.25, 0.8, 8.0, heavy=True, comment=f"shed-wallglass-{side}-{gi:02d} transom-gilt")
# ---- B2. barrel vault stepped slabs ----
for si in range(9):
    off = si*5.4
    y = 11.0+si*1.55
    w = 92.0-si*9.6
    box('steel', SHX-off, y, SHZ, 6.0, 0.7, 150.0, comment=f"shed-vault-W-{si} step-slab")
    box('steel', SHX+off, y, SHZ, 6.0, 0.7, 150.0, comment=f"shed-vault-E-{si} step-slab")
    box('glassDark', SHX-off, y+0.45, SHZ, 4.6, 0.25, 150.0, heavy=True, comment=f"shed-vault-W-{si} skylight-strip")
    box('glassDark', SHX+off, y+0.45, SHZ, 4.6, 0.25, 150.0, heavy=True, comment=f"shed-vault-E-{si} skylight-strip")
box('marbleDark', SHX, 25.60, SHZ, 8.0, 1.2, 152.0, comment="shed-ridge-spine")
box('neonCyan', SHX, 26.40, SHZ, 8.2, 0.25, 152.0, heavy=True, comment="shed-ridge-light")
box('steel', SHX-4.6, 25.0, SHZ, 0.5, 1.6, 152.0, comment="shed-ridge-gutter-W")
box('steel', SHX+4.6, 25.0, SHZ, 0.5, 1.6, 152.0, comment="shed-ridge-gutter-E")
# ---- B3. truss ribs ----
for ti in range(10):
    z = SHZ-67.5+ti*15.0
    for k in range(7):
        off = k*6.6
        y = 11.6+k*1.75
        box('signalHousing', SHX-off, y, z, 1.0, 1.0, 1.2, comment=f"shed-truss-{ti:02d}-W-{k} chord")
        box('signalHousing', SHX+off, y, z, 1.0, 1.0, 1.2, comment=f"shed-truss-{ti:02d}-E-{k} chord")
        if k < 6:
            box('steel', SHX-off-3.1, y+0.9, z, 0.5, 2.4, 0.5, heavy=True, comment=f"shed-truss-{ti:02d}-W-{k} diagonal")
            box('steel', SHX+off+3.1, y+0.9, z, 0.5, 2.4, 0.5, heavy=True, comment=f"shed-truss-{ti:02d}-E-{k} diagonal")
    box('neonGold', SHX, 24.60, z, 2.0, 0.6, 1.4, heavy=True, comment=f"shed-truss-{ti:02d} crown-plate")
# ---- B4. end walls with arched glazing ----
for end, ez in [('S', SHZ+75.0), ('N', SHZ-75.0)]:
    box('brickNeo', SHX, 5.0, ez, 92.0, 10.0, 2.5, collide=True, meta="{ kind: 'shed_end' }", comment=f"shed-endwall-{end} mass")
    for vi in range(13):
        a = math.pi*(vi/12.0)
        vx = SHX+math.cos(a)*34.0
        vy = 10.0+math.sin(a)*13.0
        box('marbleDark', vx, vy, ez, 2.4, 2.4, 2.8, heavy=True, comment=f"shed-endarch-{end}-{vi:02d} voussoir")
    box('neonGold', SHX, 23.80, ez, 2.6, 3.0, 3.0, comment=f"shed-endarch-{end} keystone")
    for gc in range(8):
        x = SHX-35.0+gc*10.0
        box('glassDark', x, 12.0, ez, 7.0, 12.0, 0.30, comment=f"shed-endglass-{end}-{gc} light")
        box('steel', x, 12.0, ez+0.2, 0.30, 12.0, 0.24, heavy=True, comment=f"shed-endglass-{end}-{gc} mullion")
    box('holoBlue', SHX, 6.0, ez+0.35, 30.0, 3.0, 0.25, heavy=True, comment=f"shed-endwall-{end} holo-board")
    box('marbleDark', SHX, 2.40, ez, 40.0, 1.2, 3.0, comment=f"shed-endwall-{end}portal-sill")
E("  if (DETAIL >= 2) {")
for gc in range(8):
    for gr in range(5):
        for end, ez in [('S', SHZ+75.0), ('N', SHZ-75.0)]:
            x = SHX-35.0+gc*10.0
            box('steel', x, 7.0+gr*2.4, ez+0.2, 7.0, 0.16, 0.16, heavy=True, comment=f"shed-endglass-rail-{end}-{gc}-{gr} fine")
E("  }")
# ---- B5. vents + gutters + downspouts ----
for vi in range(6):
    z = SHZ-60.0+vi*24.0
    cyl('steel', SHX, 26.60, z, 1.6, 2.0, heavy=True, comment=f"shed-vent-{vi} stack")
    sph('steel', SHX, 27.80, z, 2.0, 1.0, 2.0, heavy=True, comment=f"shed-vent-{vi} cap")
    box('concrete', SHX, 25.90, z, 2.4, 0.4, 2.4, comment=f"shed-vent-{vi} curb")
for di in range(8):
    z = SHZ-63.0+di*18.0
    box('steel', SHX-47.5, 5.0, z, 0.6, 10.0, 0.6, comment=f"shed-downspout-W-{di}")
    box('steel', SHX+47.5, 5.0, z, 0.6, 10.0, 0.6, comment=f"shed-downspout-E-{di}")
E("  stats.shed = 1;")
E("")
E("  // ================= C. PLATFORM CANOPIES (4 islands) ================")
for pi in range(4):
    px = SHX-33.0+pi*22.0
    pz = SHZ-10.0
    box('concrete', px, 0.50, pz, 14.0, 1.0, 120.0, collide=True, meta="{ kind: 'platform' }", comment=f"platform-P{pi} deck")
    box('capitolPlaza', px, 1.05, pz, 14.4, 0.15, 120.0, comment=f"platform-P{pi} surface")
    for ei in range(6):
        z = pz-50.0+ei*20.0
        box('neonGold', px-6.6, 1.15, z, 0.8, 0.10, 18.0, heavy=True, comment=f"platform-P{pi}-tactile-W-{ei}")
        box('neonGold', px+6.6, 1.15, z, 0.8, 0.10, 18.0, heavy=True, comment=f"platform-P{pi}-tactile-E-{ei}")
    for ci in range(8):
        z = pz-52.5+ci*15.0
        cyl('steel', px, 3.60, z, 0.9, 5.2, comment=f"platform-P{pi}-col-{ci:02d} post")
        box('steel', px, 1.30, z, 1.4, 0.5, 1.4, comment=f"platform-P{pi}-col-{ci:02d} base")
        box('steel', px, 6.30, z, 1.6, 0.4, 1.6, comment=f"platform-P{pi}-col-{ci:02d} capital")
    box('glassDark', px, 7.10, pz, 16.0, 0.35, 122.0, comment=f"platform-P{pi} canopy-slab")
    box('steel', px, 7.45, pz, 16.4, 0.25, 122.0, comment=f"platform-P{pi} canopy-cap")
    box('neonCyan', px, 6.85, pz, 15.6, 0.15, 121.0, heavy=True, comment=f"platform-P{pi} canopy-soffit-light")
    for ri in range(10):
        z = pz-54.0+ri*12.0
        box('steel', px, 6.70, z, 15.0, 0.30, 0.5, heavy=True, comment=f"platform-P{pi}-rafter-{ri:02d}")
    box('marbleDark', px, 7.10, pz+61.20, 16.4, 1.2, 0.6, comment=f"platform-P{pi} endcap-S")
    box('marbleDark', px, 7.10, pz-61.20, 16.4, 1.2, 0.6, comment=f"platform-P{pi} endcap-N")
    for di in range(4):
        z = pz-45.0+di*30.0
        box('steel', px-7.2, 3.60, z, 0.35, 5.2, 0.35, comment=f"platform-P{pi}-downspout-W-{di}")
        box('steel', px+7.2, 3.60, z, 0.35, 5.2, 0.35, comment=f"platform-P{pi}-downspout-E-{di}")
    for si in range(3):
        z = pz-30.0+si*30.0
        box('steel', px-1.2, 5.40, z, 0.25, 1.6, 0.25, comment=f"platform-P{pi}-hangrod-L-{si}")
        box('steel', px+1.2, 5.40, z, 0.25, 1.6, 0.25, comment=f"platform-P{pi}-hangrod-R-{si}")
        box('holoBlue', px, 4.40, z, 4.6, 1.8, 0.18, comment=f"platform-P{pi}-hangsign-{si} board")
        box('neonCyan', px, 5.45, z, 5.0, 0.25, 0.25, heavy=True, comment=f"platform-P{pi}-hangsign-{si} header")
        box('steel', px, 3.40, z, 5.0, 0.20, 0.22, heavy=True, comment=f"platform-P{pi}-hangsign-{si} footer")
    for bi in range(4):
        z = pz-40.0+bi*26.0
        box('trunk', px-3.0, 1.60, z, 3.4, 0.25, 1.2, comment=f"platform-P{pi}-bench-{bi} seat")
        box('trunk', px-3.0, 2.30, z-0.55, 3.4, 1.1, 0.20, comment=f"platform-P{pi}-bench-{bi} back")
        box('steel', px-4.2, 1.30, z, 0.3, 0.6, 1.0, comment=f"platform-P{pi}-bench-{bi} leg-L")
        box('steel', px-1.8, 1.30, z, 0.3, 0.6, 1.0, comment=f"platform-P{pi}-bench-{bi} leg-R")
    for li in range(4):
        z = pz-45.0+li*30.0
        cyl('steel', px+5.4, 2.80, z, 0.30, 3.6, comment=f"platform-P{pi}-lamp-{li} post")
        sph('lampGlow', px+5.4, 4.80, z, 0.8, 0.8, 0.8, heavy=True, comment=f"platform-P{pi}-lamp-{li} globe")
        box('steel', px+5.4, 1.20, z, 0.6, 0.5, 0.6, comment=f"platform-P{pi}-lamp-{li} base")
E("  if (DETAIL >= 1) {")
for pi in range(4):
    px = SHX-33.0+pi*22.0
    pz = SHZ-10.0
    for vi in range(6):
        z = pz-50.0+vi*20.0
        box('steel', px, 6.70, z, 15.0, 0.18, 0.18, heavy=True, comment=f"platform-P{pi}-purlin-{vi} fine")
    for si in range(3):
        z = pz-30.0+si*30.0
        box('winGold', px-1.5, 4.40, z+0.12, 1.2, 1.2, 0.10, heavy=True, comment=f"platform-P{pi}-sign-glyph-L-{si}")
        box('winGold', px+1.5, 4.40, z+0.12, 1.2, 1.2, 0.10, heavy=True, comment=f"platform-P{pi}-sign-glyph-R-{si}")
E("  }")
E("  stats.platforms = 4;")
E("")
E("  // ================= D. MAG-RAIL GUIDEWAYS (2 elevated lines) ================")
for li, gz in [(0, SHZ-110.0), (1, SHZ-128.0)]:
    box('concrete', SHX, 7.60, gz, 340.0, 1.6, 7.0, collide=True, meta="{ kind: 'guideway' }", comment=f"guideway-G{li} box-girder")
    box('steel', SHX, 8.60, gz, 340.0, 0.30, 7.6, comment=f"guideway-G{li} deck-plate")
    box('neonOrange', SHX, 8.85, gz-2.2, 340.0, 0.18, 0.30, heavy=True, comment=f"guideway-G{li} guidance-rail-W")
    box('neonOrange', SHX, 8.85, gz+2.2, 340.0, 0.18, 0.30, heavy=True, comment=f"guideway-G{li} guidance-rail-E")
    box('steel', SHX, 8.70, gz-3.6, 340.0, 0.9, 0.25, comment=f"guideway-G{li} guardrail-W")
    box('steel', SHX, 8.70, gz+3.6, 340.0, 0.9, 0.25, comment=f"guideway-G{li} guardrail-E")
    box('sidewalk', SHX, 8.75, gz+5.2, 340.0, 0.20, 2.4, comment=f"guideway-G{li} walkway")
    box('signalHousing', SHX, 8.50, gz-5.0, 340.0, 0.6, 1.0, comment=f"guideway-G{li} cable-trough")
    for pi2 in range(14):
        x = SHX-157.5+pi2*24.23
        box('concrete', x, 3.30, gz, 3.2, 6.6, 4.2, collide=True, meta="{ kind: 'pier' }", comment=f"guideway-G{li}-pier-{pi2:02d} shaft")
        box('concrete', x, 6.90, gz, 4.6, 0.7, 9.0, comment=f"guideway-G{li}-pier-{pi2:02d} crosshead")
        box('concrete', x, 0.40, gz, 5.0, 0.8, 6.0, comment=f"guideway-G{li}-pier-{pi2:02d} footing")
        box('marbleDark', x, 7.35, gz, 4.8, 0.25, 9.2, comment=f"guideway-G{li}-pier-{pi2:02d} bearing-trim")
    for gi in range(20):
        x = SHX-161.5+gi*17.0
        box('steel', x, 9.30, gz-3.6, 0.25, 1.1, 0.25, heavy=True, comment=f"guideway-G{li}-railpost-W-{gi:02d}")
        box('steel', x, 9.30, gz+3.6, 0.25, 1.1, 0.25, heavy=True, comment=f"guideway-G{li}-railpost-E-{gi:02d}")
    for hi in range(6):
        x = SHX-140.0+hi*56.0
        box('steel', x-5.5, 11.0, gz, 0.7, 6.0, 0.7, comment=f"guideway-G{li}-gantry-leg-W-{hi}")
        box('steel', x+5.5, 11.0, gz, 0.7, 6.0, 0.7, comment=f"guideway-G{li}-gantry-leg-E-{hi}")
        box('steel', x, 14.20, gz, 12.4, 1.0, 1.0, comment=f"guideway-G{li}-gantry-beam-{hi}")
        box('signalHousing', x-2.75, 13.40, gz, 1.2, 1.2, 1.2, comment=f"guideway-G{li}-signalhead-W-{hi}")
        box('signalHousing', x+2.75, 13.40, gz, 1.2, 1.2, 1.2, comment=f"guideway-G{li}-signalhead-E-{hi}")
        box('neonGreen', x-2.75, 13.40, gz+0.65, 0.7, 0.7, 0.15, heavy=True, comment=f"guideway-G{li}-signal-aspect-W-{hi}")
        box('neonPink', x+2.75, 13.40, gz+0.65, 0.7, 0.7, 0.15, heavy=True, comment=f"guideway-G{li}-signal-aspect-E-{hi}")
    for ki in range(10):
        x = SHX-150.0+ki*33.0
        box('concrete', x, 0.60, gz+8.6, 1.6, 1.2, 0.8, comment=f"guideway-G{li}-kmmarker-{ki:02d} plinth")
        box('holoBlue', x, 1.80, gz+8.6, 1.8, 1.4, 0.20, heavy=True, comment=f"guideway-G{li}-kmmarker-{ki:02d} panel")
        box('steel', x, 2.65, gz+8.6, 2.0, 0.20, 0.25, heavy=True, comment=f"guideway-G{li}-kmmarker-{ki:02d} cap")
    for fi2 in range(20):
        x = SHX-161.5+fi2*17.0
        box('steel', x, 9.60, gz+6.6, 0.18, 0.9, 0.18, heavy=True, comment=f"guideway-G{li}-fencepost-{fi2:02d}")
    box('steel', SHX, 10.05, gz+6.6, 340.0, 0.12, 0.12, heavy=True, comment=f"guideway-G{li} fence-wire-top")
    box('steel', SHX, 9.60, gz+6.6, 340.0, 0.10, 0.10, heavy=True, comment=f"guideway-G{li} fence-wire-mid")
    for ci in range(4):
        x = SHX-120.0+ci*80.0
        box('signalHousing', x, 1.40, gz-7.4, 3.0, 2.8, 2.0, collide=True, meta="{ kind: 'powercab' }", comment=f"guideway-G{li}-powercab-{ci}")
        box('neonCyan', x, 2.95, gz-6.35, 2.6, 0.30, 0.15, heavy=True, comment=f"guideway-G{li}-powercab-{ci} status-strip")
        box('steel', x, 3.00, gz-7.4, 3.4, 0.25, 2.4, comment=f"guideway-G{li}-powercab-{ci} rainhood")
# ---- D2. crossover diamond + junction ----
box('concrete', SHX+185.0, 7.60, SHZ-119.0, 30.0, 1.6, 26.0, comment="junction-diamond slab")
box('steel', SHX+185.0, 8.60, SHZ-119.0, 30.0, 0.30, 26.0, comment="junction-diamond deck")
for si in range(8):
    box('neonOrange', SHX+173.0+si*3.4, 8.85, SHZ-119.0, 0.30, 0.18, 24.0, heavy=True, comment=f"junction-frog-rail-{si}")
box('signalHousing', SHX+185.0, 9.60, SHZ-119.0, 2.0, 2.0, 2.0, comment="junction-controller")
box('neonPurple', SHX+185.0, 10.80, SHZ-119.0, 1.6, 0.5, 0.20, heavy=True, comment="junction-controller beacon-strip")
E("  stats.guideways = 2;")
E("")
E("  // ================= E. PLAZA + FOUNTAIN (south forecourt) ================")
PLX, PLZ = UX, UZ+110.0
# ---- E1. paving grid ----
for gx in range(10):
    for gz2 in range(8):
        x = PLX-81.0+gx*18.0
        z = PLZ-63.0+gz2*18.0
        mat = 'capitolPlaza' if (gx+gz2) % 2 == 0 else 'sidewalk'
        box(mat, x, 0.10, z, 17.4, 0.20, 17.4, comment=f"plaza-paver-{gx}-{gz2} slab")
        if (gx+gz2) % 3 == 0:
            box('marbleDark', x, 0.24, z, 17.4, 0.08, 0.5, heavy=True, comment=f"plaza-paver-{gx}-{gz2} joint-strip")
box('concrete', PLX, 0.05, PLZ, 190.0, 0.15, 150.0, comment="plaza-subbase")
for si in range(6):
    box('sidewalk', PLX-75.0+si*30.0, 0.35, PLZ+60.0, 24.0, 0.35, 8.0, comment=f"plaza-entry-step-{si} tread")
    box('marbleDark', PLX-75.0+si*30.0, 0.75, PLZ+60.0, 24.0, 0.25, 0.6, comment=f"plaza-entry-step-{si} nosing")
# ---- E2. central fountain ----
box('marbleDark', PLX, 0.70, PLZ, 30.0, 1.4, 30.0, comment="fountain-basin-outer mass")
box('marble', PLX, 1.50, PLZ, 31.0, 0.5, 31.0, comment="fountain-basin-coping")
box('concrete', PLX, 0.50, PLZ, 28.0, 1.0, 28.0, comment="fountain-basin-inner")
box('water', PLX, 1.10, PLZ, 27.0, 0.35, 27.0, comment="fountain-water-sheet dyn-surface")
for ci in range(12):
    a = math.pi*2*ci/12
    box('marble', PLX+math.cos(a)*14.2, 2.0, PLZ+math.sin(a)*14.2, 1.6, 1.0, 1.6, comment=f"fountain-coping-stone-{ci:02d}")
    box('neonCyan', PLX+math.cos(a)*13.0, 1.35, PLZ+math.sin(a)*13.0, 0.8, 0.20, 0.8, heavy=True, comment=f"fountain-basin-light-{ci:02d}")
box('marble', PLX, 2.60, PLZ, 6.0, 3.0, 6.0, collide=True, meta="{ kind: 'fountain' }", comment="fountain-pedestal mass")
box('marbleDark', PLX, 4.30, PLZ, 7.0, 0.5, 7.0, comment="fountain-pedestal-cap")
cyl('marble', PLX, 5.60, PLZ, 9.0, 1.0, comment="fountain-lower-bowl")
cyl('marbleDark', PLX, 6.20, PLZ, 9.8, 0.4, comment="fountain-lower-bowl-lip")
box('water', PLX, 6.15, PLZ, 8.6, 0.20, 8.6, comment="fountain-lower-water dyn-sheet")
cyl('marble', PLX, 7.40, PLZ, 2.0, 3.0, comment="fountain-column")
cyl('marbleDark', PLX, 9.20, PLZ, 5.0, 0.8, comment="fountain-upper-bowl")
cyl('marble', PLX, 9.80, PLZ, 5.8, 0.35, comment="fountain-upper-bowl-lip")
sph('water', PLX, 10.10, PLZ, 5.2, 0.5, 5.2, comment="fountain-upper-water dome")
sph('marble', PLX, 11.0, PLZ, 1.2, 1.6, 1.2, heavy=True, comment="fountain-crown-sculpt")
for ji in range(12):
    a = math.pi*2*ji/12
    cyl('glassDark', PLX+math.cos(a)*10.5, 2.60, PLZ+math.sin(a)*10.5, 0.35, 3.0, heavy=True, comment=f"fountain-jet-{ji:02d} stream")
    sph('winCyan', PLX+math.cos(a)*10.5, 4.20, PLZ+math.sin(a)*10.5, 0.6, 0.6, 0.6, heavy=True, comment=f"fountain-jet-{ji:02d} spray")
for si, (ox, oz) in enumerate([(11.0, 11.0), (-11.0, 11.0), (11.0, -11.0), (-11.0, -11.0)]):
    box('marbleDark', PLX+ox, 0.90, PLZ+oz, 2.6, 1.8, 2.6, comment=f"fountain-seahorse-ped-{si}")
    cyl('marble', PLX+ox, 2.60, PLZ+oz, 1.2, 2.4, comment=f"fountain-seahorse-{si} torso")
    sph('marble', PLX+ox, 4.10, PLZ+oz, 1.3, 1.4, 1.3, heavy=True, comment=f"fountain-seahorse-{si} head")
    box('neonGold', PLX+ox, 3.20, PLZ+oz, 1.6, 0.25, 0.25, heavy=True, comment=f"fountain-seahorse-{si} gilt-band")
E("  const fountainNode = new BABYLON.TransformNode('us-fountain', scene);")
E(f"  fountainNode.position.set({f(PLX)}, 1.20, {f(PLZ)});")
E("  const sprayPulse = [];")
E("  for (let k = 0; k < 6; k++) { const m = addDynBox(M.winCyan, fountainNode, Math.cos(k * 1.047) * 10.5, 3.0, Math.sin(k * 1.047) * 10.5, 0.6, 1.6, 0.6); sprayPulse.push(m); } // US spray-pulse")
E("  animated.push((t) => { const s = 0.7 + 0.3 * Math.sin(t * 3.0); for (let i = 0; i < sprayPulse.length; i++) sprayPulse[i].scaling.y = 1.6 * s; });")
# ---- E3. bollards, planters, trees ----
for bi in range(24):
    a = math.pi*2*bi/24
    bx, bz = PLX+math.cos(a)*70.0, PLZ+math.sin(a)*58.0
    cyl('steel', bx, 0.90, bz, 0.6, 1.8, comment=f"plaza-bollard-{bi:02d} post")
    sph('neonCyan', bx, 2.0, bz, 0.7, 0.5, 0.7, heavy=True, comment=f"plaza-bollard-{bi:02d} cap-light")
    box('concrete', bx, 0.20, bz, 1.0, 0.4, 1.0, comment=f"plaza-bollard-{bi:02d} footing")
for pi3 in range(8):
    x = PLX-70.0+(pi3 % 4)*46.67
    z = PLZ-40.0 if pi3 < 4 else PLZ+40.0
    box('concrete', x, 0.60, z, 9.0, 1.2, 9.0, comment=f"plaza-planter-{pi3} rim-base")
    box('marbleDark', x, 1.35, z, 9.6, 0.4, 9.6, comment=f"plaza-planter-{pi3} rim-cap")
    sph('foliage', x-2.0, 2.80, z, 3.4, 2.6, 3.4, comment=f"plaza-planter-{pi3} shrub-A")
    sph('foliage', x+2.0, 2.80, z+0.6, 3.2, 2.4, 3.2, comment=f"plaza-planter-{pi3} shrub-B")
    sph('blossom', x, 3.40, z-1.4, 2.8, 2.2, 2.8, heavy=True, comment=f"plaza-planter-{pi3} blossom-C")
for ti in range(10):
    x = PLX-80.0+ti*17.78
    z = PLZ+52.0 if ti % 2 == 0 else PLZ-52.0
    cyl('trunk', x, 1.50, z, 0.8, 3.0, comment=f"plaza-tree-{ti} trunk")
    sph('foliage', x, 4.20, z, 3.6, 3.0, 3.6, comment=f"plaza-tree-{ti} crown")
    sph('blossom', x, 5.40, z, 2.2, 1.6, 2.2, heavy=True, comment=f"plaza-tree-{ti} crown-top")
    box('concrete', x, 0.25, z, 2.4, 0.5, 2.4, comment=f"plaza-tree-{ti} grate")
# ---- E4. kiosks, booths, totems, racks, bus canopy ----
for ki in range(3):
    x = PLX-50.0+ki*50.0
    z = PLZ+30.0
    box('brickNeo', x, 1.80, z, 6.0, 3.6, 5.0, collide=True, meta="{ kind: 'kiosk' }", comment=f"plaza-kiosk-{ki} mass")
    box('steel', x, 3.90, z, 6.8, 0.4, 5.8, comment=f"plaza-kiosk-{ki} roof")
    box('glassDark', x, 2.0, z+2.55, 4.6, 2.0, 0.20, comment=f"plaza-kiosk-{ki} serving-window")
    box('holoPink', x, 3.30, z+2.65, 4.0, 0.9, 0.15, heavy=True, comment=f"plaza-kiosk-{ki} menu-board")
    box('neonGold', x, 4.25, z+2.55, 6.8, 0.22, 0.22, heavy=True, comment=f"plaza-kiosk-{ki} roof-trim")
    box('marbleDark', x, 0.30, z, 6.4, 0.6, 5.4, comment=f"plaza-kiosk-{ki} base")
    box('winCyan', x-1.5, 2.0, z+2.55, 1.0, 1.0, 0.18, heavy=True, comment=f"plaza-kiosk-{ki} price-glyph")
    box('winCyan', x+1.5, 2.0, z+2.55, 1.0, 1.0, 0.18, heavy=True, comment=f"plaza-kiosk-{ki} price-glyph2")
for ti2 in range(2):
    x = PLX-15.0+ti2*30.0
    z = PLZ-30.0
    box('steel', x, 1.60, z, 5.0, 3.2, 4.0, collide=True, meta="{ kind: 'booth' }", comment=f"plaza-booth-{ti2} mass")
    box('glassDark', x, 2.0, z+2.05, 4.0, 1.8, 0.20, comment=f"plaza-booth-{ti2} glass-front")
    box('holoBlue', x, 3.60, z, 5.4, 0.8, 4.4, comment=f"plaza-booth-{ti2} roof-sign")
    box('neonCyan', x, 4.15, z, 5.6, 0.22, 4.6, heavy=True, comment=f"plaza-booth-{ti2} roof-trim")
    box('marbleDark', x, 0.25, z, 5.4, 0.5, 4.4, comment=f"plaza-booth-{ti2} base")
    box('winGold', x, 1.20, z+2.10, 1.6, 0.8, 0.15, heavy=True, comment=f"plaza-booth-{ti2} ticket-glyph")
for wi in range(8):
    x = PLX-70.0+wi*20.0
    z = PLZ+48.0 if wi % 2 == 0 else PLZ-48.0
    box('concrete', x, 0.50, z, 1.4, 1.0, 1.4, comment=f"plaza-totem-{wi} footing")
    box('steel', x, 2.60, z, 1.0, 3.4, 0.8, comment=f"plaza-totem-{wi} pylon")
    box('holoBlue', x, 3.0, z+0.45, 2.6, 2.0, 0.18, comment=f"plaza-totem-{wi} wayfind-panel")
    box('neonCyan', x, 4.20, z+0.45, 2.8, 0.25, 0.22, heavy=True, comment=f"plaza-totem-{wi} header")
    box('marbleDark', x, 1.10, z, 1.6, 0.4, 1.2, comment=f"plaza-totem-{wi} collar")
    box('winGold', x, 3.0, z+0.56, 1.8, 1.2, 0.10, heavy=True, comment=f"plaza-totem-{wi} glyph")
    E("  flicker.push(H(addBox(M.holoPink, " + f"{x:.2f}, 2.20, {z+0.45:.2f}, 2.2, 0.6, 0.16" + "))); // US totem-subpanel")
for ri in range(10):
    x = PLX-60.0+ri*13.0
    z = PLZ+56.0
    box('steel', x, 0.90, z, 0.18, 1.0, 2.4, comment=f"plaza-bikerack-{ri} hoop")
    box('steel', x, 0.45, z, 0.18, 0.9, 0.18, heavy=True, comment=f"plaza-bikerack-{ri} foot")
    box('concrete', x, 0.10, z, 0.6, 0.2, 2.8, comment=f"plaza-bikerack-{ri} pad")
box('steel', PLX+60.0, 3.40, PLZ+20.0, 24.0, 0.35, 8.0, comment="bus-canopy roof")
box('glassDark', PLX+60.0, 3.15, PLZ+20.0, 23.0, 0.15, 7.0, heavy=True, comment="bus-canopy skylight")
for ci in range(6):
    x = PLX+50.0+ci*4.0
    cyl('steel', x, 1.70, PLZ+20.0+3.4, 0.35, 3.4, comment=f"bus-canopy-col-{ci} post")
    box('steel', x, 0.30, PLZ+20.0+3.4, 0.7, 0.6, 0.7, comment=f"bus-canopy-col-{ci} base")
box('holoBlue', PLX+60.0, 2.60, PLZ+20.0-3.8, 12.0, 1.6, 0.20, comment="bus-canopy arrivals-board")
box('neonCyan', PLX+60.0, 3.60, PLZ+20.0-3.8, 12.4, 0.25, 0.25, heavy=True, comment="bus-canopy board-header")
for bi2 in range(8):
    x = PLX-64.0+bi2*18.0
    z = PLZ-58.0
    cyl('steel', x, 2.60, z, 0.30, 3.4, comment=f"plaza-lamp-{bi2} post")
    sph('lampGlow', x, 4.50, z, 0.9, 0.9, 0.9, heavy=True, comment=f"plaza-lamp-{bi2} globe")
    box('steel', x, 1.0, z, 0.6, 0.5, 0.6, comment=f"plaza-lamp-{bi2} base")
    box('neonGold', x, 4.0, z, 0.5, 0.2, 0.5, heavy=True, comment=f"plaza-lamp-{bi2} collar")
E("  if (DETAIL >= 1) {")
E("    animated.push((t) => { const on = (t % 2.4) < 2.0; for (let k = 0; k < flicker.length; k++) { const m = flicker[k]; if (m) m.isVisible = on || (k % 4 !== 0); } });")
E("  }")
E("  stats.plaza = 1;")
E("  } // end skip guard")
E("  addSurfaceBox(UX, 0.2, UZ+110.0, 190, 0.4, 150, 0, { kind: 'plaza_walk' });")
E("  addAABBCollider(UX, 8.0, UZ-60.0, 120, 16.0, 170, { kind: 'station_keepout' });")
E("  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES;")
E("  void LANDMARKS; void getDistrictAt; void registerChunkMesh; void towers;")
E("  void getPotomacCenterZ; void getPotomacHalfWidth;")
E("  return stats;")
E("}")
E("")
open('union-station.js', 'w').write(chr(10).join(L) + chr(10))
print("lines:", len(L))

