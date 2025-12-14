'use client';
import type { Timestamp } from 'firebase/firestore';

export type SleepEventType = 'urination' | 'insomnia_awake';

export type SleepEvent = {
  id: string;
  sleepLogId: string;
  type: SleepEventType;
  time: Timestamp;
  volumeEstimation?: 'Low' | 'Medium' | 'High';
  isManual?: boolean;
};

export type IntakeCategory = "Fluid" | "Food";
export type IntakeType = "Water" | "Caffeine" | "Alcohol" | "Soda" | "Spicy/Acidic" | "Salty" | "Heavy Meal" | "Snack";

export type IntakeEvent = {
    id: string;
    sleepLogId: string;
    timestamp: Timestamp;
    category: IntakeCategory;
    item_type: IntakeType;
    description?: string;
    volume_approx?: string;
}

export type SleepLog = {
  id: string;
  userId: string;
  date: string; // ISO string for the start date of the night
  alcohol_consumed: boolean;
  medication_taken?: string;
  room_temperature?: number;
  temp_unit?: "F" | "C";
  timestamps: {
    in_bed?: Timestamp;
    lights_out?: Timestamp;
    wake_up_morning?: Timestamp;
    out_of_bed?: Timestamp;
  };
  events: Omit<SleepEvent, 'id' | 'sleepLogId'>[];
  intake_events: Omit<IntakeEvent, 'id' | 'sleepLogId'>[];
  sleep_metrics: {
    used_alarm?: boolean;
    sleep_quality_rating?: number;
  };
  notes?: string;
};

export type ManualLogData = {
    date: Date;
    alcohol_consumed: boolean;
    bedTime: Date;
    wakeTime: Date;
    voids: number;
    notes: string;
};
