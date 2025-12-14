'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { addSleepEvent, updateLogTimestamp } from '@/lib/db';
import { Droplet, EyeOff, Sunrise, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { useAuth } from '@/components/providers/auth-provider';

interface SleepingScreenProps {
  logId: string;
  onWakeUp: () => void;
}

export function SleepingScreen({ logId, onWakeUp }: SleepingScreenProps) {
  const [isWakingUp, setIsWakingUp] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useAuth();

  const handleEvent = async (eventType: 'urination' | 'insomnia_awake') => {
    if(!user) return;
    try {
      await addSleepEvent(firestore, user.uid, logId, eventType);
      toast({
        title: `${eventType === 'urination' ? 'Toilet trip' : 'Insomnia'} logged`,
        description: `Timestamp saved at ${new Date().toLocaleTimeString()}`,
      });
    } catch (error) {
      console.error(`Failed to log ${eventType} event:`, error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not save event. Please try again.',
      });
    }
  };

  const handleWakeUp = async () => {
    if(!user) return;
    setIsWakingUp(true);
    try {
      await updateLogTimestamp(firestore, user.uid, logId, 'wake_up_morning');
      onWakeUp();
    } catch (error) {
      console.error('Failed to log wake up time:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not save wake up time. Please try again.',
      });
      setIsWakingUp(false);
    }
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-4 gap-6">
      <h1 className="text-4xl font-bold tracking-wider absolute top-16">Sleep Mode</h1>
      <div className="flex flex-col w-full max-w-sm gap-6">
        <Button
          variant="outline"
          className="h-28 w-full text-2xl"
          onClick={() => handleEvent('urination')}
        >
          <Droplet className="mr-4 h-10 w-10" />
          Toilet
        </Button>
        <Button
          variant="outline"
          className="h-28 w-full text-2xl"
          onClick={() => handleEvent('insomnia_awake')}
        >
          <EyeOff className="mr-4 h-10 w-10" />
          Can't Sleep
        </Button>
      </div>

      <div className="absolute bottom-10 w-full max-w-sm px-4">
        <Button
          className="h-32 w-full text-3xl"
          onClick={handleWakeUp}
          disabled={isWakingUp}
        >
          {isWakingUp ? (
            <Loader2 className="h-12 w-12 animate-spin" />
          ) : (
            <>
              <Sunrise className="mr-4 h-14 w-14" />
              Woke Up
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
