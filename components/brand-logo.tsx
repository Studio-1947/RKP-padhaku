/* eslint-disable @next/next/no-img-element -- Small local files sized by CSS height. */

/** Rajkamal Padhaku logo. "on" is the kind of background it sits on. */
export function BrandLogo({ on, className = "" }: { on: "dark" | "light"; className?: string }) {
  return <img
    src={`/logo/on-${on}.webp`}
    width={on === "dark" ? 1724 : 1706}
    height={400}
    alt="राजकमल पढ़ाकू"
    draggable={false}
    className={`brand-logo ${className}`}
  />;
}
