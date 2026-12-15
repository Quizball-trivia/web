import { describe, expect, it } from "vitest";
import { facing, onRail, seatedFrame, routine, nextSeat, StreetMoves } from "./streetMoves";

describe("Street court",()=>{
  it("begins and releases each trick on a real contact",()=>{
    for(let i=0;i<8;i++){
      const {move,start,end}=routine(i);
      const times=move.contacts.map(c=>c.t);
      expect(times,move.id).toContain(start);
      expect(times,move.id).toContain(end);
      for(let t=start;t<=end;t+=1/60){
        const {ball}=move.frame(t);
        expect(207-(840-ball.y)*127/840,move.id).toBeGreaterThan(9);
      }
    }
  });
  it("includes every seat on both routes, then returns to the first player",()=>{
    for(let n=1;n<=10;n++) for(const lap of [0,1]){
      const seen=new Set<number>();
      let i=0;
      for(let j=0;j<n;j++){seen.add(i);i=nextSeat(i,n,lap)}
      expect(seen.size).toBe(n);
      expect(i).toBe(0);
    }
  });
  it("faces the receiver on both routes for every preview size",()=>{
    for(const n of [2,4,6,10]) for(const lap of [0,1]) for(let i=0;i<n;i++){
      const j=nextSeat(i,n,lap);
      expect(facing(i,n)).toBe(Math.sign(j-i));
      expect(facing(j,n)).toBe(Math.sign(i-j));
    }
  });
  it("seats four players in a full room and extends the kicking leg at contact",()=>{
    expect(Array.from({length:10},(_,i)=>i).filter(i=>onRail(i,10))).toEqual([1,3,6,8]);
    expect(seatedFrame(0,0).body.kneeR).toBeLessThan(seatedFrame(0,1).body.kneeR);
  });
  it("keeps player positions valid through joins and departures",()=>{
    const moves=new StreetMoves();
    for(const count of [1,2,4,6,10,2,1]){
      for(let i=0;i<240;i++){
        moves.advance(1/30,count);
        expect(Math.max(moves.from,moves.to)).toBeLessThan(count);
        expect(Number.isFinite(moves.player(moves.from).ball.x)).toBe(true);
      }
    }
  });
});
