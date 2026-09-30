/** Decorative frame only: titles and navigation stay accessible HTML. */
export function PreviewFrame() {
  return (
    <svg
      className="farm-preview-frame"
      viewBox="0 0 200 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M23 10Q100 0 177 10Q191 12 192 30L190 188Q190 203 176 205H24Q9 205 9 190L7 30Q7 14 23 10Z"
        fill="#167b7330"
        transform="translate(0 3)"
      />
      <path
        d="M23 7Q100 -1 177 7Q191 9 192 27L190 185Q190 200 176 202H24Q9 202 9 187L7 27Q7 11 23 7Z"
        fill="#fff8df"
        stroke="#176e68"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M24 14Q99 6 176 14Q184 15 185 28L183 185Q183 195 174 195H27Q16 195 16 185L14 29Q14 17 24 14Z"
        stroke="#dfc996"
        strokeWidth="1"
      />
      <path d="M18 83Q98 62 182 82L182 180Q99 197 17 180Z" fill="#e9f0cf" />
      <ellipse cx="100" cy="169" rx="55" ry="7" fill="#b7d3ad" opacity=".4" />
      <path d="M20 181Q53 175 77 182T128 182T180 181" stroke="#c1d4ad" strokeWidth="1.5" />
      <g fill="#3e9b73">
        <path d="M7 40Q-4 24 2 10Q18 19 7 40Z" />
        <path d="M9 30Q13 9 31 6Q30 23 9 30Z" />
        <path d="M11 43Q19 27 36 28Q30 42 11 43Z" />
        <path d="M184 184Q193 164 200 164Q205 184 184 184Z" />
        <path d="M184 184Q166 170 164 159Q184 159 184 184Z" />
        <path d="M177 198Q182 178 194 182Q193 197 177 198Z" />
      </g>
      <path
        d="M8 47Q8 26 22 14M174 204Q184 188 190 176"
        stroke="#1b7160"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M62 70H86M114 70H138" stroke="#ceba83" strokeLinecap="round" />
      <path d="M94 70Q100 60 106 70Q100 76 94 70Z" fill="#58a384" />
    </svg>
  );
}
