import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "accent" | "dark" | "outline" | "outline-light" | "link" | "link-light";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2.5 whitespace-nowrap font-semibold leading-none tracking-[.005em] no-underline transition-[color,background-color,border-color,opacity,transform] duration-200 ease-[var(--ease)] active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed";
const variants: Record<Variant, string> = {
  accent: "rounded-full border-[1.5px] border-transparent bg-accent text-brown hover:bg-accent-hover",
  dark: "rounded-full border-[1.5px] border-transparent bg-brown text-cream hover:opacity-90",
  outline: "rounded-full border-[1.5px] border-brown text-brown hover:bg-brown hover:text-cream",
  "outline-light": "rounded-full border-[1.5px] border-cream/60 text-cream hover:bg-cream hover:text-brown",
  link: "border-b-[1.5px] border-current pb-0.5 hover:opacity-70",
  "link-light": "border-b-[1.5px] border-current pb-0.5 text-cream hover:opacity-70",
};
const sizes: Record<Size, string> = {
  sm: "min-h-[40px] px-5 text-[14px]",
  md: "min-h-[46px] px-6 text-[15px]",
  lg: "min-h-[56px] px-8 text-[16px]",
};

export function buttonClass(variant: Variant = "accent", size: Size = "md", extra = "") {
  const isLink = variant === "link" || variant === "link-light";
  return [base, isLink ? "text-[15px]" : sizes[size], variants[variant], extra].join(" ");
}

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

/** A link styled as a button. Internal paths and #anchors use next/link; http(s), tel: and mailto: use <a>. */
export function ButtonLink({ href, variant, size, className = "", children, ...rest }: Common & { href: string } & Omit<ComponentProps<"a">, "href" | "className" | "children">) {
  const cls = buttonClass(variant, size, className);
  if (/^(https?:|tel:|mailto:)/.test(href)) {
    const ext = href.startsWith("http");
    return (
      <a href={href} className={cls} {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}

/** A real <button>. */
export function Button({ variant, size, className = "", children, type = "button", ...rest }: Common & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}
