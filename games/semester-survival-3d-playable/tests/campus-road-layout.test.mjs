import test from "node:test";
import assert from "node:assert/strict";
import { CAMPUS_LANE_X, CAMPUS_ROAD_BASE_Z, CAMPUS_ROAD_HALF_WIDTH, CAMPUS_ROAD_SEGMENT_LENGTH, CAMPUS_ROAD_SCALE, getCampusRoadTransform, campusLanesFitRoad } from "../src/three/campus-road-layout.js";

test("three gameplay lanes fit within the imported campus asphalt width",()=>{
 assert.equal(CAMPUS_ROAD_SCALE,.75);
 assert.equal(CAMPUS_ROAD_HALF_WIDTH,3.75);
 assert.deepEqual(CAMPUS_LANE_X,[-2.4,0,2.4]);
 assert.equal(campusLanesFitRoad(),true);
});

test("campus road segment ends join the next segment without a gap",()=>{
 const a=getCampusRoadTransform(0,0);
 const b=getCampusRoadTransform(1,0);
 assert.equal(a.z-60,b.z+60);
 assert.equal(a.z-60,CAMPUS_ROAD_BASE_Z-60);
});

test("scrolling wraps smoothly and keeps segment ordering",()=>{
 const first=getCampusRoadTransform(0,35);
 const second=getCampusRoadTransform(1,35);
 assert.equal(second.z,first.z-CAMPUS_ROAD_SEGMENT_LENGTH);
 assert.equal(getCampusRoadTransform(0,155).z,getCampusRoadTransform(0,35).z);
});
