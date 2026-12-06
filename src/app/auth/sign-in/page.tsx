import { Suspense } from "react";
import { SignInFlow } from "./SignInFlow";

export default async function SignInPage({ searchParams }: PageProps<"/auth/sign-in">) {
  return (
    <div className="grid min-h-screen w-full place-items-center bg-canvas px-4">
      <Suspense>
        <StateFromParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function StateFromParams({ searchParams }: { searchParams: PageProps<"/auth/sign-in">["searchParams"] }) {
  const { state } = await searchParams;
  return <SignInFlow notMember={state === "not-member"} />;
}
