import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const assetPath=fileURLToPath(new URL("../assets/campus/university-campus (1).glb",import.meta.url));
test("Semester One campus GLB contains its real road, ground and fountain",()=>{
 const bytes=readFileSync(assetPath);
 assert.equal(bytes.toString("ascii",0,4),"glTF");
 assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const jsonLength=bytes.readUInt32LE(12);
 assert.equal(bytes.readUInt32LE(16),0x4e4f534a);
 const doc=JSON.parse(bytes.toString("utf8",20,20+jsonLength));
 const root=doc.nodes.find(node=>node.name==="University_Campus");
 const ground=doc.nodes.find(node=>node.name==="Ground");
 const fountain=doc.nodes.find(node=>node.name==="Fountain_4");
 assert.ok(root,"campus scene root exists");
 assert.ok(ground,"authored campus ground exists");
 assert.ok(fountain,"fountain landmark exists");
 const groundMesh=doc.meshes[ground.mesh];
 const road=groundMesh.primitives.find(primitive=>doc.materials[primitive.material]?.name==="Road_Asphalt");
 assert.ok(road,"Ground mesh includes the authored Road_Asphalt primitive");
 const position=doc.accessors[road.attributes.POSITION];
 assert.deepEqual(position.min,[-80,0,-70]);
 assert.deepEqual(position.max,[80,0,-60]);
});
