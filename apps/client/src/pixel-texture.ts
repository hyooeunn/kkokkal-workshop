import { DataTexture, NearestFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace } from "three";
import { type PaletteColor, palette } from "./palette";

// "#rrggbb" → [r, g, b]
function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// 작은 픽셀 텍스처를 코드로 그린다. 크기는 16·32·64 중 하나, 색은 팔레트에서만 고른다.
// paint(x, y)가 돌려준 팔레트 이름으로 한 칸씩 칠한다.
export function pixelTexture(size: 16 | 32 | 64, paint: (x: number, y: number) => PaletteColor): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = rgb(palette[paint(x, y)]);
      const i = (y * size + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }

  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.colorSpace = SRGBColorSpace; // 팔레트 값은 sRGB 그대로 넣었다
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
