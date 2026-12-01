import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Mesh } from "three";
import { palette } from "../palette";
import { pixelTexture } from "../pixel-texture";
import { createToonGradient } from "../render/toon";

// 픽셀 파이프라인 확인용 장면. 실제 작업장 방은 1주차 작업에서 이 자리를 갈아 끼운다.
export function TestScene() {
  const textures = useMemo(() => {
    const floor = pixelTexture(16, (x, y) => ((x < 8) !== (y < 8) ? "oat" : "cream"));
    floor.repeat.set(10, 10);
    const crate = pixelTexture(16, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return "bark";
      return y % 5 === 0 ? "bark" : "wood";
    });
    const gift = pixelTexture(16, (x, y) => (x === 7 || x === 8 || y === 7 || y === 8 ? "ribbon" : "berry"));
    const gradient = createToonGradient(); // 세 단계 명암: 모든 재질이 같이 쓴다
    return { floor, crate, gift, gradient };
  }, []);

  useEffect(
    () => () => {
      for (const texture of Object.values(textures)) texture.dispose();
    },
    [textures],
  );

  const crate = useRef<Mesh>(null);
  const elapsed = useRef(0);

  // 움직임은 dt(초)로 계산한다. 탭을 오래 비웠다 돌아와도 튀지 않게 상한을 둔다.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    elapsed.current += dt;
    if (!crate.current) return;
    crate.current.rotation.y += dt * 0.6;
    crate.current.position.y = 0.35 + Math.sin(elapsed.current * 2) * 0.03;
  });

  return (
    <>
      <color attach="background" args={[palette.night]} />
      <ambientLight color={palette.cream} intensity={0.6} />
      {/* 창문 쪽에서 들어오는 빛. 세 단계 명암은 이 빛 기준으로 갈린다. */}
      <directionalLight color={palette.cream} intensity={2.2} position={[-3, 5, 2]} />
      {/* 벽난로 쪽 주황빛 */}
      <pointLight color={palette.ribbon} intensity={6} distance={8} position={[1.5, 1.8, -0.5]} />

      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[20, 20]} />
        <meshToonMaterial map={textures.floor} gradientMap={textures.gradient} />
      </mesh>

      <mesh ref={crate} position={[0, 0.35, -1.5]}>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshToonMaterial map={textures.crate} gradientMap={textures.gradient} />
      </mesh>

      <mesh position={[-0.9, 0.2, -1.2]} rotation-y={0.5}>
        <boxGeometry args={[0.4, 0.4, 0.4]} />
        <meshToonMaterial map={textures.gift} gradientMap={textures.gradient} />
      </mesh>
    </>
  );
}
