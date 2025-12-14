'use client';
import { 
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import type { SleepLog, SleepEvent, SleepEventType } from '@/types/sleep-log';
import {
  doc,
  collection,
  serverTimestamp,
  arrayUnion,
  getDoc,
  getDocs,
  query,
  orderBy,
  Timestamp,
  Firestore,
  addDoc,
  updateDoc,
  setDoc,
} from 'firebase/firestore';

// This function needs the db instance. Let's make the components pass it in.
export const startNewLog = async (db: Firestore, userId: string, alcohol_consumed: boolean): Promise<string> => {
  const newLog: Omit<SleepLog, 'id'> = {
    userId,
    alcohol_consumed,
    date: new Date().toISOString(),
    timestamps: { in_bed: serverTimestamp() as Timestamp },
    events: [],
    sleep_metrics: {},
  };
  // Using addDoc directly because we need the ID back.
  const docRef = await addDoc(collection(db, 'users', userId, 'sleep_logs'), newLog);
  return docRef.id;
};

export const updateLogTimestamp = async (db: Firestore, userId: string, logId: string, field: 'lights_out' | 'wake_up_morning' | 'out_of_bed') => {
  const logRef = doc(db, 'users', userId, 'sleep_logs', logId);
  updateDocumentNonBlocking(logRef, {
    [`timestamps.${field}`]: serverTimestamp(),
  });
};

export const addSleepEvent = async (db: Firestore, userId: string, logId: string, type: SleepEventType) => {
  const logRef = doc(db, 'users', userId, 'sleep_logs', logId);

  // Firestore does not allow serverTimestamp in arrayUnion.
  // We need to read the doc, update the array, and write it back.
  // This is not ideal for concurrency but is the standard workaround.
  const docSnap = await getDoc(logRef);

  if (docSnap.exists()) {
    const logData = docSnap.data() as SleepLog;
    const newEvent: Omit<SleepEvent, 'id' | 'sleepLogId'> = {
      type,
      time: Timestamp.now(), // Use a client-side timestamp
    };
    const updatedEvents = [...(logData.events || []), newEvent];
    
    // Using updateDoc instead of our non-blocking wrapper here because
    // this operation is part of a user interaction that gives feedback.
    await updateDoc(logRef, { events: updatedEvents });
  } else {
    throw new Error("Sleep log not found!");
  }
};

export const finishLog = async (db: Firestore, userId: string, logId: string, used_alarm: boolean, sleep_quality_rating: number) => {
  const logRef = doc(db, 'users', userId, 'sleep_logs', logId);
  await updateDoc(logRef, {
    'timestamps.out_of_bed': serverTimestamp(),
    'sleep_metrics.used_alarm': used_alarm,
    'sleep_metrics.sleep_quality_rating': sleep_quality_rating,
  });
  const finishedDoc = await getDoc(logRef);
  return { id: finishedDoc.id, ...finishedDoc.data() } as SleepLog;
};

export const getSleepLog = async(db: Firestore, userId: string, logId: string) : Promise<SleepLog | null> => {
    const logRef = doc(db, 'users', userId, 'sleep_logs', logId);
    const docSnap = await getDoc(logRef);
    if(docSnap.exists()){
        return {id: docSnap.id, ...docSnap.data()} as SleepLog
    }
    return null
}


export const getAllSleepLogs = async (db: Firestore, userId: string): Promise<SleepLog[]> => {
  const logsCollection = collection(db, 'users', userId, 'sleep_logs');
  const q = query(logsCollection, orderBy('date', 'desc'));
  const querySnapshot = await getDocs(q);
  const logs: SleepLog[] = [];
  querySnapshot.forEach((doc) => {
    logs.push({ id: doc.id, ...doc.data() } as SleepLog);
  });
  return logs;
};