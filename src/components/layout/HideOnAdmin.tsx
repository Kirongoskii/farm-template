"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides the floating WhatsApp and chat buttons on the /admin dashboard. */
export default function HideOnAdmin({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (path?.startsWith("/admin") || path?.startsWith("/dispatch")) return null;
  return <>{children}</>;
}
