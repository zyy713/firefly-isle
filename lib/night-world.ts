export const NIGHT_WORLD = {
  terrain: { width: 640, depth: 640, centerZ: 180 },
  walk: { minX: -48, maxX: 48, minZ: -17, maxZ: 55 },
  camera: { fov: 50, targetY: 1.5, targetZ: -2, height: 15, depth: 54 },
  moon: { x: 150, y: 100, z: -1000 },
  basement: { x: 20.5, z: 12.5, radius: 2.7 },
} as const;
export function nightCameraLimits(aspect: number) {
  const pull = Math.max(1, (aspect<.8?1.06+.18*Math.max(0,(aspect-.52)/.28):1.24) / Math.max(.25, aspect));
  return { pull, maxDistance: Math.hypot(NIGHT_WORLD.camera.height, NIGHT_WORLD.camera.depth) * pull * 1.24 };
}
