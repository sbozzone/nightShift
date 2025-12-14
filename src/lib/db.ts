'use client';
import { 
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import type { SleepLog, SleepEvent, SleepEventType, IntakeEvent, IntakeType, IntakeCategory } from '@/types/sleep-log';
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
  limit,
} from 'firebase/firestore';


export const getLatestSleepLog = async (db: Firestore, userId: string): Promise<SleepLog | null> => {
    const logsCollection = collection(db, 'users', userId, 'sleep_logs');
    const q = query(logsCollection, orderBy('date', 'desc'), limit(1));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        return { id: docSnap.id, ...docSnap.data() } as SleepLog;
    }
    return null;
}

// This function needs the db instance. Let's make the components pass it in.
export const startNewLog = async (db: Firestore, userId: string, alcohol_consumed: boolean, room_temperature: number): Promise<string> => {
  const newLog: Omit<SleepLog, 'id'> = {
    userId,
    alcohol_consumed,
    date: new Date().toISOString(),
    room_temperature: room_temperature,
    temp_unit: 'F', // Defaulting to F for now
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
  const newEvent: Omit<SleepEvent, 'id' | 'sleepLogId'> = {
    type,
    time: Timestamp.now(), // Use a client-side timestamp
  };
  await updateDoc(logRef, { events: arrayUnion(newEvent) });
};


export const addIntakeEvent = async (db: Firestore, userId: string, logId: string, item_type: IntakeType, category: IntakeCategory, eventTime: Date) => {
    const intakeCollectionRef = collection(db, 'users', userId, 'sleep_logs', logId, 'intake_logs');
    const newIntakeEvent: Omit<IntakeEvent, 'id' | 'sleepLogId'> = {
        timestamp: Timestamp.fromDate(eventTime),
        category,
        item_type
    };
    await addDoc(intakeCollectionRef, newIntakeEvent);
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
