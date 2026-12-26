import type { ReactNode } from "react";

/** The big eye. Home puts the Start button in it, and a Bonk puts the meme in it. */
export default function Eye({ bloodshot, children }: { bloodshot?: boolean; children: ReactNode }) {
  return (
    <div className="eye">
      <svg className="eye-shape" viewBox="0 0 900 480" aria-hidden="true">
        <path className="eye-lashes" d="M196 96 160 36M322 40 302-22M450 22V-42M578 40 598-22M704 96 740 36" />
        <path className="eye-white" d="M10 240Q450-190 890 240Q450 670 10 240Z" />
        {bloodshot && (
          <path
            className="eye-veins"
            d="M40 240C100 236 130 262 190 246M112 250 140 290M120 180C160 190 170 214 214 208M150 330C190 318 200 300 232 304M860 240C800 244 770 218 710 234M788 230 760 192M780 300C740 290 730 268 686 274M750 150C710 162 700 180 668 176"
          />
        )}
      </svg>
      <div className="eye-middle">{children}</div>
    </div>
  );
}
