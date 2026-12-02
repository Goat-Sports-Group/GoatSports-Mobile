import type { ApplicationServices, SessionState } from '@/application';
import { createContext, type PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

interface ApplicationContextValue {
  services: ApplicationServices;
  session: SessionState;
}

const ApplicationContext = createContext<ApplicationContextValue | null>(null);

interface ApplicationProviderProps extends PropsWithChildren {
  services: ApplicationServices;
}

export function ApplicationProvider({ services, children }: ApplicationProviderProps) {
  const [session, setSession] = useState(services.session.snapshot);

  useEffect(() => {
    const unsubscribe = services.session.subscribe(setSession);
    void services.session.boot();
    return unsubscribe;
  }, [services]);

  const value = useMemo(() => ({ services, session }), [services, session]);
  return <ApplicationContext.Provider value={value}>{children}</ApplicationContext.Provider>;
}

export function useApplication(): ApplicationServices {
  const value = useContext(ApplicationContext);
  if (!value) throw new Error('ApplicationProvider is missing.');
  return value.services;
}

export function useSession(): SessionState {
  const value = useContext(ApplicationContext);
  if (!value) throw new Error('ApplicationProvider is missing.');
  return value.session;
}
