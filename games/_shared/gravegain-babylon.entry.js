/* Build from the repo root. Upstream license and notices are in this directory.
 * npm install --no-save --package-lock=false @babylonjs/core@9.37.0 esbuild@0.25.12
 * npx --no-install esbuild games/_shared/gravegain-babylon.entry.js --bundle --format=iife --global-name=GraveGainBabylon --target=es2020 --minify --outfile=games/_shared/gravegain-babylon.bundle.js
 */
import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Camera } from '@babylonjs/core/Cameras/camera.js';
import { Geometry } from '@babylonjs/core/Meshes/geometry.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase.js';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration.js';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
import { Constants } from '@babylonjs/core/Engines/constants.js';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
import { PointLight } from '@babylonjs/core/Lights/pointLight.js';
import { SpotLight } from '@babylonjs/core/Lights/spotLight.js';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';

const THREE = window.THREE;
const attributes = [
    ['position', VertexBuffer.PositionKind],
    ['normal', VertexBuffer.NormalKind],
    ['uv', VertexBuffer.UVKind],
    ['color', VertexBuffer.ColorKind]
];

function copyColor(target, source, intensity = 1) {
    target.set(source.r * intensity, source.g * intensity, source.b * intensity);
}

class LinearSceneColors extends MaterialPluginBase {
    constructor(material) {
        super(material, 'GraveGainLinearSceneColors', 100, {}, true, true);
    }

    getCustomCode(shaderType) {
        if (shaderType !== 'fragment') return null;
        // Scene colors were authored in linear space. StandardMaterial
        // normally linearizes its color immediately before applying ACES.
        return { CUSTOM_FRAGMENT_BEFORE_FOG: 'color.rgb = toGammaSpace(max(color.rgb, vec3(0.0)));' };
    }
}

class SceneCamera extends Camera {
    view = Matrix.Identity();

    _getViewMatrix() {
        return this.view;
    }
}

export class Renderer {
    constructor({ canvas, antialias, powerPreference }) {
        this.canvas = canvas;
        this.engine = new Engine(canvas, antialias, { powerPreference, stencil: false, doNotHandleTouchAction: true });
        this.scene = new Scene(this.engine);
        this.scene.useRightHandedSystem = true;
        const image = this.scene.imageProcessingConfiguration;
        image.toneMappingEnabled = true;
        image.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
        this.scene.skipPointerMovePicking = true;
        this.scene.skipPointerDownPicking = true;
        this.scene.skipPointerUpPicking = true;
        this.projection = Matrix.Identity();
        this.camera = new SceneCamera('GraveGain camera', Vector3.Zero(), this.scene);
        this.scene.activeCamera = this.camera;
        this.objects = new Map();
        this.tileBatches = new WeakMap();
        this.geometry = new Map();
        this.materials = new Map();
        this.textures = new Map();
        this.shadowMap = { enabled: false };
        this.toneMappingExposure = 1;
        this.pixelRatio = 1;
        this.spriteGeometry = new THREE.PlaneGeometry(1, 1);
        this.spritePosition = new THREE.Vector3();
        this.spriteScale = new THREE.Vector3();
        this.spriteRotation = new THREE.Quaternion();
        this.cameraRotation = new THREE.Quaternion();
        this.spriteRoll = new THREE.Quaternion();
        this.spriteAxis = new THREE.Vector3(0, 0, 1);
        this.spriteMatrix = new THREE.Matrix4();
        this.frame = 0;
        this.visit = this.visit.bind(this);
    }

    setSize(width, height, updateStyle = true) {
        this.width = width;
        this.height = height;
        if (updateStyle) {
            this.canvas.style.width = width + 'px';
            this.canvas.style.height = height + 'px';
        }
        this.engine.setSize(Math.max(1, Math.floor(width * this.pixelRatio)), Math.max(1, Math.floor(height * this.pixelRatio)));
    }

    getPixelRatio() {
        return this.pixelRatio;
    }

    setPixelRatio(ratio) {
        if (ratio === this.pixelRatio) return;
        this.pixelRatio = ratio;
        if (this.width) this.setSize(this.width, this.height, false);
    }

