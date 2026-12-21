/* A tiny event bus so the 3D carton's order card (or a product card) can preselect a product, variant, and quantity in the order form. */
export type OrderSelection = { productId: string; option?: string; quantity?: number };
const EVENT = "farm:select-product";
let last: OrderSelection | null = null;

export function selectProduct(sel: OrderSelection) {
  last = sel;
  window.dispatchEvent(new CustomEvent<OrderSelection>(EVENT, { detail: sel }));
}

export function onSelectProduct(fn: (sel: OrderSelection) => void) {
  const h = (e: Event) => fn((e as CustomEvent<OrderSelection>).detail);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

export const lastSelection = () => last;
