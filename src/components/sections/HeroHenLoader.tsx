"use client";
import dynamic from "next/dynamic";

/** The 3D hen is client-only: three.js and the model load after the page, and never on the server. */
const HeroHen = dynamic(() => import("./HeroHen"), { ssr: false });

export default function HeroHenLoader() {
  return <HeroHen />;
}
