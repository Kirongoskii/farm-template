import type { Metadata } from "next";
import RiderDispatchView from "@/components/dispatch/RiderDispatchView";

export const metadata: Metadata = {
  title: "Rider Dispatch Sheet · Meadowlay Farm",
  robots: { index: false, follow: false },
};

export default async function RiderDispatchPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RiderDispatchView token={token} />;
}
