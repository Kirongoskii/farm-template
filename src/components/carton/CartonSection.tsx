import { site } from "@/config/site";
import Carton3D from "./Carton3D";
import CartonStatic from "./CartonStatic";

/** The signature section: a scroll-pinned 3D egg carton that comes apart and back together, then the order card. */
export default function CartonSection() {
  return (
    <section id="eggs" className="relative bg-accent text-brown" aria-labelledby="eggs-title">
      {site.features.carton3d ? <Carton3D /> : <CartonStatic />}
    </section>
  );
}
