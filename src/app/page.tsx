import Hero from "@/components/sections/Hero";
import Intro from "@/components/sections/Intro";
import CartonSection from "@/components/carton/CartonSection";
import Products from "@/components/sections/Products";
import WaterSection from "@/components/sections/WaterSection";
import About from "@/components/sections/About";
import Process from "@/components/sections/Process";
import Faq from "@/components/sections/Faq";
import OrderSection from "@/components/sections/OrderSection";
import MobileStickyCta from "@/components/layout/MobileStickyCta";

/* The home page. Reorder, remove or duplicate sections here; their content lives in src/config/site.ts. */
export default function Home() {
  return (
    <>
      <Hero />
      <Intro />
      <CartonSection />
      <Products />
      <WaterSection />
      <About />
      <Process />
      <Faq />
      <OrderSection />
      <MobileStickyCta />
    </>
  );
}
