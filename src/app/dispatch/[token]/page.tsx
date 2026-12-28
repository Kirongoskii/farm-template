import { Suspense } from "react";
import type { Metadata } from "next";
import RiderDispatchView from "@/components/dispatch/RiderDispatchView";

export const metadata: Metadata = {
  title: "Rider Dispatch Sheet · Meadowlay Farm",
  robots: { index: false, follow: false },
};

async function DispatchContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <RiderDispatchView token={token} />;
}

export default function RiderDispatchPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-cream px-4 py-12 text-brown flex items-center justify-center">
          <p className="text-sm text-brown/70">Loading rider delivery sheet…</p>
        </main>
      }
    >
      <DispatchContent params={params} />
    </Suspense>
  );
}
