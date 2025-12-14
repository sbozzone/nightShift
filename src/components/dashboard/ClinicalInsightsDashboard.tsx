'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter, Label as RechartsLabel, LineChart, Line } from 'recharts';
import { useAnalytics, TimeRange } from '@/hooks/use-analytics';
import { ArrowLeft, Loader2, Wine, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '../ui/badge';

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

const toDateSafe = (timestamp: any): Date | null => {
  if (!timestamp) return null;
  return timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
};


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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Caffeine vs. Sleep Onset</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <ScatterChart>
                        <CartesianGrid />
                        <XAxis type="number" dataKey="caffeineTime" name="Time of Last Caffeine" unit="hr" domain={[8, 24]}>
                           <RechartsLabel value="Time of Last Caffeine (24h)" offset={-5} position="insideBottom" />
                        </XAxis>
                        <YAxis type="number" dataKey="sleepLatency" name="Sleep Latency" unit="min" >
                            <RechartsLabel value="Sleep Latency (mins)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
                        </YAxis>
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Scatter name="Sleep Latency" data={analytics.caffeineVsSleep} fill="#8884d8">
                            {analytics.caffeineVsSleep.map((entry, index) => (
                                <circle key={`cell-${index}`} cx={entry.caffeineTime ?? 0} cy={entry.sleepLatency} r={5} fill={entry.lateCaffeine ? 'red' : '#8884d8'} />
                            ))}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Thermal Comfort Analysis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={analytics.thermalComfort}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis yAxisId="left" label={{ value: 'Temp (°F)', angle: -90, position: 'insideLeft' }} />
                        <YAxis yAxisId="right" orientation="right" label={{ value: 'Insomnia (mins)', angle: -90, position: 'insideRight' }} />
                        <Tooltip />
                        <Legend />
                        <Line yAxisId="left" type="monotone" dataKey="temperature" stroke="#8884d8" name="Room Temp" />
                        <Bar yAxisId="right" dataKey="insomniaMinutes" fill="#82ca9d" name="Insomnia Minutes" />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
            </div>
            
             { (analytics.dietaryTriggers.length > 0 || analytics.polyuriaIndicator) &&
                <Card>
                    <CardHeader><CardTitle>Intake Analysis</CardTitle></CardHeader>
                    <CardContent className='space-y-4'>
                        { analytics.polyuriaIndicator &&
                             <div className='flex items-start p-3 rounded-md bg-amber-50 border border-amber-200'>
                                <AlertTriangle className="h-5 w-5 mr-3 text-amber-600" />
                                <p className='text-sm text-amber-800'>
                                    <span className='font-bold'>Nocturnal Polyuria Flag:</span> Fluid or alcohol intake within 2 hours of bed on several nights correlated with waking to urinate in less than 2 hours. This may be a primary driver of your nocturia.
                                </p>
                            </div>
                        }

                        { analytics.dietaryTriggers.length > 0 &&
                            <div>
                                <h3 className='font-semibold mb-2'>Potential Dietary Triggers:</h3>
                                <div className='flex flex-wrap gap-2'>
                                    {analytics.dietaryTriggers.map(trigger => (
                                        <Badge key={trigger.name} variant="outline" className="text-base p-2 bg-slate-100">
                                            {trigger.name}: <span className='font-bold ml-1.5'>+{trigger.impact} avg. voids</span>
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        }
                    </CardContent>
                </Card>
            }


            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            </div>
            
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
                                const logDate = toDateSafe(log.date);
                                const inBedTime = toDateSafe(log.timestamps.in_bed);
                                const wakeUpTime = toDateSafe(log.timestamps.wake_up_morning);
                                return (
                                    <TableRow key={log.id} className={cn(voidCount > 2 ? 'bg-red-100 text-red-900' : '')}>
                                        <TableCell>{logDate ? format(logDate, 'MM/dd/yy') : 'N/A'}</TableCell>
                                        <TableCell>{log.alcohol_consumed ? <Wine className="h-5 w-5" /> : 'No'}</TableCell>
                                        <TableCell>{inBedTime ? format(inBedTime, 'p') : 'N/A'}</TableCell>
                                        <TableCell>{wakeUpTime ? format(wakeUpTime, 'p') : 'N/A'}</TableCell>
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
