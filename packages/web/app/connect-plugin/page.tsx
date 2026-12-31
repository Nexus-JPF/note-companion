import { auth, currentUser } from "@clerk/nextjs/server";
import { Button } from "@/components/ui/button";
import {
  isValidChallenge,
  isValidState,
  pluginCallbackUrl,
  sealConnectCode,
} from "@/lib/plugin-connect";
import { captureServerEvent } from "@/lib/server-analytics";
import { switchAccountPath } from "@/lib/switch-account";
import { CopyCodeButton } from "./copy-code-button";
import { SwitchAccountButton } from "./switch-account-button";

// Codes are sealed per request and expire; never cache this page
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ challenge?: string; state?: string }>;

// Step 2 of the browser sign-in (see lib/plugin-connect.ts). middleware.ts
// sends signed-out visitors to /sign-in, where every method works (Google
// included), and Clerk brings them back here once signed in.
export default async function ConnectPluginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { challenge, state } = await searchParams;

  if (!isValidChallenge(challenge) || !isValidState(state)) {
    return (
      <Shell>
        <h1 className="text-xl font-semibold">This link is incomplete</h1>
        <p className="text-stone-600">
          Open Note Companion in Obsidian and choose{" "}
          <strong>Sign in with browser</strong> again.
        </p>
      </Shell>
    );
  }

  const { userId } = await auth();
  if (!userId) return null; // middleware.ts sends signed-out visitors to /sign-in

  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  const code = sealConnectCode(userId, challenge);
  const callbackUrl = pluginCallbackUrl(code, state);
  await captureServerEvent("plugin_browser_signin_code_issued", {}, userId);

  return (
    <Shell>
      <h1 className="text-xl font-semibold">Connect Obsidian</h1>
      <p className="text-stone-600">
        Connect the Note Companion plugin to{" "}
        {email ? <strong>{email}</strong> : "your account"}.{" "}
        <SwitchAccountButton returnPath={switchAccountPath(challenge, state)} />
      </p>
      <Button
        asChild
        size="lg"
        className="w-full bg-violet-600 hover:bg-violet-700 text-white"
      >
        <a href={callbackUrl}>Open Obsidian</a>
      </Button>
      <div className="space-y-2 border-t border-stone-200 pt-4 text-sm text-stone-600">
        <p>
          Obsidian didn&apos;t open? Copy this code and paste it into the
          plugin, where it says &quot;Paste the code&quot;. It works for 5
          minutes.
        </p>
        <CopyCodeButton code={code} />
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-16 max-w-md space-y-4 px-4">{children}</div>
  );
}
