/* Babylon.js 9.37.0 IIFE bundle for GraveGain2DA.
 * Build from repo root:
 * npx --no-install esbuild games/gravegain2dA/vendor/babylon-2da.entry.js --bundle --format=iife --global-name=BABYLON --target=es2020 --minify --outfile=games/gravegain2dA/vendor/babylon-2da.js
 */
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder.js';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder.js';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder.js';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder.js';
import { CreatePolyhedron } from '@babylonjs/core/Meshes/Builders/polyhedronBuilder.js';
import { CreateLines } from '@babylonjs/core/Meshes/Builders/linesBuilder.js';

import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture.js';
import '@babylonjs/core/Engines/Extensions/engine.rawTexture.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import '@babylonjs/core/Meshes/instancedMesh.js';
import '@babylonjs/core/Culling/ray.js';
import '@babylonjs/core/Layers/effectLayerSceneComponent.js';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js';

export const MeshBuilder = {
    CreateBox,
    CreateSphere,
    CreateCylinder,
    CreatePlane,
    CreateGround,
    CreateTorus,
    CreateDisc,
    CreatePolyhedron,
    CreateLines
};

export { Engine } from '@babylonjs/core/Engines/engine.js';
export { Scene } from '@babylonjs/core/scene.js';
export { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
export { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
export { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
export { PointLight } from '@babylonjs/core/Lights/pointLight.js';
export { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';
export { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
export { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
export { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js';
export { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
export { Constants } from '@babylonjs/core/Engines/constants.js';
export { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration.js';
export { GlowLayer } from '@babylonjs/core/Layers/glowLayer.js';
export { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
export { Mesh } from '@babylonjs/core/Meshes/mesh.js';
export { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
export { Vector2, Vector3, Matrix, Quaternion } from '@babylonjs/core/Maths/math.vector.js';
export { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
export { Plane } from '@babylonjs/core/Maths/math.plane.js';
export { Ray } from '@babylonjs/core/Culling/ray.js';
export { Viewport } from '@babylonjs/core/Maths/math.viewport.js';
export { Scalar } from '@babylonjs/core/Maths/math.scalar.js';
