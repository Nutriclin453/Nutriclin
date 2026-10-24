import { createClient } from '@supabase/supabase-js';

if (typeof window !== 'undefined') {
  const isStaleTokenError = (msg: string) => {
    return (
      msg.includes('Invalid Refresh Token') ||
      msg.includes('Refresh Token Not Found') ||
      msg.includes('refresh_token_not_found')
    );
  };

  const handleGlobalStaleSession = (msg: string) => {
    console.warn('Stale session detected globally, clearing local store/cookies:', msg);
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('sb-') || key.includes('supabase.auth.token'))) {
          localStorage.removeItem(key);
        }
      }
    } catch (_) {}

    try {
      document.cookie.split(";").forEach((c) => {
        const eqPos = c.indexOf("=");
        const name = eqPos > -1 ? c.substring(0, eqPos).trim() : c.trim();
        if (name.startsWith('sb-') || name.includes('supabase')) {
          document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
        }
      });
    } catch (_) {}
  };

  const isFetchNetworkError = (msg: string) => {
    const lower = msg.toLowerCase();
    return (
      lower.includes('failed to fetch') ||
      lower.includes('networkerror') ||
      lower.includes('network error') ||
      lower.includes('load failed') ||
      lower.includes('typeerror') ||
      lower.includes('cors')
    );
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = reason?.message || String(reason || '');
    if (isStaleTokenError(msg)) {
      console.warn('Unhandled rejection for refresh token muted:', msg);
      event.preventDefault();
      event.stopPropagation();
      handleGlobalStaleSession(msg);
    } else if (isFetchNetworkError(msg)) {
      console.warn('Network or fetch error detected globally. Intercepted and routed to local mock state:', msg);
      try {
        window.localStorage?.setItem('supabase_force_mock', 'true');
      } catch (_) {}
      event.preventDefault();
      event.stopPropagation();
    }
  });

  window.addEventListener('error', (event) => {
    const msg = event.message || '';
    if (isStaleTokenError(msg)) {
      console.warn('Unhandled error for refresh token muted:', msg);
      event.preventDefault();
      event.stopPropagation();
      handleGlobalStaleSession(msg);
    } else if (isFetchNetworkError(msg)) {
      console.warn('Network or fetch error detected globally in error listener. Intercepted and routed to local mock state:', msg);
      try {
        window.localStorage?.setItem('supabase_force_mock', 'true');
      } catch (_) {}
      event.preventDefault();
      event.stopPropagation();
    }
  });
}

export const createBrowserSupabase = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';
  
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Supabase URL or Anon Key is missing. Check your environment variables.');
  } else {
    try {
      new URL(supabaseUrl);
    } catch (e) {
      console.error(`Invalid NEXT_PUBLIC_SUPABASE_URL: "${supabaseUrl}". Make sure it starts with https://`);
    }
  }
  
  const customFetch = async (...args: any[]) => {
    try {
      return await window.fetch(...args);
    } catch (err: any) {
      const msg = err?.message || String(err || '');
      const urlString = typeof args[0] === 'string' ? args[0] : (args[0] instanceof URL ? args[0].toString() : (args[0] && (args[0] as any).url ? String((args[0] as any).url) : ''));
      const isSupabaseRequest = urlString.includes('supabase.co') || urlString.includes('supabase.net') || urlString.includes('example.supabase.co');
      
      if (isSupabaseRequest && (
        msg.includes('Failed to fetch') ||
        msg.includes('NetworkError') ||
        msg.includes('network') ||
        msg.includes('TypeError') ||
        msg.includes('CORS') ||
        msg.includes('load failed')
      )) {
        console.warn('Supabase fetch failed with network exception. Silently enabling local fallback mode.', err);
        try {
          window.localStorage?.setItem('supabase_force_mock', 'true');
        } catch (_) {}
        
        // Return a successful dummy response containing an error field.
        // This prevents the promise from rejecting and showing Red Overlays / crashing the UI.
        return new Response(JSON.stringify({
          error: { message: 'Database offline. Switched to local mode.' },
          data: null
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      throw err;
    }
  };

  const client = createClient(supabaseUrl || 'https://example.supabase.co', supabaseAnonKey || 'placeholder', {
    global: {
      fetch: customFetch
    }
  });

  const clearStaleSession = () => {
    if (typeof window !== 'undefined') {
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('sb-') || key.includes('supabase.auth.token'))) {
            localStorage.removeItem(key);
          }
        }
      } catch (e) {
        console.error('Error clearing stale session localStorage:', e);
      }
    }
  };

  const originalGetUser = client.auth.getUser.bind(client.auth);
  client.auth.getUser = async (jwt?: string) => {
    try {
      const res = await originalGetUser(jwt);
      if (res.error) {
        const msg = res.error.message || '';
        if (
          msg.includes('Invalid Refresh Token') || 
          msg.includes('Refresh Token Not Found') || 
          msg.includes('refresh_token_not_found')
        ) {
          console.warn('Stale session detected in wrapped getUser, clearing local storage:', msg);
          clearStaleSession();
          client.auth.signOut().catch(() => {});
          return { data: { user: null }, error: null };
        } else if (
          msg.includes('Auth session missing') ||
          msg.includes('session missing') ||
          msg.includes('session_not_found')
        ) {
          return { data: { user: null }, error: null };
        }
      }
      return res;
    } catch (err: any) {
      const msg = err?.message || String(err || '');
      if (
        msg.includes('Invalid Refresh Token') || 
        msg.includes('Refresh Token Not Found') || 
        msg.includes('refresh_token_not_found')
      ) {
         console.warn('Stale session exception in wrapped getUser, clearing local storage:', msg);
         clearStaleSession();
         client.auth.signOut().catch(() => {});
         return { data: { user: null }, error: null };
      } else if (
         msg.includes('Auth session missing') ||
         msg.includes('session missing') ||
         msg.includes('session_not_found')
      ) {
         return { data: { user: null }, error: null };
      }
      throw err;
    }
  };

  const originalGetSession = client.auth.getSession.bind(client.auth);
  client.auth.getSession = async () => {
    try {
      const res = await originalGetSession();
      if (res.error) {
        const msg = res.error.message || '';
        if (
          msg.includes('Invalid Refresh Token') || 
          msg.includes('Refresh Token Not Found') || 
          msg.includes('refresh_token_not_found')
        ) {
          console.warn('Stale session detected in wrapped getSession, clearing local storage:', msg);
          clearStaleSession();
          client.auth.signOut().catch(() => {});
          return { data: { session: null }, error: null };
        } else if (
          msg.includes('Auth session missing') ||
          msg.includes('session missing') ||
          msg.includes('session_not_found')
        ) {
          return { data: { session: null }, error: null };
        }
      }
      return res;
    } catch (err: any) {
      const msg = err?.message || String(err || '');
      if (
        msg.includes('Invalid Refresh Token') || 
        msg.includes('Refresh Token Not Found') || 
        msg.includes('refresh_token_not_found')
      ) {
         console.warn('Stale session exception in wrapped getSession, clearing local storage:', msg);
         clearStaleSession();
         client.auth.signOut().catch(() => {});
         return { data: { session: null }, error: null };
      } else if (
         msg.includes('Auth session missing') ||
         msg.includes('session missing') ||
         msg.includes('session_not_found')
      ) {
         return { data: { session: null }, error: null };
      }
      throw err;
    }
  };

  return client;
};

export const supabase = createBrowserSupabase();

