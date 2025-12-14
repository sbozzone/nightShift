'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useAnalytics, TimeRange } from '@/hooks/use-analytics';
import { ArrowLeft, Loader2, Wine } from 'lucide-react';
import { format, toDate } from 'date-fns';
import { cn } from '@/lib/utils';

interface ClinicalInsightsDashboardProps {
  onBack: () => void;
}

const KpiCard = ({ title, value, unit }: { title: string; value: string; unit?: string }) => (
  <Card className="text-center">
    <CardHeader className="pb-2">
      <CardDescription>{title}</CardDescription>
    </CardHeader>
    <CardContent>
      <p className="text-4xl font-bold">{value}</p>
      {unit && <p className="text-sm text-muted-foreground">{unit}</p>}
    </CardContent>
  </Card>
);

export function ClinicalInsightsDashboard({ onBack }: ClinicalInsightsDashboardProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>('Last 30 Days');
  const { analytics, isLoading, logs } = useAnalytics(timeRange);

  return (
    <div className="h-full w-full bg-white text-black p-4 flex flex-col day-mode">
      <header className="flex items-center justify-between pb-4 border-b">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-2xl font-bold">Clinical Insights</h1>
        <div />
      </header>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="p-1 sm:p-4 space-y-6">
            <div className="flex items-center gap-2">
              <p className="font-semibold">Date Range:</p>
              {(['Last 7 Days', 'Last 30 Days', 'All Time'] as TimeRange[]).map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                  className="day-mode-btn"
                >
                  {range}
                </Button>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Sleep Architecture</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="Nocturia Frequency" value={analytics.kpis.nocturiaFrequency} unit="voids/night" />
                <KpiCard title="Sleep Efficiency" value={analytics.kpis.sleepEfficiency} unit="%" />
                <KpiCard title="First Void Latency" value={analytics.kpis.firstVoidLatency} unit="hours" />
                <KpiCard title="Avg. Sleep Duration" value={analytics.kpis.avgSleepDuration} unit="hours" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Alcohol Correlation</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-slate-50">
                  <CardHeader>
                    <CardTitle className="text-lg">With Alcohol</CardTitle>
                  </CardHeader>
                  <CardContent className="flex justify-around text-center">
                    <div>
                      <p className="text-muted-foreground">Avg Voids</p>
                      <p className="text-2xl font-bold">{analytics.alcoholCorrelation.withAlcohol.avgVoids}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Avg Quality</p>
                      <p className="text-2xl font-bold">{analytics.alcoholCorrelation.withAlcohol.avgSleepQuality}</p>
                    </div>
                  </CardContent>
                </Card>
                 <Card className="bg-slate-50">
                  <CardHeader>
                    <CardTitle className="text-lg">Without Alcohol</CardTitle>
                  </CardHeader>
                  <CardContent className="flex justify-around text-center">
                    <div>
                      <p className="text-muted-foreground">Avg Voids</p>
                      <p className="text-2xl font-bold">{analytics.alcoholCorrelation.withoutAlcohol.avgVoids}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Avg Quality</p>
                      <p className="text-2xl font-bold">{analytics.alcoholCorrelation.withoutAlcohol.avgSleepQuality}</p>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Void Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.voidDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" fill="#8884d8" name="Number of Voids" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>Detailed Log</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Alcohol</TableHead>
                                <TableHead>Bed Time</TableHead>
                                <TableHead>Wake Time</TableHead>
                                <TableHead># Voids</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {logs.map(log => {
                                const voidCount = log.events.filter(e => e.type === 'urination').length;
                                return (
                                    <TableRow key={log.id} className={cn(voidCount > 2 ? 'bg-red-100 text-red-900' : '')}>
                                        <TableCell>{format(toDate(log.date), 'MM/dd/yy')}</TableCell>
                                        <TableCell>{log.alcohol_consumed ? <Wine className="h-5 w-5" /> : 'No'}</TableCell>
                                        <TableCell>{log.timestamps.in_bed ? format(log.timestamps.in_bed.toDate(), 'p') : 'N/A'}</TableCell>
                                        <TableCell>{log.timestamps.wake_up_morning ? format(log.timestamps.wake_up_morning.toDate(), 'p') : 'N/A'}</TableCell>
                                        <TableCell>{voidCount}</TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

// Add styles for day mode in globals.css or here if needed
// For simplicity, adding a style block here. In a real app, this would be in a CSS file.
const style = document.createElement('style');
style.innerHTML = `
  .day-mode {
    --background: 255 100% 100%;
    --foreground: 0 0% 0%;
    --card: 240 4.8% 95.9%;
    --card-foreground: 222.2 47.4% 11.2%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 47.4% 11.2%;
    --primary: 222.2 47.4% 11.2%;
    --primary-foreground: 210 40% 98%;
    --secondary: 240 4.8% 95.9%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 240 4.8% 95.9%;
    --muted-foreground: 240 3.8% 46.1%;
    --accent: 240 4.8% 95.9%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 100% 50%;
    --destructive-foreground: 210 40% 98%;
    --border: 240 5.9% 90%;
    --input: 240 5.9% 90%;
    --ring: 222.2 47.4% 11.2%;
  }

  .day-mode-btn[data-variant="outline"] {
    border-color: #e5e7eb;
    color: #374151;
  }
  .day-mode-btn[data-variant="outline"]:hover {
    background-color: #f3f4f6;
  }
  .day-mode-btn[data-variant="default"] {
    background-color: #111827;
    color: white;
  }
  .recharts-text.recharts-label {
    fill: black;
  }
`;
document.head.appendChild(style);
