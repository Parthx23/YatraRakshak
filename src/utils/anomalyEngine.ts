import { AnomalyDetectionResult, GeoFenceZone, LatLngPoint } from '../types/yatra';
import { evaluateGeoFences, haversineMeters } from './geoEngine';

export interface TelemetrySample {
  point: LatLngPoint;
  plannedCenter: LatLngPoint;
  speedKmh: number;
  inactiveMinutes: number;
  recentHeadingChanges: number;
  zones: GeoFenceZone[];
}

/**
 * Modular Anomaly Detection Interface.
 * MVP uses deterministic rule-based evaluation; designed so a trained
 * Isolation Forest ML scoring adapter can implement this exact interface later.
 */
export interface AnomalyModelAdapter {
  readonly version: 'rule_based_v1_mvp';
  readonly mlReady: true;
  evaluate(sample: TelemetrySample): AnomalyDetectionResult;
}

export interface AnomalyThresholds {
  maxRouteDeviationKm: number;
  maxInactivityMinutes: number;
  maxSpeedKmh: number;
  maxErraticTurns: number;
}

export const DEFAULT_ANOMALY_THRESHOLDS: AnomalyThresholds = {
  maxRouteDeviationKm: 15,
  maxInactivityMinutes: 45,
  maxSpeedKmh: 105,
  maxErraticTurns: 5,
};

export class RuleBasedAnomalyDetector implements AnomalyModelAdapter {
  readonly version = 'rule_based_v1_mvp' as const;
  readonly mlReady = true as const;
  private thresholds: AnomalyThresholds;

  constructor(thresholds: AnomalyThresholds = DEFAULT_ANOMALY_THRESHOLDS) {
    this.thresholds = thresholds;
  }

  evaluate(sample: TelemetrySample): AnomalyDetectionResult {
    const zoneEval = evaluateGeoFences(sample.point, sample.zones);
    const now = new Date().toISOString();

    if (zoneEval.status === 'danger' && zoneEval.matchedZone) {
      return {
        detected: true,
        engineVersion: this.version,
        mlAdapterReady: true,
        type: 'restricted_zone',
        severity: 'critical',
        title: 'Restricted Zone Entry Detected',
        description: `Your GPS entered "${zoneEval.matchedZone.name}" (${zoneEval.matchedZone.isOfficial ? 'Official Restricted Zone' : 'Demo Restricted Zone'}). ${zoneEval.matchedZone.safetyInstructions}`,
        confidenceLabel: 'Rule-Based Engine · High Priority',
        detectedAt: now,
      };
    }

    if (sample.speedKmh >= this.thresholds.maxSpeedKmh) {
      return {
        detected: true,
        engineVersion: this.version,
        mlAdapterReady: true,
        type: 'unusual_speed',
        severity: 'high',
        title: 'Unusual Movement Speed Detected',
        description: `Recorded transit velocity of ${Math.round(sample.speedKmh)} km/h exceeds standard urban tourist bounds. Confirm you are safe in authorized transport.`,
        confidenceLabel: 'Rule-Based Engine · Speed Threshold',
        detectedAt: now,
      };
    }

    if (sample.inactiveMinutes >= this.thresholds.maxInactivityMinutes) {
      return {
        detected: true,
        engineVersion: this.version,
        mlAdapterReady: true,
        type: 'prolonged_inactivity',
        severity: 'medium',
        title: 'Prolonged Inactivity Check-In',
        description: `No movement has been logged for ${sample.inactiveMinutes} minutes while away from your registered stay. Please confirm everything is okay.`,
        confidenceLabel: 'Rule-Based Engine · Dwell Monitor',
        detectedAt: now,
      };
    }

    const deviationKm = haversineMeters(sample.point, sample.plannedCenter) / 1000;
    if (deviationKm >= this.thresholds.maxRouteDeviationKm) {
      return {
        detected: true,
        engineVersion: this.version,
        mlAdapterReady: true,
        type: 'route_deviation',
        severity: 'medium',
        title: 'Unusual Route Deviation Detected',
        description: `Current coordinates are ${deviationKm.toFixed(1)} km from your planned sightseeing corridor. Confirm whether this detour is intentional.`,
        confidenceLabel: 'Rule-Based Engine · Corridor Check',
        detectedAt: now,
      };
    }

    if (sample.recentHeadingChanges >= this.thresholds.maxErraticTurns) {
      return {
        detected: true,
        engineVersion: this.version,
        mlAdapterReady: true,
        type: 'erratic_pattern',
        severity: 'medium',
        title: 'Unexpected Movement Pattern',
        description: 'Rapid back-and-forth movement detected in an unfamiliar sector. Would you like directions or safety assistance?',
        confidenceLabel: 'Rule-Based Engine · Pattern Monitor',
        detectedAt: now,
      };
    }

    return {
      detected: false,
      engineVersion: this.version,
      mlAdapterReady: true,
    };
  }
}

export const anomalyDetector = new RuleBasedAnomalyDetector();
