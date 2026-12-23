"use client";

import { seatAvatar } from "@/features/duel/DuelAvatar";
import { memo, useEffect, useRef } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useMatchBallImage } from "@/features/zone-match/zoneMatch.ballSkin";
import { Crown } from "lucide-react";
import type { LobbyMember } from "@/lib/realtime/socket.types";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { FULL_H, FULL_W, HIP_Y, bootPoint } from "@/features/zone-match/zoneMatch.fullBody";
import { StreetCourt } from "./StreetCourt";
import { StreetMoves, facing, onRail, seatedFrame } from "./streetMoves";
import { BALL_R, PIVOT, type CardBall } from "@/features/card-animations/moves";
import styles from "./winter.module.css";

// Ready changes should only update the name tag, not rebuild the layered avatar.
const PlayerBody = memo(function PlayerBody({id, customization, avatarUrl, isGuest, seed, rigs}: {
  id: string;
  customization: LobbyMember["avatarCustomization"];
  avatarUrl: LobbyMember["avatarUrl"];
  isGuest: LobbyMember["isGuest"];
  seed: number;
  rigs: React.RefObject<Map<string, FullBodyEls>>;
}) {
  return <div data-body><AvatarFullBody customization={seatAvatar({ userId: id, avatarCustomization: customization, avatarUrl, isGuest })} movingArms seed={seed}
    onEls={els=>{rigs.current.set(id,els)}} className={styles.person} /></div>;
});

