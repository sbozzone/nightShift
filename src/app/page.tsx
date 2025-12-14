'use client';

import { useState } from 'react';
import type { SleepLog } from '@/types/sleep-log';
import { PreSleepScreen } from '@/components/sleep/PreSleepScreen';
import { InBedScreen } from '@/components/sleep/InBedScreen';
import { SleepingScreen } from '@/components/sleep/SleepingScreen';
import { MorningScreen } from '@/components/sleep/MorningScreen';
import { SleepSummary } from '@/components/sleep/SleepSummary';
import { AllLogs } from '@/components/sleep/AllLogs';
import { ClinicalInsightsDashboard } from '@/components/dashboard/ClinicalInsightsDashboard';

export type SleepState = 'PRE_SLEEP' | 'IN_BED' | 'SLEEPING' | 'AWAKE_MORNING' | 'POST_SLEEP_SUMMARY' | 'ALL_LOGS' | 'CLINICAL_INSIGHTS';

export default function Home() {
  const [sleepState, setSleepState] = useState<SleepState>('PRE_SLEEP');
  const [logId, setLogId] = useState<string | null>(null);
  const [currentLog, setCurrentLog] = useState<SleepLog | null>(null);

  const handleNewLog = (id: string) => {
    setLogId(id);
    setSleepState('IN_BED');
  };

  const handleLightsOut = () => {
    setSleepState('SLEEPING');
  };

  const handleWakeUp = () => {
    setSleepState('AWAKE_MORNING');
  };

  const handleFinishLog = (log: SleepLog) => {
    setCurrentLog(log);
    setSleepState('POST_SLEEP_SUMMARY');
  };
  
  const handleStartNewDay = () => {
    setLogId(null);
    setCurrentLog(null);
    setSleepState('PRE_SLEEP');
  }

  const handleViewAllLogs = () => {
    setSleepState('ALL_LOGS');
  }

  const handleBackToStart = () => {
    setSleepState('PRE_SLEEP');
  }

  const handleViewInsights = () => {
    setSleepState('CLINICAL_INSIGHTS');
  }

  const handleBackToLogs = () => {
    setSleepState('ALL_LOGS');
  }

  const renderContent = () => {
    switch (sleepState) {
      case 'PRE_SLEEP':
        return <PreSleepScreen onLogStarted={handleNewLog} onViewAllLogs={handleViewAllLogs} />;
      case 'IN_BED':
        return logId ? <InBedScreen logId={logId} onLightsOut={handleLightsOut} /> : null;
      case 'SLEEPING':
        return logId ? <SleepingScreen logId={logId} onWakeUp={handleWakeUp} /> : null;
      case 'AWAKE_MORNING':
        return logId ? <MorningScreen logId={logId} onFinish={handleFinishLog} /> : null;
      case 'POST_SLEEP_SUMMARY':
        return currentLog ? <SleepSummary log={currentLog} onNewDay={handleStartNewDay} onViewAllLogs={handleViewAllLogs} /> : null;
      case 'ALL_LOGS':
        return <AllLogs onBack={handleBackToStart} onShowInsights={handleViewInsights} />;
      case 'CLINICAL_INSIGHTS':
        return <ClinicalInsightsDashboard onBack={handleBackToLogs} />;
      default:
        return <PreSleepScreen onLogStarted={handleNewLog} onViewAllLogs={handleViewAllLogs} />;
    }
  };

  return (
    <main className="flex h-svh w-full flex-col items-center justify-center bg-black">
      {renderContent()}
    </main>
  );
}
