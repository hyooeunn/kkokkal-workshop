import { useEffect, useState } from "react";

// 01. 작게 그리고 크게 키운다.
// 가로 약 320 도트로 그리고, 화면에 맞는 "정수" 배율로만 키운다.
// 배율이 2.7배처럼 딱 떨어지지 않으면 도트 크기가 들쭉날쭉해지기 때문이다.
export const TARGET_WIDTH = 320;

export type PixelLayout = {
  scale: number; // 도트 하나가 화면 몇 픽셀인지 (정수)
  width: number; // 내부 해상도 (도트 수)
  height: number;
};

export function pixelLayout(windowWidth: number, windowHeight: number): PixelLayout {
  const scale = Math.max(1, Math.floor(windowWidth / TARGET_WIDTH));
  return {
    scale,
    width: Math.floor(windowWidth / scale),
    height: Math.floor(windowHeight / scale),
  };
}

export function usePixelLayout(): PixelLayout {
  const [layout, setLayout] = useState(() => pixelLayout(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const onResize = () => setLayout(pixelLayout(window.innerWidth, window.innerHeight));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return layout;
}
