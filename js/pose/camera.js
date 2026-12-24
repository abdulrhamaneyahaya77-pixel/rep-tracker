const MESSAGES = {
  NotAllowedError: 'La caméra est bloquée. Autorise-la dans les réglages du navigateur, puis réessaie.',
  NotFoundError: 'Aucune caméra trouvée sur cet appareil.',
  NotReadableError: 'La caméra est déjà utilisée par une autre application. Ferme-la, puis réessaie.',
};

// facing : 'user' (avant) ou 'environment' (principale). Renvoie { mirror }.
export async function openCamera(video, facing) {
  if (!navigator.mediaDevices) throw new Error('La caméra demande une adresse https:// (ou localhost).');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 } },
    });
    video.srcObject = stream;
    await video.play();
    // Sur un ordinateur, facingMode est vide : on garde alors ce qui a été demandé.
    const actual = stream.getVideoTracks()[0].getSettings().facingMode || facing;
    return { mirror: actual === 'user' };
  } catch (error) {
    closeCamera(video);
    throw new Error(MESSAGES[error.name] ?? 'La caméra ne démarre pas. Réessaie.');
  }
}

export function closeCamera(video) {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  video.srcObject = null;
}
