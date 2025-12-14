'use client';

import { Loader2 } from 'lucide-react';

const MoonWaveIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      className="h-24 w-24 text-primary"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M50 15 A 35 35 0 1 0 50 85 A 25 25 0 1 1 50 15 Z" />
      <path d="M20 70 Q 35 60, 50 70 T 80 70" />
    </svg>
  );

export function NoctisSplashScreen() {
  return (
    <div className="flex h-svh w-full flex-col items-center justify-center bg-black text-primary animate-fade-in">
      <div className="flex flex-col items-center justify-center flex-1 space-y-4 animate-fade-in-slow">
        <MoonWaveIcon />
        <h1 className="text-5xl font-bold tracking-wider">NOCTIS</h1>
        <p className="text-lg font-light text-amber-500/80">Rest Assured. Data Driven.</p>
      </div>
      <div className="h-20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    </div>
  );
}
