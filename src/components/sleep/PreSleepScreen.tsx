'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/components/providers/auth-provider';
import { startNewLog } from '@/lib/db';
import { Bed, Wine, History, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useFirestore } from '@/firebase';

interface PreSleepScreenProps {
  onLogStarted: (logId: string) => void;
  onViewAllLogs: () => void;
}

export function PreSleepScreen({ onLogStarted, onViewAllLogs }: PreSleepScreenProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const [alcoholConsumed, setAlcoholConsumed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleStartLog = async () => {
    if (!user || !firestore) {
      alert('Authentication or database not ready. Please wait.');
      return;
    }
    setIsLoading(true);
    try {
      const newLogId = await startNewLog(firestore, user.uid, alcoholConsumed);
      onLogStarted(newLogId);
    } catch (error) {
      console.error('Failed to start new log:', error);
      alert('Could not start a new sleep log. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full w-full max-w-md flex-col items-center justify-center p-4">
      <Card className="w-full border-primary/50">
        <CardHeader>
          <CardTitle className="text-center text-3xl font-bold">Ready for Bed?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-8 pt-6">
          <div className="flex items-center justify-between space-x-4 rounded-md border p-4">
            <div className="flex items-center space-x-2">
              <Wine className="h-6 w-6" />
              <Label htmlFor="alcohol-switch" className="text-lg">
                Did you drink alcohol?
              </Label>
            </div>
            <Switch
              id="alcohol-switch"
              checked={alcoholConsumed}
              onCheckedChange={setAlcoholConsumed}
              aria-label="Toggle alcohol consumption"
            />
          </div>

          <Button
            variant="outline"
            onClick={handleStartLog}
            className="h-24 w-full text-2xl border-2 border-primary text-primary hover:bg-accent hover:text-primary"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <>
                <Bed className="mr-4 h-10 w-10" />
                Get in Bed
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={onViewAllLogs}
            className="h-16 w-full text-xl"
          >
            <History className="mr-3 h-7 w-7" />
            View Past Logs
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
