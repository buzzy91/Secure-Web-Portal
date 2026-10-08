import { useAuth as useClerkAuth, useClerk } from "@clerk/react";

export function useAuth() {
  const { isLoaded, isSignedIn, userId } = useClerkAuth();
  const { signOut } = useClerk();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  return {
    isLoaded,
    isAuthenticated: Boolean(isSignedIn),
    userId,
    logout: () => signOut({ redirectUrl: basePath || "/" }),
  };
}
