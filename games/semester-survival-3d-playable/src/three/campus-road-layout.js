export const CAMPUS_ROAD_SCALE = 0.75;
export const CAMPUS_ROAD_SEGMENT_LENGTH = 120;
export const CAMPUS_ROAD_CENTER_X = 48.75;
export const CAMPUS_ROAD_BASE_Z = -55;
export const CAMPUS_LANE_X = Object.freeze([-2.4, 0, 2.4]);
export const PLAYGROUND_LANE_X = Object.freeze([-4.68, 0, 4.68]);
export const CAMPUS_ROAD_HALF_WIDTH = 3.75;
export function getCampusRoadTransform(segment = 0, travelOffset = 0) {
  const index = Math.max(0, Math.floor(Number(segment) || 0));
  const offset = ((Number(travelOffset) || 0) % CAMPUS_ROAD_SEGMENT_LENGTH + CAMPUS_ROAD_SEGMENT_LENGTH) % CAMPUS_ROAD_SEGMENT_LENGTH;
  return {
    x: CAMPUS_ROAD_CENTER_X,
    y: 0,
    z: CAMPUS_ROAD_BASE_Z - index * CAMPUS_ROAD_SEGMENT_LENGTH + offset
  };
}
export function campusLanesFitRoad() {
  return CAMPUS_LANE_X.every(x => Math.abs(x) < CAMPUS_ROAD_HALF_WIDTH) &&
    CAMPUS_LANE_X[0] < 0 && CAMPUS_LANE_X[1] === 0 && CAMPUS_LANE_X[2] > 0;
}
