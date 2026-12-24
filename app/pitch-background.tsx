/** Sayfanın arkasındaki süs: soluk saha çizgileri ve yavaşça gezen stadyum ışığı. */
export function PitchBackground() {
  return (
    <div aria-hidden="true" className="pitch-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="pitch-light" />
      <svg className="pitch-lines" viewBox="0 0 1050 680" preserveAspectRatio="xMidYMid slice">
        <rect x="20" y="20" width="1010" height="640" />
        <path d="M525 20V660" />
        <circle cx="525" cy="340" r="92" />
        <path d="M20 138H185V542H20M20 248H75V432H20" />
        <path d="M1030 138H865V542H1030M1030 248H975V432H1030" />
        <path d="M185 267A92 92 0 0 1 185 413M865 267A92 92 0 0 0 865 413" />
      </svg>
    </div>
  );
}
