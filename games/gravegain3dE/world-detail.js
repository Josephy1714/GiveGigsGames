// Micro-detail pass for the 1 km² MoonRock world: ground-level dressing the
// biome modules skip — grass tufts, wildflowers, road fences, campfire rest
// sites, town dressing (banners, wells, boards, dummies, rails, baskets),
// twelve micro-landmark builds, circling birds and drifting butterflies.
// Everything instanced or cheap; animated bits return via updateDetail(time).
import { roadFactor } from './world-roads.js';

export function buildWorldDetail(scene, palette, helpers) {
  const { CreateBox, CreateCylinder, CreateSphere, CreatePlane, CreateTorus } = helpers.MeshBuilder;
  const { place, heightAt, towns, chapters, places, placeById, npcs } = helpers;
  const { slate, bark, road, amber, crystal, spore, bone, leaves, emberGlow, darkHollow, mireWater } = palette;
  const paint = helpers.paint;

  let seed = 4242;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function isClear(x, z, margin = 0) {
    if (roadFactor(x, z) > 0.18) return false;
    for (const town of towns) {
      const r = town.radius + 6 + margin;
      if ((x - town.x) ** 2 + (z - town.z) ** 2 < r * r) return false;
    }
    for (const site of chapters) {
      if ((x - site.x) ** 2 + (z - site.z) ** 2 < (14 + margin) ** 2) return false;
    }
    for (const p of places) {
      if (p.kind !== 'town' && (x - p.x) ** 2 + (z - p.z) ** 2 < (11 + margin) ** 2) return false;
    }
    for (const npc of npcs) {
      if ((x - npc.x) ** 2 + (z - npc.z) ** 2 < (3.5 + margin) ** 2) return false;
    }
    return true;
  }

  // In-town props only dodge townsfolk, not the ward itself.
  function clearOfNpcs(x, z, margin = 1.5) {
    for (const npc of npcs) {
      if ((x - npc.x) ** 2 + (z - npc.z) ** 2 < (3.5 + margin) ** 2) return false;
    }
    return true;
  }

  function scatter(count, put, guard = isClear) {
    let placed = 0;
    for (let i = 0; i < count * 40 && placed < count; i++) {
      const x = (rand() * 2 - 1) * 468;
      const z = (rand() * 2 - 1) * 468;
      if (!guard(x, z)) continue;
      put(x, z);
      placed++;
    }
    return placed;
  }

  // ---- Ground micro-detail: grass tufts and wildflowers ----
  const grassProto = place(CreatePlane('Detail grass proto', { width: .55, height: .75 }, scene), leaves, 0, -120, 0);
  grassProto.material.backFaceCulling = false;
  const stemProto = place(CreateCylinder('Detail stem proto', { diameter: .07, height: .5, tessellation: 5 }, scene), leaves, 0, -120, 0);
  const redProto = place(CreateSphere('Detail red bloom proto', { diameter: .2, segments: 5 }, scene), paint('Detail red', '#d94f4f', .3), 0, -120, 0);
  const sunProto = place(CreateSphere('Detail sun bloom proto', { diameter: .2, segments: 5 }, scene), paint('Detail sun', '#f2c14e', .35), 0, -120, 0);
  const moonProto = place(CreateSphere('Detail moon bloom proto', { diameter: .18, segments: 5 }, scene), paint('Detail moonlace', '#e8ecf5', .4), 0, -120, 0);
  const pebbleProto = place(CreateSphere('Detail pebble proto', { diameter: .2, segments: 4 }, scene), slate, 0, -120, 0);
  const microCapProto = place(CreateSphere('Detail micro cap proto', { diameter: .5, segments: 5 }, scene), spore, 0, -120, 0);
  const microShardProto = place(CreateCylinder('Detail micro shard proto', { diameterTop: 0, diameterBottom: .4, height: 1.2, tessellation: 5 }, scene), crystal, 0, -120, 0);
  const redCapMat = paint('Fairy red', '#c0392b', .35);
  const flowerProto = () => microCapProto.createInstance('Micro cap');
  const shardProto = () => microShardProto.createInstance('Micro shard');

  scatter(320, (x, z) => {
    const tuft = place(grassProto.createInstance('Grass tuft'), leaves, x, heightAt(x, z) + .32, z);
    tuft.rotation.y = rand() * Math.PI;
    tuft.scaling.set(.7 + rand() * .7, .6 + rand() * .7, 1);
  });
  scatter(110, (x, z) => {
    const pick = x < -120 ? redProto : x > 120 ? moonProto : sunProto;
    const g = heightAt(x, z);
    place(stemProto.createInstance('Wildflower stem'), leaves, x, g + .25, z);
    const bloom = place(pick.createInstance('Wildflower'), leaves, x, g + .52, z);
    bloom.scaling.setAll(.8 + rand() * .5);
  });
  scatter(130, (x, z) => {
    const s = .5 + rand();
    const peb = place(pebbleProto.createInstance('Pebble'), slate, x, heightAt(x, z) + .06, z);
    peb.scaling.set(s, s * .55, s * .8);
    peb.rotation.y = rand() * Math.PI;
  });

  // ---- Road furniture: split-rail fences flanking the great roads near towns ----
  const fencePostProto = place(CreateBox('Fence post proto', { width: .22, height: 1.15, depth: .22 }, scene), bark, 0, -120, 0);
  const fenceRailProto = place(CreateBox('Fence rail proto', { width: 12, height: .14, depth: .14 }, scene), bark, 0, -120, 0);
  function fenceRun(x1, z1, x2, z2, gap = 12) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const yaw = Math.atan2(x2 - x1, z2 - z1);
    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    for (const side of [-1, 1]) {
      const ox = nx * 9 * side;
      const oz = nz * 9 * side;
      let prev = null;
      for (let d = 0; d <= len; d += gap) {
        const t = d / len;
        const px = x1 + (x2 - x1) * t + ox;
        const pz = z1 + (z2 - z1) * t + oz;
        if (!isClear(px, pz)) {
          prev = null;
          continue;
        }
        const py = heightAt(px, pz);
        const post = place(fencePostProto.createInstance('Fence post'), bark, px, py + .57, pz);
        post.rotation.y = yaw;
        if (prev) {
          const mx = (prev[0] + px) / 2;
          const mz = (prev[1] + pz) / 2;
          const my = (heightAt(prev[0], prev[1]) + py) / 2;
          for (const h of [.45, .85]) {
            const rail = place(fenceRailProto.createInstance('Fence rail'), bark, mx, my + h, mz);
            rail.rotation.y = yaw + Math.PI / 2;
            rail.scaling.set(Math.hypot(px - prev[0], pz - prev[1]) / 12, 1, 1);
          }
        }
        prev = [px, pz];
      }
    }
  }
  fenceRun(0, 30, 0, 150);
  fenceRun(-150, -20, -60, -20);
  fenceRun(60, -20, 150, -20);
  fenceRun(-40, 300, -100, 290);

  // ---- Campfire rest sites: stone ring, charred logs, cold embers, seats ----
  const fireStoneProto = place(CreateSphere('Fire stone proto', { diameter: .34, segments: 5 }, scene), slate, 0, -120, 0);
  const charLogProto = place(CreateCylinder('Char log proto', { diameter: .22, height: 1.4, tessellation: 6 }, scene), darkHollow, 0, -120, 0);
  const seatLogProto = place(CreateCylinder('Seat log proto', { diameter: .42, height: 2.2, tessellation: 7 }, scene), bark, 0, -120, 0);
  const emberBitProto = place(CreateSphere('Cold ember proto', { diameter: .22, segments: 5 }, scene), emberGlow, 0, -120, 0);
  for (const [fx, fz] of [[30, 120], [-150, 40], [120, -60], [-40, -220], [230, 180], [-230, -80]]) {
    if (!isClear(fx, fz, 4)) continue;
    const fy = heightAt(fx, fz);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      place(fireStoneProto.createInstance('Fire stone'), slate, fx + Math.sin(a) * 1.1, heightAt(fx + Math.sin(a) * 1.1, fz + Math.cos(a) * 1.1) + .12, fz + Math.cos(a) * 1.1);
    }
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + .5;
      const log = place(charLogProto.createInstance('Char log'), darkHollow, fx + Math.sin(a) * .4, fy + .35, fz + Math.cos(a) * .4);
      log.rotation.z = .9;
      log.rotation.y = a;
    }
    place(emberBitProto.createInstance('Cold ember'), emberGlow, fx, fy + .3, fz);
    for (const s of [-1, 1]) {
      const seat = place(seatLogProto.createInstance('Seat log'), bark, fx + s * 2.6, heightAt(fx + s * 2.6, fz + 1) + .21, fz + 1);
      seat.rotation.z = Math.PI / 2;
      seat.rotation.y = .2 * s;
    }
  }

  // ---- Town dressing: banners, wells, notice boards, dummies, rails, baskets ----
  const bannerCloth = paint('Banner cloth', '#8f2f3c', .25);
  bannerCloth.backFaceCulling = false;
  const banners = [];
  function bannerPole(x, z, tint) {
    if (!clearOfNpcs(x, z, 1)) return;
    const y = heightAt(x, z);
    place(CreateCylinder('Banner pole', { diameter: .16, height: 4.2, tessellation: 6 }, scene), bark, x, y + 2.1, z);
    const cloth = place(CreatePlane('Banner', { width: 1.15, height: 1.9 }, scene), tint || bannerCloth, x + .62, y + 3, z);
    banners.push({ mesh: cloth, phase: (x * 3 + z) * .13 });
  }
  bannerPole(5.5, 33.5);
  bannerPole(-5.5, 33.5);
  bannerPole(5.5, -36.5);
  bannerPole(-5.5, -36.5);
  bannerPole(-312, -158);
  bannerPole(312, -158);
  bannerPole(-70, 310);
  bannerPole(80, -320);

  function townWell(x, z) {
    if (!clearOfNpcs(x, z, 2)) return;
    const y = heightAt(x, z);
    place(CreateCylinder('Well ring', { diameter: 1.7, height: .85, tessellation: 8 }, scene), slate, x, y + .42, z);
    place(CreateCylinder('Well water', { diameter: 1.3, height: .1, tessellation: 8 }, scene), mireWater, x, y + .6, z);
    for (const s of [-1, 1]) place(CreateBox('Well post', { width: .18, height: 2.2, depth: .18 }, scene), bark, x + s * .8, y + 1.1, z);
    place(CreateBox('Well roof', { width: 2.1, height: .16, depth: 1.1 }, scene), bark, x, y + 2.25, z);
    place(CreateBox('Well bucket', { width: .32, height: .3, depth: .32 }, scene), bark, x + .4, y + .85, z);
  }
  townWell(-2, -30);
  townWell(-322, -170);
  townWell(322, -170);

  function noticeBoard(x, z) {
    if (!clearOfNpcs(x, z, 1)) return;
    const y = heightAt(x, z);
    for (const s of [-1, 1]) place(CreateBox('Board post', { width: .2, height: 2.4, depth: .2 }, scene), bark, x + s * 1.1, y + 1.2, z);
    place(CreateBox('Board panel', { width: 2.6, height: 1.5, depth: .14 }, scene), road, x, y + 1.6, z);
    place(CreateBox('Board notice', { width: .5, height: .65, depth: .03 }, scene), bone, x - .6, y + 1.6, z + .09);
    place(CreateBox('Board notice', { width: .5, height: .65, depth: .03 }, scene), amber, x + .3, y + 1.55, z + .09);
  }
  noticeBoard(6, 14);
  noticeBoard(-338, -168);
  noticeBoard(338, -150);

  function trainingDummy(x, z) {
    if (!clearOfNpcs(x, z, 1.5)) return;
    const y = heightAt(x, z);
    place(CreateCylinder('Dummy post', { diameter: .22, height: 2, tessellation: 6 }, scene), bark, x, y + 1, z);
    const arm = place(CreateBox('Dummy arm', { width: 1.3, height: .18, depth: .18 }, scene), bark, x, y + 1.5, z);
    arm.rotation.y = .5;
    place(CreateSphere('Dummy head', { diameter: .5, segments: 6 }, scene), road, x, y + 2.2, z);
  }
  trainingDummy(-318, -148);
  trainingDummy(-60, 322);

  function hitchRail(x, z) {
    if (!clearOfNpcs(x, z, 1)) return;
    const y = heightAt(x, z);
    for (const s of [-1, 1]) place(CreateBox('Hitch post', { width: .2, height: 1.2, depth: .2 }, scene), bark, x + s * 1.6, y + .6, z);
    place(CreateCylinder('Hitch rail', { diameter: .12, height: 3.4, tessellation: 6 }, scene), bark, x, y + 1.05, z).rotation.z = Math.PI / 2;
  }
  hitchRail(-192, -12);
  hitchRail(192, -12);
  hitchRail(-62, 322);
  hitchRail(72, -332);

  const basketProto = place(CreateCylinder('Market basket proto', { diameterTop: .7, diameterBottom: .5, height: .5, tessellation: 7 }, scene), bark, 0, -120, 0);
  const produceRed = paint('Produce red', '#c0392b', .2);
  const produceGreen = paint('Produce green', '#7fae4c', .2);
  const produceGold = paint('Produce gold', '#e0a83c', .3);
  const produceMats = [produceRed, produceGreen, produceGold];
  let basketSeed = 0;
  for (const [bx, bz] of [[-13, 12], [12, 10], [-7, -18], [10, -20], [-16, -8], [16, -4], [-4, 28], [6, -28]]) {
    if (!isClear(bx, bz, 1)) continue;
    const y = heightAt(bx, bz);
    place(basketProto.createInstance('Market basket'), bark, bx, y + .25, bz);
    for (let i = 0; i < 3; i++) {
      const mat = produceMats[(basketSeed + i) % 3];
      place(CreateSphere('Produce', { diameter: .3, segments: 5 }, scene), mat, bx + (i - 1) * .22, y + .55, bz + ((i * 7) % 2) * .14 - .07);
    }
    basketSeed++;
  }

  // ---- Twelve micro-landmarks: the small wonders between the great ones ----
  const micro = placeById;
  {
    const spot = micro('pebble-shrine');
    const y = heightAt(spot.x, spot.z);
    let w = 1.1;
    let h = 0;
    for (let i = 0; i < 5; i++) {
      place(CreateCylinder('Cairn stone', { diameterTop: w * .8, diameterBottom: w, height: .42, tessellation: 7 }, scene), slate, spot.x, y + h + .21, spot.z).rotation.y = i * .7;
      h += .4;
      w *= .78;
    }
    place(CreateSphere('Cairn blessing', { diameter: .3, segments: 6 }, scene), amber, spot.x, y + h + .15, spot.z);
  }
  {
    const spot = micro('foxfire-grove');
    const y = heightAt(spot.x, spot.z);
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      const gx = spot.x + Math.sin(a) * 4.2;
      const gz = spot.z + Math.cos(a) * 4.2;
      const cap = place(flowerProto(), spore, gx, heightAt(gx, gz) + .14, gz);
      cap.scaling.set(1.5, .75, 1.5);
    }
    void y;
  }
  {
    const spot = micro('broken-cart');
    const y = heightAt(spot.x, spot.z);
    const bed = place(CreateBox('Cart bed', { width: 2.4, height: .3, depth: 1.4 }, scene), bark, spot.x, y + .8, spot.z);
    bed.rotation.z = .28;
    bed.rotation.y = .5;
    for (const s of [-1, 1]) {
      const wheel = place(CreateCylinder('Cart wheel', { diameter: 1.1, height: .14, tessellation: 9 }, scene), slate, spot.x + s * 1.1, y + .45, spot.z + .9);
      wheel.rotation.x = Math.PI / 2;
      wheel.rotation.z = s * .35;
    }
    place(CreateBox('Spilled crate', { width: .8, height: .8, depth: .8 }, scene), bark, spot.x - 2.2, heightAt(spot.x - 2.2, spot.z + 1.4) + .4, spot.z + 1.4).rotation.y = .9;
  }
  {
    const spot = micro('old-battlefield');
    const y = heightAt(spot.x, spot.z);
    for (let i = 0; i < 6; i++) {
      const sx = spot.x + ((i * 53) % 17) - 8;
      const sz = spot.z + ((i * 91) % 15) - 7;
      const sword = place(CreateBox('Fallen blade', { width: .14, height: 1.7, depth: .14 }, scene), slate, sx, heightAt(sx, sz) + .7, sz);
      sword.rotation.z = ((i * 37) % 10 - 5) * .09;
      sword.rotation.x = ((i * 61) % 10 - 5) * .07;
    }
    for (const [dx, dz] of [[-4, 3], [5, -4]]) {
      const shield = place(CreateCylinder('Dropped shield', { diameter: 1, height: .12, tessellation: 8 }, scene), bark, spot.x + dx, heightAt(spot.x + dx, spot.z + dz) + .1, spot.z + dz);
      shield.rotation.x = 1.2;
    }
    void y;
  }
  {
    const spot = micro('hermit-hut');
    const y = heightAt(spot.x, spot.z);
    place(CreateCylinder('Hermit hut', { diameter: 3.2, height: 2.2, tessellation: 7 }, scene), bark, spot.x, y + 1.1, spot.z);
    place(CreateCylinder('Hermit roof', { diameterBottom: 3.9, diameterTop: .3, height: 1.6, tessellation: 7 }, scene), slate, spot.x, y + 3, spot.z);
    place(CreateBox('Hermit door', { width: .9, height: 1.6, depth: .15 }, scene), darkHollow, spot.x, y + .8, spot.z + 1.58);
    place(CreateSphere('Hermit lantern', { diameter: .3, segments: 6 }, scene), amber, spot.x + 1.9, y + .5, spot.z + 1.2);
    place(CreateCylinder('Hermit firepit', { diameter: 1.6, height: .25, tessellation: 7 }, scene), slate, spot.x + 3.4, heightAt(spot.x + 3.4, spot.z - 1) + .12, spot.z - 1);
  }
  {
    const spot = micro('star-observatory');
    const y = heightAt(spot.x, spot.z);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + .3;
      place(CreateBox('Observatory stone', { width: .8, height: 3 + (i % 2), depth: .7 }, scene), slate, spot.x + Math.sin(a) * 4, y + 1.5, spot.z + Math.cos(a) * 4).rotation.y = a;
    }
    place(CreateCylinder('Observatory pedestal', { diameter: 1, height: 1.1, tessellation: 6 }, scene), road, spot.x, y + .55, spot.z);
    const tube = place(CreateCylinder('Star tube', { diameter: .35, height: 2.6, tessellation: 8 }, scene), amber, spot.x, y + 2.2, spot.z);
    tube.rotation.z = -.9;
    tube.rotation.y = .8;
  }
  {
    const spot = micro('mushroom-ring');
    const y = heightAt(spot.x, spot.z);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 2 / 8;
      const mx = spot.x + Math.sin(a) * 3.6;
      const mz = spot.z + Math.cos(a) * 3.6;
      const my = heightAt(mx, mz);
      const s = .8 + ((i * 37) % 5) * .12;
      place(CreateCylinder('Fairy stem', { diameter: .16, height: 1 * s, tessellation: 6 }, scene), bone, mx, my + .5 * s, mz);
      place(CreateSphere('Fairy cap', { diameter: .55 * s, segments: 6 }, scene), redCapMat, mx, my + 1.05 * s, mz).scaling.set(1, .62, 1);
    }
    void y;
  }
  {
    const spot = micro('crystal-spring');
    const y = heightAt(spot.x, spot.z);
    place(CreateCylinder('Spring pond', { diameter: 7, height: .12, tessellation: 18 }, scene), mireWater, spot.x, y + .04, spot.z);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      const cx = spot.x + Math.sin(a) * (1.5 + (i % 2));
      const cz = spot.z + Math.cos(a) * (1.5 + ((i + 1) % 2));
      const shard = place(shardProto(), crystal, cx, heightAt(cx, cz) + .8, cz);
      shard.rotation.z = (i % 2 ? -1 : 1) * .35;
    }
  }
  {
    const spot = micro('toppled-tower');
    const y = heightAt(spot.x, spot.z);
    for (let i = 0; i < 3; i++) {
      const ring = place(CreateTorus('Fallen ring', { diameter: 4.4 - i * 1.1, thickness: .5, tessellation: 18 }, scene), slate, spot.x + i * 1.2, y + .4 + i * .15, spot.z - i * .8);
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = i * .4;
    }
    for (let i = 0; i < 4; i++) {
      place(CreateBox('Tower rubble', { width: .9, height: .7, depth: .9 }, scene), slate, spot.x - 3 + i * 1.7, heightAt(spot.x - 3 + i * 1.7, spot.z + 3.5) + .3, spot.z + 3.5).rotation.y = i * .8;
    }
    void y;
  }
  {
    const spot = micro('lovers-oak');
    const y = heightAt(spot.x, spot.z);
    for (const s of [-1, 1]) {
      const trunk = place(CreateCylinder('Lovers trunk', { diameterTop: .5, diameterBottom: .85, height: 5.2, tessellation: 7 }, scene), bark, spot.x + s * .9, y + 2.6, spot.z);
      trunk.rotation.z = -s * .22;
    }
    const crown = place(CreateSphere('Lovers crown', { diameter: 5.4, segments: 7 }, scene), leaves, spot.x, y + 6, spot.z);
    crown.scaling.set(1.25, .8, 1.1);
    place(CreateSphere('Carved heart', { diameter: .34, segments: 6 }, scene), redCapMat, spot.x, y + 1.7, spot.z + .95);
  }
  {
    const spot = micro('travelers-rest');
    const y = heightAt(spot.x, spot.z);
    for (const s of [-1, 1]) {
      const sheet = place(CreateBox('Lean-to sheet', { width: 2.6, height: .12, depth: 2.2 }, scene), bark, spot.x + s * 1.1, y + 1.15, spot.z);
      sheet.rotation.z = -s * .5;
    }
    place(CreateCylinder('Rest firepit', { diameter: 1.5, height: .2, tessellation: 7 }, scene), slate, spot.x - 2.6, heightAt(spot.x - 2.6, spot.z) + .1, spot.z);
    const seat = place(CreateCylinder('Rest log', { diameter: .4, height: 2, tessellation: 6 }, scene), bark, spot.x - 2.6, heightAt(spot.x - 2.6, spot.z + 1.8) + .2, spot.z + 1.8);
    seat.rotation.z = Math.PI / 2;
  }
  {
    const spot = micro('moonwell');
    const y = heightAt(spot.x, spot.z);
    place(CreateCylinder('Moonwell pool', { diameter: 6, height: .12, tessellation: 18 }, scene), mireWater, spot.x, y + .04, spot.z);
    place(CreateCylinder('Moonwell crystal', { diameterTop: 0, diameterBottom: .8, height: 2.2, tessellation: 5 }, scene), crystal, spot.x, y + 1.1, spot.z).rotation.z = .15;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .4;
      const gx = spot.x + Math.sin(a) * 3.8;
      const gz = spot.z + Math.cos(a) * 3.8;
      const cap = place(flowerProto(), spore, gx, heightAt(gx, gz) + .14, gz);
      cap.scaling.set(1.2, .6, 1.2);
    }
  }

  // ---- Ambient creatures: circling ash-ravens and drifting butterflies ----
  const birdProto = place(CreateCylinder('Raven proto', { diameterTop: .02, diameterBottom: .3, height: .8, tessellation: 5 }, scene), darkHollow, 0, -120, 0);
  const flocks = [];
  for (const [cx, cz, r, h, speed] of [[0, 150, 26, 17, .35], [250, 100, 32, 22, .28], [-250, -100, 26, 19, .42]]) {
    for (let i = 0; i < 4; i++) {
      const bird = place(birdProto.createInstance('Ash raven'), darkHollow, cx, h, cz);
      bird.scaling.setAll(.9 + (i % 3) * .2);
      flocks.push({ mesh: bird, cx, cz, r: r + (i % 3) * 4, h: h + (i % 2) * 3, speed, phase: i * 1.7 });
    }
  }
  const bflyProto = place(CreatePlane('Butterfly proto', { width: .26, height: .2 }, scene), paint('Butterfly wing', '#c9a86a', .5), 0, -120, 0);
  bflyProto.material.backFaceCulling = false;
  const butterflies = [];
  for (const [cx, cz, r] of [[200, 120, 55], [120, 220, 38], [-40, 40, 45]]) {
    for (let i = 0; i < 8; i++) {
      const wing = place(bflyProto.createInstance('Butterfly'), paint('Butterfly wing', '#c9a86a', .5), cx, 1, cz);
      butterflies.push({ mesh: wing, cx, cz, r: r * (.4 + ((i * 37) % 60) / 100), speed: .3 + ((i * 53) % 40) / 100, phase: i * 2.1 });
    }
  }

  return function updateDetail(time) {
    for (const banner of banners) {
      banner.mesh.rotation.z = Math.sin(time * 2 + banner.phase) * .14;
      banner.mesh.rotation.y = Math.sin(time * .9 + banner.phase) * .2;
    }
    for (const bird of flocks) {
      const a = time * bird.speed + bird.phase;
      const bx = bird.cx + Math.cos(a) * bird.r;
      const bz = bird.cz + Math.sin(a) * bird.r;
      bird.mesh.position.set(bx, heightAt(bx, bz) + bird.h + Math.sin(time * 1.3 + bird.phase) * 1.5, bz);
      bird.mesh.rotation.y = -a;
      bird.mesh.rotation.z = Math.sin(time * 6 + bird.phase) * .18;
    }
    for (const b of butterflies) {
      const a = time * b.speed + b.phase;
      const bx = b.cx + Math.cos(a) * b.r + Math.sin(time * .7 + b.phase) * 3;
      const bz = b.cz + Math.sin(a * 1.3) * b.r;
      b.mesh.position.set(bx, heightAt(bx, bz) + 1.2 + Math.sin(time * 2.2 + b.phase) * .5, bz);
      b.mesh.rotation.y = Math.sin(time * 11 + b.phase) * 1;
    }
  };
}
