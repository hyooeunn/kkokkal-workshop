import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { PointLight, Texture } from "three";
import { palette } from "../palette";
import { createToonGradient } from "../render/toon";
import { type BoxInstance, InstancedBoxes } from "./InstancedBoxes";
import { FIREPLACE, ROOM, STATIONS, WINDOW } from "./layout";
import { Snow } from "./Snow";
import { createWorkshopTextures } from "./textures";

type BoxProps = {
  position: [number, number, number];
  size: [number, number, number];
  map?: Texture;
  color?: string;
  gradient: Texture;
};

// 모든 소품의 기본 단위: 세 단계 명암 재질을 입힌 상자
function Box({ position, size, map, color, gradient }: BoxProps) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshToonMaterial map={map} color={color} gradientMap={gradient} />
    </mesh>
  );
}

const { letters, wrapping, sleigh } = STATIONS;

// 편지 책상 위 편지 더미
const LETTER_PILE: BoxInstance[] = [-0.5, 0, 0.45].map((offset, i) => ({
  position: [letters.center.x + 0.05 * i, letters.height + 0.02 + 0.03 * i, letters.center.z + offset],
  size: [0.32, 0.03, 0.22],
}));

// 포장대 위 선물 상자
const GIFTS_ON_TABLE: BoxInstance[] = [
  { position: [wrapping.center.x - 0.6, wrapping.height + 0.15, wrapping.center.z], size: [0.3, 0.3, 0.3] },
  { position: [wrapping.center.x + 0.1, wrapping.height + 0.1, wrapping.center.z + 0.1], size: [0.4, 0.2, 0.25] },
];

