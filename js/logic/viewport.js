// Place un point MediaPipe (0..1 dans l'image) sur l'écran, où la vidéo est affichée
// en entier (object-fit: contain). mirror : caméra avant, affichée comme un miroir.
export function toScreen(point, video, screen, mirror) {
  const scale = Math.min(screen.width / video.width, screen.height / video.height);
  const width = video.width * scale;
  const height = video.height * scale;
  const x = mirror ? 1 - point.x : point.x;
  return {
    x: (screen.width - width) / 2 + x * width,
    y: (screen.height - height) / 2 + point.y * height,
  };
}
