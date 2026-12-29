"use client";

/**
 * Two of the game's own footballers for the stage preview: one runs the ball in front of the boards, the other holds
 * him up. Added after the stadium is on screen, and only on devices that get the full stadium.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FootballClipPlayer } from "@/features/mini-games/components/FootballClipPlayer";
import { SCORE_BODY_URL, disposeBuiltObject } from "@/features/mini-games/components/ScoreGoalsPlayer3D";
import { buildToonAvatar } from "@/features/zone-match/zoneMatch3d.toonAvatar";
import { makeMatchBallMaterial } from "@/features/zone-match/zoneMatch3d.balls";
import type { AvatarCustomization } from "@/types/game";
import { STILL_AT, playAt } from "./stagePlay";

/** Plain club-less kits: nothing here may look like a real team. */
const RUNNER = { skin: "skin_male_white_alt", hair: "hair_boy_basic", jersey: "jersey_red" } as AvatarCustomization;
const MARKER = { skin: "skin_male_dark", hair: "hair_buzz", jersey: "jersey_blue" } as AvatarCustomization;

const SIZE = 1.45;
const BALL_R = 0.24;
const runAt = (t: number, out: THREE.Vector3) => { const { x, z } = playAt(t); return out.set(x, 0, z); };

function useFootballer(look: AvatarCustomization, seed: number) {
  const body = useLoader(GLTFLoader, SCORE_BODY_URL);
  const built = useMemo(() => {
    const avatar = buildToonAvatar(body.scene, look, seed);
    avatar.object.scale.setScalar(SIZE);
    // The shirt print is extra: without it he plays in the plain shirt.
    avatar.ready.catch(() => undefined);
    return { object: avatar.object, clips: new FootballClipPlayer(avatar.object, body.animations) };
  }, [body, look, seed]);
  useEffect(() => () => { built.clips.stop(); disposeBuiltObject(built.object); }, [built]);
  return built;
}

export default function StagePlayers({ still }: { still: boolean }) {
  const runner = useFootballer(RUNNER, 3);
  const marker = useFootballer(MARKER, 8);
  const cast = useRef<{ runner: typeof runner; marker: typeof marker } | null>(null);
  useEffect(() => { cast.current = { runner, marker }; }, [runner, marker]);
  const ball = useRef<THREE.Mesh | null>(null);
  const shades = useRef<(THREE.Mesh | null)[]>([]);
  const material = useMemo(() => makeMatchBallMaterial("classic"), []);
  useEffect(() => () => material.dispose(), [material]);
  const v = useMemo(() => ({ at: new THREE.Vector3(), next: new THREE.Vector3(), ahead: new THREE.Vector3(), way: new THREE.Vector3() }), []);

  useFrame(({ clock }) => {
    const on = cast.current;
    if (!on) return;
    const t = still ? STILL_AT : clock.elapsedTime;
    runAt(t, v.at);
    runAt(t + 0.08, v.next);
    v.way.subVectors(v.next, v.at).normalize();
    const facing = Math.atan2(v.way.x, v.way.z);
    on.runner.object.position.copy(v.at);
    on.runner.object.rotation.y = facing;
    on.runner.clips.sample("dribble", t, true);
    // The ball stays a stride ahead, rolling as far as it travels.
    const touch = 0.95 + Math.sin(t * 5.2) * 0.14;
    if (ball.current) {
      ball.current.position.set(v.at.x + v.way.x * touch, BALL_R, v.at.z + v.way.z * touch);
      ball.current.rotation.set(v.way.z * t * 9, 0, -v.way.x * t * 9);
    }
    // The marker backs off in front of him, on the side of the boards.
    runAt(t + 0.95, v.ahead);
    on.marker.object.position.set(v.ahead.x + v.way.x * 0.9, 0, v.ahead.z - 0.9);
    on.marker.object.rotation.y = Math.atan2(v.at.x - on.marker.object.position.x, v.at.z - on.marker.object.position.z);
    on.marker.clips.sample("jockey", t, true);
    const under = [on.runner.object.position, on.marker.object.position, ball.current?.position];
    shades.current.forEach((shade, i) => { const p = under[i]; if (shade && p) shade.position.set(p.x, 0.02, p.z); });
  });

  return (
    <>
      <primitive object={runner.object} />
      <primitive object={marker.object} />
      <mesh ref={ball} material={material}><sphereGeometry args={[BALL_R, 32, 24]} /></mesh>
      {[0.72, 0.72, 0.26].map((radius, i) => (
        <mesh key={i} ref={(mesh) => { shades.current[i] = mesh; }} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[radius, 28]} />
          <meshBasicMaterial color="#03150a" transparent opacity={0.34} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}
