/** The SVG displacement filter used by the liquid-glass nav and order card (idea from KokonutUI, MIT). */
export default function LiquidFilter() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="liquid" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.018" numOctaves={2} seed={11} result="n" />
          <feGaussianBlur in="n" stdDeviation="1.6" result="nb" />
          <feDisplacementMap in="SourceGraphic" in2="nb" scale={11} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