const ground=207;
/** `onPickHost` (host only, before the start): another player's figure becomes a button that opens "Make host". */
export function WinterPitch({members,paused,onPickHost,pickLabel}:{members:LobbyMember[];paused:boolean;onPickHost?:(userId:string)=>void;pickLabel?:(name:string)=>string}){
  const { t } = useLocale();
  const ballImage = useMatchBallImage();
  const root=useRef<HTMLDivElement>(null);
  const rigs=useRef(new Map<string,FullBodyEls>());
  const ball=useRef<HTMLDivElement>(null);
  const shade=useRef<HTMLDivElement>(null);
  const state=useRef({motion:null as StreetMoves|null,centres:[] as number[],height:126});
  useEffect(()=>{
    const stage=root.current!;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let width=stage.clientWidth,frame=0,previous=0,visible=true;
    const s=state.current;
    const seats=Array.from(stage.querySelectorAll<HTMLElement>("[data-player]"));
    // Reveal the whole figure together, including cached layers on a second visit.
    const controller=new AbortController();
    seats.forEach(el=>{
      const images=Array.from(el.querySelectorAll("img"));
      const reveal=()=>{
        if(images.every(img=>img.complete)) el.dataset.loaded="true";
      };
      images.forEach(img=>{
        img.addEventListener("load",reveal,{signal:controller.signal});
        img.addEventListener("error",reveal,{signal:controller.signal});
      });
      reveal();
    });
    for(const id of rigs.current.keys()){
      if(!members.some(member=>member.userId===id))rigs.current.delete(id);
    }
    const n=seats.length;
    if(!n)return ()=>controller.abort();
    const bodies=seats.map(el=>el.querySelector<HTMLElement>("[data-body]")!);
    bodies.forEach(body=>{body.style.transformOrigin="50% "+PIVOT[1]/FULL_H*100+"%"});
    const moves=s.motion??=new StreetMoves();
    s.centres.length=n;
    let layoutWidth=-1;
    const tick=(now:number)=>{
      const stopped=paused||motion.matches;
      const dt=previous&&!stopped?Math.min(.05,(now-previous)/1000):0;
      previous=now;
      moves.advance(dt,n);
      const u=moves.elapsed/moves.duration;
      const front=n===10?6:n;
      const span=Math.min(width*.714,Math.max(0,width-(front===2?156:100)),(front-1)*322);
      if(layoutWidth!==width){
        layoutWidth=width;
        const label=Math.min(132,width/front*.84)+"px";
        seats.forEach(el=>el.style.setProperty("--label",label));
      }
      const targetHeight=Math.min(127,width/(front*.83),front>1?span/(front-1)*1.13:127);
      const ease=stopped||!moves.time?1:1-Math.exp(-dt*8);
      s.height+=(targetHeight-s.height)*ease;
      if(Math.abs(targetHeight-s.height)<.01)s.height=targetHeight;
      const scale=s.height/FULL_H;

      const dir=(i:number)=>{
        if(moves.passing && moves.from!==moves.to){
          if(i===moves.from)return Math.sign(moves.to-i);
          if(i===moves.to)return Math.sign(moves.from-i);
        }
        return facing(i,n);
      };
      const {active,next,from,to,passing}=moves;
      const railScale=Math.min(89,width*.157)/FULL_H;
      const railTop=117-HIP_Y*railScale;
      const near=onRail(from,n)?railScale:scale;
      const far=onRail(to,n)?railScale:scale;
      const size=(near+(far-near)*(passing?u:0))*BALL_R*2.14;
      const touchDelta=(i:number)=>{
        if(passing)return i===from?moves.elapsed:i===to?moves.elapsed-moves.duration:10;
        if(i!==from)return 10;
        const interval=moves.duration/Math.max(1,Math.round(moves.duration/.65));
        return moves.elapsed-Math.round(moves.elapsed/interval)*interval;
      };
      seats.forEach((el,i)=>{
        const seated=onRail(i,n);
        const slot=n===10?[0,.5,1,1.5,2,3,3.5,4,4.5,5][i]:i;
        const goal=width/2+(slot-(front-1)/2)*span/Math.max(1,front-1);
        const x=s.centres[i]??goal;
        s.centres[i]=x+(goal-x)*ease;
        const f=seated?seatedFrame(moves.time+i,touchDelta(i)):moves.player(i);
        const unit=seated?railScale:scale;
        if(!seated && i!==from && i!==to){
          // Wait on the balls of the feet, leaning toward the play.
          f.body.lean+=dir(i)*Math.sign(s.centres[from]-s.centres[i]||0)*3;
        }
        const rig=rigs.current.get(el.dataset.player!);
        if(rig)applyFullBodyPose(rig,f.body);
        const person=bodies[i];
        person.style.transform=`scaleX(${dir(i)}) translate(${f.shift*unit}px,${-f.lift*unit}px) rotate(${f.tilt}deg)`;
        el.style.zIndex=seated?"0":i===moves.from&&f.ball.behind&&!moves.passing?"3":"1";
        el.style.width=FULL_W*unit+"px";
        el.style.transform=`translate3d(${s.centres[i]-FULL_W*unit/2}px,${seated?railTop:ground-s.height}px,0)`;

      });
      const point=(seat:number,b:CardBall)=>{
        if(onRail(seat,n)){
          const beats=Math.max(1,Math.round(moves.duration/.65));
          const phase=passing?0:(u*beats)%1;
          const [x,y]=bootPoint(seatedFrame(moves.time+seat,0).body,"R",40,-10);
          return {x:s.centres[seat]+dir(seat)*(x-FULL_W/2)*railScale,
            y:railTop+(y-BALL_R)*railScale-4*phase*(1-phase)*railScale*410};
        }
        return {x:s.centres[seat]+dir(seat)*(b.x-FULL_W/2)*scale,
          y:ground-(FULL_H-b.y)*scale};
      };
      const a=point(from,active.move.frame(passing?active.end:active.start+moves.elapsed).ball);
      const b=passing?point(to,next.move.frame(next.start).ball):a;
      const x=a.x+(b.x-a.x)*u;
      const arc=passing?Math.min(Math.min(a.y,b.y)-size*.6, s.height*.99*moves.duration**2):0;
      let y=a.y+(b.y-a.y)*u-arc*4*u*(1-u);
      if(passing&&moves.low&&!onRail(from,n)&&!onRail(to,n)){
        // A driven pass bounces once on the turf. The second arc is smaller.
        const floor=ground-size/2;
        const first=u<.56;
        const v=first?u/.56:(u-.56)/.44;
        y=first?a.y+(floor-a.y)*v:floor+(b.y-floor)*v;
        y-=s.height*(first?.15:.09)*4*v*(1-v);
      }
      moves.spin+=dt*(passing?(moves.low?800:510):340)*dir(from);
      const orb=ball.current,shadow=shade.current;
      // One frame can still come between leaving the page and the cleanup below.
      if(!orb||!shadow)return;
      orb.style.width=orb.style.height=size+"px";
      orb.style.transform=`translate3d(${x-size/2}px,${y-size/2}px,0) rotate(${moves.spin}deg)`;
      shadow.style.width=size*1.4+"px";
      shadow.style.opacity=String(.9-(ground-y)/245);
      shadow.style.transform=`translate3d(${x-size*.7}px,${ground-9}px,0)`;
      if(!stopped&&visible)frame=requestAnimationFrame(tick);
    };
    const restart=()=>{cancelAnimationFrame(frame);previous=0;if(visible)frame=requestAnimationFrame(tick)};
    const resize=new ResizeObserver(()=>{width=stage.clientWidth;restart()});
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()});
    observer.observe(stage);resize.observe(stage);
    motion.addEventListener("change",restart);restart();
    return ()=>{controller.abort();cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();motion.removeEventListener("change",restart)};
  },[members,paused]);
  return <div ref={root} className={styles.stage} data-paused={paused} data-winter-pitch>
    <StreetCourt/>
    <div ref={shade} hidden={!members.length} className={styles.ballShade}/>
    {members.map((m,i)=><div key={m.userId} data-player={m.userId} data-seated={onRail(i,members.length)} className={styles.player}>
      <div className={styles.shadow}/>
      <PlayerBody id={m.userId} customization={m.avatarCustomization} avatarUrl={m.avatarUrl} isGuest={m.isGuest} seed={i} rigs={rigs} />
      <span dir="auto" className={styles.name} data-host={m.isHost||undefined} style={{maxWidth:"var(--label)"}}>{m.isHost&&<Crown aria-label={t("lobbyHost.host")} className={styles.host} size={12} strokeWidth={2.75}/>}{m.username}{m.isReady?" ✓":""}</span>
      {onPickHost&&!m.isHost&&<button type="button" data-pick-host={m.userId} className={styles.pick}
        aria-label={pickLabel?.(m.username)??m.username} title={pickLabel?.(m.username)} onClick={()=>onPickHost(m.userId)}/>}
    </div>)}
    <div ref={ball} hidden={!members.length} className={styles.ball} style={{ backgroundImage: `url(${ballImage})` }} aria-hidden/>
  </div>
}
