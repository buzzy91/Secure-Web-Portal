import { Switch, Route, Redirect, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { useAuth } from "@/context/AuthContext";
import { TransactionProvider } from "@/context/TransactionContext";
import { WithdrawalProvider } from "@/context/WithdrawalContext";
import { PendingDepositProvider } from "@/context/PendingDepositContext";
import { Toaster } from "sonner";
import LoginPage from "@/pages/Login";
import SignUpPage from "@/pages/SignUp";
import WelcomePage from "@/pages/Welcome";
import { clerkAppearance } from "@/lib/clerkAppearance";
import ClerkQueryClientCacheInvalidator from "@/components/ClerkQueryClientCacheInvalidator";
import PageMetadata from "@/components/PageMetadata";
import DashboardPage from "@/pages/Dashboard";
import MarketsPage from "@/pages/Markets";
import WatchlistPage from "@/pages/Watchlist";
import CommunityPage from "@/pages/Community";
import CryptoAIPage from "@/pages/CryptoAI";
import CoinDetailPage from "@/pages/CoinDetail";
import TransactionsPage from "@/pages/Transactions";
import RecoveryPage from "@/pages/Recovery";
import NotFoundPage from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, refetchInterval: 30_000, retry: 2 },
  },
});

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoaded } = useAuth();
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center text-slate-300" role="status">
        Loading your session…
      </div>
    );
  }
  if (!isAuthenticated) return <Redirect to="/" />;
  return <Component />;
}

function HomeRedirect() {
  const { isLoaded, isAuthenticated } = useAuth();
  return isLoaded && isAuthenticated ? <Redirect to="/portfolio" /> : <WelcomePage />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={LoginPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/portfolio" component={() => <ProtectedRoute component={DashboardPage} />} />
      <Route path="/markets" component={() => <ProtectedRoute component={MarketsPage} />} />
      <Route path="/watchlist" component={() => <ProtectedRoute component={WatchlistPage} />} />
      <Route path="/community" component={() => <ProtectedRoute component={CommunityPage} />} />
      <Route path="/crypto-ai" component={() => <ProtectedRoute component={CryptoAIPage} />} />
      <Route path="/coin/:id" component={() => <ProtectedRoute component={CoinDetailPage} />} />
      <Route path="/transactions" component={() => <ProtectedRoute component={TransactionsPage} />} />
      <Route path="/recovery" component={() => <ProtectedRoute component={RecoveryPage} />} />
      <Route component={NotFoundPage} />
    </Switch>
  );
}

function SessionRoutes() {
  const { isLoaded, isAuthenticated, userId } = useAuth();
  if (!isLoaded || !isAuthenticated || !userId) return <Router />;

  return (
    <TransactionProvider key={userId} storageScope={userId}>
      <PendingDepositProvider storageScope={userId}>
        <WithdrawalProvider key={userId} storageScope={userId}>
          <Router />
        </WithdrawalProvider>
      </PendingDepositProvider>
    </TransactionProvider>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      signInForceRedirectUrl={`${basePath}/portfolio`}
      signUpForceRedirectUrl={`${basePath}/portfolio`}
      afterSignOutUrl={basePath || "/"}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to your Recover.com dashboard",
          },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Your market overview starts here",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <PageMetadata />
        <ClerkQueryClientCacheInvalidator />
        <SessionRoutes />
        <Toaster position="top-center" theme="dark" richColors />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
