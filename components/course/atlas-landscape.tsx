import './atlas-landscape.css';

/** Decorative server-rendered artwork; its open edges dissolve into the page. */
export function AtlasLandscape() {
  return (
    <svg className="atlas-landscape atlas-landscape--refined" viewBox="0 0 760 430" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="atlas-scene-sun" x1="165" y1="74" x2="210" y2="177" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--atlas-art-sun)" />
          <stop offset="1" stopColor="var(--atlas-art-sun-edge)" />
        </linearGradient>
        <linearGradient id="atlas-scene-distance" x1="112" y1="113" x2="565" y2="310" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--atlas-art-far)" />
          <stop offset="1" stopColor="var(--background)" />
        </linearGradient>
        <linearGradient id="atlas-scene-hills" x1="62" y1="178" x2="454" y2="377" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--atlas-art-near)" />
          <stop offset=".52" stopColor="var(--atlas-art-mid)" />
          <stop offset="1" stopColor="var(--atlas-art-low)" stopOpacity=".15" />
        </linearGradient>
        <linearGradient id="atlas-scene-foreground" x1="61" y1="280" x2="327" y2="430" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--atlas-art-mid)" stopOpacity=".3" />
          <stop offset="1" stopColor="var(--background)" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id="atlas-scene-side-fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".055" stopColor="white" />
          <stop offset=".57" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="atlas-scene-bottom-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".49" stopColor="white" />
          <stop offset=".7" stopColor="white" stopOpacity=".86" />
          <stop offset=".9" stopColor="white" stopOpacity=".2" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="atlas-scene-soft-sides" x="0" y="0" width="760" height="430" maskUnits="userSpaceOnUse">
          <rect width="760" height="430" fill="url(#atlas-scene-side-fade)" />
        </mask>
        <mask id="atlas-scene-soft-bottom" x="0" y="0" width="760" height="430" maskUnits="userSpaceOnUse">
          <rect width="760" height="430" fill="url(#atlas-scene-bottom-fade)" />
        </mask>
      </defs>
      <g mask="url(#atlas-scene-soft-sides)">
        <g mask="url(#atlas-scene-soft-bottom)">
          <circle cx="190" cy="126" r="55" fill="url(#atlas-scene-sun)" />
          <path d="M-20 147C23 135 58 99 84 106S157 144 205 164C233 154 253 136 271 142S316 173 347 184C367 191 376 179 395 186C448 207 505 230 571 256L780 333V450H-20Z" fill="url(#atlas-scene-distance)" />
          <path d="M-20 166C61 183 131 203 207 212C267 219 288 214 344 227C434 248 512 282 600 308L780 382V450H-20Z" fill="url(#atlas-scene-hills)" />
          <path d="M-20 286C45 266 101 279 168 301S292 311 373 330C475 354 548 384 628 406L780 450H-20Z" fill="url(#atlas-scene-foreground)" />
          <path d="M217 160C239 172 267 184 271 198C278 216 221 233 165 247C112 260 80 273 92 294C105 320 189 336 258 368C300 389 337 411 361 433H148C132 400 101 379 69 354C29 323 20 304 33 283C49 256 105 231 155 214C201 202 254 201 251 191C247 181 232 171 217 160Z" fill="var(--background)" />
        </g>
      </g>
    </svg>
  );
}
