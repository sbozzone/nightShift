'use client';

import { useUser as useFirebaseUser } from '@/firebase';
import { signInAnonymously, User } from 'firebase/auth';
import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useAuth as useFirebaseAuth } from '@/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { user, isUserLoading: loading, userError } = useFirebaseUser();
  const auth = useFirebaseAuth();

  useEffect(() => {
    // If there's no user and we're done loading, attempt anonymous sign-in.
    if (!loading && !user && !userError) {
      signInAnonymously(auth).catch((error) => {
        // This error will be caught by the global error handler if it's a permission issue,
        // but we log it here for other potential sign-in problems.
        console.error('Anonymous sign-in failed during bootstrap:', error);
      });
    }
  }, [loading, user, userError, auth]);

  // We pass the loading state and user from our firebase hook to the context.
  // The splash screen logic will now be handled in the page itself,
  // this provider's only job is to ensure anonymous sign-in happens.
  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
