import { chapters } from './campaign.js';
import { towns } from './loot.js';
import { PLACES, WORLD_HALF } from './world.js';
import { ROADS } from './world-roads.js';
import { RESOURCE_NODES } from './professions.js';
import { DUNGEONS } from './activities.js';

export const atlasPlaces = [
  ...PLACES,
  ...DUNGEONS.map(dungeon => ({ ...dungeon, kind: 'dungeon', blurb: dungeon.desc }))
];

const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function waypointBearing(player, destination) {
  const dx = destination.x - player.x;
  const dz = destination.z - player.z;
  const angle = Math.atan2(dx, dz);
  return {
    distance: Math.hypot(dx, dz),
    angle,
    cardinal: bearings[(Math.round(angle / (Math.PI / 4)) + 8) % 8]
  };
}

function projection(width) {
  const center = width / 2;
  const scale = (center - (width > 200 ? 22 : 4)) / WORLD_HALF;
  return { center, scale, x: p => center + p.x * scale, y: p => center - p.z * scale };
}

export function pickAtlasPlace(width, px, py, places = atlasPlaces) {
  const { x, y } = projection(width);
  let nearest = null;
  let range = width / 32;
  for (const place of places) {
    const offset = Math.hypot(px - x(place), py - y(place));
    if (offset >= range) continue;
    nearest = place;
    range = offset;
  }
  return nearest;
}

export function createAtlas(canvas, detailed = false) {
  const context = canvas.getContext('2d');
  const { center, scale, x, y } = projection(canvas.width);

  function dot(position, size, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x(position), y(position), size, 0, Math.PI * 2);
    context.fill();
  }

  function drawTerrain() {
    context.fillStyle = '#131a29';
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle biome washes across the 1 km² map
    const half = canvas.width / 2;
    context.fillStyle = 'rgba(42, 92, 74, 0.22)';
    context.fillRect(0, 0, half, canvas.height * 0.72);
    context.fillStyle = 'rgba(84, 72, 108, 0.22)';
    context.fillRect(half, 0, half, canvas.height * 0.72);
    context.fillStyle = 'rgba(96, 62, 102, 0.25)';
    context.fillRect(0, canvas.height * 0.72, canvas.width, canvas.height * 0.28);

    context.strokeStyle = '#343e54';
    context.strokeRect(.5, .5, canvas.width - 1, canvas.height - 1);

    // Road network
    for (const seg of ROADS) {
      context.strokeStyle = seg.kind === 'main' ? '#706c72' : '#434b5e';
      context.lineWidth = seg.kind === 'main' ? 1.8 : 1;
      context.beginPath();
      context.moveTo(x({ x: seg.from[0], z: seg.from[1] }), y({ x: seg.from[0], z: seg.from[1] }));
      context.lineTo(x({ x: seg.to[0], z: seg.to[1] }), y({ x: seg.to[0], z: seg.to[1] }));
      context.stroke();
    }

    // Gathering resource nodes (subtle dots)
    for (const node of RESOURCE_NODES) {
      const color = node.skill === 'mining' ? '#d99b52' : node.skill === 'woodcutting' ? '#5cb88a' : node.skill === 'fishing' ? '#58a8d8' : '#7ae6c4';
      dot(node, 1.0, color);
    }

    for (const town of towns) {
      dot(town, Math.max(3.5, town.radius * scale), '#24465c');
      dot(town, 2.5, '#8de4ff');
    }
    for (const dg of DUNGEONS) {
      dot(dg, 3.0, '#b478ff');
    }
    for (const place of PLACES) {
      if (place.kind !== 'landmark') continue;
      dot(place, 1.6, '#c9a86a');
    }
    if (detailed) {
      context.font = '600 13px system-ui';
      context.fillStyle = '#bcefff';
      for (const town of towns) {
        const nameX = Math.max(6, Math.min(x(town) + 8, canvas.width - context.measureText(town.name).width - 6));
        context.fillText(town.name, nameX, y(town) + 5);
      }
    }
  }
  drawTerrain();
  const terrain = document.createElement('canvas');
  terrain.width = canvas.width;
  terrain.height = canvas.height;
  terrain.getContext('2d').drawImage(canvas, 0, 0);

  return function draw(player, chapter, markers = [], waypoint = null, selected = null) {
    context.drawImage(terrain, 0, 0);
    chapters.forEach((site, index) => {
      dot(site, index === chapter ? 4.6 : 3, index === chapter ? '#ffd785' : index < chapter ? '#72e5c4' : '#726985');
    });
    for (const marker of markers) dot(marker, marker.boss ? 4 : 2.6, marker.color || '#f3c9ff');
    if (waypoint) {
      context.save();
      context.strokeStyle = '#9fffe3';
      context.lineWidth = detailed ? 2 : 1;
      context.setLineDash(detailed ? [6, 5] : [3, 3]);
      context.beginPath();
      context.moveTo(x(player), y(player));
      context.lineTo(x(waypoint), y(waypoint));
      context.stroke();
      context.restore();
      dot(waypoint, detailed ? 6 : 3.5, '#9fffe3');
    }
    if (selected) {
      context.strokeStyle = '#fff4d5';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x(selected), y(selected), 10, 0, Math.PI * 2);
      context.stroke();
    }
    context.save();
    context.translate(x(player), y(player));
    context.rotate(player.yaw);
    context.fillStyle = '#fff';
    context.beginPath();
    context.moveTo(0, -6);
    context.lineTo(4, 4);
    context.lineTo(-4, 4);
    context.fill();
    context.restore();
    context.font = 'bold 11px system-ui';
    context.fillStyle = '#dce6ef';
    context.fillText('N', center - 4, 12);
    context.font = '10px system-ui';
    context.fillStyle = '#92a4bc';
    context.fillText('1 km²', 5, canvas.height - 5);
  };
}

