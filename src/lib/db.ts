'use client';
import { db } from '@/lib/firebase';
import type { SleepLog, SleepEvent, SleepEventType } from '@/types/sleep-log';
import {
  doc,
  addDoc,
  updateDoc,
  collection,
  serverTimestamp,
  arrayUnion,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  Timestamp
} from 'firebase/firestore';

export const startNewLog = async (userId: string, alcohol_consumed: boolean): Promise<string> => {
  const newLog: Omit<SleepLog, 'id'> = {
    userId,
    alcohol_consumed,
    date: new Date().toISOString(),
    timestamps: { in_bed: serverTimestamp() as Timestamp },
    events: [],
    sleep_metrics: {},
  };
  const docRef = await addDoc(collection(db, 'sleep_logs'), newLog);
  return docRef.id;
};

export const updateLogTimestamp = async (logId: string, field: 'lights_out' | 'wake_up_morning' | 'out_of_bed') => {
  const logRef = doc(db, 'sleep_logs', logId);
  await updateDoc(logRef, {
    [`timestamps.${field}`]: serverTimestamp(),
  });
};

export const addSleepEvent = async (logId: string, type: SleepEventType) => {
  const logRef = doc(db, 'sleep_logs', logId);
  const newEvent: SleepEvent = {
    type,
    time: serverTimestamp() as Timestamp,
  };
  await updateDoc(logRef, {
    events: arrayUnion(newEvent),
  });
};

export const finishLog = async (logId: string, used_alarm: boolean, sleep_quality_rating: number) => {
  const logRef = doc(db, 'sleep_logs', logId);
  await updateDoc(logRef, {
    'timestamps.out_of_bed': serverTimestamp(),
    'sleep_metrics.used_alarm': used_alarm,
    'sleep_metrics.sleep_quality_rating': sleep_quality_rating,
  });
  const finishedDoc = await getDoc(logRef);
  return { id: finishedDoc.id, ...finishedDoc.data() } as SleepLog;
};

export const getSleepLog = async(logId: string) : Promise<SleepLog | null> => {
    const logRef = doc(db, 'sleep_logs', logId);
    const docSnap = await getDoc(logRef);
    if(docSnap.exists()){
        return {id: docSnap.id, ...docSnap.data()} as SleepLog
    }
    return null
}


export const getAllSleepLogs = async (userId: string): Promise<SleepLog[]> => {
  const logsCollection = collection(db, 'sleep_logs');
  const q = query(logsCollection, where('userId', '==', userId), orderBy('date', 'desc'));
  const querySnapshot = await getDocs(q);
  const logs: SleepLog[] = [];
  querySnapshot.forEach((doc) => {
    logs.push({ id: doc.id, ...doc.data() } as SleepLog);
  });
  return logs;
};
