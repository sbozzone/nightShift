'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/components/providers/auth-provider';
import { useFirestore } from '@/firebase';
import { upsertSleepLog } from '@/lib/db';
import type { SleepLog, ManualLogData } from '@/types/sleep-log';
import { format, toDate, parse } from 'date-fns';
import { ArrowLeft, Loader2, Minus, Plus } from 'lucide-react';

interface LogEditorProps {
  date: Date;
  log: SleepLog | null;
  onClose: (didUpdate: boolean) => void;
}

const toDateSafe = (timestamp: any): Date | null => {
  if (!timestamp) return null;
  return timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
};

export function LogEditor({ date, log, onClose }: LogEditorProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [alcoholConsumed, setAlcoholConsumed] = useState(log?.alcohol_consumed || false);
  const [bedTime, setBedTime] = useState(() => {
    const bedTimestamp = toDateSafe(log?.timestamps.in_bed);
    return bedTimestamp ? format(bedTimestamp, 'HH:mm') : '22:00';
  });
  const [wakeTime, setWakeTime] = useState(() => {
    const wakeTimestamp = toDateSafe(log?.timestamps.wake_up_morning);
    return wakeTimestamp ? format(wakeTimestamp, 'HH:mm') : '06:00';
  });
  const [voidCount, setVoidCount] = useState(() => log?.events.filter(e => e.type === 'urination').length || 0);
  const [notes, setNotes] = useState(log?.notes || '');

  const handleSave = async () => {
    if (!user || !firestore) return;
    setIsLoading(true);

    const bedDateTime = parse(bedTime, 'HH:mm', date);
    // If wake time is earlier than bed time, assume it's the next day
    let wakeDateTime = parse(wakeTime, 'HH:mm', date);
    if (wakeDateTime < bedDateTime) {
      wakeDateTime.setDate(wakeDateTime.getDate() + 1);
    }
    
    const data: ManualLogData = {
      date: date,
      alcohol_consumed: alcoholConsumed,
      bedTime: bedDateTime,
      wakeTime: wakeDateTime,
      voids: voidCount,
      notes: notes,
    };
    
    await upsertSleepLog(firestore, user.uid, data);
    setIsLoading(false);
    onClose(true);
  };
  
  return (
    <div className="h-full w-full bg-white text-black p-4 flex flex-col day-mode">
      <header className="flex items-center justify-between pb-4 border-b">
        <Button variant="ghost" size="icon" onClick={() => onClose(false)} className="day-mode-btn">
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <div className='text-center'>
            <h1 className="text-2xl font-bold">{log ? 'Edit Log' : 'Manual Entry'}</h1>
            <p className='text-sm text-gray-600'>{format(date, 'eeee, MMMM do')}</p>
        </div>
        <div className="w-10" />
      </header>

      <div className="flex-1 space-y-6 mt-4 overflow-y-auto p-1">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <Label htmlFor="alcohol-switch" className="text-lg font-medium">Alcohol Consumed?</Label>
              <Switch id="alcohol-switch" checked={alcoholConsumed} onCheckedChange={setAlcoholConsumed} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Sleep Times</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="bed-time">Bed Time</Label>
                    <Input id="bed-time" type="time" value={bedTime} onChange={(e) => setBedTime(e.target.value)} />
                </div>
                <div>
                    <Label htmlFor="wake-time">Wake Time</Label>
                    <Input id="wake-time" type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} />
                </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Night Events</CardTitle></CardHeader>
          <CardContent className="space-y-4">
             <div>
                <Label className="text-lg font-medium">Number of Voids</Label>
                <div className="flex items-center justify-center gap-4 mt-2">
                    <Button variant="outline" size="icon" onClick={() => setVoidCount(v => Math.max(0, v - 1))} className="day-mode-btn"><Minus /></Button>
                    <span className="text-3xl font-bold w-12 text-center">{voidCount}</span>
                    <Button variant="outline" size="icon" onClick={() => setVoidCount(v => v + 1)} className="day-mode-btn"><Plus /></Button>
                </div>
             </div>
          </CardContent>
        </Card>

         <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <Textarea 
                placeholder="Transcribe any notes from a paper log..." 
                value={notes} 
                onChange={(e) => setNotes(e.target.value)}
                className='day-mode-input' 
             />
          </CardContent>
        </Card>
      </div>
      
      <div className="pt-4 border-t">
        <Button onClick={handleSave} disabled={isLoading} className="w-full day-mode-btn" size="lg">
          {isLoading ? <Loader2 className="animate-spin" /> : 'Save Log'}
        </Button>
      </div>
    </div>
  );
}
