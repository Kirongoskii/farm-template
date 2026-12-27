"use client";
import { useState, type Ref } from "react";
import { site, formatPrice, productById } from "@/config/site";
import { Button } from "@/components/ui/Button";
import { selectProduct } from "@/lib/order-bus";
import { scrollToId } from "@/lib/scroll";
import { useLiveStock } from "@/components/stock/LiveStockProvider";

type Shell = "brown" | "white";

/** The "pick your dozen" card: size and shell colour, then on to the order form with the choice filled in. */
export default function OrderCard({ ref, className = "", onShell }: { ref?: Ref<HTMLElement>; className?: string; onShell?: (s: Shell) => void }) {
  const c = site.carton;
  const items = c.productIds.map(productById).filter((p): p is NonNullable<typeof p> => !!p);
  const [size, setSize] = useState(items[0]?.id ?? "");
  const [shell, setShell] = useState<Shell>(c.shells[0]?.id ?? "brown");
  const chosen = productById(size);
  const live = useLiveStock();
  const chosenAvailable = chosen ? live.availableFor(chosen.id) : false;

  return (
    <aside ref={ref} id="pick" className={"order-card " + className} aria-label="Pick your eggs">
      <p className="label">Order · {site.contact.address.region} delivery</p>
      <h3 className="mb-[18px] mt-1.5 font-display text-[32px] font-normal leading-[1.05] tracking-[-.02em]">Pick your eggs</h3>
      <div className="opt mb-4 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Size">
        <p className="label opt-label col-span-full">Size</p>
        {items.map((p) => (
          <label key={p.id} className="chip relative block min-w-0 cursor-pointer">
            <input type="radio" name="carton-size" value={p.id} checked={size === p.id} onChange={() => setSize(p.id)} />
            <span className="justify-between"><b className="font-semibold">{p.name}</b><i className="font-mono text-[13px] not-italic">{live.availableFor(p.id) ? formatPrice(live.priceFor(p.id, p.price)) : "Sold out"}</i></span>
          </label>
        ))}
      </div>
      <div className="opt mb-4 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Shell colour">
        <p className="label opt-label col-span-full">Shell</p>
        {c.shells.map((s) => (
          <label key={s.id} className="chip relative block min-w-0 cursor-pointer">
            <input type="radio" name="carton-shell" value={s.id} checked={shell === s.id} onChange={() => { setShell(s.id); onShell?.(s.id); }} />
            <span>
              <u className="inline-block h-[22px] w-[18px] rounded-[50%_50%_50%_50%/62%_62%_38%_38%] border border-brown/30" style={{ background: s.swatch }} />
              <b className="font-semibold">{s.label}</b>
            </span>
          </label>
        ))}
      </div>
      <Button
        variant="dark"
        className="w-full"
        disabled={!chosenAvailable}
        onClick={() => { if (!chosenAvailable) return; selectProduct({ productId: size, option: shell }); scrollToId("order"); }}
      >
        Order this <span className="font-mono text-sm font-medium opacity-85">{chosen ? (chosenAvailable ? formatPrice(live.priceFor(chosen.id, chosen.price)) : "Sold out") : ""}</span>
      </Button>
      <p className="order-note mt-3 text-[13px] leading-normal text-brown-soft">{c.orderNote}</p>
    </aside>
  );
}
