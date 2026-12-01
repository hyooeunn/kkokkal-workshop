import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  DepthTexture,
  Mesh,
  MeshNormalMaterial,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector2,
  WebGLRenderTarget,
} from "three";
import { createPixelMaterial } from "./pixel-shader";

// 장면을 낮은 해상도 렌더 타깃 두 장(색+깊이, 면 방향)에 그린 뒤,
// 외곽선·모서리 빛 셰이더로 화면에 한 번 더 그린다.
// useFrame 의 우선순위를 1 로 주면 R3F 의 기본 그리기 대신 이 함수가 그린다.
export function PixelPipeline() {
  const gl = useThree((state) => state.gl);

  const resources = useMemo(() => {
    const makeTarget = (withDepthTexture: boolean) =>
      new WebGLRenderTarget(1, 1, {
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        // 깊이 텍스처가 없을 때는 undefined 가 아니라 null 을 넘겨야 한다 (three 는 null 로만 "없음"을 판단한다)
        depthTexture: withDepthTexture ? new DepthTexture(1, 1) : null,
      });
    const colorTarget = makeTarget(true);
    const normalTarget = makeTarget(false);
    const normalMaterial = new MeshNormalMaterial();
    const { material: pixelMaterial, uniforms } = createPixelMaterial();
    const quadGeometry = new PlaneGeometry(2, 2);
    const quadScene = new Scene();
    quadScene.add(new Mesh(quadGeometry, pixelMaterial));
    const quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return { colorTarget, normalTarget, normalMaterial, pixelMaterial, uniforms, quadGeometry, quadScene, quadCamera };
  }, []);

  useEffect(
    () => () => {
      resources.colorTarget.depthTexture?.dispose();
      resources.colorTarget.dispose();
      resources.normalTarget.dispose();
      resources.normalMaterial.dispose();
      resources.pixelMaterial.dispose();
      resources.quadGeometry.dispose();
    },
    [resources],
  );

  const size = useMemo(() => new Vector2(), []);

  useFrame(({ scene, camera }) => {
    const { colorTarget, normalTarget, normalMaterial, uniforms, quadScene, quadCamera } = resources;

    // 캔버스 실제 해상도(= 도트 수)에 렌더 타깃을 맞춘다.
    gl.getDrawingBufferSize(size);
    if (colorTarget.width !== size.x || colorTarget.height !== size.y) {
      colorTarget.setSize(size.x, size.y);
      normalTarget.setSize(size.x, size.y);
      uniforms.resolution.value.copy(size);
    }

    // 면 방향 → 색 + 깊이. 중간에 오류가 나도 재질 덮어쓰기와 렌더 타깃은 원래대로 돌려 놓는다.
    try {
      scene.overrideMaterial = normalMaterial;
      gl.setRenderTarget(normalTarget);
      gl.render(scene, camera);
      scene.overrideMaterial = null;

      gl.setRenderTarget(colorTarget);
      gl.render(scene, camera);
    } finally {
      scene.overrideMaterial = null;
      gl.setRenderTarget(null);
    }

    // 합성해서 화면으로
    uniforms.tColor.value = colorTarget.texture;
    uniforms.tDepth.value = colorTarget.depthTexture;
    uniforms.tNormal.value = normalTarget.texture;
    if (camera instanceof PerspectiveCamera) {
      uniforms.cameraNear.value = camera.near;
      uniforms.cameraFar.value = camera.far;
    }
    gl.render(quadScene, quadCamera);
  }, 1);

  return null;
}
