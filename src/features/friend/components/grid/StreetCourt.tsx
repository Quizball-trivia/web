import { memo } from "react";
import styles from "./winter.module.css";

const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const random=(i:number)=>Math.abs(Math.sin(i*37.33+9.1)*983.77)%1;

function Block({x,y,w,brick}:{x:number;y:number;w:number;brick:string}){
  return <g transform={`translate(${x} ${y})`}>
    <rect width={w} height="180" fill={brick}/>
    <rect x={w-21} width="21" height="180" fill="#0b1a30" opacity=".6"/>
    <path d={`M-2 0h${w+4}`} stroke="#c3d1df" strokeWidth="3"/>
    <path d="M20 0v-12h17V0M62 0v-24m-8 9h17" stroke="#19233b" strokeWidth="2" fill="#19233b"/>
    {range(6).map(row=><g key={row} transform={`translate(0 ${row*26+8})`}>
      {range(Math.floor((w-20)/20)).map(col=>{
        const on=random(x+row*7+col);
        return <g key={col} transform={`translate(${8+col*20} 0)`}>
          <rect width="12" height="16" fill="#0b1a2e"/>
          <rect x="1" y="1" width="10" height={on>.67?14:10} fill={on>.76?"#ffca86":on>.52?"#bc8068":on>.34?"#59748c":"#152338"}/>
          <path d="M6 0v16M0 5h12" stroke="#162237" strokeWidth="1.1"/>
        </g>})}
      <path d="M5 8h34v9H5zM9 9v8m5 -8v8m5 -8v8m5 -8v8m5 -8v8m5 -8v8" fill="none" stroke="#121e31" strokeWidth="1.5"/>
      <path d="M2 18h40" stroke="#0e192b" strokeWidth="3"/>
    </g>)}
  </g>
}

