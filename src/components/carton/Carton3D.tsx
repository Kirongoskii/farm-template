"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import CartonStatic from "./CartonStatic";

/** Client-only 3D carton (three.js is never loaded on the server). Shows the static version while loading or if WebGL fails. */
const CartonStage = dynamic(() => import("./CartonStage"), { ssr: false, loading: () => <CartonStatic /> });

export default function Carton3D() {
  const [failed, setFailed] = useState(false);
  if (failed) return <CartonStatic />;
  return <CartonStage onFail={() => setFailed(true)} />;
}
