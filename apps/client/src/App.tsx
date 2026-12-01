import { Canvas } from "@react-three/fiber";
import { useState } from "react";
import { FirstPersonControls } from "./player/FirstPersonControls";
import { PixelPipeline } from "./render/PixelPipeline";
import { usePixelLayout } from "./render/pixel-layout";
import type { StationId } from "./scene/layout";
import { Workshop } from "./scene/Workshop";
import { Hud } from "./ui/Hud";

export function App() {
  const { scale, width, height } = usePixelLayout();
  // 화면 UI 에 필요한 것만 상태로 둔다. 둘 다 가끔만 바뀐다.
  const [locked, setLocked] = useState(false);
  const [nearStation, setNearStation] = useState<StationId | null>(null);

  return (
    // 화면 크기를 도트 수 × 정수 배율로 딱 맞춘다. 남는 1~2픽셀은 가운데 정렬로 숨긴다.
    <div className="stage" style={{ width: width * scale, height: height * scale }}>
      <Canvas
        // dpr = 1/배율 → 캔버스 실제 해상도가 도트 수와 같아진다. CSS 가 정수 배율로 키운다.
        dpr={1 / scale}
        flat
        gl={{ antialias: false }}
        camera={{ fov: 70, near: 0.1, far: 50 }}
      >
        <Workshop />
        <FirstPersonControls onLockChange={setLocked} onNearStation={setNearStation} />
        <PixelPipeline />
      </Canvas>
      <Hud locked={locked} nearStation={nearStation} />
    </div>
  );
}
