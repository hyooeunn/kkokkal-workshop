import { pixelTexture } from "../pixel-texture";

// 작업장에서 쓰는 픽셀 텍스처. 장면에서 useMemo 로 한 번 만들고, 정리할 때 전부 dispose() 한다.
export function createWorkshopTextures() {
  // 바닥: 크림 · 귀리색 체크
  const floor = pixelTexture(16, (x, y) => ((x < 8) !== (y < 8) ? "oat" : "cream"));
  floor.repeat.set(10, 12);

  // 벽지: 크림 바탕에 솔잎 점과 열매 점
  const wall = pixelTexture(16, (x, y) => {
    if ((x === 3 || x === 4) && (y === 3 || y === 4)) return "pine";
    if ((x === 11 || x === 12) && (y === 11 || y === 12)) return "berry";
    return "cream";
  });
  wall.repeat.set(6, 2);

  // 나무 판자: 다섯 줄마다 짙은 결
  const wood = pixelTexture(16, (_, y) => (y % 5 === 0 ? "bark" : "wood"));

  // 천장: 짙은 나무
  const ceiling = pixelTexture(16, (_, y) => (y % 4 === 0 ? "ink" : "bark"));
  ceiling.repeat.set(5, 6);

  // 벽돌: 줄눈은 귀리색, 줄마다 반 칸씩 엇갈림
  const brick = pixelTexture(16, (x, y) => {
    if (y % 4 === 0) return "oat";
    const row = Math.floor(y / 4);
    return x % 8 === (row % 2 === 0 ? 0 : 4) ? "oat" : "berry";
  });

  // 선물 상자: 빨강 바탕에 리본 십자
  const gift = pixelTexture(16, (x, y) => (x === 7 || x === 8 || y === 7 || y === 8 ? "ribbon" : "berry"));

  // 썰매 몸통: 빨강, 아래쪽에 금색 띠
  const sleigh = pixelTexture(16, (_, y) => (y >= 12 && y <= 13 ? "ribbon" : "berry"));

  // 편지 봉투: 크림, 가운데 빨간 봉인
  const letter = pixelTexture(16, (x, y) => (x >= 6 && x <= 9 && y >= 6 && y <= 9 ? "berry" : "snow"));

  return { floor, wall, wood, ceiling, brick, gift, sleigh, letter };
}

export type WorkshopTextures = ReturnType<typeof createWorkshopTextures>;
