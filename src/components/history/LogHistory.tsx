'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/components/providers/auth-provider';
import { useFirestore } from '@/firebase';
import { getAllSleepLogs } from '@/lib/db';
import type { SleepLog } from '@/types/sleep-log';
import { format, isSameDay, startOfToday, subDays, toDate } from 'date-fns';
import { ArrowLeft, Circle, Plus, Loader2 } from 'lucide-react';
import { LogEditor } from './LogEditor';

interface LogHistoryProps {
  onBack: () => void;
}

const toDateSafe = (timestamp: any): Date | null => {
  if (!timestamp) return null;
  // Firestore timestamps can be objects with toDate, or already Date objects
  return timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
};


export function LogHistory({ onBack }: LogHistoryProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  useEffect(() => {
    if (user && firestore) {
      setIsLoading(true);
      getAllSleepLogs(firestore, user.uid)
        .then(setLogs)
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [user, firestore]);

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setIsEditorOpen(true);
  };

  const handleEditorClose = (didUpdate: boolean) => {
    setIsEditorOpen(false);
    setSelectedDate(null);
    if (didUpdate && user && firestore) {
      // Re-fetch logs if an update occurred
      setIsLoading(true);
      getAllSleepLogs(firestore, user.uid)
        .then(setLogs)
        .finally(() => setIsLoading(false));
    }
  };

  if (isEditorOpen && selectedDate) {
    const existingLog = logs.find(log => {
      const logDate = toDateSafe(log.date);
      return logDate && isSameDay(logDate, selectedDate);
    });
    return (
      <LogEditor
        date={selectedDate}
        log={existingLog || null}
        onClose={handleEditorClose}
      />
    );
  }

  const today = startOfToday();
  const past30Days = Array.from({ length: 30 }, (_, i) => subDays(today, i));

  return (
    <div className="h-full w-full bg-white text-black p-4 flex flex-col day-mode">
      <header className="flex items-center justify-between pb-4 border-b">
        <Button variant="ghost" size="icon" onClick={onBack} className="day-mode-btn">
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-2xl font-bold">Log History</h1>
        <Button variant="ghost" size="icon" onClick={() => handleDateClick(new Date())} className="day-mode-btn">
           <Plus className="h-6 w-6" />
        </Button>
      </header>

      <ScrollArea className="flex-1 mt-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <div className="space-y-2">
            {past30Days.map(date => {
              const logExists = logs.some(log => {
                const logDate = toDateSafe(log.date);
                return logDate && isSameDay(logDate, date);
              });
              return (
                <Card key={date.toISOString()} className="cursor-pointer hover:bg-gray-100" onClick={() => handleDateClick(date)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <p className="font-semibold">{format(date, 'eeee, MMMM do')}</p>
                    {logExists ? (
                      <Circle className="h-4 w-4 fill-green-500 text-green-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-gray-300" />
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
