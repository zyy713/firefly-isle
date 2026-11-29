// Shared identifiers for the sea map, visit persistence and island models.
export const SAILING_ISLANDS = [
  { id: 1, name: '一屿', x: -40, z: -58, radius: 5.2 },
  { id: 2, name: '二屿', x: 33, z: -70, radius: 5.8 },
  { id: 3, name: '三屿', x: -77, z: -106, radius: 6.2 },
  { id: 4, name: '四屿', x: 79, z: -120, radius: 4.8 },
  { id: 5, name: '五屿', x: -8, z: -145, radius: 6.0 },
] as const;

export type SailingIslandId = (typeof SAILING_ISLANDS)[number]['id'];
