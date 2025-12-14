'use client';

import { Loader2, Moon } from 'lucide-react';

export function SplashScreen() {
  return (
    <div className="flex h-svh w-full flex-col items-center justify-center bg-black text-primary">
      <div className="flex flex-col items-center justify-center flex-1 animate-splash-fade-in">
        <Moon className="h-24 w-24 mb-4" />
        <h1 className="text-5xl font-bold tracking-wider">NOCTIS</h1>
        <p className="mt-2 text-lg font-light text-muted-foreground">Rest Assured. Data Driven.</p>
      </div>
      <div className="absolute bottom-16">
         <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    </div>
  );
}
