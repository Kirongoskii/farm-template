"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Footer link: section links (#order) go back to the home page when used from /orders or /admin. */
export default function FooterLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const path = usePathname();
  const to = href.startsWith("#") && path !== "/" ? "/" + href : href;
  return <Link href={to} className={className}>{children}</Link>;
}
