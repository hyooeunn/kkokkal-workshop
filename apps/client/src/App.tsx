import { Canvas } from "@react-three/fiber";
import { PixelPipeline } from "./render/PixelPipeline";
import { usePixelLayout } from "./render/pixel-layout";
import { TestScene } from "./scene/TestScene";

export function App() {
  const { scale, width, height } = usePixelLayout();

  return (
    // 화면 크기를 도트 수 × 정수 배율로 딱 맞춘다. 남는 1~2픽셀은 가운데 정렬로 숨긴다.
    <div className="stage" style={{ width: width * scale, height: height * scale }}>
      <Canvas
        // dpr = 1/배율 → 캔버스 실제 해상도가 도트 수와 같아진다. CSS 가 정수 배율로 키운다.
        dpr={1 / scale}
        flat
        gl={{ antialias: false }}
        camera={{ fov: 70, near: 0.1, far: 100, position: [0, 1.4, 1.5] }}
        onCreated={({ camera }) => camera.lookAt(0, 0.6, -1.5)}
      >
        <TestScene />
        <PixelPipeline />
      </Canvas>
    </div>
  );
}
