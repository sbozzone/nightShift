'use client';

import { useEffect, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/components/providers/auth-provider';
import { getAllSleepLogs, deleteSleepLog } from '@/lib/db';
import type { SleepLog } from '@/types/sleep-log';
import { format } from 'date-fns';
import { Loader2, ArrowLeft, Clipboard, Check, LineChart, Trash2, Star, Droplet } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { cn } from '@/lib/utils';

interface AllLogsProps {
  onBack: () => void;
  onShowInsights: () => void;
}

const formatTime = (timestamp: any) => {
  if (!timestamp) return 'N/A';
  // Firestore timestamps can be either objects with seconds/nanoseconds, or Date objects after being processed.
  const date = timestamp.toDate ? timestamp.toDate() : timestamp;
  return format(date, 'hh:mm a');
};

const formatLogForExport = (log: SleepLog): string => {
  const { date, timestamps, events, sleep_metrics, alcohol_consumed } = log;
  let output = `Sleep Log for: ${format(new Date(date), 'eeee, MMMM do, yyyy')}\n`;
  output += `========================================\n`;
  output += `  - Alcohol Consumed: ${alcohol_consumed ? 'Yes' : 'No'}\n`;
  output += `  - Used Alarm: ${sleep_metrics?.used_alarm ? 'Yes' : 'No'}\n`;
  output += `  - Sleep Quality: ${sleep_metrics?.sleep_quality_rating}/5\n\n`;

  const allEvents = [
    { time: timestamps.in_bed, label: 'In Bed' },
    { time: timestamps.lights_out, label: 'Lights Out' },
    ...(events || []).map(e => ({ time: e.time, label: e.type.replace('_', ' ') })),
    { time: timestamps.wake_up_morning, label: 'Woke Up' },
    { time: timestamps.out_of_bed, label: 'Out of Bed' },
  ]
  .filter(e => e.time)
  .sort((a, b) => {
      const timeA = a.time.seconds || a.time;
      const timeB = b.time.seconds || b.time;
      return timeA - timeB;
  });
  
  output += `Timeline:\n`;
  allEvents.forEach(event => {
    output += `  - ${formatTime(event.time)}: ${event.label}\n`;
  });

  return output + '\n';
}

const RatingDisplay = ({ rating }: { rating: number }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <Star key={i} className={cn("h-4 w-4", i < rating ? 'fill-primary text-primary' : 'text-primary/30')} />
        ))}
    </div>
);


export function AllLogs({ onBack, onShowInsights }: AllLogsProps) {
  const { user } = useAuth();
  const firestore = useFirestore();
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [logToDelete, setLogToDelete] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (user && firestore) {
      getAllSleepLogs(firestore, user.uid)
        .then(setLogs)
        .catch(err => {
            console.error(err);
            toast({ variant: "destructive", title: "Could not load logs."})
        })
        .finally(() => setIsLoading(false));
    }
  }, [user, firestore, toast]);

  const exportText = useMemo(() => {
    return logs.map(formatLogForExport).join('');
  }, [logs]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(exportText).then(() => {
      setIsCopied(true);
      toast({ title: "Copied to clipboard!"});
      setTimeout(() => setIsCopied(false), 2000);
    }, () => {
       toast({ variant: "destructive", title: "Failed to copy"});
    });
  }

  const handleDelete = async () => {
    if (!user || !firestore || !logToDelete) return;
    
    try {
      await deleteSleepLog(firestore, user.uid, logToDelete);
      setLogs(prevLogs => prevLogs.filter(log => log.id !== logToDelete));
      toast({ title: "Log deleted successfully." });
    } catch (error) {
      console.error("Failed to delete log:", error);
      toast({ variant: "destructive", title: "Failed to delete log." });
    } finally {
      setLogToDelete(null);
    }
  };

  return (
    <>
      <AlertDialog open={!!logToDelete} onOpenChange={(open) => !open && setLogToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the sleep log entry.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="flex h-full w-full max-w-2xl flex-col p-4">
        <Card className="w-full flex-1 flex flex-col border-primary/50">
          <CardHeader className="relative text-center">
            <Button variant="ghost" size="icon" className="absolute left-4 top-1/2 -translate-y-1/2" onClick={onBack}>
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <CardTitle className="text-3xl font-bold">All Sleep Logs</CardTitle>
            <CardDescription>Review your sleep history.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden">
            {isLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-lg text-muted-foreground">No sleep logs found.</p>
              </div>
            ) : (
              <ScrollArea className="flex-1 pr-4">
                <Accordion type="single" collapsible className="w-full">
                  {logs.map(log => {
                    const voidCount = log.events?.filter(e => e.type === 'urination').length ?? 0;
                    const rating = log.sleep_metrics?.sleep_quality_rating ?? 0;
                    const isHighFrequency = voidCount > 2;

                    return (
                        <AccordionItem value={log.id} key={log.id}>
                            <div className="flex items-center">
                                <AccordionTrigger className="text-lg flex-1 text-left py-2">
                                    <div className='flex flex-col'>
                                        <div className="font-semibold">{format(new Date(log.date), 'eeee, MMMM do')}</div>
                                        <div className="flex items-center gap-4 text-sm font-normal text-muted-foreground mt-1">
                                            <div className='flex items-center gap-1.5'>
                                                <Star className="h-4 w-4" /> 
                                                <span>{rating}/5</span>
                                            </div>
                                            <div className={cn('flex items-center gap-1.5', isHighFrequency && "text-destructive font-bold")}>
                                                <Droplet className="h-4 w-4" /> 
                                                <span>{voidCount} Voids</span>
                                            </div>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/80 ml-2" onClick={(e) => { e.stopPropagation(); setLogToDelete(log.id);}}>
                                    <Trash2 className="h-5 w-5" />
                                </Button>
                            </div>
                          <AccordionContent className="text-base text-muted-foreground">
                            <pre className="whitespace-pre-wrap font-sans">{formatLogForExport(log)}</pre>
                          </AccordionContent>
                        </AccordionItem>
                    )
                  })}
                </Accordion>
              </ScrollArea>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={copyToClipboard} disabled={logs.length === 0} className="flex-1">
                {isCopied ? <Check className="mr-2 h-5 w-5" /> : <Clipboard className="mr-2 h-5 w-5" />}
                {isCopied ? 'Copied!' : 'Copy for Doctor'}
              </Button>
               <Button onClick={onShowInsights} disabled={logs.length === 0} className="flex-1">
                <LineChart className="mr-2 h-5 w-5" />
                Clinical Insights
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
