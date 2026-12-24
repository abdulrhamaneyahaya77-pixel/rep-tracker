// Angle (en degrés) au point b, formé par les segments b→a et b→c.
// Exemple squat : a = hanche, b = genou, c = cheville. Jambe tendue = 180°.
// Formule : cos(angle) = (u · v) / (|u| × |v|)
export function jointAngle(a, b, c) {
  const u = { x: a.x - b.x, y: a.y - b.y, z: (a.z ?? 0) - (b.z ?? 0) };
  const v = { x: c.x - b.x, y: c.y - b.y, z: (c.z ?? 0) - (b.z ?? 0) };
  const dot = u.x * v.x + u.y * v.y + u.z * v.z;
  const lengths = Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z);
  if (lengths === 0) return null; // deux points confondus : pas d'angle
  // Les arrondis peuvent donner 1.0000001, et acos renverrait alors NaN.
  const cos = Math.min(1, Math.max(-1, dot / lengths));
  return (Math.acos(cos) * 180) / Math.PI;
}
