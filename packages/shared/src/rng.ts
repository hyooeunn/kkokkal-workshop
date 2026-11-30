// 시드가 같으면 어디서 돌려도 같은 수열을 내는 난수 생성기 (mulberry32).
// 규칙 코드는 Math.random 대신 이걸 인자로 받는다. 싱글에서는 브라우저가, 멀티에서는 서버가
// 같은 시드로 같은 하루를 재현할 수 있어야 하기 때문이다.

export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 0 이상 max 미만의 정수
export function randomInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

// 배열에서 하나 고르기. 빈 배열이면 undefined.
export function pick<T>(rng: Rng, items: readonly T[]): T | undefined {
  return items[randomInt(rng, items.length)];
}
