/** Original drawing for the picture description. */
export function Scene({ alt }: { alt: string }) {
  const rain = Array.from({ length: 46 }, (_, i) => [(i * 67) % 640, (i * 41) % 270]);
  return (
    <svg viewBox="0 0 640 400" role="img" aria-label={alt} className="w-full rounded-2xl">
      <rect width="640" height="400" fill="#b9ccd3" />
      <g fill="#8fa5ae"><ellipse cx="120" cy="45" rx="95" ry="26" /><ellipse cx="350" cy="32" rx="120" ry="24" /><ellipse cx="560" cy="52" rx="100" ry="28" /></g>
      <g><path d="M20 130h110v170H20z" fill="#f1d9a7" /><path d="M10 132 75 82l65 50z" fill="#7a4536" /><path d="M140 155h100v145H140z" fill="#e7a08a" /><path d="M130 157l60-45 60 45z" fill="#5f5148" />
        <g fill="#fff6d6"><path d="M38 155h24v32H38zM88 155h24v32H88zM38 215h24v32H38zM158 180h22v30h-22zM202 180h22v30h-22z" /></g><path d="M86 240h28v60H86zM180 240h26v60h-26z" fill="#0b4a47" /></g>
      <g stroke="#59463a" fill="none" strokeLinecap="round"><path d="M292 300V165" strokeWidth="12" /><path d="M292 215l-36-42M292 200l38-46M292 172l-14-46M292 180l20-60" strokeWidth="6" /><path d="M268 187l-24-2M314 173l24 4M284 146l-16-14M304 144l18-10" strokeWidth="3" /></g>
      <path d="M0 300h640v36H0z" fill="#d8d0c4" /><path d="M0 336h640v64H0z" fill="#56605f" /><path d="M20 370h60M130 370h60M240 370h60M350 370h30" stroke="#f4efe4" strokeWidth="5" />
      <g><rect x="400" y="180" width="260" height="165" rx="16" fill="#146b66" /><path d="M416 200h52v72h-52zM480 200h60v52h-60zM552 200h60v52h-60z" fill="#dff0f2" /><path d="M400 285h240v10H400z" fill="#f2b84b" /><circle cx="410" cy="318" r="8" fill="#ffe9a8" /><circle cx="462" cy="346" r="24" fill="#222" /><circle cx="462" cy="346" r="10" fill="#aaa" /><circle cx="590" cy="346" r="24" fill="#222" /><circle cx="590" cy="346" r="10" fill="#aaa" /></g>
      <path d="M372 170v150" stroke="#444" strokeWidth="6" /><rect x="352" y="140" width="40" height="40" rx="6" fill="#f2b84b" /><path d="M361 150h22v15h-22zM364 169h5M375 169h5" stroke="#1d2b2a" strokeWidth="3" fill="none" />
      <g><path d="M186 316v-58q0-20 20-20t20 20v58z" fill="#3b5b8c" /><circle cx="206" cy="222" r="15" fill="#c98f6b" /><path d="M192 218q14-22 28 0z" fill="#3a2a22" /><path d="M194 316v22M216 316v22" stroke="#222" strokeWidth="8" /><path d="M224 262l12-20M236 246v-68" stroke="#3a2a22" strokeWidth="5" /><path d="M172 186q62-72 126 0z" fill="#c0432b" /><path d="M172 186q32-14 63 0q32-14 63 0" fill="#9a2f1b" /></g>
      <g><path d="M247 322v-34q0-14 14-14t14 14v34z" fill="#f2b84b" /><circle cx="261" cy="262" r="12" fill="#e0ad8c" /><path d="M249 259q12-18 24 0z" fill="#7a4536" /><path d="M254 322v16M268 322v16" stroke="#222" strokeWidth="6" /></g>
      <g stroke="#eaf4f7" strokeWidth="2.5" strokeLinecap="round">{rain.map(([x, y], i) => <path key={i} d={`M${x} ${y + 60}l-5 16`} />)}</g>
    </svg>
  );
}