// 산타 작업장 방 하나: 벽 · 바닥 · 천장, 창문과 눈, 벽난로, 작업대 세 곳.
export function Workshop() {
  const assets = useMemo(() => ({ ...createWorkshopTextures(), gradient: createToonGradient() }), []);
  useEffect(
    () => () => {
      for (const texture of Object.values(assets)) texture.dispose();
    },
    [assets],
  );
  const { gradient } = assets;

  const { minX, maxX, minZ, maxZ } = ROOM.bounds;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const centerZ = (minZ + maxZ) / 2;
  const h = ROOM.height;

  // 벽난로 불빛이 살짝 일렁인다 (dt 기준)
  const fire = useRef<PointLight>(null);
  const elapsed = useRef(0);
  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    const t = elapsed.current;
    if (fire.current) fire.current.intensity = 6 + Math.sin(t * 7) * 0.6 + Math.sin(t * 13) * 0.4;
  });

  return (
    <>
      <color attach="background" args={[palette.night]} />
      <ambientLight color={palette.cream} intensity={0.55} />
      {/* 창문 쪽에서 들어오는 빛. 세 단계 명암은 이 빛 기준으로 갈린다. */}
      <directionalLight color={palette.cream} intensity={1.8} position={[WINDOW.center.x, 3, minZ + 1]} />

      {/* 바닥 · 천장 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, centerZ]}>
        <planeGeometry args={[width, depth]} />
        <meshToonMaterial map={assets.floor} gradientMap={gradient} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, h, centerZ]}>
        <planeGeometry args={[width, depth]} />
        <meshToonMaterial map={assets.ceiling} gradientMap={gradient} />
      </mesh>

      {/* 벽 네 면 (안쪽을 보게 돌린다) */}
      <mesh position={[0, h / 2, minZ]}>
        <planeGeometry args={[width, h]} />
        <meshToonMaterial map={assets.wall} gradientMap={gradient} />
      </mesh>
      <mesh position={[0, h / 2, maxZ]} rotation-y={Math.PI}>
        <planeGeometry args={[width, h]} />
        <meshToonMaterial map={assets.wall} gradientMap={gradient} />
      </mesh>
      <mesh position={[minX, h / 2, centerZ]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[depth, h]} />
        <meshToonMaterial map={assets.wall} gradientMap={gradient} />
      </mesh>
      <mesh position={[maxX, h / 2, centerZ]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[depth, h]} />
        <meshToonMaterial map={assets.wall} gradientMap={gradient} />
      </mesh>

      {/* 창문: 밤하늘 + 나무 틀 + 내리는 눈 */}
      <mesh position={[WINDOW.center.x, WINDOW.center.y, minZ + 0.01]}>
        <planeGeometry args={[WINDOW.width, WINDOW.height]} />
        <meshBasicMaterial color={palette.night} />
      </mesh>
      <Snow center={WINDOW.center} width={WINDOW.width} height={WINDOW.height} z={minZ + 0.02} />
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[WINDOW.center.x, WINDOW.center.y + WINDOW.height / 2, minZ + 0.05]}
        size={[WINDOW.width + 0.2, 0.1, 0.1]}
      />
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[WINDOW.center.x, WINDOW.center.y - WINDOW.height / 2, minZ + 0.08]}
        size={[WINDOW.width + 0.3, 0.1, 0.16]}
      />
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[WINDOW.center.x - WINDOW.width / 2, WINDOW.center.y, minZ + 0.05]}
        size={[0.1, WINDOW.height, 0.1]}
      />
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[WINDOW.center.x + WINDOW.width / 2, WINDOW.center.y, minZ + 0.05]}
        size={[0.1, WINDOW.height, 0.1]}
      />
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[WINDOW.center.x, WINDOW.center.y, minZ + 0.04]}
        size={[0.06, WINDOW.height, 0.06]}
      />

      {/* 벽난로: 벽돌 몸체 + 검은 아궁이 + 주황 불빛 */}
      <Box
        gradient={gradient}
        map={assets.brick}
        position={[FIREPLACE.center.x, FIREPLACE.height / 2, FIREPLACE.center.z]}
        size={[FIREPLACE.size.x, FIREPLACE.height, FIREPLACE.size.z]}
      />
      <mesh position={[FIREPLACE.center.x - FIREPLACE.size.x / 2 - 0.005, 0.4, FIREPLACE.center.z]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[0.8, 0.6]} />
        <meshBasicMaterial color={palette.ink} />
      </mesh>
      <pointLight
        ref={fire}
        color={palette.ribbon}
        intensity={6}
        distance={7}
        position={[FIREPLACE.center.x - 0.6, 0.6, FIREPLACE.center.z]}
      />

      {/* 편지 책상 + 편지 더미 */}
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[letters.center.x, letters.height / 2, letters.center.z]}
        size={[letters.size.x, letters.height, letters.size.z]}
      />
      <InstancedBoxes items={LETTER_PILE} map={assets.letter} gradient={gradient} />

      {/* 포장대 + 선물 상자 + 포장지 두루마리 */}
      <Box
        gradient={gradient}
        map={assets.wood}
        position={[wrapping.center.x, wrapping.height / 2, wrapping.center.z]}
        size={[wrapping.size.x, wrapping.height, wrapping.size.z]}
      />
      <InstancedBoxes items={GIFTS_ON_TABLE} map={assets.gift} gradient={gradient} />
      <mesh position={[wrapping.center.x + 0.75, wrapping.height + 0.07, wrapping.center.z]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.07, 0.6, 8]} />
        <meshToonMaterial color={palette.pine} gradientMap={gradient} />
      </mesh>

      {/* 썰매: 빨간 몸통 + 등받이 + 금색 썰매날 */}
      <Box
        gradient={gradient}
        map={assets.sleigh}
        position={[sleigh.center.x, 0.45, sleigh.center.z]}
        size={[1.4, 0.5, 2.2]}
      />
      <Box
        gradient={gradient}
        map={assets.sleigh}
        position={[sleigh.center.x, 0.85, sleigh.center.z + 0.95]}
        size={[1.4, 0.4, 0.3]}
      />
      <Box
        gradient={gradient}
        color={palette.ribbon}
        position={[sleigh.center.x - 0.6, 0.06, sleigh.center.z]}
        size={[0.08, 0.08, sleigh.size.z]}
      />
      <Box
        gradient={gradient}
        color={palette.ribbon}
        position={[sleigh.center.x + 0.6, 0.06, sleigh.center.z]}
        size={[0.08, 0.08, sleigh.size.z]}
      />
    </>
  );
}
