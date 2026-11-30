// 그림체 팔레트 (초안). 값과 쓰임은 .claude/skills/pixel-look/SKILL.md 와 같이 고친다.
export const palette = {
  cream: "#f6ebd9",
  oat: "#e8d3b0",
  wood: "#b07a4f",
  bark: "#6e4a33",
  berry: "#c9544b",
  pine: "#4f8a6b",
  ribbon: "#e9b949",
  night: "#2e3a5c",
  snow: "#f4f7fb",
  ink: "#4a3a3f",
} as const;

export type PaletteColor = keyof typeof palette;
