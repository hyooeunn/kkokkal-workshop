import { DataTexture, NearestFilter, RedFormat } from "three";

// 02. 빛을 세 단계로 끊는다.
// 밝기를 부드럽게 두지 않고 어두움 · 중간 · 밝음 세 칸으로 나눠서 손으로 칠한 도트처럼 보이게 한다.
// 모든 물체는 <meshToonMaterial gradientMap={toonGradient} /> 로 만든다.
// 칸 값(0~255)은 실제 화면을 보면서 조정한다.
const STEPS = [90, 175, 255];

export const toonGradient = new DataTexture(new Uint8Array(STEPS), STEPS.length, 1, RedFormat);
toonGradient.magFilter = NearestFilter;
toonGradient.minFilter = NearestFilter;
toonGradient.generateMipmaps = false;
toonGradient.needsUpdate = true;
