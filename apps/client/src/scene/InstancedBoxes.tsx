import { useLayoutEffect, useRef } from "react";
import { type InstancedMesh, Object3D, type Texture } from "three";

export type BoxInstance = {
  position: [number, number, number];
  size: [number, number, number];
};

type Props = {
  items: readonly BoxInstance[];
  map: Texture;
  gradient: Texture;
};

// 같은 텍스처를 쓰는 상자 여러 개를 한 번에 그린다 (드로콜 하나).
// 크기가 1인 상자를 인스턴스마다 늘려서 쓴다. 상자 면의 UV 는 크기와 상관없이 0~1 이라 텍스처는 같게 입혀진다.
export function InstancedBoxes({ items, map, gradient }: Props) {
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const current = mesh.current;
    if (!current) return;
    const dummy = new Object3D();
    for (const [i, item] of items.entries()) {
      dummy.position.set(...item.position);
      dummy.scale.set(...item.size);
      dummy.updateMatrix();
      current.setMatrixAt(i, dummy.matrix);
    }
    current.instanceMatrix.needsUpdate = true;
    current.computeBoundingSphere(); // 인스턴스 위치가 정해진 뒤 경계 구를 다시 잡는다
  }, [items]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, items.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshToonMaterial map={map} gradientMap={gradient} />
    </instancedMesh>
  );
}