    syncGeometry(source, key) {
        let entry = this.geometry.get(key);
        if (!entry) {
            entry = { resource: new Geometry('GraveGain geometry', this.scene), versions: {}, refs: 0 };
            this.geometry.set(key, entry);
        }
        if (entry.frame === this.frame) return entry;
        entry.frame = this.frame;
        for (const [name, kind] of attributes) {
            const data = source.attributes[name];
            if (!data) continue;
            const previous = entry.versions[name];
            if (previous?.data === data) {
                if (previous.version !== data.version) entry.resource.updateVerticesData(kind, data.array, true);
                previous.version = data.version;
            } else {
                entry.resource.setVerticesData(kind, data.array, true, data.itemSize);
                entry.versions[name] = { data, version: data.version };
            }
        }
        if (source.index && (source.index !== entry.index || source.index.version !== entry.indexVersion)) {
            entry.resource.setIndices(source.index.array);
            entry.index = source.index;
            entry.indexVersion = source.index.version;
        }
        return entry;
    }

    syncTexture(source) {
        let entry = this.textures.get(source);
        if (!entry) {
            const { width, height } = source.image;
            const canRepeat = !this.engine.needPOTTextures ||
                ((width & (width - 1)) === 0 && (height & (height - 1)) === 0);
            // Prevent DynamicTexture from resizing (and clearing) a game
            // canvas when WebGL 1 cannot generate mipmaps for its dimensions.
            const mipmaps = canRepeat && source.generateMipmaps;
            const sampling = mipmaps ? Texture.TRILINEAR_SAMPLINGMODE : Texture.BILINEAR_SAMPLINGMODE;
            const resource = new DynamicTexture('GraveGain canvas', source.image, this.scene, mipmaps, sampling);
            entry = { resource, canRepeat, refs: 0 };
            this.textures.set(source, entry);
        }
        if (entry.frame === this.frame) return entry;
        entry.frame = this.frame;
        const texture = entry.resource;
        if (source.version !== entry.version) {
            texture.update(source.flipY);
            entry.version = source.version;
        }
        texture.anisotropicFilteringLevel = source.anisotropy;
        texture.wrapU = entry.canRepeat && source.wrapS === THREE.RepeatWrapping ? Texture.WRAP_ADDRESSMODE : Texture.CLAMP_ADDRESSMODE;
        texture.wrapV = entry.canRepeat && source.wrapT === THREE.RepeatWrapping ? Texture.WRAP_ADDRESSMODE : Texture.CLAMP_ADDRESSMODE;
        texture.uScale = source.repeat.x;
        texture.vScale = source.repeat.y;
        texture.uOffset = source.offset.x;
        texture.vOffset = source.offset.y;
        return entry;
    }

    syncMaterial(source, object) {
        let entry = this.materials.get(source);
        if (!entry) {
            const resource = new StandardMaterial('GraveGain material', this.scene);
            new LinearSceneColors(resource);
            resource.maxSimultaneousLights = 8;
            resource.skipOutOfRangeLighting = true;
            entry = { resource, refs: 0 };
            this.materials.set(source, entry);
        }
        if (entry.frame === this.frame) return entry;
        entry.frame = this.frame;
        const material = entry.resource;
        const unlit = !source.isMeshStandardMaterial && !source.isMeshPhongMaterial && !source.isMeshLambertMaterial;
        material.disableLighting = unlit;
        copyColor(material.diffuseColor, source.color);
        if (unlit) {
            material.emissiveColor.setAll(1);
            material.linkEmissiveWithDiffuse = true;
        } else {
            material.ambientColor.setAll(1);
            if (source.emissive) copyColor(material.emissiveColor, source.emissive, source.emissiveIntensity);
            const gloss = 1 - (source.roughness ?? 0.7);
            material.specularColor.setAll(gloss * 0.28);
            material.specularPower = 8 + gloss * 88;
        }
        if (entry.map !== source.map) {
            if (entry.texture) entry.texture.refs--;
            entry.map = source.map;
            entry.texture = source.map ? this.syncTexture(source.map) : null;
            if (entry.texture) entry.texture.refs++;
            material.diffuseTexture = entry.texture?.resource ?? null;
        } else if (entry.texture) {
            this.syncTexture(source.map);
        }
        if (entry.texture && !entry.texture.resource.hasAlpha) entry.texture.resource.hasAlpha = true;
        material.useAlphaFromDiffuseTexture = !!source.transparent;
        material.alpha = source.opacity;
        material.transparencyMode = source.transparent ? Constants.MATERIAL_ALPHABLEND :
            source.alphaTest > 0 ? Constants.MATERIAL_ALPHATEST : Constants.MATERIAL_OPAQUE;
        material.alphaCutOff = source.alphaTest;
        material.alphaMode = source.blending === THREE.AdditiveBlending ? Constants.ALPHA_ADD : Constants.ALPHA_COMBINE;
        material.disableDepthWrite = !source.depthWrite;
        material.depthFunction = source.depthTest ? Constants.LEQUAL : Constants.ALWAYS;
        material.backFaceCulling = source.side !== THREE.DoubleSide;
        material.twoSidedLighting = !material.backFaceCulling;
        material.cullBackFaces = source.side !== THREE.BackSide;
        material.fogEnabled = source.fog !== false;
        if (object.isLine) {
            material.fillMode = object.isLineSegments ? Constants.MATERIAL_LineListDrawMode : Constants.MATERIAL_LineStripDrawMode;
        } else {
            material.fillMode = source.isPointsMaterial ? Constants.MATERIAL_PointFillMode :
                source.wireframe ? Constants.MATERIAL_WireFrameFillMode : Constants.MATERIAL_TriangleFillMode;
        }
        if (source.isPointsMaterial) material.pointSize = Math.max(1, source.size * this.pixelRatio);
        return entry;
    }

