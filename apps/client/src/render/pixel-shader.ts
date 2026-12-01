import { Color, ShaderMaterial, type Texture, Vector2 } from "three";
import { palette } from "../palette";

// 03. 외곽선과 모서리 빛을 넣는다.
// 화면 전체를 한 번 더 그리면서 이웃 도트와 비교한다.
//   깊이가 크게 바뀌는 곳(물체의 테두리)   → 어둡게 (외곽선)
//   면 방향이 꺾이는 곳(상자 모서리 등)    → 밝게 (모서리 빛)
// 세기와 기준값은 실제 화면을 보면서 조정한다.
export const EDGE = {
  depthThreshold: 0.08, // 앞뒤 거리 차이가 자기 거리의 몇 배를 넘으면 외곽선으로 볼지
  outlineStrength: 0.6, // 외곽선 색을 얼마나 섞을지 (0~1)
  highlightStrength: 0.35, // 모서리를 얼마나 밝힐지
};

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  #include <packing>

  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec2 resolution;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform float depthThreshold;
  uniform float outlineStrength;
  uniform float highlightStrength;
  uniform vec3 outlineColor;
  varying vec2 vUv;

  float depthAt(vec2 uv) {
    float z = texture2D(tDepth, uv).x;
    return -perspectiveDepthToViewZ(z, cameraNear, cameraFar);
  }

  vec3 normalAt(vec2 uv) {
    return normalize(texture2D(tNormal, uv).rgb * 2.0 - 1.0);
  }

  // 이웃이 나보다 멀리 있으면 그 차이를 더한다. 앞에 있는 물체 쪽 도트에만 외곽선이 생긴다.
  float depthEdge(float depth, vec2 offset) {
    return max(0.0, depthAt(vUv + offset) - depth);
  }

  // 면이 꺾이는 정도. 빛이 오는 쪽(위·왼쪽) 면에만 생기게 bias 를 준다.
  // 이웃이 나보다 확 앞에 있으면(다른 물체) 모서리 빛을 넣지 않는다.
  float normalEdge(vec3 normal, float depth, vec2 offset) {
    vec3 neighbor = normalAt(vUv + offset);
    float neighborDepth = depthAt(vUv + offset);
    float facing = smoothstep(-0.01, 0.01, dot(normal - neighbor, vec3(1.0, 1.0, 1.0)));
    float sameSurface = step(-0.02 * depth, neighborDepth - depth);
    return (1.0 - dot(normal, neighbor)) * facing * sameSurface;
  }

  void main() {
    vec2 texel = 1.0 / resolution;
    vec4 color = texture2D(tColor, vUv);
    float depth = depthAt(vUv);
    vec3 normal = normalAt(vUv);

    vec2 up = vec2(0.0, texel.y);
    vec2 right = vec2(texel.x, 0.0);

    float dEdge = depthEdge(depth, up) + depthEdge(depth, -up) + depthEdge(depth, right) + depthEdge(depth, -right);
    float nEdge = normalEdge(normal, depth, up) + normalEdge(normal, depth, -up)
                + normalEdge(normal, depth, right) + normalEdge(normal, depth, -right);

    if (dEdge > depthThreshold * depth) {
      color.rgb = mix(color.rgb, outlineColor, outlineStrength);
    } else if (nEdge > 0.2) {
      color.rgb *= 1.0 + highlightStrength;
    }

    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

// uniforms 를 따로 돌려준다. ShaderMaterial.uniforms 는 문자열 키 사전이라 타입이 느슨하기 때문이다.
export function createPixelMaterial() {
  const uniforms = {
    tColor: { value: null as Texture | null },
    tDepth: { value: null as Texture | null },
    tNormal: { value: null as Texture | null },
    resolution: { value: new Vector2(1, 1) },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 100 },
    depthThreshold: { value: EDGE.depthThreshold },
    outlineStrength: { value: EDGE.outlineStrength },
    highlightStrength: { value: EDGE.highlightStrength },
    outlineColor: { value: new Color(palette.ink) },
  };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms,
  });
  return { material, uniforms };
}
