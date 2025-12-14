'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SleepLog, SleepEvent } from '@/types/sleep-log';
import { format } from 'date-fns';
import { Bed, LightbulbOff, Droplet, EyeOff, Sunrise, DoorOpen, History, PlusCircle } from 'lucide-react';

interface SleepSummaryProps {
  log: SleepLog;
  onNewDay: () => void;
  onViewAllLogs: () => void;
}

const formatTime = (timestamp: any) => {
  if (!timestamp) return 'N/A';
  return format(timestamp.toDate(), 'hh:mm a');
};

const getEventIcon = (type: SleepEvent['type']) => {
  switch (type) {
    case 'urination':
      return <Droplet className="h-5 w-5 mr-3" />;
    case 'insomnia_awake':
      return <EyeOff className="h-5 w-5 mr-3" />;
    default:
      return null;
  }
};

export function SleepSummary({ log, onNewDay, onViewAllLogs }: SleepSummaryProps) {
  const allEvents = [
    { time: log.timestamps.in_bed, label: 'In Bed', icon: <Bed className="h-5 w-5 mr-3" /> },
    { time: log.timestamps.lights_out, label: 'Lights Out', icon: <LightbulbOff className="h-5 w-5 mr-3" /> },
    ...log.events.map(e => ({ time: e.time, label: e.type.replace('_', ' '), icon: getEventIcon(e.type) })),
    { time: log.timestamps.wake_up_morning, label: 'Woke Up', icon: <Sunrise className="h-5 w-5 mr-3" /> },
    { time: log.timestamps.out_of_bed, label: 'Out of Bed', icon: <DoorOpen className="h-5 w-5 mr-3" /> },
  ]
  .filter(e => e.time)
  .sort((a, b) => a.time.seconds - b.time.seconds);

  return (
    <div className="flex h-full w-full max-w-md flex-col p-4">
      <Card className="w-full flex-1 flex flex-col border-primary/50">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Night Summary</CardTitle>
          <CardDescription>{format(new Date(log.date), 'eeee, MMMM do')}</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className='flex justify-around text-center border-b pb-2'>
            <div>
              <p className='text-muted-foreground'>Alcohol</p>
              <p className='font-bold text-lg'>{log.alcohol_consumed ? 'Yes' : 'No'}</p>
            </div>
             <div>
              <p className='text-muted-foreground'>Alarm</p>
              <p className='font-bold text-lg'>{log.sleep_metrics.used_alarm ? 'Yes' : 'No'}</p>
            </div>
             <div>
              <p className='text-muted-foreground'>Quality</p>
              <p className='font-bold text-lg'>{log.sleep_metrics.sleep_quality_rating}/5</p>
            </div>
          </div>
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4">
              {allEvents.map((event, index) => (
                <div key={index} className="flex items-center text-lg">
                  {event.icon}
                  <span className="capitalize font-medium">{event.label}</span>
                  <span className="ml-auto font-mono">{formatTime(event.time)}</span>
                </div>
              ))}
            </div>
          </ScrollArea>
           <div className="flex flex-col gap-2 pt-4">
              <Button onClick={onNewDay} className="h-16 text-xl">
                  <PlusCircle className="mr-3 h-6 w-6" /> Start New Day
              </Button>
              <Button onClick={onViewAllLogs} variant="outline" className="h-12 text-lg">
                  <History className="mr-3 h-5 w-5" /> View All Logs
              </Button>
           </div>
        </CardContent>
      </Card>
    </div>
  );
}