    syncMesh(source, entry, visible) {
        const sourceGeometry = source.isSprite ? this.spriteGeometry : source.geometry;
        // Babylon stores thin-instance matrix attributes on Geometry. Sharing it
        // between separate instance batches would overwrite their vertex bindings.
        const geometry = this.syncGeometry(sourceGeometry, source.isInstancedMesh ? source : sourceGeometry);
        const material = this.syncMaterial(source.material, source);
        if (!entry.mesh) {
            const mesh = entry.mesh = new Mesh(source.name || 'GraveGain mesh', this.scene);
            mesh.isPickable = false;
            mesh.sideOrientation = Constants.MATERIAL_CounterClockWiseSideOrientation;
            entry.matrix = Matrix.Identity();
            if (source.isInstancedMesh) mesh.doNotSyncBoundingInfo = true;
        }
        const mesh = entry.mesh;
        if (entry.geometry !== geometry) {
            if (entry.geometry) {
                entry.geometry.refs--;
                entry.geometry.resource.releaseForMesh(mesh);
            }
            entry.geometry = geometry;
            geometry.refs++;
            geometry.resource.applyToMesh(mesh);
            mesh.isUnIndexed = !sourceGeometry.index;
        }
        if (entry.material !== material) {
            if (entry.material) entry.material.refs--;
            entry.material = material;
            material.refs++;
            mesh.material = material.resource;
        }
        mesh.setEnabled(visible && source.material.visible && (!source.isInstancedMesh || source.count > 0));
        mesh.alphaIndex = source.renderOrder;
        mesh.receiveShadows = source.receiveShadow;
        let world = source.matrixWorld;
        if (source.isSprite) {
            world.decompose(this.spritePosition, this.spriteRotation, this.spriteScale);
            this.spriteRoll.setFromAxisAngle(this.spriteAxis, source.material.rotation);
            this.spriteRotation.copy(this.cameraRotation).multiply(this.spriteRoll);
            if (!source.material.sizeAttenuation) {
                const p = this.camera.view.m;
                this.spriteScale.multiplyScalar(Math.abs(p[2] * this.spritePosition.x + p[6] * this.spritePosition.y + p[10] * this.spritePosition.z + p[14]));
            }
            const dx = (0.5 - source.center.x) * this.spriteScale.x;
            const dy = (0.5 - source.center.y) * this.spriteScale.y;
            this.spritePosition.add(this.spriteAxis.set(dx, dy, 0).applyQuaternion(this.spriteRotation));
            this.spriteAxis.set(0, 0, 1);
            world = this.spriteMatrix.compose(this.spritePosition, this.spriteRotation, this.spriteScale);
        }
        const data = world.elements;
        const current = entry.matrix.m;
        let changed = !entry.matrixReady;
        for (let i = 0; !changed && i < 16; i++) changed = current[i] !== Math.fround(data[i]);
        if (changed) {
            Matrix.FromArrayToRef(data, 0, entry.matrix);
            mesh.freezeWorldMatrix(entry.matrix);
            entry.matrixReady = true;
        }
        if (source.isInstancedMesh) {
            const instances = source.instanceMatrix;
            const versionChanged = entry.instances !== instances || entry.instanceVersion !== instances.version;
            if (entry.instances !== instances) {
                mesh.thinInstanceSetBuffer('matrix', instances.array, 16, !!source.userData.babylonTileBatch);
                entry.instances = instances;
            } else if (versionChanged) {
                mesh.thinInstanceBufferUpdated('matrix');
            }
            if (versionChanged || mesh.thinInstanceCount !== source.count) {
                mesh.thinInstanceCount = source.count;
                if (source.count > 0) mesh.thinInstanceRefreshBoundingInfo();
                entry.instanceVersion = instances.version;
            }
        }
    }