export function createAtlasPanel({ player, chapter, markers, waypoint, selected = atlasPlaces[0], onSelect, onTrack }) {
  const layout = document.createElement('div');
  layout.className = 'world-atlas';
  const map = document.createElement('canvas');
  map.width = map.height = 512;
  map.setAttribute('role', 'img');
  map.setAttribute('aria-label', 'MoonRock roads and destinations');

  const details = document.createElement('div');
  const label = document.createElement('label');
  label.htmlFor = 'atlas-destination';
  label.textContent = 'Destination';
  const select = document.createElement('select');
  select.id = label.htmlFor;
  const groups = { town: 'Town wards', shrine: 'Shrines', dungeon: 'Dungeons', landmark: 'Landmarks' };
  for (const [kind, title] of Object.entries(groups)) {
    const group = document.createElement('optgroup');
    group.label = title;
    for (const place of atlasPlaces.filter(place => place.kind === kind)) {
      group.append(new Option(place.name, place.id));
    }
    select.append(group);
  }
  const summary = document.createElement('p');
  summary.setAttribute('aria-live', 'polite');
  const direction = document.createElement('p');
  direction.className = 'atlas-distance';
  const track = document.createElement('button');
  track.type = 'button';
  track.textContent = 'Track destination';
  const legend = document.createElement('p');
  legend.className = 'atlas-legend';
  legend.textContent = 'Cyan wards · Gold objective · Purple dungeons · Amber landmarks · Red threats';
  details.append(label, select, summary, direction, track, legend);
  layout.append(map, details);

  const draw = createAtlas(map, true);
  function inspect(place) {
    selected = place;
    select.value = place.id;
    const bearing = waypointBearing(player, place);
    summary.textContent = place.blurb;
    direction.textContent = bearing.distance <= 5 ? 'You are here' : `${Math.ceil(bearing.distance)} m ${bearing.cardinal}`;
    draw(player, chapter, markers, waypoint, place);
  }
  select.addEventListener('change', () => {
    const place = atlasPlaces.find(place => place.id === select.value);
    inspect(place);
    onSelect(place);
  });
  map.addEventListener('click', event => {
    const rect = map.getBoundingClientRect();
    const place = pickAtlasPlace(map.width, (event.clientX - rect.left) * map.width / rect.width,
      (event.clientY - rect.top) * map.height / rect.height);
    if (!place) return;
    inspect(place);
    onSelect(place);
  });
  track.addEventListener('click', () => onTrack(selected));
  inspect(selected);
  return layout;
}
