import { idleFrame, moveFor, type CardFrame, type Move } from "@/features/card-animations/moves";
import { mixPose } from "@/features/zone-match/zoneMatch.fullBody";

// Cut at actual ball contacts. The first and last touches become reception and release.
const routines = [
  ["groove", .72, 2.56],         // around the world
  ["header-juggle", .72, 2.6],   // head, shoulder, headed pass
  ["keepy-ups", .74, 1.16],      // quick two-touch
  ["knee-juggle", .8, 2.86],
  ["laces-stall", .72, 2.86],
  ["chest-trap", .62, 2.86],
  ["keepy-ups", .74, 2.5],
  ["shoulder-roll", .66, 3.3],
] as const;
export function routine(index:number) {
  const [id,start,end]=routines[index%routines.length];
  const move=moveFor(id);
  return { move,start,end };
}
export function nextSeat(i:number,n:number,lap:number){
  // Visit each side in turn. Reverse the route every lap to vary the passing lanes.
  const order=Array.from({length:n},(_,k)=>k%2===0?k/2:n-1-Math.floor(k/2));
  return order[(order.indexOf(i)+(lap%2?n-1:1))%n];
}

export function transition(move:Move,at:number,delta:number,clock:number):CardFrame{
  const idle=idleFrame(clock);
  const k=Math.max(0,1-Math.abs(delta)/.29);
  if(!k)return idle;
  const amount=k*k*(3-2*k);
  const f=move.frame(at+delta);
  const body=mixPose(idle.body,f.body,amount);
  body.arms=idle.body.arms;
  for(const side of ["L","R"] as const){
    const arm=body.arms![side];
    for(const angle of ["upper","fore","hand"] as const)
      arm[angle]+=(f.body.arms![side][angle]-arm[angle])*amount;
  }
  return {...f,body,lift:f.lift*amount,shift:f.shift*amount,tilt:f.tilt*amount};
}

export class StreetMoves {
  from=0;
  to=0;
  lap=0;
  count=0;
  time=0;
  elapsed=0;
  spin=0;
  passing=false;
  active=routine(0);
  next=this.active;
  duration=this.active.end-this.active.start;
  low=false;
  advance(dt:number,n:number){
    if(this.from>=n||this.to>=n)Object.assign(this,new StreetMoves());
    this.time+=dt;
    this.elapsed+=dt;
    if(this.elapsed<this.duration)return;
    this.elapsed-=this.duration;
    if(this.passing){
      this.active=this.next;
      this.from=this.to;
      this.duration=this.active.end-this.active.start;
      this.passing=false;
      return;
    }
    this.count++;
    this.to=nextSeat(this.from,n,this.lap);
    if(this.to===0)this.lap++;
    this.next=routine(this.count);
    this.passing=true;
    const distance=Math.abs(this.from-this.to)/Math.max(1,n-1);
    this.low=n>1&&this.count%3===2&&this.active.move.id!=="header-juggle";
    this.duration=n===1?.64:this.low?.48+.23*distance:.72+.41*distance;
  }
  player(i:number){
    const clock=this.time+i*1.74;
    if(!this.passing)return i===this.from?this.active.move.frame(this.active.start+this.elapsed):idleFrame(clock);
    if(i===this.from&&this.elapsed<this.duration/2)return transition(this.active.move,this.active.end,this.elapsed,clock);
    if(i===this.to)return transition(this.next.move,this.next.start,this.elapsed-this.duration,clock);
    return idleFrame(clock);
  }
}

// Keep the two halves facing into the passing lane, including the second seat in a pair.
export function facing(seat:number,total:number){return seat<total/2?1:-1}
export function onRail(seat:number,total:number){return total===10&&[1,3,6,8].includes(seat)}

// Sitting on the boards: hips fixed to the rail, shins swing independently below the knees.
export function seatedFrame(t:number,delta:number):CardFrame{
  const f=idleFrame(t);
  const kick=Math.max(0,1-Math.abs(delta-.04)/.27);
  const swing=Math.sin(t*3.8);
  Object.assign(f.body,{
    bodyX:0,bodyY:0,lean:4+2*swing-13*kick,
    hipL:71,kneeL:91+9*swing,ankleL:4,
    hipR:84+kick*8,kneeR:79-47*kick+8*swing*(1-kick),ankleR:4-16*kick,
  });
  return f;
}