    syncLight(source, entry, visible) {
        if (source.isAmbientLight) {
            if (visible) copyColor(this.scene.ambientColor, source.color, source.intensity);
            return;
        }
        if (!entry.light) {
            const name = source.name || source.type;
            if (source.isHemisphereLight) entry.light = new HemisphericLight(name, Vector3.Up(), this.scene);
            else if (source.isDirectionalLight) entry.light = new DirectionalLight(name, Vector3.Down(), this.scene);
            else if (source.isPointLight) entry.light = new PointLight(name, Vector3.Zero(), this.scene);
            else if (source.isSpotLight) entry.light = new SpotLight(name, Vector3.Zero(), Vector3.Down(), 1, 1, this.scene);
            else return;
        }
        const light = entry.light;
        const data = source.matrixWorld.elements;
        light.setEnabled(visible);
        copyColor(light.diffuse, source.color);
        light.intensity = source.intensity;
        if (source.isHemisphereLight) {
            copyColor(light.groundColor, source.groundColor);
            light.direction.set(data[12], data[13], data[14]).normalize();
            return;
        }
        light.position?.set(data[12], data[13], data[14]);
        if (source.target) {
            source.target.updateWorldMatrix(true, false);
            const target = source.target.matrixWorld.elements;
            light.direction.set(target[12] - data[12], target[13] - data[13], target[14] - data[14]).normalize();
        }
        if (source.distance !== undefined) light.range = source.distance || Number.MAX_VALUE;
        if (source.isSpotLight) {
            light.angle = source.angle * 2;
            // StandardMaterial uses the exponent to soften the cone.
            const edge = Math.max(0.001, Math.min(0.999, Math.cos(source.angle)));
            light.exponent = source.penumbra ? Math.log(1 - 0.98 * source.penumbra) / Math.log(edge) : 1;
        }
        if (source.shadow && source.castShadow && visible && this.shadowMap.enabled) {
            if (!entry.shadow) {
                entry.shadow = new ShadowGenerator(source.shadow.mapSize.x, light);
                entry.shadow.bias = -source.shadow.bias;
                entry.shadow.normalBias = source.shadow.normalBias;
                entry.shadow.usePercentageCloserFiltering = this.engine.webGLVersion > 1;
            }
        } else if (entry.shadow) {
            entry.shadow.dispose();
            entry.shadow = null;
        }
    }

    // Keep physics and raycasts on the original dungeon mesh. The renderer
    // groups immutable tile matrices so Babylon can cull whole regions.
    getTileBatches(source) {
        let batches = this.tileBatches.get(source);
        if (batches) return batches;
        const regionSize = 384; // Eight dungeon tiles.
        const regions = new Map();
        const data = source.instanceMatrix.array;
        for (let i = 0; i < source.count * 16; i += 16) {
            const x = Math.floor(data[i + 12] / regionSize);
            const z = Math.floor(data[i + 14] / regionSize);
            const key = x + ':' + z;
            let region = regions.get(key);
            if (!region) regions.set(key, region = []);
            region.push(i);
        }
        batches = [];
        for (const region of regions.values()) {
            const batch = new THREE.InstancedMesh(source.geometry, source.material, region.length);
            for (let i = 0; i < region.length; i++) {
                batch.instanceMatrix.array.set(data.subarray(region[i], region[i] + 16), i * 16);
            }
            batch.userData.babylonTileBatch = true;
            batches.push(batch);
        }
        this.tileBatches.set(source, batches);
        return batches;
    }

