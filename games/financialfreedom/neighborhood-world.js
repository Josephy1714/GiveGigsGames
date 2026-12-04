/* Original neighborhood for Financial Freedom. Babylon.js is bundled locally. */
(() => {
    'use strict';

    const venues = {
        home: { title: 'Home', titleEs: 'Casa', x: -13, z: 3, accent: '#E9AF74' },
        bank: { title: 'Bank', titleEs: 'Banco', x: -2, z: 3, accent: '#56CABE' },
        atm: { title: 'ATM', titleEs: 'Cajero', x: 7, z: -7.95, accent: '#81BEDF' },
        work: { title: 'Work', titleEs: 'Trabajo', x: 12, z: 3, accent: '#AFB4EA' },
        dealer: { title: 'Autos', titleEs: 'Autos', x: 16.7, z: -4.12, accent: '#F5C58A' },
        market: { title: 'Market', titleEs: 'Mercado', x: -2.2, z: -4.1, accent: '#E07A5F' }
    };
    const bounds = { minX: -23, maxX: 23, minZ: -15, maxZ: 15 };

    function mount({ canvas, onNearby, onInteract, onTravel, onLowFps, isPaused }) {
        const B = window.FFBabylon;
        if (!B || !B.Engine.isSupported()) throw new Error('WebGL is unavailable');
        const cars = window.FFCars;
        if (!cars) throw new Error('The neighborhood vehicle artwork could not load');
        const { Vector3, Color3, Color4, MeshBuilder } = B;
        const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false });
        const scene = new B.Scene(engine);
        scene.clearColor = new Color4(0.67, 0.81, 0.81, 1);
        scene.skipPointerMovePicking = true;
        scene.detachControl();

        const camera = new B.UniversalCamera('Neighborhood camera', new Vector3(0, 32, -44), scene);
        camera.mode = B.UniversalCamera.ORTHOGRAPHIC_CAMERA;
        camera.minZ = 0.2;
        camera.maxZ = 120;

        const sky = new B.HemisphericLight('Sky light', new Vector3(-0.2, 1, -0.1), scene);
        sky.intensity = 0.68;
        sky.groundColor = Color3.FromHexString('#6A8283');
        const sun = new B.DirectionalLight('Afternoon sun', new Vector3(0.65, -1, 0.4), scene);
        sun.intensity = 0.70;
        sun.diffuse = Color3.FromHexString('#FFF2D7');

        const palette = new Map();
        const obstacles = [];
        const dynamicAnimated = new Set();
        const canopySway = [];

        function material(hex, alpha = 1) {
            const key = hex + alpha;
            if (palette.has(key)) return palette.get(key);
            const color = Color3.FromHexString(hex);
            const result = new B.StandardMaterial(key, scene);
            result.diffuseColor = color;
            result.ambientColor = color;
            result.specularColor = Color3.Black();
            result.alpha = alpha;
            palette.set(key, result);
            return result;
        }

        const lampBulbMat = new B.StandardMaterial('lampBulbDynamic', scene);
        lampBulbMat.diffuseColor = Color3.FromHexString('#F5DEA5');
        lampBulbMat.emissiveColor = new Color3(0.15, 0.12, 0.05);
        lampBulbMat.specularColor = Color3.Black();

        const windowGlowMat = new B.StandardMaterial('windowGlowDynamic', scene);
        windowGlowMat.diffuseColor = Color3.FromHexString('#6C929F');
        windowGlowMat.emissiveColor = new Color3(0.02, 0.04, 0.05);
        windowGlowMat.specularColor = Color3.Black();

        function place(mesh, x, y, z, color, venue) {
            mesh.position.set(x, y, z);
            mesh.material = typeof color === 'string' ? material(color) : color;
            mesh.isPickable = Boolean(venue);
            if (venue) mesh.metadata = { venue };
            return mesh;
        }
        function box(x, y, z, w, h, d, color, venue) {
            return place(MeshBuilder.CreateBox('Architecture', { width: w, height: h, depth: d }, scene), x, y, z, color, venue);
        }
        function cylinder(x, y, z, height, top, bottom, color, tessellation = 14, venue) {
            const mesh = MeshBuilder.CreateCylinder('Street furniture', { height, diameterTop: top, diameterBottom: bottom, tessellation }, scene);
            return place(mesh, x, y, z, color, venue);
        }
        function sphere(x, y, z, width, height, depth, color) {
            return place(MeshBuilder.CreateSphere('Neighborhood detail', { diameterX: width, diameterY: height, diameterZ: depth, segments: 7 }, scene), x, y, z, color);
        }
        function shadow(x, z, width, depth, y = 0.018) {
            const disc = MeshBuilder.CreateDisc('Contact shadow', { radius: 0.5, tessellation: 24 }, scene);
            disc.rotation.x = Math.PI / 2;
            disc.scaling.set(width, depth, 1);
            return place(disc, x, y, z, material('#284649', 0.19));
        }
        function block(x, z, w, d) {
            const margin = 0.35;
            obstacles.push({ minX: x - w / 2 - margin, maxX: x + w / 2 + margin, minZ: z - d / 2 - margin, maxZ: z + d / 2 + margin });
        }
        function canWalk(x, z) {
            return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ &&
                !obstacles.some(rect => x > rect.minX && x < rect.maxX && z > rect.minZ && z < rect.maxZ);
        }

        function createLabelTexture(text, accent, large = false) {
            const tex = new B.DynamicTexture(text + ' sign', { width: 420, height: 136 }, scene, true);
            const ctx = tex.getContext();
            ctx.clearRect(0, 0, 420, 136);
            ctx.fillStyle = '#142D35';
            ctx.beginPath();
            ctx.roundRect(6, 10, 408, 102, 26);
            ctx.fill();
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(52, 61, large ? 15 : 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#F9FCF8';
            ctx.font = `700 ${large ? 64 : 56}px system-ui, sans-serif`;
            ctx.textBaseline = 'middle';
            ctx.fillText(text, 82, 60);
            ctx.beginPath();
            ctx.moveTo(186, 110);
            ctx.lineTo(234, 110);
            ctx.lineTo(210, 130);
            ctx.closePath();
            ctx.fillStyle = '#142D35';
            ctx.fill();
            tex.hasAlpha = true;
            tex.update();
            return tex;
        }

        function label(text, x, y, z, accent, venue) {
            const tex = createLabelTexture(text, accent, false);
            const signMaterial = new B.StandardMaterial(text + ' ink', scene);
            signMaterial.diffuseTexture = tex;
            signMaterial.emissiveTexture = tex;
            signMaterial.emissiveColor = Color3.White();
            signMaterial.disableLighting = true;
            signMaterial.useAlphaFromDiffuseTexture = true;
            signMaterial.backFaceCulling = false;
            const mesh = place(MeshBuilder.CreatePlane(text + ' waypoint', { width: 4.35, height: 1.42 }, scene), x, y, z, signMaterial, venue);
            mesh.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
            return mesh;
        }

        function windowBox(x, y, z, w, h, pane = windowGlowMat, venue) {
            box(x, y, z, w + 0.12, h + 0.12, 0.14, '#F5ECDD', venue);
            box(x, y, z - 0.08, w, h, 0.042, pane, venue);
            box(x, y, z - 0.11, 0.035, h, 0.045, '#BAD3CB', venue);
            box(x, y + h * 0.23, z - 0.113, w, 0.028, 0.045, '#A2BFC2', venue);
        }
        function tree(x, z, size = 1, variant = 0) {
            const foliage = ['#437A61', '#659777', '#85A76F', '#588D78'];
            shadow(x + 0.5 * size, z + 0.5 * size, 3.2 * size, 1.7 * size);
            cylinder(x, size * 0.88, z, size * 1.76, size * 0.19, size * 0.30, '#896750', 8);
            const canopy = new B.TransformNode('Canopy', scene);
            canopy.position.set(x, size * 1.6, z);
            const s1 = sphere(0, size * 0.47, 0, size * 1.86, size * 2.15, size * 1.78, foliage[variant]);
            const s2 = sphere(-size * 0.48, size * 0.3, size * 0.12, size * 1.15, size * 1.4, size * 1.21, foliage[(variant + 1) % 4]);
            const s3 = sphere(size * 0.51, size * 0.5, size * 0.1, size * 1.15, size * 1.46, size * 1.22, foliage[(variant + 2) % 4]);
            for (const s of [s1, s2, s3]) { s.parent = canopy; dynamicAnimated.add(s); }
            canopySway.push({ node: canopy, phase: x * 0.7 + z * 0.4 });
            block(x, z, 0.45, 0.45);
        }
        function shrubs(x, z) {
            for (let i = -1; i < 2; i++) {
                sphere(x + i * 0.36, 0.28, z, 0.65, 0.57, 0.62, i ? '#639574' : '#7EA77C');
            }
        }
        function streetlight(x, z) {
            cylinder(x, 1.25, z, 2.5, 0.07, 0.12, '#344E56', 10);
            box(x, 2.45, z - 0.10, 0.10, 0.07, 0.35, '#344E56');
            cylinder(x, 2.43, z - 0.28, 0.085, 0.27, 0.19, lampBulbMat, 12);
        }
        function bench(x, z) {
            box(x, 0.35, z, 1.6, 0.12, 0.48, '#A77754');
            box(x, 0.61, z + 0.22, 1.6, 0.28, 0.10, '#A77754');
            for (const dx of [-0.57, 0.57]) box(x + dx, 0.17, z, 0.09, 0.34, 0.38, '#35525B');
            block(x, z, 1.6, 0.48);
        }
        function paving(x, z, w, d, color = '#D9D7C5', y = 0.012) {
            box(x, y, z, w, 0.022, d, color);
        }

        // Sidewalks, crossings, and park promenade connecting all 6 venues.
        box(0, -0.27, 0, 112, 0.50, 112, '#82A779');
        paving(0, 0, 100, 4.2, '#536A73');
        for (const z of [-2.8, 2.8]) {
            paving(0, z, 100, 1.47);
            for (let x = -26; x <= 26; x += 2) box(x, 0.024, z, 0.019, 0.008, 1.41, '#B4B9AD');
        }
        for (let x = -49; x < 50; x += 3) {
            if (Math.abs(x - 5) > 2 && Math.abs(x + 2.2) > 2) box(x, 0.024, 0, 1.1, 0.008, 0.06, '#D4C68F');
        }
        for (let i = -3; i <= 3; i++) box(5, 0.027, i * 0.53, 2.05, 0.009, 0.25, '#E2E0CC');
        for (let i = -3; i <= 3; i++) box(-2.2, 0.027, i * 0.53, 2.05, 0.009, 0.25, '#E2E0CC');
        paving(-10.5, -7.2, 13.5, 1.27);
        paving(-7, -9.5, 1.27, 11.8);
        paving(7, -5.4, 6.5, 3.8, '#C8CFC4');
        paving(7, -3.6, 1.7, 1.75);
        paving(-2.2, -5.3, 5.8, 3.6, '#CBD1C6');
        paving(-2.2, -3.6, 1.7, 1.75);
        paving(-13, 8.7, 8.8, 7.2, '#94B485', -0.006);
        paving(-2, 8.35, 9.1, 8.0, '#8DAE85', -0.006);
        paving(12, 8.4, 11.1, 8.2, '#92B087', -0.006);
        paving(-11.8, -8.90, 16.2, 9.6, '#92B38B', -0.006);
        // Home driveway pad for player's parked car
        paving(-17.8, 5.3, 2.7, 4.4, '#BCC4BE', 0.015);

        for (const x of [-19, -7, 3, 17]) {
            streetlight(x, 2.22);
            streetlight(x + 1.7, -2.22);
        }

        // Home with shaded porch and red door.
        const homeX = venues.home.x;
        paving(homeX, 4.1, 1.65, 2.9);
        shadow(homeX + 0.8, 7.5, 8.0, 6.7);
        box(homeX, 1.38, 7.34, 6.35, 2.7, 4.6, '#EBD5B4', 'home');
        const roofSlope = 0.40;
        for (const side of [-1, 1]) {
            const roof = box(homeX, 3.28, 7.34 + side * 1.34, 7.15, 0.23, 2.94, '#A8584B', 'home');
            roof.rotation.x = side * roofSlope;
        }
        const attic = cylinder(homeX, 3.07, 7.34, 6.35, 3.90, 3.90, '#D6B697', 3, 'home');
        attic.rotation.z = Math.PI / 2;
        attic.scaling.x = 0.375;
        attic.scaling.z = 1.36;
        box(homeX + 2.12, 3.55, 7.85, 0.61, 1.63, 0.66, '#945950', 'home');
        box(homeX, 0.10, 4.67, 3.05, 0.22, 1.20, '#D0B79A', 'home');
        box(homeX, 1.03, 5.00, 0.91, 1.79, 0.14, '#915653', 'home');
        box(homeX + 0.31, 0.99, 4.91, 0.07, 0.07, 0.062, '#F2D39D', 'home');
        box(homeX, 2.09, 4.66, 3.20, 0.21, 1.35, '#AC614F', 'home');
        for (const x of [-1.35, 1.35]) box(homeX + x, 1.10, 4.16, 0.12, 1.93, 0.13, '#EEE5D4', 'home');
        for (const x of [-2.23, 2.23]) {
            windowBox(homeX + x, 1.56, 4.98, 1.03, 0.90, windowGlowMat, 'home');
            box(homeX + x, 1.04, 4.87, 1.13, 0.10, 0.33, '#B37B60', 'home');
            shrubs(homeX + x, 4.56);
        }
        block(homeX, 7.25, 6.35, 4.90);

        // Bank
        const bankX = venues.bank.x;
        paving(bankX, 4.0, 4.8, 3.25, '#D1D0BE');
        shadow(bankX + 0.8, 7.75, 9.8, 7.1);
        box(bankX, 1.90, 7.60, 7.25, 3.78, 4.90, '#E5E7D6', 'bank');
        box(bankX, 3.82, 7.58, 7.70, 0.35, 5.29, '#D4E0CD', 'bank');
        box(bankX, 3.42, 4.95, 7.57, 0.49, 1.0, '#377B78', 'bank');
        box(bankX, 3.72, 4.55, 7.67, 0.13, 0.48, '#7AB6A2', 'bank');
        box(bankX, 0.14, 4.90, 7.64, 0.25, 1.72, '#A1AEAA', 'bank');
        box(bankX, 0.067, 4.04, 7.84, 0.12, 0.38, '#B7C0B4', 'bank');
        for (const x of [-3.29, -1.28, 1.28, 3.29]) {
            box(bankX + x, 1.78, 4.63, 0.27, 3.05, 0.37, '#F4EDDD', 'bank');
            box(bankX + x, 0.36, 4.63, 0.38, 0.28, 0.43, '#D2DCCC', 'bank');
        }
        for (const x of [-2.28, 2.28]) windowBox(bankX + x, 1.94, 5.13, 1.36, 1.81, windowGlowMat, 'bank');
        windowBox(bankX, 1.43, 5.05, 1.79, 2.27, '#436D76', 'bank');
        for (const x of [-0.12, 0.12]) box(bankX + x, 1.45, 4.94, 0.027, 0.25, 0.04, '#DEC889', 'bank');
        block(bankX, 7.3, 7.62, 5.65);

        // Workplace
        const workX = venues.work.x;
        paving(workX, 4.12, 5.6, 3.1);
        shadow(workX + 0.8, 7.9, 12.0, 7.55);
        box(workX, 1.45, 7.65, 9.1, 2.90, 5.05, '#B78776', 'work');
        box(workX + 1.40, 3.35, 7.99, 5.9, 2.24, 4.25, '#D0B3A0', 'work');
        box(workX + 1.4, 4.48, 7.99, 6.12, 0.26, 4.42, '#5D7981', 'work');
        box(workX, 2.63, 4.95, 9.37, 0.30, 0.80, '#4B5F77', 'work');
        box(workX, 0.10, 4.82, 9.48, 0.19, 0.88, '#A7B9AE', 'work');
        for (const x of [-3.31, -1.34, 0.62, 2.57, 3.97]) windowBox(workX + x, 1.33, 5.03, x === 3.97 ? 0.91 : 1.70, 1.74, windowGlowMat, 'work');
        for (const x of [-0.62, 1.23, 3.08]) windowBox(workX + x, 3.55, 5.81, 1.42, 0.72, windowGlowMat, 'work');
        shrubs(workX - 4.0, 4.55);
        shrubs(workX + 4.03, 4.55);
        block(workX, 7.53, 9.45, 5.32);

        // ATM kiosk
        const atmX = venues.atm.x;
        shadow(atmX + 0.48, -6.40, 4.1, 2.95, 0.026);
        box(atmX, 0.19, -6.51, 2.14, 0.35, 1.36, '#A3B6AD', 'atm');
        box(atmX, 1.10, -6.51, 1.08, 1.89, 0.73, '#5295AD', 'atm');
        box(atmX, 1.48, -6.90, 0.78, 0.53, 0.11, '#233F4B', 'atm');
        box(atmX, 1.50, -6.97, 0.56, 0.32, 0.044, '#A0E0D2', 'atm');
        box(atmX, 1.03, -6.96, 0.43, 0.048, 0.085, '#263A49', 'atm');
        box(atmX, 2.27, -6.53, 2.30, 0.17, 1.45, '#4A687B', 'atm');
        for (const x of [-1.0, 1.0]) box(atmX + x, 1.15, -6.45, 0.11, 2.25, 0.13, '#385467', 'atm');
        block(atmX, -6.53, 2.11, 1.4);

        // 6th venue: Maple Market & Square
        const marketX = venues.market.x;
        shadow(marketX + 0.4, -7.8, 5.6, 4.2, 0.026);
        box(marketX, 1.18, -7.8, 4.6, 2.36, 2.9, '#EFE4CF', 'market');
        box(marketX, 2.46, -7.8, 4.9, 0.28, 3.2, '#4E6B66', 'market');
        // Striped market awning facing the road (+Z)
        for (let i = -2; i <= 2; i++) {
            const awn = box(marketX + i * 0.88, 1.88, -6.05, 0.88, 0.12, 1.05, i % 2 === 0 ? '#D96B52' : '#FAF4E8', 'market');
            awn.rotation.x = -0.25;
        }
        // Market door & warm window
        box(marketX - 1.15, 0.92, -6.32, 0.86, 1.82, 0.12, '#734B3E', 'market');
        windowBox(marketX + 0.85, 1.15, -6.32, 1.7, 1.0, windowGlowMat, 'market');
        // Produce stand & community board
        box(marketX - 1.5, 0.44, -5.6, 1.1, 0.58, 0.62, '#A5754F', 'market');
        sphere(marketX - 1.75, 0.84, -5.6, 0.34, 0.28, 0.34, '#E07A5F');
        sphere(marketX - 1.45, 0.84, -5.6, 0.34, 0.28, 0.34, '#79B473');
        sphere(marketX - 1.15, 0.84, -5.6, 0.34, 0.28, 0.34, '#F2CC59');
        block(marketX, -7.75, 4.7, 3.2);

        const fountain = { x: -11.4, z: -7.2 };
        paving(fountain.x, fountain.z, 4.73, 4.56, '#C8D0C1');
        cylinder(fountain.x, 0.20, fountain.z, 0.38, 3.42, 3.62, '#A1B6B3', 24);
        cylinder(fountain.x, 0.41, fountain.z, 0.052, 3.23, 3.23, '#75B6B6', 24);
        cylinder(fountain.x, 0.74, fountain.z, 0.67, 0.34, 0.85, '#9DB6B4', 14);
        cylinder(fountain.x, 1.05, fountain.z, 0.16, 1.55, 0.92, '#ADC8C2', 20);
        cylinder(fountain.x, 1.15, fountain.z, 0.04, 1.35, 1.35, '#81C6C3', 20);
        const fountainJet = Array.from({ length: 5 }, () => {
            const s = sphere(fountain.x, 1.2, fountain.z, 0.055, 0.085, 0.055, '#BCEDE1');
            dynamicAnimated.add(s);
            return s;
        });
        block(fountain.x, fountain.z, 3.3, 3.3);
        bench(-15.4, -5.7);
        bench(-8.7, -9.1);
        bench(10.8, -7.5);

        // Dealership
        const dealerX = venues.dealer.x;
        const showroomZ = -9.25;
        paving(dealerX, -7.20, 10.0, 7.72, '#C3CABC');
        paving(dealerX, -3.75, 1.85, 1.74);
        shadow(dealerX + 0.55, showroomZ - 0.11, 7.15, 3.94, 0.027);
        box(dealerX + 0.12, 1.16, showroomZ, 5.4, 2.28, 3.33, '#D7BA99', 'dealer');
        box(dealerX + 0.12, 2.32, showroomZ, 5.75, 0.28, 3.61, '#415F67', 'dealer');
        box(dealerX + 0.12, 2.12, showroomZ - 1.68, 5.57, 0.24, 0.33, '#AB7559', 'dealer');
        box(dealerX + 0.12, 2.12, showroomZ + 1.68, 5.57, 0.24, 0.33, '#AB7559', 'dealer');
        for (const dx of [-1.75, 0, 1.74]) {
            windowBox(dealerX + dx + 0.12, 1.13, showroomZ - 1.70, 1.44, 1.20, windowGlowMat, 'dealer');
            box(dealerX + dx + 0.12, 1.12, showroomZ + 1.69, 1.34, 1.63, 0.10, '#668D98', 'dealer');
        }
        block(dealerX + 0.12, showroomZ, 5.4, 3.34);
        for (const [id, dx, z] of [['coupe', -3.66, -6.45], ['sedan', 3.67, -6.10], ['suv', 3.67, -8.68]]) {
            box(dealerX + dx, 0.026, z, 1.44, 0.009, 2.54, '#A5AFAB');
            const showCar = cars.makeCar(B, scene, id, { venue: 'dealer' });
            showCar.position.set(dealerX + dx, 0.045, z);
            showCar.rotation.y = dx > 0 ? 0.11 : -0.13;
            for (const part of showCar.getChildMeshes()) part.freezeWorldMatrix();
            block(dealerX + dx, z, 1.18, 2.30);
        }

        const trees = [
            [-21, 8, 1.38, 1], [-18, 12, 1.60, 0], [-8, 8.0, 0.85, 1], [4.5, 6, 1.12, 2],
            [18.7, 6, 1.25, 3], [21, 9, 1.48, 1], [-18.4, -8.3, 1.52, 0], [-14.5, -12.1, 1.22, 3],
            [-8.2, -12.7, 1.39, 1], [-6.0, -11.5, 1.15, 0], [1.1, -9.8, 1.12, 2],
            [23.1, -8.4, 1.25, 1], [18.7, -12.0, 1.28, 3], [9, -12.6, 1.18, 2]
        ];
        for (const entry of trees) tree(...entry);
        for (let x = -24; x <= 25; x += 2.9) {
            tree(x, 13.1 + Math.sin(x) * 0.65, 0.85 + 0.25 * Math.cos(x), Math.abs(Math.round(x)) % 4);
        }
        for (const [x, z] of [[-17, -6], [-16, -9.7], [-5.2, -5.1], [1, 5], [5.8, -8.5], [10.5, -6], [19, 3.8], [-19, 5.8]]) shrubs(x, z);

        // Drifting sky clouds
        const clouds = [-16, -5, 7, 19].map((cx, i) => {
            const c = new B.TransformNode('Cloud', scene);
            c.position.set(cx, 13.5 + (i % 2) * 1.4, 15 + i * 2);
            const c1 = sphere(0, 0, 0, 3.2, 1.1, 1.8, material('#FFFFFF', 0.62));
            const c2 = sphere(1.4, 0.2, 0.2, 2.2, 0.9, 1.5, material('#FFFFFF', 0.58));
            c1.parent = c; c2.parent = c;
            dynamicAnimated.add(c1); dynamicAnimated.add(c2);
            return { node: c, speed: 0.45 + i * 0.12 };
        });

        // Markers & pulsing objective beacon
        const labels = {};
        const rings = {};
        const beacon = MeshBuilder.CreateCylinder('Objective beacon', { height: 0.9, diameterTop: 0.52, diameterBottom: 0.04, tessellation: 4 }, scene);
        const beaconMat = new B.StandardMaterial('beaconMat', scene);
        beaconMat.diffuseColor = Color3.FromHexString('#F59E0B');
        beaconMat.emissiveColor = Color3.FromHexString('#F59E0B');
        beaconMat.disableLighting = true;
        beacon.material = beaconMat;
        beacon.isPickable = false;
        beacon.setEnabled(false);
        dynamicAnimated.add(beacon);

        for (const [id, venue] of Object.entries(venues)) {
            const ringMat = new B.StandardMaterial(id + 'RingMat', scene);
            ringMat.diffuseColor = Color3.FromHexString(venue.accent);
            ringMat.emissiveColor = Color3.FromHexString(venue.accent).scale(0.35);
            ringMat.specularColor = Color3.Black();
            const ring = MeshBuilder.CreateTorus('Interaction ring', { diameter: 1.18, thickness: 0.075, tessellation: 24 }, scene);
            place(ring, venue.x, 0.066, venue.z, ringMat, id);
            dynamicAnimated.add(ring);
            rings[id] = { mesh: ring, mat: ringMat, accent: Color3.FromHexString(venue.accent) };
            const signY = { home: 3.75, bank: 4.45, atm: 3.14, work: 3.68, dealer: 3.05, market: 3.3 }[id];
            const signZ = { home: 4.5, bank: 4.3, atm: -6.5, work: 4.55, dealer: showroomZ + 0.20, market: -6.1 }[id];
            labels[id] = label(venue.title, venue.x, signY, signZ, venue.accent, id);
            labels[id].renderingGroupId = 2;
        }

        // Ground click ripple ring
        const clickRipple = MeshBuilder.CreateTorus('Click ripple', { diameter: 0.9, thickness: 0.06, tessellation: 24 }, scene);
        const rippleMat = new B.StandardMaterial('rippleMat', scene);
        rippleMat.diffuseColor = Color3.FromHexString('#126657');
        rippleMat.emissiveColor = Color3.FromHexString('#56CABE');
        rippleMat.disableLighting = true;
        rippleMat.alpha = 0;
        clickRipple.material = rippleMat;
        clickRipple.isPickable = false;
        clickRipple.position.y = 0.05;
        dynamicAnimated.add(clickRipple);
        let rippleLife = 0;

        // Lightweight celebration particles pool
        const confettiPool = Array.from({ length: 14 }, (_, i) => {
            const colors = ['#10B981', '#F59E0B', '#38BDF8', '#E07A5F'];
            const p = MeshBuilder.CreateBox('Confetti', { width: 0.16, height: 0.16, depth: 0.06 }, scene);
            p.material = material(colors[i % colors.length]);
            p.isPickable = false;
            p.setEnabled(false);
            dynamicAnimated.add(p);
            return { mesh: p, vx: 0, vy: 0, vz: 0, life: 0 };
        });

        function celebrate(venueId) {
            if (worldOpts.reducedMotion || worldOpts.lowDetail) return;
            const origin = venueId && venues[venueId] ? venues[venueId] : avatar.position;
            confettiPool.forEach((p, idx) => {
                const angle = (idx / confettiPool.length) * Math.PI * 2;
                p.mesh.position.set(origin.x, 1.4, origin.z);
                p.vx = Math.cos(angle) * (1.8 + (idx % 3) * 0.6);
                p.vy = 3.6 + (idx % 4) * 0.65;
                p.vz = Math.sin(angle) * (1.8 + (idx % 3) * 0.6);
                p.life = 1.15;
                p.mesh.setEnabled(true);
            });
        }

        // Player avatar
        const avatar = new B.TransformNode('Player', scene);
        const xStart = -10.1;
        const zStart = -3.29;
        avatar.position.set(xStart, 0.03, zStart);
        const personShadow = shadow(xStart, zStart, 1.02, 0.56, 0.035);
        dynamicAnimated.add(personShadow);
        function part(mesh) {
            mesh.parent = avatar;
            dynamicAnimated.add(mesh);
            return mesh;
        }
        part(sphere(0, 0.93, 0, 0.62, 0.72, 0.42, '#E3745D'));
        part(sphere(0, 1.46, 0.014, 0.42, 0.45, 0.39, '#B2785F'));
        part(sphere(0, 1.59, -0.026, 0.46, 0.28, 0.43, '#263840'));
        part(box(0, 1.59, 0.13, 0.40, 0.074, 0.13, '#263840'));
        part(box(0, 0.93, -0.21, 0.36, 0.46, 0.21, '#EAC281'));
        part(box(0, 0.88, -0.323, 0.30, 0.16, 0.052, '#B98E68'));
        const arms = [];
        const legs = [];
        for (const side of [-1, 1]) {
            const arm = new B.TransformNode('Arm', scene);
            arm.parent = avatar;
            arm.position.set(side * 0.29, 1.16, 0);
            arm.rotation.z = side * 0.15;
            const upper = sphere(0, -0.18, 0, 0.19, 0.41, 0.19, '#E3745D');
            const hand = sphere(0, -0.39, 0, 0.134, 0.15, 0.14, '#B2785F');
            upper.parent = arm; hand.parent = arm;
            dynamicAnimated.add(upper); dynamicAnimated.add(hand);
            arms.push(arm);
            const leg = new B.TransformNode('Leg', scene);
            leg.parent = avatar;
            leg.position.set(side * 0.13, 0.65, 0);
            const pant = box(0, -0.22, 0, 0.18, 0.46, 0.20, '#36505A');
            const shoe = box(0, -0.53, 0.059, 0.22, 0.17, 0.31, '#F2E6D0');
            pant.parent = leg; shoe.parent = leg;
            dynamicAnimated.add(pant); dynamicAnimated.add(shoe);
            legs.push(leg);
        }
        avatar.rotation.y = 0.7;

        // Player vehicle + Home parked vehicle
        const playerCars = new Map();
        const parkedCars = new Map();
        let car = null;
        let parkedCar = null;
        function ensureCarMap(map, vehicleId, namePrefix) {
            const id = ['coupe', 'sedan', 'suv'].includes(vehicleId) ? vehicleId : 'sedan';
            if (!map.has(id)) {
                const c = cars.makeCar(B, scene, id, { name: `${namePrefix} ${id}` });
                for (const m of c.getChildMeshes()) dynamicAnimated.add(m);
                map.set(id, c);
            }
            return map.get(id);
        }
        function selectCar(vehicleId) {
            car?.setEnabled(false);
            car = ensureCarMap(playerCars, vehicleId, 'Player car');
        }
        function updateParkedCar(vehicleId) {
            parkedCar?.setEnabled(false);
            if (!vehicleId) { parkedCar = null; return; }
            parkedCar = ensureCarMap(parkedCars, vehicleId, 'Parked car');
            parkedCar.position.set(-17.8, 0.045, 5.2);
            parkedCar.rotation.y = Math.PI;
        }

        // Ambient street traffic
        const traffic = [
            { mesh: cars.makeCar(B, scene, 'sedan', { name: 'Ambient Sedan', scale: 0.42 }), x: -18, z: 0.95, dir: 1, speed: 5.4 },
            { mesh: cars.makeCar(B, scene, 'coupe', { name: 'Ambient Coupe', scale: 0.42 }), x: 16, z: -0.95, dir: -1, speed: 6.2 }
        ];
        for (const t of traffic) {
            t.mesh.position.set(t.x, 0.045, t.z);
            t.mesh.rotation.y = t.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            for (const m of t.mesh.getChildMeshes()) dynamicAnimated.add(m);
        }

        // Ambient walking NPC neighbors
        const npcs = [
            { x: -8, z: -2.75, minX: -16, maxX: 0, dir: 1, speed: 1.5, color: '#3E8E7E' },
            { x: 9, z: 2.75, minX: 1, maxX: 18, dir: -1, speed: 1.35, color: '#D17A47' },
            { x: -14, z: -9.8, minX: -16, maxX: -7, dir: 1, speed: 1.2, color: '#6E74B8' }
        ].map((spec, idx) => {
            const node = new B.TransformNode('Neighbor ' + idx, scene);
            const torso = sphere(0, 0.92, 0, 0.56, 0.68, 0.38, spec.color);
            const head = sphere(0, 1.42, 0, 0.38, 0.4, 0.36, '#C68C6B');
            const legsMesh = box(0, 0.35, 0, 0.32, 0.58, 0.22, '#344955');
            for (const m of [torso, head, legsMesh]) { m.parent = node; dynamicAnimated.add(m); }
            node.position.set(spec.x, 0.03, spec.z);
            return { ...spec, node };
        });

        // Navigation grid
        const grid = 0.5;
        const columns = Math.round((bounds.maxX - bounds.minX) / grid) + 1;
        const rows = Math.round((bounds.maxZ - bounds.minZ) / grid) + 1;
        const tileCount = columns * rows;
        const nodes = Array.from({ length: tileCount }, (_, index) => ({
            x: bounds.minX + (index % columns) * grid,
            z: bounds.minZ + Math.floor(index / columns) * grid
        }));
        const open = nodes.map(point => canWalk(point.x, point.z));
        function nearestNode(x, z) {
            let closest = -1;
            let distance = Infinity;
            for (let i = 0; i < tileCount; i++) {
                if (!open[i]) continue;
                const delta = (nodes[i].x - x) ** 2 + (nodes[i].z - z) ** 2;
                if (delta < distance) { closest = i; distance = delta; }
            }
            return closest;
        }
        function makePath(x, z, startX = avatar.position.x, startZ = avatar.position.z) {
            const start = nearestNode(startX, startZ);
            const stop = nearestNode(x, z);
            if (start < 0 || stop < 0) return [];
            const previous = new Int32Array(tileCount).fill(-1);
            const queue = [start];
            previous[start] = start;
            for (let head = 0; head < queue.length && previous[stop] < 0; head++) {
                const index = queue[head];
                const col = index % columns;
                const row = Math.floor(index / columns);
                for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
                    if (col + dc < 0 || col + dc >= columns || row + dr < 0 || row + dr >= rows) continue;
                    const next = index + dc + dr * columns;
                    if (!open[next] || previous[next] >= 0) continue;
                    if (dc && dr && (!open[index + dc] || !open[index + dr * columns])) continue;
                    previous[next] = index;
                    queue.push(next);
                }
            }
            if (previous[stop] < 0) return [];
            const path = [];
            for (let index = stop; index !== start; index = previous[index]) path.push(nodes[index]);
            path.push(nodes[start]);
            path.reverse();
            if (canWalk(x, z) && Math.hypot(nodes[stop].x - x, nodes[stop].z - z) > 0.025) path.push({ x, z });
            return path;
        }

        let route = [];
        let destination = null;
        let mode = 'walk';
        const travel = { walk: 0, drive: 0 };
        let nearby = null;
        let elapsed = 0;
        let walkPhase = 0;
        let stepAmplitude = 0;
        let followX = 0;
        let followZ = 0;
        let zoomFactor = 1;
        let lastStepSound = 0;
        let lowFpsAccum = 0;
        let lowFpsReported = false;
        const keys = new Set();
        const movementKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
        const cameraOffset = new Vector3(11.5, 31, -34);
        const horizontal = Math.hypot(cameraOffset.x, cameraOffset.z);
        const forward = new Vector3(-cameraOffset.x / horizontal, 0, -cameraOffset.z / horizontal);
        const right = new Vector3(forward.z, 0, -forward.x);
        const focus = Vector3.Zero();

        const worldOpts = {
            minutes: 480,
            vehicleId: null,
            objective: 'work',
            lowDetail: false,
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            projectionMode: false,
            lang: 'en'
        };

        function applyLighting() {
            const t = Math.max(0, Math.min(1, (worldOpts.minutes - 480) / (1320 - 480)));
            const evening = Math.max(0, (t - 0.55) / 0.45);
            const r = 0.67 - evening * 0.42;
            const g = 0.81 - evening * 0.46;
            const b = 0.81 - evening * 0.34;
            scene.clearColor = new Color4(r, g, b, 1);
            sky.intensity = 0.68 - evening * 0.28;
            sun.intensity = 0.72 - evening * 0.36;
            const warm = evening > 0.2 ? 1 : 0;
            sun.diffuse = Color3.Lerp(Color3.FromHexString('#FFF2D7'), Color3.FromHexString('#F5A26B'), evening);
            lampBulbMat.emissiveColor = new Color3(0.2 + evening * 0.8, 0.16 + evening * 0.65, 0.06 + evening * 0.25);
            windowGlowMat.emissiveColor = new Color3(0.02 + warm * 0.42 * evening, 0.04 + warm * 0.32 * evening, 0.05 + warm * 0.12 * evening);
        }

        function setWorldState(next = {}) {
            const labelChanged = next.lang !== undefined && next.lang !== worldOpts.lang ||
                next.projectionMode !== undefined && next.projectionMode !== worldOpts.projectionMode;
            Object.assign(worldOpts, next);
            applyLighting();
            updateParkedCar(worldOpts.vehicleId);
            if (worldOpts.lowDetail) {
                for (const t of traffic) t.mesh.setEnabled(false);
                for (const n of npcs) n.node.setEnabled(false);
                for (const c of clouds) c.node.setEnabled(false);
            } else {
                for (const t of traffic) t.mesh.setEnabled(true);
                for (const n of npcs) n.node.setEnabled(true);
                for (const c of clouds) c.node.setEnabled(true);
            }
            if (labelChanged) {
                for (const [id, venue] of Object.entries(venues)) {
                    const text = worldOpts.lang === 'es' ? venue.titleEs : venue.title;
                    const tex = createLabelTexture(text, venue.accent, worldOpts.projectionMode);
                    labels[id].material.diffuseTexture?.dispose();
                    labels[id].material.diffuseTexture = tex;
                    labels[id].material.emissiveTexture = tex;
                    const s = worldOpts.projectionMode ? 1.24 : 1;
                    labels[id].scaling.setAll(s);
                }
            }
        }

        function refreshNearby() {
            const current = Object.keys(venues).find(id => {
                const venue = venues[id];
                return Math.hypot(avatar.position.x - venue.x, avatar.position.z - venue.z) < 1.65;
            }) || null;
            if (current !== nearby) {
                nearby = current;
                onNearby(current);
            }
        }
        function interact(id) {
            route = [];
            destination = null;
            keys.clear();
            const distance = Math.round((travel.walk + travel.drive) * 100 / 27) / 100;
            const arrivalMode = travel.drive > travel.walk ? 'drive' : 'walk';
            mode = 'walk';
            travel.walk = 0;
            travel.drive = 0;
            if (distance >= 0.075 && onTravel?.({ id, distance, mode: arrivalMode }) === false) return;
            onInteract(id);
        }
        function goTo(id, options = {}) {
            if (!Object.prototype.hasOwnProperty.call(venues, id) || isPaused()) return;
            if (nearby === id) {
                interact(id);
                return;
            }
            const venue = venues[id];
            destination = id;
            mode = options.mode === 'drive' ? 'drive' : 'walk';
            if (mode === 'drive') {
                selectCar(options.vehicleId);
                window.FFAudio?.play('engine');
                const { x, z } = avatar.position;
                const departure = { x, z: Math.sign(z) * 0.85 };
                const arrival = { x: venue.x, z: Math.sign(venue.z) * 0.85 };
                route = [
                    ...makePath(departure.x, departure.z),
                    ...makePath(arrival.x, arrival.z, departure.x, departure.z),
                    ...makePath(venue.x, venue.z, arrival.x, arrival.z)
                ];
            } else {
                route = makePath(venue.x, venue.z);
            }
        }
        function resetPosition() {
            route = [];
            destination = null;
            mode = 'walk';
            travel.walk = 0;
            travel.drive = 0;
            keys.clear();
            avatar.position.set(xStart, 0.03, zStart);
            avatar.rotation.y = 0.7;
            walkPhase = 0;
            stepAmplitude = 0;
            followX = xStart * 0.26;
            followZ = 0;
            refreshNearby();
        }

        function onKeydown(event) {
            if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, textarea, select, [contenteditable]') || isPaused()) return;
            const key = event.key.toLowerCase();
            if (movementKeys.includes(key)) {
                event.preventDefault();
                keys.add(key);
            } else if (key === 'e' && nearby && !event.repeat) {
                event.preventDefault();
                interact(nearby);
            }
        }
        function onKeyup(event) { keys.delete(event.key.toLowerCase()); }
        function onBlur() { keys.clear(); }

        function onPointer(event) {
            if (isPaused() || !event.isPrimary || event.button !== 0) return;
            window.FFAudio?.unlock();
            const rect = canvas.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            const pick = scene.pick(x, y, mesh => Boolean(mesh.metadata?.venue), false, camera);
            const id = pick?.pickedMesh?.metadata?.venue;
            if (id) {
                goTo(id);
                return;
            }
            const ray = scene.createPickingRay(x, y, B.Matrix.Identity(), camera);
            if (ray.direction.y >= -0.001) return;
            const distance = -ray.origin.y / ray.direction.y;
            const hitX = ray.origin.x + ray.direction.x * distance;
            const hitZ = ray.origin.z + ray.direction.z * distance;
            destination = null;
            mode = 'walk';
            route = makePath(hitX, hitZ);
            if (route.length) {
                clickRipple.position.set(hitX, 0.06, hitZ);
                clickRipple.scaling.setAll(0.4);
                rippleLife = 0.45;
            }
        }

        function updateCameraOrtho() {
            const aspect = Math.max(0.25, engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()));
            const halfHeight = Math.max(11.5, Math.min(15.2, 16.5 / aspect)) / zoomFactor;
            camera.orthoTop = halfHeight;
            camera.orthoBottom = -halfHeight;
            camera.orthoLeft = -halfHeight * aspect;
            camera.orthoRight = halfHeight * aspect;
        }

        function resize() {
            const ratio = Math.max(1, Math.min(1.6, window.devicePixelRatio || 1));
            const pixels = canvas.clientWidth * canvas.clientHeight;
            const pixelLimit = Math.sqrt(1250000 / Math.max(1, pixels));
            engine.setHardwareScalingLevel(1 / Math.min(ratio, pixelLimit));
            engine.resize();
            updateCameraOrtho();
        }

        function zoomBy(delta) {
            zoomFactor = Math.max(0.74, Math.min(1.38, zoomFactor + delta));
            updateCameraOrtho();
        }

        function recenterCamera() {
            zoomFactor = 1;
            followX = avatar.position.x * 0.45;
            followZ = avatar.position.z * 0.35;
            updateCameraOrtho();
        }

        function onWheel(event) {
            if (isPaused()) return;
            event.preventDefault();
            zoomBy(event.deltaY < 0 ? 0.08 : -0.08);
        }

        function move(dx, dz) {
            const position = avatar.position;
            const startX = position.x;
            const startZ = position.z;
            const x = position.x + dx;
            const z = position.z + dz;
            if (canWalk(x, position.z)) position.x = x;
            if (canWalk(position.x, z)) position.z = z;
            travel[mode] += Math.hypot(position.x - startX, position.z - startZ);
            if (dx || dz) avatar.rotation.y = Math.atan2(dx, dz);
        }

        function pollGamepadInput() {
            const pads = navigator.getGamepads?.();
            const gp = pads?.[0];
            if (!gp) return { gx: 0, gz: 0 };
            const gx = Math.abs(gp.axes[0] || 0) > 0.22 ? gp.axes[0] : 0;
            const gz = Math.abs(gp.axes[1] || 0) > 0.22 ? -gp.axes[1] : 0;
            if (gp.buttons?.[0]?.pressed && nearby && !isPaused()) {
                interact(nearby);
            }
            return { gx, gz };
        }

        function tickMove(dt) {
            if (isPaused()) {
                keys.clear();
                return false;
            }
            const { gx, gz } = pollGamepadInput();
            const horizontalInput = (Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'))) || gx;
            const verticalInput = (Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'))) || gz;
            if (Math.abs(horizontalInput) > 0.05 || Math.abs(verticalInput) > 0.05) {
                route = [];
                destination = null;
                mode = 'walk';
                const len = Math.max(1, Math.hypot(horizontalInput, verticalInput));
                const step = 5.25 * dt / len;
                move((right.x * horizontalInput + forward.x * verticalInput) * step, (right.z * horizontalInput + forward.z * verticalInput) * step);
                return true;
            }
            let budget = (mode === 'drive' ? 15.6 : 7.4) * dt;
            const walking = route.length > 0;
            while (route.length && budget > 0) {
                const point = route[0];
                const dx = point.x - avatar.position.x;
                const dz = point.z - avatar.position.z;
                const distance = Math.hypot(dx, dz);
                if (distance < 0.025) { route.shift(); continue; }
                const amount = Math.min(distance, budget);
                const scale = amount / distance;
                move(dx * scale, dz * scale);
                budget -= amount;
            }
            if (!route.length && destination) {
                const id = destination;
                destination = null;
                refreshNearby();
                if (nearby === id) interact(id);
            }
            return walking;
        }

        function render() {
            const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
            elapsed += dt;

            // Low-FPS watchdog (after warm-up)
            const fps = engine.getFps();
            if (elapsed > 3 && fps > 0 && fps < 22 && !worldOpts.lowDetail && !lowFpsReported) {
                lowFpsAccum += dt;
                if (lowFpsAccum > 4) {
                    lowFpsReported = true;
                    onLowFps?.();
                }
            } else {
                lowFpsAccum = Math.max(0, lowFpsAccum - dt);
            }

            const walking = tickMove(dt);
            const driving = mode === 'drive' && route.length > 0;
            avatar.setEnabled(!driving);
            car?.setEnabled(driving);
            if (driving) {
                car.position.set(avatar.position.x, 0.047, avatar.position.z);
                car.rotation.y = avatar.rotation.y;
                parkedCar?.setEnabled(false);
            } else if (parkedCar) {
                parkedCar.setEnabled(true);
            }
            refreshNearby();
            stepAmplitude += ((walking ? 1 : 0) - stepAmplitude) * Math.min(1, dt * 10);
            if (walking) {
                walkPhase += dt * 13;
                if (!driving && elapsed - lastStepSound > 0.34) {
                    lastStepSound = elapsed;
                    window.FFAudio?.play('step');
                }
            }
            const stride = worldOpts.reducedMotion ? 0 : Math.sin(walkPhase) * stepAmplitude;
            avatar.position.y = 0.028 + Math.abs(stride) * 0.06;
            for (let i = 0; i < 2; i++) {
                const swing = stride * (i === 0 ? 1 : -1);
                arms[i].rotation.x = swing * 0.31;
                legs[i].rotation.x = -swing * 0.44;
            }
            personShadow.position.x = avatar.position.x + 0.1;
            personShadow.position.z = avatar.position.z + 0.13;
            personShadow.scaling.set(driving ? 1.5 : 1.02, driving ? 1.35 : 0.56, 1);

            for (let i = 0; i < fountainJet.length; i++) {
                const phase = ((worldOpts.reducedMotion ? 0 : elapsed * 0.84) + i / fountainJet.length) % 1;
                const angle = i * Math.PI * 0.76;
                fountainJet[i].position.set(fountain.x + Math.sin(angle) * phase * 0.56, 1.16 + 2.7 * phase * (1 - phase), fountain.z + Math.cos(angle) * phase * 0.56);
            }

            if (!worldOpts.lowDetail && !worldOpts.reducedMotion) {
                for (const t of traffic) {
                    t.x += t.dir * t.speed * dt;
                    if (t.x > 36) t.x = -36;
                    if (t.x < -36) t.x = 36;
                    t.mesh.position.x = t.x;
                }
                for (const n of npcs) {
                    n.x += n.dir * n.speed * dt;
                    if (n.x > n.maxX) { n.x = n.maxX; n.dir = -1; }
                    if (n.x < n.minX) { n.x = n.minX; n.dir = 1; }
                    n.node.position.x = n.x;
                    n.node.position.y = 0.03 + Math.abs(Math.sin(elapsed * 6 + n.x)) * 0.04;
                    n.node.rotation.y = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
                }
                for (const c of clouds) {
                    c.node.position.x += c.speed * dt;
                    if (c.node.position.x > 36) c.node.position.x = -36;
                }
                for (const c of canopySway) {
                    c.node.rotation.z = Math.sin(elapsed * 1.1 + c.phase) * 0.028;
                }
            }

            // Objective beacon & entrance ring highlight
            const obj = worldOpts.objective && venues[worldOpts.objective] ? worldOpts.objective : null;
            if (obj) {
                const v = venues[obj];
                beacon.setEnabled(true);
                const bob = worldOpts.reducedMotion ? 0 : Math.sin(elapsed * 3.4) * 0.25;
                beacon.position.set(v.x, 2.25 + bob, v.z);
                if (!worldOpts.reducedMotion) beacon.rotation.y = elapsed * 1.6;
            } else {
                beacon.setEnabled(false);
            }

            for (const [id, r] of Object.entries(rings)) {
                const active = id === obj || id === nearby;
                const scale = active && !worldOpts.reducedMotion ? 1.14 + Math.sin(elapsed * 4.5) * 0.1 : active ? 1.12 : 1;
                r.mesh.scaling.setAll(scale);
                r.mat.emissiveColor = r.accent.scale(active ? 0.85 : 0.28);
            }

            if (rippleLife > 0) {
                rippleLife = Math.max(0, rippleLife - dt);
                const p = 1 - rippleLife / 0.45;
                clickRipple.scaling.setAll(0.4 + p * 1.4);
                rippleMat.alpha = (1 - p) * 0.85;
            } else {
                rippleMat.alpha = 0;
            }

            for (const p of confettiPool) {
                if (p.life <= 0) continue;
                p.life -= dt;
                p.vy -= 9.5 * dt;
                p.mesh.position.x += p.vx * dt;
                p.mesh.position.y += p.vy * dt;
                p.mesh.position.z += p.vz * dt;
                p.mesh.rotation.x += 5 * dt;
                p.mesh.rotation.y += 4 * dt;
                if (p.life <= 0 || p.mesh.position.y < 0.05) p.mesh.setEnabled(false);
            }

            const baseLabelScale = worldOpts.projectionMode ? 1.24 : 1;
            if (!worldOpts.reducedMotion && nearby) {
                labels[nearby].scaling.setAll(baseLabelScale * (1.06 + Math.sin(elapsed * 3.8) * 0.033));
            }
            for (const id of Object.keys(labels)) {
                if (id !== nearby && Math.abs(labels[id].scaling.x - baseLabelScale) > 0.005) {
                    labels[id].scaling.setAll(baseLabelScale);
                }
            }

            const panorama = Math.max(0.28, Math.min(0.88, 1.3 - (engine.getRenderWidth() / Math.max(1, engine.getRenderHeight())) * 0.49));
            const smoothing = worldOpts.reducedMotion ? 1 : Math.min(1, dt * 3.5);
            followX += (avatar.position.x * panorama - followX) * smoothing;
            followZ += (avatar.position.z * panorama * 0.60 - followZ) * smoothing;
            focus.set(followX, 0.33, followZ + 1.2);
            camera.position.copyFrom(cameraOffset).addInPlace(focus);
            camera.setTarget(focus);
            scene.render();
        }

        for (const mesh of scene.meshes) {
            if (!mesh.parent && !mesh.billboardMode && !dynamicAnimated.has(mesh)) {
                mesh.freezeWorldMatrix();
            }
        }

        function projectVenue(venueId) {
            const target = venueId && venues[venueId] ? new Vector3(venues[venueId].x, 2.4, venues[venueId].z) : avatar.position.add(new Vector3(0, 2.1, 0));
            const w = canvas.clientWidth || 1;
            const h = canvas.clientHeight || 1;
            try {
                const rw = engine.getRenderWidth() || 1;
                const rh = engine.getRenderHeight() || 1;
                const projected = Vector3.Project(target, B.Matrix.Identity(), scene.getTransformMatrix(), camera.viewport.toGlobal(rw, rh));
                return { x: (projected.x / rw) * w, y: (projected.y / rh) * h };
            } catch {
                return { x: w * 0.5, y: h * 0.4 };
            }
        }

        function getMinimapState() {
            return {
                bounds,
                player: { x: avatar.position.x, z: avatar.position.z, rotY: avatar.rotation.y },
                venues: Object.entries(venues).map(([id, v]) => ({ id, x: v.x, z: v.z, accent: v.accent, title: worldOpts.lang === 'es' ? v.titleEs : v.title }))
            };
        }

        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        window.addEventListener('keydown', onKeydown);
        window.addEventListener('keyup', onKeyup);
        window.addEventListener('blur', onBlur);
        canvas.addEventListener('pointerup', onPointer);
        canvas.addEventListener('wheel', onWheel, { passive: false });
        resize();
        applyLighting();
        engine.runRenderLoop(render);
        return {
            goTo,
            resetPosition,
            setWorldState,
            celebrate,
            zoomBy,
            recenterCamera,
            projectVenue,
            getMinimapState,
            dispose() {
                observer.disconnect();
                window.removeEventListener('keydown', onKeydown);
                window.removeEventListener('keyup', onKeyup);
                window.removeEventListener('blur', onBlur);
                canvas.removeEventListener('pointerup', onPointer);
                canvas.removeEventListener('wheel', onWheel);
                engine.stopRenderLoop();
                scene.dispose();
                engine.dispose();
            }
        };
    }

    window.FFWorld = { mount, venues };
})();
