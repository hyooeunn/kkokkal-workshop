import { STATIONS, type StationId } from "../scene/layout";

type Props = {
  locked: boolean;
  nearStation: StationId | null;
};

// 캔버스 위에 올리는 화면 UI. 클릭은 캔버스로 그대로 통과한다 (pointer-events: none).
export function Hud({ locked, nearStation }: Props) {
  return (
    <div className="hud">
      {locked ? (
        <>
          <div className="hud-crosshair" />
          {nearStation && <div className="hud-panel hud-hint">{STATIONS[nearStation].name}</div>}
        </>
      ) : (
        <div className="hud-panel hud-start">
          <p className="hud-title">꼬깔모자 작업장</p>
          <p>화면을 클릭하면 시작</p>
          <p className="hud-keys">WASD 이동 · 마우스 둘러보기 · Esc 멈춤</p>
        </div>
      )}
    </div>
  );
}
