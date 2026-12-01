import { DataTexture, NearestFilter, RedFormat } from "three";

// 02. 빛을 세 단계로 끊는다.
// 밝기를 부드럽게 두지 않고 어두움 · 중간 · 밝음 세 칸으로 나눠서 손으로 칠한 도트처럼 보이게 한다.
// 장면마다 useMemo 로 하나 만들어 그 장면의 모든 재질이 같이 쓰고, 정리할 때 dispose() 한다.
// 칸 값(0~255)은 실제 화면을 보면서 조정한다.
const STEPS = [90, 175, 255];

export function createToonGradient(): DataTexture {
  const gradient = new DataTexture(new Uint8Array(STEPS), STEPS.length, 1, RedFormat);
  gradient.magFilter = NearestFilter;
  gradient.minFilter = NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}
