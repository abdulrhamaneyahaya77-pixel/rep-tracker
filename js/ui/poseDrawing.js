import { toScreen } from '../logic/viewport.js';

// Segments du corps à relier (numéros MediaPipe, sans le visage).
const BONES = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32],
];

export function drawPose(canvas, video, result, mirror) {
  const ratio = window.devicePixelRatio || 1;
  const screen = { width: canvas.clientWidth, height: canvas.clientHeight };
  // On relit la taille à chaque image : la rotation de l'écran est gérée toute seule.
  if (canvas.width !== Math.round(screen.width * ratio) || canvas.height !== Math.round(screen.height * ratio)) {
    canvas.width = Math.round(screen.width * ratio);
    canvas.height = Math.round(screen.height * ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, screen.width, screen.height);
  if (!result?.points || !video.videoWidth) return;

  const size = { width: video.videoWidth, height: video.videoHeight };
  const at = (i) => toScreen(result.points[i], size, screen, mirror);
  const visible = (i) => result.points[i].visibility > 0.5;
  const line = (i, j) => {
    const a = at(i);
    const b = at(j);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  for (const [i, j] of BONES) if (visible(i) && visible(j)) line(i, j);

  ctx.fillStyle = '#ffffff';
  for (let i = 11; i < 33; i++) {
    if (!visible(i)) continue;
    const p = at(i);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // L'articulation mesurée est mise en avant, avec son angle.
  const [a, b, c] = result.joints;
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffc21a';
  line(a, b);
  line(b, c);
  const joint = at(b);
  ctx.font = '700 26px "Barlow Condensed", sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#0d1b36';
  const text = `${Math.round(result.angle)}°`;
  ctx.strokeText(text, joint.x + 14, joint.y);
  ctx.fillStyle = '#ffc21a';
  ctx.fillText(text, joint.x + 14, joint.y);
}
