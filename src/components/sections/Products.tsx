import { site } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/Section";
import Reveal from "@/components/ui/Reveal";
import ProductCard from "./ProductCard";

export default function Products() {
  const p = site.products;
  return (
    <Section id="products" aria-labelledby="products-title">
      <SectionHeading id="products-title" label={p.label} title={p.title} titleEm={p.titleEm} intro={p.intro} />
      <ul className="grid gap-[var(--gap)] min-[761px]:grid-cols-2 min-[1101px]:grid-cols-3">
        {p.items.filter((item) => item.category === "eggs").map((item, i) => (
          <Reveal as="li" key={item.id} delay={i * 90}>
            <ProductCard product={item} />
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
