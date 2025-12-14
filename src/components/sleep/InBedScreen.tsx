'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { updateLogTimestamp } from '@/lib/db';
import { LightbulbOff, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { useFirestore } from '@/firebase';
import { useAuth } from '@/components/providers/auth-provider';

interface InBedScreenProps {
  logId: string;
  onLightsOut: () => void;
}

export function InBedScreen({ logId, onLightsOut }: InBedScreenProps) {
  const [isLoading, setIsLoading] = useState(false);
  const firestore = useFirestore();
  const { user } = useAuth();

  const handleLightsOut = async () => {
    if (!user) {
      alert('User not authenticated.');
      return;
    }
    setIsLoading(true);
    try {
      await updateLogTimestamp(firestore, user.uid, logId, 'lights_out');
      onLightsOut();
    } catch (error) {
      console.error('Failed to update log:', error);
      alert('Could not save timestamp. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full w-full max-w-md flex-col items-center justify-center p-4">
       <Card className="w-full border-primary/50 text-center">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">You're in Bed</CardTitle>
          <CardDescription className="text-lg text-muted-foreground">Reading or relaxing? Tap when you're ready to sleep.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleLightsOut}
            className="h-48 w-full text-3xl flex-col"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-12 w-12 animate-spin" />
            ) : (
              <>
                <LightbulbOff className="mb-4 h-20 w-20" />
                Lights Out
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
