'use client';

import { useState, useEffect } from 'react';
import type { SleepLog } from '@/types/sleep-log';
import { PreSleepScreen } from '@/components/sleep/PreSleepScreen';
import { InBedScreen } from '@/components/sleep/InBedScreen';
import { SleepingScreen } from '@/components/sleep/SleepingScreen';
import { MorningScreen } from '@/components/sleep/MorningScreen';
import { SleepSummary } from '@/components/sleep/SleepSummary';
import { AllLogs } from '@/components/sleep/AllLogs';
import { ClinicalInsightsDashboard } from '@/components/dashboard/ClinicalInsightsDashboard';
import { LogHistory } from '@/components/history/LogHistory';
import { useAuth } from '@/components/providers/auth-provider';
import { SplashScreen } from '@/components/SplashScreen';

export type SleepState = 'PRE_SLEEP' | 'IN_BED' | 'SLEEPING' | 'AWAKE_MORNING' | 'POST_SLEEP_SUMMARY' | 'ALL_LOGS' | 'CLINICAL_INSIGHTS' | 'HISTORY';

export default function Home() {
  const [sleepState, setSleepState] = useState<SleepState>('PRE_SLEEP');
  const [logId, setLogId] = useState<string | null>(null);
  const [currentLog, setCurrentLog] = useState<SleepLog | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      // After 3 seconds, the splash screen can be hidden if auth is ready.
      if (!authLoading) {
        setShowSplash(false);
      }
    }, 3000);

    // If auth finishes loading before 3 seconds, we wait for the timer.
    // If auth takes longer, this effect will re-run when authLoading becomes false.
    if (!authLoading) {
       // If the timer is still running, let it finish. If not, hide splash.
       const timePassed = performance.now() - (window as any).splashLoadTime > 3000;
       if (timePassed) {
         setShowSplash(false);
       }
    }
    
    // Store initial time to measure 3 seconds
    if (!(window as any).splashLoadTime) {
      (window as any).splashLoadTime = performance.now();
    }

    return () => clearTimeout(splashTimer);
  }, [authLoading]);


  if (showSplash) {
    return <SplashScreen />;
  }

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

  const handleViewHistory = () => {
    setSleepState('HISTORY');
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

  const handleBackToHistory = () => {
    setSleepState('HISTORY');
  }

  const renderContent = () => {
    switch (sleepState) {
      case 'PRE_SLEEP':
        return <PreSleepScreen onLogStarted={handleNewLog} onViewAllLogs={handleViewAllLogs} onViewHistory={handleViewHistory} />;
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
      case 'HISTORY':
        return <LogHistory onBack={handleBackToStart} />;
      default:
        return <PreSleepScreen onLogStarted={handleNewLog} onViewAllLogs={handleViewAllLogs} onViewHistory={handleViewHistory} />;
    }
  };

  return (
    <main className="flex h-svh w-full flex-col items-center justify-center bg-black">
      {renderContent()}
    </main>
  );
}
