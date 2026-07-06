/**
 * Application-wide constants for Aura 2026 Stadium Ops
 * @module lib/constants
 */

export const APP_NAME = 'Aura 2026' as const;
export const APP_VERSION = '0.1.0' as const;
export const APP_DESCRIPTION = '3D Smart Stadium Operations Hub' as const;

/** Default camera configuration for the 3D stadium view */
export const DEFAULT_CAMERA_CONFIG = {
  position: [0, 80, 120] as [number, number, number],
  fov: 45,
  near: 0.1,
  far: 2000,
} as const;

/** Refresh interval for real-time sensor data (ms) */
export const SENSOR_REFRESH_INTERVAL = 5_000;

/** Maximum number of alerts to display in the alert panel */
export const MAX_ALERTS = 50;

/** Stadium zone capacity thresholds */
export const CAPACITY_THRESHOLDS = {
  LOW: 0.5,
  MEDIUM: 0.75,
  HIGH: 0.9,
  CRITICAL: 1.0,
} as const;

/** Tailwind color classes mapped to alert severities */
export const SEVERITY_COLORS = {
  info: 'text-sky-400 bg-sky-400/10 border-sky-400/20',
  warning: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  critical: 'text-red-400 bg-red-400/10 border-red-400/20',
} as const;

/** Z-index layers */
export const Z_INDEX = {
  base: 0,
  overlay: 10,
  modal: 20,
  tooltip: 30,
  notification: 40,
} as const;

/** Breakpoints (px) matching Tailwind defaults */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;
