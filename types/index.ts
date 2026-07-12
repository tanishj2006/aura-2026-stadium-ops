/**
 * Global type definitions for Aura 2026 Stadium Ops
 * @module types
 */

// ─── Utility Types ────────────────────────────────────────────────────────────

/** Make all properties of T recursively optional */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/** Make all properties of T recursively required */
export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P];
};

/** Extract values from a const object */
export type ValueOf<T> = T[keyof T];

/** Strictly-typed record */
export type StrictRecord<K extends string | number | symbol, V> = Record<K, V>;

// ─── UI Types ─────────────────────────────────────────────────────────────────

export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

export type Status = 'idle' | 'loading' | 'success' | 'error';

export type Theme = 'dark' | 'light' | 'system';

// ─── Stadium Domain Types ─────────────────────────────────────────────────────

export interface StadiumZone {
  id: string;
  name: string;
  capacity: number;
  currentOccupancy: number;
  status: 'open' | 'closed' | 'restricted';
  coordinates: Vector3D;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface SensorReading {
  sensorId: string;
  zoneId: string;
  timestamp: number;
  value: number;
  unit: string;
  type: SensorType;
}

export type SensorType =
  'crowd_density' | 'temperature' | 'humidity' | 'noise_level' | 'air_quality';

export interface AlertEvent {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  zoneId?: string;
  timestamp: number;
  acknowledged: boolean;
}

// ─── API Types ────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  status: number;
  message: string;
  timestamp: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

// ─── Chat Types ───────────────────────────────────────────────────────────────

export type ChatIntent = 'navigation' | 'crowd' | 'accessibility' | 'sustainability';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: ChatIntent;
  isLive?: boolean;
}

export interface AIResponse {
  intent: ChatIntent;
  reply: string;
  targetCoords: [number, number, number];
  isLive: boolean;
}

// Kept for backward compatibility if needed, but AIResponse is preferred
export type ChatResponseBody = AIResponse;