    visit(source, parentVisible) {
        const visible = parentVisible && source.visible;
        if (source.userData.babylonStaticTiles && source.count > 256) {
            for (const batch of this.getTileBatches(source)) {
                batch.matrixWorld = source.matrixWorld;
                batch.visible = source.visible;
                batch.material = source.material;
                batch.castShadow = source.castShadow;
                batch.receiveShadow = source.receiveShadow;
                this.visit(batch, parentVisible);
            }
        } else if (source.isLight || ((source.isMesh || source.isLine || source.isSprite || source.isPoints) &&
            source.material && !Array.isArray(source.material))) {
            let entry = this.objects.get(source);
            if (!entry && visible) {
                entry = {};
                this.objects.set(source, entry);
            }
            if (entry) {
                entry.frame = this.frame;
                if (source.isLight) this.syncLight(source, entry, visible);
                else if (visible) this.syncMesh(source, entry, true);
                else entry.mesh?.setEnabled(false);
            }
        }
        for (const child of source.children) this.visit(child, visible);
    }

    render(source, camera) {
        this.frame++;
        source.updateMatrixWorld();
        camera.updateWorldMatrix(true, false);
        const world = camera.matrixWorld.elements;
        this.camera.position.set(world[12], world[13], world[14]);
        this.camera.minZ = camera.near;
        this.camera.maxZ = camera.far;
        Matrix.FromArrayToRef(camera.projectionMatrix.elements, 0, this.projection);
        this.camera.freezeProjectionMatrix(this.projection);
        Matrix.FromArrayToRef(camera.matrixWorldInverse.elements, 0, this.camera.view);
        this.camera.getViewMatrix(true);
        this.cameraRotation.setFromRotationMatrix(camera.matrixWorld);
        if (source.background?.isColor) {
            this.scene.clearColor.set(source.background.r, source.background.g, source.background.b, 1);
        }
        this.scene.fogMode = source.fog ? Scene.FOGMODE_EXP2 : Scene.FOGMODE_NONE;
        if (source.fog) {
            copyColor(this.scene.fogColor, source.fog.color);
            this.scene.fogColor.toGammaSpaceToRef(this.scene.fogColor);
            this.scene.fogDensity = source.fog.density;
        }
        this.scene.ambientColor.setAll(0);
        this.scene.shadowsEnabled = this.shadowMap.enabled;
        this.scene.imageProcessingConfiguration.exposure = this.toneMappingExposure;
        this.visit(source, true);

        for (const [object, entry] of this.objects) {
            if (entry.frame === this.frame) continue;
            if (entry.mesh) {
                entry.geometry.resource.releaseForMesh(entry.mesh);
                entry.mesh.dispose();
            }
            entry.shadow?.dispose();
            entry.light?.dispose();
            if (entry.geometry) entry.geometry.refs--;
            if (entry.material) entry.material.refs--;
            this.objects.delete(object);
        }
        if (this.shadowMap.enabled) {
            for (const { shadow } of this.objects.values()) {
                if (!shadow) continue;
                const casters = shadow.getShadowMap().renderList;
                casters.length = 0;
                for (const [object, { mesh }] of this.objects) {
                    if (object.castShadow && mesh?.isEnabled()) casters.push(mesh);
                }
            }
        }
        this.releaseUnused(this.geometry);
        this.releaseUnused(this.materials);
        this.releaseUnused(this.textures);
        this.engine.beginFrame();
        try {
            this.scene.render(false);
        } finally {
            this.engine.endFrame();
        }
    }

    releaseUnused(cache) {
        for (const [source, entry] of cache) {
            if (entry.refs) continue;
            if (entry.texture) entry.texture.refs--;
            entry.resource.dispose();
            cache.delete(source);
        }
    }

    dispose() {
        this.engine.dispose();
        this.objects.clear();
        this.geometry.clear();
        this.materials.clear();
        this.textures.clear();
    }
}
