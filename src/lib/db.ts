'use client';
import { 
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import type { SleepLog, SleepEvent, SleepEventType, IntakeEvent, IntakeType, IntakeCategory, ManualLogData } from '@/types/sleep-log';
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
  deleteDoc,
  where,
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
    intake_events: [],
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
    const logRef = doc(db, 'users', userId, 'sleep_logs', logId);
    const newIntakeEvent: Omit<IntakeEvent, 'id' | 'sleepLogId'> = {
        timestamp: Timestamp.fromDate(eventTime),
        category,
        item_type
    };
    await updateDoc(logRef, { intake_events: arrayUnion(newIntakeEvent) });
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
        const logData = {id: docSnap.id, ...docSnap.data()} as SleepLog
        // Also fetch intake events
        const intakeLogsCollection = collection(db, 'users', userId, 'sleep_logs', logId, 'intake_logs');
        const intakeSnapshot = await getDocs(intakeLogsCollection);
        logData.intake_events = intakeSnapshot.docs.map(intakeDoc => intakeDoc.data() as Omit<IntakeEvent, 'id' | 'sleepLogId'>);
        return logData;
    }
    return null
}


export const getAllSleepLogs = async (db: Firestore, userId: string): Promise<SleepLog[]> => {
  const logsCollection = collection(db, 'users', userId, 'sleep_logs');
  const q = query(logsCollection, orderBy('date', 'desc'));
  const querySnapshot = await getDocs(q);
  
  const logs: SleepLog[] = await Promise.all(querySnapshot.docs.map(async (docSnap) => {
    const logData = { id: docSnap.id, ...docSnap.data() } as SleepLog;
    
    // Fetch subcollection for intake_events
    // Note: The original implementation in addIntakeEvent added to a subcollection, 
    // but the data model seems to have intake_events as an array on the sleep_log document.
    // We will query the subcollection as it's more scalable.
    const intakeLogsCollection = collection(db, 'users', userId, 'sleep_logs', docSnap.id, 'intake_logs');
    try {
        const intakeSnapshot = await getDocs(intakeLogsCollection);
        logData.intake_events = intakeSnapshot.docs.map(intakeDoc => intakeDoc.data() as Omit<IntakeEvent, 'id' | 'sleepLogId'>);
    } catch (e) {
        logData.intake_events = []; // Default to empty array on error
    }

    // If intake_events is still missing on the logData (because it's an array field, not a subcollection)
    // we ensure it's at least an empty array to prevent downstream errors.
    if (!logData.intake_events) {
        logData.intake_events = [];
    }


    return logData;
  }));

  return logs;
};

export const deleteSleepLog = async (db: Firestore, userId: string, logId: string): Promise<void> => {
  const logRef = doc(db, 'users', userId, 'sleep_logs', logId);
  await deleteDoc(logRef);
  // Note: This does not delete subcollections like `intake_logs` or `sleep_events`.
  // For this app's current scale, this is acceptable. For a production app,
  // a Cloud Function would be needed to recursively delete subcollections.
};

export const upsertSleepLog = async (db: Firestore, userId: string, data: ManualLogData): Promise<void> => {
    const logsCollection = collection(db, 'users', userId, 'sleep_logs');
    const dateString = data.date.toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Check if a log for this date already exists
    const q = query(logsCollection, where('date', '>=', `${dateString}T00:00:00.000Z`), where('date', '<=', `${dateString}T23:59:59.999Z`), limit(1));
    const querySnapshot = await getDocs(q);

    const urinationEvents = Array.from({ length: data.voids }, () => ({
        type: 'urination',
        time: Timestamp.fromDate(data.wakeTime), // Placeholder time
        isManual: true,
    }));

    const logData = {
        userId,
        date: data.date.toISOString(),
        alcohol_consumed: data.alcohol_consumed,
        timestamps: {
            in_bed: Timestamp.fromDate(data.bedTime),
            wake_up_morning: Timestamp.fromDate(data.wakeTime),
            // For manual entry, we can assume these are the same
            lights_out: Timestamp.fromDate(data.bedTime),
            out_of_bed: Timestamp.fromDate(data.wakeTime),
        },
        sleep_metrics: {
            used_alarm: false, // Default value
            sleep_quality_rating: 3, // Default value
        },
        notes: data.notes,
        events: urinationEvents,
        intake_events: [],
    };
    
    if (!querySnapshot.empty) {
        // Update existing log
        const logDoc = querySnapshot.docs[0];
        const logRef = doc(db, 'users', userId, 'sleep_logs', logDoc.id);
        await updateDoc(logRef, logData);
    } else {
        // Create new log
        await addDoc(logsCollection, logData);
    }
};
