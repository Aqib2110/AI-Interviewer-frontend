
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const KEY = "intervia.session.v1";
const SessionContext = createContext(null);

const loadSession = () => {
  if (typeof window === "undefined") return null;

  try {
    const session = JSON.parse(localStorage.getItem(KEY));

    if (
      !session ||
      !session.user?.id ||
      !["individual", "organization"].includes(session.context)
    ) {
      return null;
    }

    if (
      session.context === "organization" &&
      !session.orgId
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
};

export function SessionProvider({ children }) {
  const [session, setSession] = useState(loadSession);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (!initialized || typeof window === "undefined") return;

    try {
      if (session) {
        localStorage.setItem(KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(KEY);
      }
    } catch {}
  }, [session, initialized]);

  const signIn = useCallback(
    ({ user, organizations = [], context = null }) => {
      if (!user?.id) {
        throw new Error("Valid user information is required");
      }

      if (!context) {
        setSession({
          user,
          context: "individual",
          orgId: null,
          role: null,
          orgName: null,
        });

        return;
      }

      const organization = organizations.find(
        (org) => org?.organization?.id === context
      );

      if (!organization) {
        throw new Error("Organization membership not found");
      }

      setSession({
        user,
        context: "organization",
        orgId: organization.organization.id,
        role: organization.role || null,
        orgName: organization.organization.name,
      });
    },
    []
  );

  const signOut = useCallback(() => {
    setSession(null);
  }, []);

  const switchToIndividual = useCallback(() => {
    setSession((current) => {
      if (!current) return null;

      return {
        ...current,
        context: "individual",
        orgId: null,
        role: null,
        orgName: null,
      };
    });
  }, []);

  const switchOrg = useCallback((org) => {
    setSession((current) => {
      if (!current) return null;

      return {
        ...current,
        context: "organization",
        orgId: org?.organization?.id || null,
        role: org?.role || null,
        orgName: org?.organization?.name || null,
      };
    });
  }, []);

  const can = useCallback(
    (roles) => {
      return roles?.includes(session?.role) ?? false;
    },
    [session?.role]
  );

  const value = useMemo(
    () => ({
      user: session?.user || null,
      context: session?.context || null,
      orgId: session?.orgId || null,
      role: session?.role || null,
      orgName: session?.orgName || null,
      isAuthenticated: !!session?.user?.id,
      can,
      signIn,
      signOut,
      switchToIndividual,
      switchOrg,
    }),
    [session, can, signIn, signOut, switchToIndividual, switchOrg]
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession must be used within SessionProvider");
  }

  return context;
};
