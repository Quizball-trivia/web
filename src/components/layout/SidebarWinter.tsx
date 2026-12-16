export function LogoSnow() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 157 128">
      <g fill="white" stroke="#c2e6ff" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M4 26 Q4 18 11 15 Q13 8 21 9 Q30 2 38 11 Q46 11 48 22 Q48 27 44 24 L40 21 Q37 20 37 25 Q34 29 32 21 Q29 16 21 19 Q16 23 13 21 Q10 21 9 26 Q6 30 4 26Z" />
        <path d="M116 16 Q116 10 122 10 Q127 5 133 9 Q138 6 142 10 Q151 8 150 17 Q149 21 146 18 Q142 16 139 19 Q136 24 134 18 Q131 15 127 18 Q123 19 121 17 Q116 20 116 16Z" />
      </g>
    </svg>
  );
}

export function TrophySnow() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox="0 0 64 64">
      <g fill="white" stroke="#c2e6ff" strokeWidth="1" strokeLinejoin="round">
        <path d="M18 13 Q17 9 22 8 Q24 4 28 6 Q34 0 39 7 Q45 6 46 12 Q46 15 42 14 Q39 13 38 17 Q36 19 35 15 Q33 12 30 14 Q26 17 23 14 Q18 16 18 13Z" />
        <path d="M6 64 Q8 60 13 61 Q17 55 23 60 Q29 59 32 62 Q36 59 40 61 Q44 55 50 60 Q56 59 59 64 Q31 67 6 64Z" />
      </g>
      <path fill="#daf4ff" d="M3 20l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM60 32l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
    </svg>
  );
}

// Keep the short burst alive across client-side navigation back to Play.
export function dropLogoSnow(logo: HTMLElement, trophy: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !logo.animate) return;
  const top = logo.getBoundingClientRect();
  const cup = trophy.getBoundingClientRect();
  const rim = cup.top + cup.height * 0.16;
  if (rim <= top.bottom) return;

  document.getElementById("sidebar-snowfall")?.remove();
  const layer = document.createElement("div");
  layer.id = "sidebar-snowfall";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:21";
  document.body.append(layer);
  logo.animate(
    { transform: ["rotate(0)", "rotate(-3deg)", "rotate(2deg)", "rotate(0)"] },
    { duration: 290, easing: "ease-out" },
  );

  const at = (x: number, y: number, scale = 1) => `translate3d(${x}px,${y}px,0) scale(${scale})`;
  const animations = [];
  for (let i = 0; i < 22; i++) {
    const caught = i % 3 === 0;
    const side = i % 2 ? 1 : -1;
    const start = top.left + top.width * ((side === 1 ? 0.76 : 0.04) + Math.random() * 0.2);
    const y = top.top + (side === 1 ? 13 : 18);
    const end = cup.left + cup.width / 2 + side * (caught ? Math.random() * 10 : 48 + Math.random() * 52);
    const distance = (caught ? rim : window.innerHeight + 12) - y;
    const size = 3 + Math.random() * 5;
    const flake = document.createElement("i");
    flake.style.cssText = `position:absolute;top:0;left:0;width:${size}px;height:${size}px;border-radius:50%;background:white;box-shadow:0 0 5px #baecff;opacity:0`;
    layer.append(flake);
    const sway = side * (12 + Math.random() * 22);
    animations.push(flake.animate([
      { transform: at(start, y), opacity: 0, offset: 0 },
      { transform: at(start + sway * 0.5, y + 5), opacity: 1, offset: 0.08 },
      { transform: at(start + sway, y + distance * 0.27), opacity: 0.94, offset: 0.4 },
      { transform: at((start + end) / 2 - sway * 0.4, y + distance * 0.65), opacity: 0.85, offset: 0.72 },
      { transform: at(end, y + distance - 5), opacity: 1, offset: 0.97 },
      { transform: at(end, y + distance, 0.3), opacity: 0 },
    ], { delay: 60 + Math.random() * 330, duration: (caught ? 1250 : 1700) + Math.random() * 600 }));
  }
  void Promise.allSettled(animations.map(animation => animation.finished)).then(() => layer.remove());
}
