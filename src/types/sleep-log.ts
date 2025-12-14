import type { Timestamp } from 'firebase/firestore';

export type SleepEventType = 'urination' | 'insomnia_awake';

export type SleepEvent = {
  type: SleepEventType;
  time: Timestamp;
};

export type SleepLog = {
  id: string;
  userId: string;
  date: string; // ISO string for the start date of the night
  alcohol_consumed: boolean;
  medication_taken?: string;
  timestamps: {
    in_bed?: Timestamp;
    lights_out?: Timestamp;
    wake_up_morning?: Timestamp;
    out_of_bed?: Timestamp;
  };
  events: SleepEvent[];
  sleep_metrics: {
    used_alarm?: boolean;
    sleep_quality_rating?: number;
  };
};
