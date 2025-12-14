'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/components/providers/auth-provider';
import { startNewLog, addIntakeEvent, getLatestSleepLog } from '@/lib/db';
import { Bed, Wine, History, Loader2, Thermometer, Coffee, GlassWater, Zap, UtensilsCrossed, AlertTriangle, CalendarDays } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { useFirestore } from '@/firebase';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Slider } from '../ui/slider';
import { cn } from '@/lib/utils';
import type { IntakeType, IntakeCategory } from '@/types/sleep-log';

interface PreSleepScreenProps {
  onLogStarted: (logId: string) => void;
  onViewAllLogs: () => void;
  onViewHistory: () => void;
}

const intakeIcons: { name: IntakeType, category: IntakeCategory, icon: React.ReactNode, caffeine: boolean }[] = [
    { name: 'Caffeine', category: 'Fluid', icon: <Coffee className="h-7 w-7" />, caffeine: true },
    { name: 'Alcohol', category: 'Fluid', icon: <Wine className="h-7 w-7" />, caffeine: false },
    { name: 'Water', category: 'Fluid', icon: <GlassWater className="h-7 w-7" />, caffeine: false },
    { name: 'Spicy/Acidic', category: 'Food', icon: <Zap className="h-7 w-7" />, caffeine: false }, // Using Zap for spicy
    { name: 'Salty', category: 'Food', icon: <UtensilsCrossed className="h-7 w-7" />, caffeine: false }, // Placeholder, consider better icon
    { name: 'Heavy Meal', category: 'Food', icon: <UtensilsCrossed className="h-7 w-7" />, caffeine: false },
]

export function PreSleepScreen({ onLogStarted, onViewAllLogs, onViewHistory }: PreSleepScreenProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const [alcoholConsumed, setAlcoholConsumed] = useState(false);
  const [roomTemperature, setRoomTemperature] = useState(68);
  const [lastLogId, setLastLogId] = useState<string | null>(null);
  const [showCaffeineWarning, setShowCaffeineWarning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [timeOffset, setTimeOffset] = useState(0);
  const [lastIntake, setLastIntake] = useState<IntakeType | null>(null);

  useEffect(() => {
    if (user && firestore) {
      getLatestSleepLog(firestore, user.uid).then(log => {
        if (log?.room_temperature) {
          setRoomTemperature(log.room_temperature);
        }
      })
    }
  }, [user, firestore])

  const handleIntakeLog = async (item: (typeof intakeIcons)[0]) => {
      if (!user || !firestore) return;
      
      setLastIntake(item.name);

      const eventTime = new Date();
      eventTime.setHours(eventTime.getHours() - timeOffset);
      
      if (item.name === 'Alcohol') {
        setAlcoholConsumed(true);
      }
      
      if(item.caffeine && eventTime.getHours() >= 14){
        setShowCaffeineWarning(true);
      } else {
        setShowCaffeineWarning(false);
      }

      // If we don't have a log id yet, create one.
      let logIdToUpdate = lastLogId;
      if (!logIdToUpdate) {
        try {
          const newLogId = await startNewLog(firestore, user.uid, alcoholConsumed, roomTemperature);
          setLastLogId(newLogId);
          logIdToUpdate = newLogId;
        } catch(e) {
          console.error(e);
          alert("Could not create new log for intake event.");
          return;
        }
      }
      
      if (logIdToUpdate) {
        await addIntakeEvent(firestore, user.uid, logIdToUpdate, item.name, item.category, eventTime);
      }
  };

  const handleStartLog = async () => {
    if (!user || !firestore) {
      alert('Authentication or database not ready. Please wait.');
      return;
    }
    setIsLoading(true);
    try {
      // If a log was already created by an intake event, use that. Otherwise, create a new one.
      const logId = lastLogId ?? await startNewLog(firestore, user.uid, alcoholConsumed, roomTemperature);
      onLogStarted(logId);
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
        <CardContent className="flex flex-col gap-4 pt-6">

          {/* Intake Section */}
          <div className="space-y-3 rounded-md border p-4">
            <Label className="text-lg">Last Intake</Label>
             <div className="grid grid-cols-3 gap-2">
                {intakeIcons.map((item) => (
                    <Button 
                        key={item.name} 
                        variant={lastIntake === item.name ? 'default' : 'outline'} 
                        className="flex-col h-20" 
                        onClick={() => handleIntakeLog(item)}
                    >
                        {item.icon}
                        <span>{item.name}</span>
                    </Button>
                ))}
            </div>
             {showCaffeineWarning && (
                <div className='flex items-center text-sm text-amber-500'>
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    <p>Caffeine after 2 PM may impact sleep.</p>
                </div>
            )}
            <ToggleGroup 
                type="single" 
                defaultValue='0' 
                className='w-full'
                onValueChange={(value) => setTimeOffset(parseInt(value, 10) || 0)}
            >
                <ToggleGroupItem value="0" aria-label="Now" className='flex-1'>Now</ToggleGroupItem>
                <ToggleGroupItem value="1" aria-label="-1 Hour" className='flex-1'>-1hr</ToggleGroupItem>
                <ToggleGroupItem value="2" aria-label="-2 Hours" className='flex-1'>-2hr</ToggleGroupItem>
            </ToggleGroup>
          </div>

           {/* Environment Section */}
           <div className="space-y-4 rounded-md border p-4">
             <div className='flex justify-between items-center'>
                <Label htmlFor="temp-slider" className="flex items-center text-lg">
                    <Thermometer className='mr-2 h-6 w-6' />
                    Room Temp
                </Label>
                <span className='font-bold text-xl'>{roomTemperature}°F</span>
             </div>
             <Slider 
                id="temp-slider"
                min={60} 
                max={80} 
                step={1}
                value={[roomTemperature]} 
                onValueChange={(val) => setRoomTemperature(val[0])}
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

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={onViewHistory}
              className="h-16 w-full text-xl"
            >
              <CalendarDays className="mr-3 h-7 w-7" />
              Edit History
            </Button>

            <Button
              variant="outline"
              onClick={onViewAllLogs}
              className="h-16 w-full text-xl"
            >
              <History className="mr-3 h-7 w-7" />
              Export Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
