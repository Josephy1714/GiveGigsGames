import { chapters } from './campaign.js';
import { towns } from './loot.js';
import { PLACES } from './world.js';

export function createAtlas(canvas) {
  const context = canvas.getContext('2d');
  const center = canvas.width / 2;
  const scale = 1.62;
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
    context.strokeStyle = '#343e54';
    context.strokeRect(.5, .5, canvas.width - 1, canvas.height - 1);
    for (const town of towns) {
      dot(town, town.radius * scale, '#24465c');
      dot(town, 2.7, '#8de4ff');
    }
    chapters.forEach((site, index) => {
      dot(site, index === chapter ? 5 : 3, index === chapter ? '#ffd785' : index < chapter ? '#72e5c4' : '#726985');
    });
    for (const place of PLACES) {
      if (place.kind !== 'landmark') continue;
      dot(place, 2, '#c9a86a');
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
  };
}
