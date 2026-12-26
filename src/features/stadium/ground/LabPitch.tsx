'use client';

/** Lines and goals for looking round; the match draws its own. */
export function LabPitch() {
  const lines: [number, number, number, number][] = [[0, -15, 50, 0.12], [0, 15, 50, 0.12], [0, 0, 0.12, 30]];
  for (const s of [-1, 1]) lines.push([s * 25, 0, 0.12, 30], [s * 17, 0, 0.12, 20], [s * 21, -10, 8, 0.12], [s * 21, 10, 8, 0.12], [s * 22.2, 0, 0.12, 11.2], [s * 23.6, -5.6, 2.8, 0.12], [s * 23.6, 5.6, 2.8, 0.12]);
  return (
    <>
      {lines.map(([x, z, w, d], i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, z]}><planeGeometry args={[w, d]} /><meshBasicMaterial color="#f2f7ee" /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[4, 4.12, 72]} /><meshBasicMaterial color="#f2f7ee" /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 25, 0, 0]}>
          {[-2.6, 2.6].map((z) => <mesh key={z} position={[0, 1.2, z]}><boxGeometry args={[0.14, 2.4, 0.14]} /><meshLambertMaterial color="#ffffff" /></mesh>)}
          <mesh position={[0, 2.4, 0]}><boxGeometry args={[0.14, 0.14, 5.34]} /><meshLambertMaterial color="#ffffff" /></mesh>
          <mesh position={[s * 1.4, 1.2, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[5.2, 2.4, 16, 7]} /><meshBasicMaterial color="#eef3f7" wireframe transparent opacity={0.35} /></mesh>
        </group>
      ))}
    </>
  );
}
