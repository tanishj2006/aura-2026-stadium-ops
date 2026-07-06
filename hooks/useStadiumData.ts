'use client';

/**
 * useStadiumData — Simulates real-time stadium sensor data
 * @module hooks/useStadiumData
 */

import { useEffect, useRef, useState } from 'react';

import { SENSOR_REFRESH_INTERVAL } from '@/lib/constants';
import { generateId } from '@/lib/utils';
import type { AlertEvent, SensorReading, StadiumZone } from '@/types';

interface StadiumData {
  zones: StadiumZone[];
  sensors: SensorReading[];
  alerts: AlertEvent[];
  lastUpdated: number;
}

function generateMockZones(): StadiumZone[] {
  const zoneNames = ['North Stand', 'South Stand', 'East Wing', 'West Wing', 'VIP Lounge', 'Pitch'];
  return zoneNames.map((name, i) => ({
    id: `zone-${i + 1}`,
    name,
    capacity: 10_000 + i * 2_000,
    currentOccupancy: Math.floor(Math.random() * (10_000 + i * 2_000)),
    status: Math.random() > 0.1 ? 'open' : 'restricted',
    coordinates: { x: (i % 3) * 40 - 40, y: 0, z: Math.floor(i / 3) * 40 - 20 },
  }));
}

function generateMockSensors(zones: StadiumZone[]): SensorReading[] {
  return zones.flatMap((zone) => [
    {
      sensorId: generateId('sensor'),
      zoneId: zone.id,
      timestamp: Date.now(),
      value: zone.currentOccupancy / zone.capacity,
      unit: 'ratio',
      type: 'crowd_density' as const,
    },
    {
      sensorId: generateId('sensor'),
      zoneId: zone.id,
      timestamp: Date.now(),
      value: 18 + Math.random() * 12,
      unit: '°C',
      type: 'temperature' as const,
    },
  ]);
}

/**
 * Provides live-updating mock stadium telemetry.
 * Replace the data generators with real API calls in production.
 */
export function useStadiumData(): StadiumData & { isLoading: boolean } {
  const [data, setData] = useState<StadiumData>({
    zones: [],
    sensors: [],
    alerts: [],
    lastUpdated: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = () => {
    const zones = generateMockZones();
    const sensors = generateMockSensors(zones);
    const alerts: AlertEvent[] = zones
      .filter((z) => z.currentOccupancy / z.capacity > 0.9)
      .map((z) => ({
        id: generateId('alert'),
        severity: z.currentOccupancy / z.capacity > 0.95 ? 'critical' : 'warning',
        message: `${z.name} is at ${Math.round((z.currentOccupancy / z.capacity) * 100)}% capacity`,
        zoneId: z.id,
        timestamp: Date.now(),
        acknowledged: false,
      }));

    setData({ zones, sensors, alerts, lastUpdated: Date.now() });
    setIsLoading(false);
  };

  useEffect(() => {
    refresh();
    timerRef.current = setInterval(refresh, SENSOR_REFRESH_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return { ...data, isLoading };
}
