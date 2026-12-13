// A folded cloth belt, drawn in the site's ink and brick red. The stitches follow the
// fold of each end. It scales with the cover and needs no image or font request.
export function ClassBelt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 420 160" className="w-full text-primary">
      <g fill="currentColor" stroke="var(--cover)" strokeWidth="4" strokeLinejoin="round">
        <path d="M6 23 Q204 48 414 13 L414 61 Q223 91 6 70Z" />
        <path d="M6 33 Q221 58 414 23 L414 60 Q220 92 6 70Z" />
        <path d="M198 51 Q140 101 37 98 L32 140 Q144 146 229 78Z" />
        <path d="M224 49 Q275 94 368 107 L356 148 Q265 133 194 77Z" />
        <path d="M171 38 L204 22 Q239 45 253 73 L220 93 Q188 74 171 38Z" />
        <path d="M223 20 L249 42 Q220 78 193 87 L173 57 Q198 47 223 20Z" />
      </g>
      <g fill="none" stroke="var(--cover)" strokeWidth="1.5" opacity=".6" strokeDasharray="4 2">
        <path d="M9 40 Q78 48 169 49 M9 63 Q97 72 174 71 M249 44 Q336 41 411 31 M254 67 Q328 65 411 54" />
        <path d="M40 105 Q119 107 179 76 M40 133 Q135 135 199 88 M246 76 Q290 101 359 113 M231 93 Q290 129 351 140" />
        <path d="M182 61 Q206 52 223 29 M195 78 Q218 67 239 43" />
      </g>
      <path
        d="M65 102 L60 138 M77 102 L72 138 M89 101 L84 137"
        stroke="var(--cover-foreground)"
        strokeWidth="6"
      />
      <path d="M321 100 L309 135 L339 142 L351 107Z" fill="var(--cover)" />
      <path d="M330 111 L325 127" stroke="var(--amber)" strokeWidth="4" />
    </svg>
  );
}
