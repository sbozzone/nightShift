'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { useFirestore } from '@/firebase';
import { getAllSleepLogs } from '@/lib/db';
import type { SleepLog } from '@/types/sleep-log';
import { differenceInMinutes, differenceInHours, subDays, startOfHour } from 'date-fns';

export type TimeRange = 'Last 7 Days' | 'Last 30 Days' | 'All Time';

const toDate = (timestamp: any): Date | null => {
  if (!timestamp) return null;
  return timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
};

const calculateAnalytics = (logs: SleepLog[]) => {
  const totalNights = logs.length;
  if (totalNights === 0) {
    const emptyState = {
        kpis: { nocturiaFrequency: '0.0', sleepEfficiency: '0', firstVoidLatency: '0.0', avgSleepDuration: '0.0' },
        alcoholCorrelation: {
            withAlcohol: { avgVoids: '0.0', avgSleepQuality: '0.0' },
            withoutAlcohol: { avgVoids: '0.0', avgSleepQuality: '0.0' },
        },
        voidDistribution: [],
    };
    return emptyState;
  }

  // KPI Calculations
  const totalUrinationEvents = logs.reduce((sum, log) => sum + log.events.filter(e => e.type === 'urination').length, 0);
  const nocturiaFrequency = (totalUrinationEvents / totalNights).toFixed(1);

  const totalSleepEfficiency = logs.reduce((sum, log) => {
    const inBed = toDate(log.timestamps.in_bed);
    const outOfBed = toDate(log.timestamps.out_of_bed);
    const wakeUp = toDate(log.timestamps.wake_up_morning);
    const lightsOut = toDate(log.timestamps.lights_out);
    const awakeEvents = log.events.filter(e => e.type === 'insomnia_awake').length;

    if (!inBed || !outOfBed || !wakeUp || !lightsOut) return sum;

    const timeInBed = differenceInMinutes(outOfBed, inBed);
    const timeAsleep = differenceInMinutes(wakeUp, lightsOut) - (awakeEvents * 15);
    
    if (timeInBed <= 0 || timeAsleep <=0) return sum;

    return sum + (timeAsleep / timeInBed);
  }, 0);
  const sleepEfficiency = ((totalSleepEfficiency / totalNights) * 100).toFixed(0);

  let totalFirstVoidLatency = 0;
  let nightsWithVoids = 0;
  logs.forEach(log => {
    const lightsOut = toDate(log.timestamps.lights_out);
    const firstVoid = log.events.find(e => e.type === 'urination');
    if (lightsOut && firstVoid) {
      const firstVoidTime = toDate(firstVoid.time);
      if (firstVoidTime) {
        totalFirstVoidLatency += differenceInHours(firstVoidTime, lightsOut);
        nightsWithVoids++;
      }
    }
  });
  const firstVoidLatency = nightsWithVoids > 0 ? (totalFirstVoidLatency / nightsWithVoids).toFixed(1) : '0.0';

  const totalSleepDuration = logs.reduce((sum, log) => {
    const wakeUp = toDate(log.timestamps.wake_up_morning);
    const lightsOut = toDate(log.timestamps.lights_out);
    if (!wakeUp || !lightsOut) return sum;
    return sum + differenceInHours(wakeUp, lightsOut);
  }, 0);
  const avgSleepDuration = (totalSleepDuration / totalNights).toFixed(1);


  // Alcohol Correlation
  const logsWithAlcohol = logs.filter(log => log.alcohol_consumed);
  const logsWithoutAlcohol = logs.filter(log => !log.alcohol_consumed);

  const calcAvg = (arr: SleepLog[], metric: 'voids' | 'quality') => {
    if (arr.length === 0) return '0.0';
    const total = arr.reduce((sum, log) => {
        if (metric === 'voids') return sum + log.events.filter(e => e.type === 'urination').length;
        if (metric === 'quality') return sum + (log.sleep_metrics.sleep_quality_rating || 0);
        return sum;
    }, 0);
    return (total / arr.length).toFixed(1);
  }

  const alcoholCorrelation = {
    withAlcohol: {
      avgVoids: calcAvg(logsWithAlcohol, 'voids'),
      avgSleepQuality: calcAvg(logsWithAlcohol, 'quality'),
    },
    withoutAlcohol: {
      avgVoids: calcAvg(logsWithoutAlcohol, 'voids'),
      avgSleepQuality: calcAvg(logsWithoutAlcohol, 'quality'),
    },
  };

  // Void Distribution
  const voidDistributionBuckets: { [key: string]: number } = {
    '10pm-12am': 0, '12am-2am': 0, '2am-4am': 0, '4am-6am': 0, '6am-8am': 0
  };
  
  logs.forEach(log => {
    log.events.filter(e => e.type === 'urination').forEach(event => {
      const eventTime = toDate(event.time);
      if (eventTime) {
        const hour = eventTime.getHours();
        if (hour >= 22 && hour < 24) voidDistributionBuckets['10pm-12am']++;
        else if (hour >= 0 && hour < 2) voidDistributionBuckets['12am-2am']++;
        else if (hour >= 2 && hour < 4) voidDistributionBuckets['2am-4am']++;
        else if (hour >= 4 && hour < 6) voidDistributionBuckets['4am-6am']++;
        else if (hour >= 6 && hour < 8) voidDistributionBuckets['6am-8am']++;
      }
    });
  });

  const voidDistribution = Object.entries(voidDistributionBuckets).map(([name, count]) => ({ name, count }));

  return {
    kpis: {
      nocturiaFrequency,
      sleepEfficiency,
      firstVoidLatency,
      avgSleepDuration
    },
    alcoholCorrelation,
    voidDistribution
  };
};

export function useAnalytics(timeRange: TimeRange) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user && firestore) {
      setIsLoading(true);
      getAllSleepLogs(firestore, user.uid)
        .then(allLogs => {
          const now = new Date();
          const filteredLogs = allLogs.filter(log => {
            const logDate = new Date(log.date);
            if (timeRange === 'Last 7 Days') {
              return logDate >= subDays(now, 7);
            }
            if (timeRange === 'Last 30 Days') {
              return logDate >= subDays(now, 30);
            }
            return true; // All Time
          });
          setLogs(filteredLogs);
        })
        .catch(err => {
          console.error(err);
        })
        .finally(() => setIsLoading(false));
    }
  }, [user, firestore, timeRange]);

  const analytics = useMemo(() => calculateAnalytics(logs), [logs]);

  return { logs, analytics, isLoading };
}
