import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import TrainingApp from './training-app';
import { supabase } from './supabase';
import { storedUser } from './sync-store';

// Whose history to show: the session's user or, without a session, the one whose sign-in this
// browser still keeps, because Supabase hasn't answered yet or couldn't be reached to renew it.
// Supabase checks the sign-in again on every upload and download.
function userFor(session: Session | null) {
  try {
    const user = session?.user ?? storedUser(localStorage);
    return user && { id: user.id, name: 'Your training', email: user.email || '' };
  } catch {
    return null; // Browser storage is blocked, or what it holds can't be read.
  }
}

export default function AuthApp() {
  const [user, setUser] = useState(() => userFor(null));
  // With no sign-in kept here, one may still be arriving by emailed link.
  const [ready, setReady] = useState(user !== null);
  const [showSignedOut, setShowSignedOut] = useState(false);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const signedOut = event === 'SIGNED_OUT';
      // News of another tab's sign-out can arrive before this tab sees the stored sign-in go.
      setUser(signedOut ? null : userFor(session));
      if (signedOut || session) setShowSignedOut(signedOut);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  if (!ready)
    return (
      <div className="auth-loading" role="status">
        Opening your training…
      </div>
    );
  // A new component instance also discards in-flight work from the previous account.
  return (
    <>
      <TrainingApp key={user?.id || 'local'} user={user} />
      {showSignedOut && (
        <div className="toast" role="alert">
          You’re signed out. Sign in again in Settings & backup to see your synced history.
          <button onClick={() => setShowSignedOut(false)} aria-label="Dismiss sign-in message">
            ×
          </button>
        </div>
      )}
    </>
  );
}
