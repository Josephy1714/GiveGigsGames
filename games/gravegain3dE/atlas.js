import { chapters } from './campaign.js';
import { towns } from './loot.js';
import { PLACES, WORLD_HALF } from './world.js';
import { ROADS } from './world-roads.js';

export function createAtlas(canvas) {
  const context = canvas.getContext('2d');
  const center = canvas.width / 2;
  const scale = (canvas.width / 2 - 4) / WORLD_HALF;
  const x = position => center - position.x * scale;
  const y = position => center - position.z * scale;

  function dot(position, size, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x(position), y(position), size, 0, Math.PI * 2);
    context.fill();
  }

  return function draw(player, chapter, markers = []) {
    context.fillStyle = '#131a29';
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle biome washes across the 1 km² map
    const half = canvas.width / 2;
    context.fillStyle = 'rgba(42, 92, 74, 0.22)';
    context.fillRect(0, 0, half, canvas.height * 0.72); // Grove Reaches (x > 0 -> left on screen)
    context.fillStyle = 'rgba(84, 72, 108, 0.22)';
    context.fillRect(half, 0, half, canvas.height * 0.72); // Ember Highlands (x < 0 -> right)
    context.fillStyle = 'rgba(96, 62, 102, 0.25)';
    context.fillRect(0, canvas.height * 0.72, canvas.width, canvas.height * 0.28); // Southern Wastes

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

    for (const town of towns) {
      dot(town, Math.max(3.5, town.radius * scale), '#24465c');
      dot(town, 2.5, '#8de4ff');
    }
    chapters.forEach((site, index) => {
      dot(site, index === chapter ? 4.6 : 3, index === chapter ? '#ffd785' : index < chapter ? '#72e5c4' : '#726985');
    });
    for (const place of PLACES) {
      if (place.kind !== 'landmark') continue;
      dot(place, 1.8, '#c9a86a');
    }
    for (const marker of markers) dot(marker, marker.boss ? 4 : 2.4, marker.color || '#f3c9ff');
    context.save();
    context.translate(x(player), y(player));
    context.rotate(-player.yaw);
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
