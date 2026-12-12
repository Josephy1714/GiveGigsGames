import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CAMPUS_LANE_X, CAMPUS_ROAD_BASE_Z, CAMPUS_ROAD_HALF_WIDTH, CAMPUS_ROAD_SEGMENT_LENGTH, CAMPUS_ROAD_SCALE, getCampusRoadTransform, getCampusRoadBounds, campusLanesFitRoad } from "../src/three/campus-road-layout.js";

test("three gameplay lanes fit within the imported campus asphalt width",()=>{
 assert.equal(CAMPUS_ROAD_SCALE,.75);
 assert.equal(CAMPUS_ROAD_HALF_WIDTH,3.75);
 assert.deepEqual(CAMPUS_LANE_X,[-2.4,0,2.4]);
 assert.equal(campusLanesFitRoad(),true);
});

test("campus road segment ends join the next segment without a gap",()=>{
 const a=getCampusRoadTransform(0,0);
 const b=getCampusRoadTransform(1,0);
 assert.equal(a.z-150,b.z+150);
 assert.equal(a.z-150,CAMPUS_ROAD_BASE_Z-150);
});

test("scrolling wraps smoothly and keeps segment ordering",()=>{
 const first=getCampusRoadTransform(0,35);
 const second=getCampusRoadTransform(1,35);
 assert.equal(second.z,first.z-CAMPUS_ROAD_SEGMENT_LENGTH);
 assert.equal(getCampusRoadTransform(0,335).z,getCampusRoadTransform(0,35).z);
});

test("transformed GLB asphalt bounds contain all three gameplay lane centers",()=>{
 const bounds=getCampusRoadBounds(0,0);
 assert.equal(bounds.minX,-3.75);
 assert.equal(bounds.maxX,3.75);
 assert.ok(CAMPUS_LANE_X.every(x=>x>bounds.minX&&x<bounds.maxX));
 assert.equal(bounds.maxZ,0);
 assert.equal(bounds.minZ,-300);
});


test("steel roadwork obstacles are partially embedded below the asphalt plane",()=>{
 const renderer=readFileSync(fileURLToPath(new URL("../src/three/runner-three-renderer.js",import.meta.url)),"utf8");
 assert.match(renderer,/const OBSTACLE_BURY_DEPTH=\.22/);
 assert.match(renderer,/v\.position\.set\(laneX\[o\.lane\?\?1\],-OBSTACLE_BURY_DEPTH,/);
 assert.match(renderer,/dataset\.obstacleBurialDepth=String\(OBSTACLE_BURY_DEPTH\)/);
});

test("tutorial victory drives a visible timed jump arc instead of freezing at takeoff",()=>{
 const renderer=readFileSync(fileURLToPath(new URL("../src/three/runner-three-renderer.js",import.meta.url)),"utf8");
 assert.match(renderer,/victoryJumpElapsed\/1\.35/);
 assert.match(renderer,/Math\.sin\(clamp\(victoryJumpElapsed\/1\.35,0,1\)\*Math\.PI\)\*1\.42/);
 assert.match(renderer,/dataset\.tutorialVictoryJumpHeight=jumpY\.toFixed\(3\)/);
});