export const StreetCourt = memo(function StreetCourt(){
  return <>
    <svg aria-hidden className={styles.village} viewBox="0 0 1024 260" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="citySky" x2="0" y2="1"><stop stopColor="#263d72"/><stop offset=".3" stopColor="#895f87"/><stop offset=".49" stopColor="#f8a477"/></linearGradient>
        <linearGradient id="court" x2="0" y2="1"><stop stopColor="#226069"/><stop offset=".47" stopColor="#388883"/><stop offset="1" stopColor="#0d263e"/></linearGradient>
        <linearGradient id="haze" x2="0" y2="1"><stop stopColor="#0b1a33" stopOpacity="0"/><stop offset="1" stopColor="#07192c" stopOpacity=".84"/></linearGradient>
        <radialGradient id="lampGlow"><stop stopColor="#fffbe9" stopOpacity=".85"/><stop offset=".33" stopColor="#c4e9ff" stopOpacity=".33"/><stop offset="1" stopColor="#a7daff" stopOpacity="0"/></radialGradient>
        <pattern id="mesh" width="10" height="15" patternUnits="userSpaceOnUse"><path d="M0 0L10 15M10 0L0 15" stroke="#a0bada" strokeOpacity=".31" strokeWidth=".75"/></pattern>
        <pattern id="nets" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0V6H6" fill="none" stroke="#d5edff" strokeWidth="1.5"/></pattern>
        <pattern id="lights" width="29" height="31" patternUnits="userSpaceOnUse"><path d="M2 3h3m5 0h4m7 7h5M3 17h4m8 7h4" stroke="#eda176" strokeWidth="2.5"/></pattern>
        <pattern id="grit" width="93" height="48" patternUnits="userSpaceOnUse">{range(90).map(i=><path key={i} d={`M${random(i)*93} ${random(i+300)*48}h${1+i%3}`} stroke={i%2?"#0d2632":"#d0e1d7"} opacity=".16"/>)}</pattern>
        <g id="goal" transform="translate(-16 10)">
          {/* The back net recedes away from the field. The two uprights land on the end line. */}
          <path d="M64 118L92 106V165H60Z" fill="url(#nets)" stroke="#a2bfd4"/>
          <path d="M18 201L20 139 64 118 60 165Z" fill="url(#nets)" stroke="#a2bfd4" strokeWidth="1.3"/>
          <path d="M18 201L20 139 34 126 34 201ZM20 139L34 126 92 106 64 118Z" fill="url(#nets)" stroke="#b4cee0" strokeWidth="1.4"/>
          <path d="M18 201H34M60 165H92M64 118L92 106" stroke="#b4ccda" strokeWidth="2.5"/>
          <path d="M34 201V126L92 106V165" stroke="#effaff" strokeWidth="4" fill="none" strokeLinejoin="round"/>
          <path d="M34 135v11m0 14v11m0 14v11M92 115v10m0 12v10M46 122l10 -3.5M70 114l10 -3.5" stroke="#ed4936" strokeWidth="4.2"/>
          <path d="M35 124L91 105" stroke="#fff" strokeWidth="2.2"/>
        </g>
        <g id="holidayFir">
          <rect x="-4" y="-28" width="8" height="29" fill="#462b29"/>
          {[0,1,2,3,4].map(i=><g key={i} transform={`translate(0 ${-8-i*19}) scale(${1-i*.16})`}>
            <path d="M0 -64Q-13 -24 -41 0L-19 -4 -23 4 0 0 20 5 17 -4 41 0Q15 -26 0 -64" fill={i%2?"#115054":"#0b4248"}/>
            <path d="M0 -64Q-12 -32 -32 -12L-15 -16 -16 -10 1 -16 17 -11 14 -16 31 -12Q12 -34 0 -64" fill="#b1d8e8"/>
            <path d="M0 -64Q-10 -32 -26 -18L-9 -23 -12 -17 4 -22 21 -18Z" fill="#fff"/>
            {range(9).map(j=><circle key={j} cx={j*7-28} cy={-9+Math.sin(j*.4)*6} r={2.1+i*.25} fill={["#ffd254","#fa5252","#fff9c2","#55ffee"][(i+j)%4]}/>)}
          </g>)}
          <circle cy="-111" r="21" fill="url(#lampGlow)"/>
          <path d="M0 -123L3 -115 12 -115 5 -109 7 -101 0 -106 -7 -101 -5 -109 -12 -115 -3 -115Z" fill="#ffdc67" style={{filter:"drop-shadow(0 0 4px #ffbe36)"}}/>
        </g>
        <g id="flood">
          <path d="M0 157V0M-13 0L0 14 13 0" stroke="#112238" strokeWidth="4" fill="none"/>
          <path d="M-21 2L-80 172H122L21 2Z" fill="#b7edff" opacity=".068"/>
          <rect x="-24" y="-10" rx="2" width="48" height="19" fill="#0c1929"/>
          <ellipse rx="79" ry="60" fill="url(#lampGlow)"/>
          {range(12).map(i=><rect key={i} x={-20+i%6*7} y={i<6?-7:0} width="5.7" height="5.7" rx="1" fill="#fffef0"/>)}
        </g>
        <g id="bare" fill="none" stroke="#0e2032" strokeWidth="2" strokeLinecap="round">
          <path d="M0 0L-2 -37 4 -67 1 -93M-1 -33L-25 -60 -30 -85M-25 -60L-39 -68M-13 -48L-14 -77 -20 -91M-14 -70L-5 -82M-2 -22L26 -52 31 -73M20 -46L35 -55 46 -75M8 -35L11 -57M3 -61L20 -81 21 -101M17 -76L36 -90M2 -78L-7 -96"/>
        </g>
      </defs>
      <rect width="1024" height="260" fill="url(#citySky)"/>
      <path d="M130 125Q275 63 387 83T570 70T886 96V152H130" fill="#495175"/>
      <path d="M365 84L375 34 385 84M375 36V9" fill="none" stroke="#353f5e" strokeWidth="2"/>
      <path d="M368 56H382M370 42H380" stroke="#f6bb92" strokeWidth="2"/><circle cx="375" cy="10" r="2" fill="#ff665c"/>
      {range(35).map(i=>{const y=45+random(i)*65;return <g key={i}><rect x={i*31} y={y} width="35" height="100" fill={i%3===0?"#334360":"#263a58"}/><rect x={i*31} y={y+4} width="34" height="90" fill="url(#lights)" opacity=".6"/></g>})}
      <Block x={-35} w={166} y={-12} brick="#473849"/><Block x={118} w={106} y={28} brick="#384562"/>
      <Block x={226} w={91} y={62} brick="#655060"/><Block x={696} w={122} y={42} brick="#3b435d"/>
      <Block x={808} w={118} y={17} brick="#534053"/><Block x={924} w={140} y={-16} brick="#293b55"/>
      {range(4).map(i=><g key={i} transform={`translate(${256*i} 0)`}>
        <path d="M0 -5Q128 64 256 -5" stroke="#0b182a" fill="none" strokeWidth="2"/>
        {range(16).map(j=>{const t=(j+.5)/16;const color=["#ffe08e","#ff6161","#a7efff","#ffdd85","#66ffbd"][(j+i)%5];
          return <g key={j} transform={`translate(${256*t} ${-5+138*t*(1-t)})`}>
            <path d="M0 0v5" stroke="#0b182a" strokeWidth="2"/>
            <ellipse cy="7" rx="2.15" ry="3.3" fill={color} style={{filter:"drop-shadow(0 0 4px "+color+")"}}/>
          </g>})}
      </g>)}
      {[73,202,339,666,780,980].map(x=><use key={x} href="#bare" transform={`translate(${x} 148) scale(${.68+random(x)*.62})`}/>)}
      <rect width="1024" height="160" fill="url(#haze)"/>
      <rect y="57" height="84" width="1024" fill="url(#mesh)"/>
      <path stroke="#14283b" strokeWidth="3" d="M0 57H1024M0 119H1024"/>
      {range(13).map(i=><path key={i} d={`M${i*86} 53v96`} stroke="#0b2033" strokeWidth="4"/>)}
      <use href="#holidayFir" transform="translate(512 148) scale(1.12)"/>
      <rect y="119" height="41" width="1024" fill="#173249"/>
      <path d="M0 119H1024" stroke="#d3e9f6" strokeWidth="5"/>
      {range(14).map(i=><path key={i} d={`M${i*76} 122v37`} stroke="#0d1d30" strokeWidth="2"/>)}
      {[167,857].map(x=><use key={x} href="#flood" transform={`translate(${x} 23)`}/>)}
      <g className={styles.mobileLights}>
        <use href="#flood" transform="translate(403 25) scale(.82)"/>
        <use href="#flood" transform="translate(624 25) scale(.82)"/>
      </g>
      <rect width="1024" y="156" height="104" fill="url(#court)"/>
      <path d="M80 156L0 237V260H142L260 156H432L388 260H591L577 156H750L871 260H1024L912 156Z" fill="#183e4d" opacity=".18"/>
      <rect y="156" width="1024" height="104" fill="url(#grit)"/>
      <g fill="none" stroke="#d6ece4" strokeWidth="2" opacity=".76">
        <path d="M-52 256L92 165H932L1076 256M512 164V260M51 191H211L153 260M973 191H813L871 260"/>
        <ellipse cx="512" cy="212" rx="113" ry="29"/>
      </g>
      <path d="M0 154L45 151 108 155 155 154 221 158 205 161 89 159 26 168 0 166ZM295 157L374 154 430 157 395 160ZM647 157L728 153 777 158 724 159ZM1024 153L957 148 913 155 833 157 873 162 978 164 1024 174Z" fill="#c5dcee"/>
      <path d="M0 183L32 179 60 182 43 190 0 198ZM1024 202L952 197 979 212 1024 219Z" fill="#acc9da"/>
      <path d="M0 212L18 206 56 208 41 213 70 216 30 217 0 231ZM1024 182L1006 185 956 191 1013 194 1024 199ZM201 157L257 153 292 155 307 159 217 162ZM520 156L550 152 645 157 612 161 501 160Z" fill="#e0f0f8"/>
      <use href="#goal"/><use href="#goal" transform="translate(1024 0) scale(-1 1)"/>
      {range(135).map(i=><ellipse key={i} cx={random(i)*1024} cy={158+random(i+67)**3*58} rx={1+random(i+80)*3} ry=".8" fill="#e3effc" opacity=".62"/>)}
    </svg>
    <div aria-hidden className={styles.flakes}>{range(65).map(i=><i key={i} style={{left:(i*37.17%100)+"%",width:1+i%4,animationDelay:-(i*1.719%12)+"s",animationDuration:7+(i*13%8)+"s"}}/>)}</div>
  </>
});
