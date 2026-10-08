import { SignUp } from "@clerk/react";
import PublicShell from "@/components/PublicShell";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignUpPage() {
  return (
    <PublicShell>
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        forceRedirectUrl={`${basePath}/portfolio`}
        fallbackRedirectUrl={`${basePath}/portfolio`}
      />
    </PublicShell>
  );
}
