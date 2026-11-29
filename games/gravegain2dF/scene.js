(() => {
  "use strict";
  const canvas = document.getElementById("world");
  const caption = document.getElementById("scene-caption");
  if (!window.THREE || !window.GGG_MODEL_CATALOG) return;
  const THREE = window.THREE;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    canvas.parentElement.hidden = true;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(8, 7, 12);
  camera.lookAt(0, 0.6, 0);
  scene.add(new THREE.HemisphereLight(0xe0f4ff, 0x493929, 1.1));
  const light = new THREE.DirectionalLight(0xffe7be, 1.15);
  light.position.set(4, 8, 6);
  scene.add(light);
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.6, 0.45, 32), new THREE.MeshStandardMaterial({ color: 0x718456, roughness: 1 }));
  ground.position.y = -0.24;
  scene.add(ground);
  const models = window.GGG_MODEL_CATALOG;
  const dynamic = new THREE.Group();
  scene.add(dynamic);
  const animated = [];
  let signature = "";
  let effect = "";
  let effectUntil = 0;

  function dispose(object) {
    object.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) material.dispose();
      }
    });
  }

  function add(id, x, z, size, animation) {
    const entry = models.find((model) => model.id === id);
    if (!entry) return;
    const object = entry.build(THREE);
    const box = new THREE.Box3().setFromObject(object);
    const dimensions = new THREE.Vector3();
    box.getSize(dimensions);
    const factor = size / Math.max(dimensions.x, dimensions.y, dimensions.z, 0.01);
    object.scale.setScalar(factor);
    object.position.set(x, -box.min.y * factor, z);
    dynamic.add(object);
    if (object.userData.animate) animated.push({ object, animation });
    return object;
  }

  function rebuild(data) {
    while (dynamic.children.length) {
      const child = dynamic.children[0];
      dynamic.remove(child);
      dispose(child);
    }
    animated.length = 0;
    const isDwarf = data.race === "dwarf";
    ground.material.color.setHex(isDwarf ? 0x4c5056 : data.race === "elf" ? 0x658a55 : 0x9b995f);
    scene.background = new THREE.Color(isDwarf ? 0x202a39 : data.race === "elf" ? 0x799b89 : 0xb7a67d);
    caption.textContent = data.view === "farm" ? "Your MoonRock farmstead" : "Your crew prepares for a raid";
    const hero = add("gg-race-" + data.race, -2.5, 0.7, 2.0, "idle");
    if (hero) hero.rotation.y = 0.45;
    if (data.view === "farm") {
      const decor = isDwarf
        ? [["gg-prop-sparkite-crystal", -4, -1.4], ["gg-prop-alchemical-table", 3.7, -1.8], ["gg-prop-dungeon-brazier", 4.1, 1.5]]
        : [["gg-prop-biolum-tree", -4, -2.2], ["gg-prop-biolum-tree", 4.3, -2.0], ["gg-prop-supply-crate", 4, 1.4]];
      for (const [id, x, z] of decor) add(id, x, z, 1.6, id.includes("tree") ? "sway" : undefined);
      data.plots.forEach((plot, index) => {
        const x = (index % 4 - 1.5) * 1.1 + 0.7;
        const z = (Math.floor(index / 4) - 1) * 1.0;
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.85), new THREE.MeshStandardMaterial({ color: plot?.wet ? 0x53443b : 0x806148 }));
        tile.position.set(x, 0.02, z);
        dynamic.add(tile);
        if (!plot) return;
        const id = plot.rock ? "gg-prop-sparkite-crystal" : data.race === "elf" ? "gg-prop-biolum-tree" : data.race === "dwarf" ? "gg-prop-sparkite-crystal" : "gg-prop-botany-pod";
        add(id, x, z, plot.rock ? 0.65 : plot.age ? 0.85 : 0.55, plot.crop === "glowcap" ? "charged" : undefined);
      });
    } else {
      const defenderRaces = ["elf", "orc", "dwarf"];
      for (let lane = 0; lane < 3; lane++) {
        const z = (lane - 1) * 2;
        const target = add("gg-fighter-" + defenderRaces[data.rival] + "-tank", 3.5, z, 1.3, data.results[lane] === "lost" ? "victory" : "idle");
        if (target) target.rotation.y = -0.9;
        for (const [type, offset] of [["scout", -0.35], ["breaker", 0.35]]) {
          const count = data.deployment[lane][type];
          if (!count) continue;
          const member = add("gg-fighter-" + data.race + "-" + (type === "scout" ? "warrior" : "tank"), -0.7 + offset, z + offset, 1.15, "walk");
          if (member) member.rotation.y = 0.8;
        }
      }
      add("gg-prop-treasure-chest", 4, -3, 0.9, "glow_pulse");
      add("gg-prop-dungeon-brazier", 3.6, 3, 1, "burning");
    }
  }

  window.farmScene = {
    update(data) {
      if (!data.race) return;
      const next = JSON.stringify(data);
      if (next === signature) return;
      signature = next;
      try { rebuild(data); } catch (error) {
        console.warn("MoonRock scene unavailable", error);
        canvas.parentElement.hidden = true;
      }
    },
    action(name) {
      effect = name;
      effectUntil = performance.now() + 1100;
    }
  };

  function frame(time) {
    requestAnimationFrame(frame);
    if (document.hidden || canvas.parentElement.hidden || canvas.offsetWidth === 0) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    animated.forEach(({ object, animation }, index) => {
      const available = object.userData.animations || [];
      const selected = index === 0 && time < effectUntil && available.includes(effect)
        ? effect : available.includes(animation) ? animation : available[0];
      if (selected) object.userData.animate(time / 1000, selected);
    });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();
