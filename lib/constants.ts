/**
 * Centralized static configuration for 3D generation and UI markers
 * @module lib/constants
 */

/**
 * Configuration for the 3D stadium stand tiers
 * Defines the start/end radii, heights, and number of rows for procedural generation.
 */
export const STAND_TIERS = [
  { startRadius: 38, endRadius: 55, startY: 0, endY: 10, rows: 20 },
  { startRadius: 60, endRadius: 75, startY: 10, endY: 25, rows: 20 },
];

/**
 * Interval in milliseconds to refresh simulated sensor data
 */
export const SENSOR_REFRESH_INTERVAL = 5000;

/**
 * Static markers placed around the stadium representing key zones
 * Used for navigation points and 3D UI indicators.
 */
export const ZONE_MARKERS = [
  { label: 'Gate A', position: [0, 5, 90] as [number, number, number], color: '#ef4444' },
  { label: 'Gate B (Crowd)', position: [90, 5, 0] as [number, number, number], color: '#f97316' },
  { label: 'Gate C (Metro)', position: [0, 5, -90] as [number, number, number], color: '#22c55e' },
  { label: 'Accessible', position: [-40, 16, -40] as [number, number, number], color: '#3b82f6' },
];

/**
 * Overhead signboards positioned at main entry gates
 * Used to render 3D text in the scene.
 */
export const SIGNBOARDS = [
  {
    text: 'GATE A',
    position: [0, 5, 85] as [number, number, number],
    rotation: [0, 0, 0] as [number, number, number],
    color: '#991b1b',
  },
  {
    text: 'GATE B',
    position: [85, 5, 0] as [number, number, number],
    rotation: [0, Math.PI / 2, 0] as [number, number, number],
    color: '#c2410c',
  },
  {
    text: 'GATE C',
    position: [0, 5, -85] as [number, number, number],
    rotation: [0, Math.PI, 0] as [number, number, number],
    color: '#166534',
  },
];
