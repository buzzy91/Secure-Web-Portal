import { SignIn } from "@clerk/react";
import PublicShell from "@/components/PublicShell";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Login() {
  return (
    <PublicShell>
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        forceRedirectUrl={`${basePath}/portfolio`}
        fallbackRedirectUrl={`${basePath}/portfolio`}
      />
    </PublicShell>
  );
}
