'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { finishLog } from '@/lib/db';
import type { SleepLog } from '@/types/sleep-log';
import { AlarmClock, DoorOpen, Loader2 } from 'lucide-react';
import { StarRating } from '../ui/StarRating';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { useFirestore } from '@/firebase';
import { useAuth } from '@/components/providers/auth-provider';


interface MorningScreenProps {
  logId: string;
  onFinish: (log: SleepLog) => void;
}

export function MorningScreen({ logId, onFinish }: MorningScreenProps) {
  const [usedAlarm, setUsedAlarm] = useState(false);
  const [sleepQuality, setSleepQuality] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const firestore = useFirestore();
  const { user } = useAuth();

  const handleFinish = async () => {
    if (!user) {
      alert('User not authenticated.');
      return;
    }
    if (sleepQuality === 0) {
      alert('Please rate your sleep quality.');
      return;
    }
    setIsLoading(true);
    try {
      const finishedLog = await finishLog(firestore, user.uid, logId, usedAlarm, sleepQuality);
      onFinish(finishedLog);
    } catch (error) {
      console.error('Failed to finish log:', error);
      alert('Could not save final details. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full w-full max-w-md flex-col items-center justify-center p-4">
      <Card className="w-full border-primary/50">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Good Morning!</CardTitle>
          <CardDescription>Just a few more details.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-8 pt-6">
          <div className="flex items-center justify-between space-x-4 rounded-md border p-4">
            <div className="flex items-center space-x-2">
              <AlarmClock className="h-6 w-6" />
              <Label htmlFor="alarm-switch" className="text-lg">
                Did you use an alarm?
              </Label>
            </div>
            <Switch
              id="alarm-switch"
              checked={usedAlarm}
              onCheckedChange={setUsedAlarm}
              aria-label="Toggle alarm usage"
            />
          </div>

          <div className="space-y-4 rounded-md border p-4 text-center">
            <Label className="text-lg">How was your sleep quality?</Label>
            <StarRating rating={sleepQuality} onRatingChange={setSleepQuality} />
          </div>

          <Button
            onClick={handleFinish}
            className="h-24 w-full text-2xl"
            disabled={isLoading || sleepQuality === 0}
          >
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <>
                <DoorOpen className="mr-4 h-10 w-10" />
                Out of Bed
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
