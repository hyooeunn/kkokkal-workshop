import { createRng } from "@kkokkal/shared";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { type InstancedMesh, Object3D } from "three";
import { palette } from "../palette";

type Props = {
  // 눈이 내리는 창문 영역 (벽면 위 좌표)
  center: { x: number; y: number };
  width: number;
  height: number;
  z: number; // 창문 유리 바로 앞 z
  count?: number;
};

// 창밖에 천천히 내리는 눈. 시선을 뺏지 않게 작고 느리게.
// 지오메트리와 재질은 JSX 로 선언했으므로 R3F 가 내릴 때 알아서 dispose 한다.
export function Snow({ center, width, height, z, count = 28 }: Props) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);

  // 눈송이 처음 위치와 속도. 시드 난수라 새로고침해도 같은 모양으로 시작한다.
  const flakes = useMemo(() => {
    const rng = createRng(1224);
    return Array.from({ length: count }, () => ({
      x: (rng() - 0.5) * width,
      y: (rng() - 0.5) * height,
      speed: 0.12 + rng() * 0.12,
      sway: rng() * Math.PI * 2,
    }));
  }, [count, width, height]);

  const elapsed = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    elapsed.current += dt;
    const current = mesh.current;
    if (!current) return;
    for (const [i, flake] of flakes.entries()) {
      flake.y -= flake.speed * dt;
      if (flake.y < -height / 2) flake.y += height;
      const sway = Math.sin(elapsed.current * 0.8 + flake.sway) * 0.04;
      dummy.position.set(center.x + flake.x + sway, center.y + flake.y, z);
      dummy.updateMatrix();
      current.setMatrixAt(i, dummy.matrix);
    }
    current.instanceMatrix.needsUpdate = true;
  });

  return (
    // 눈송이가 계속 움직여서 처음 계산한 경계 구가 맞지 않는다. 작은 메시라 화면 밖 생략(frustum culling)을 끈다.
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[0.05, 0.05]} />
      <meshBasicMaterial color={palette.snow} />
    </instancedMesh>
  );
}
