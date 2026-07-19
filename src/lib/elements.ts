// Overlay element state (stickers are emoji rendered as text nodes).

export type OverlayEl = {
  id: string;
  type: "sticker" | "text";
  text: string;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  fontSize: number;
  fill: string;
};

export const STICKERS = [
  "❤️",
  "✨",
  "⭐",
  "🌸",
  "🎞️",
  "📷",
  "🕶️",
  "🎀",
  "🔥",
  "😂",
  "😎",
  "🥂",
  "🌟",
  "💫",
  "🤍",
  "🎬",
];

let counter = 0;

export function newSticker(emoji: string): OverlayEl {
  return {
    id: `el-${++counter}-${Math.random().toString(36).slice(2, 7)}`,
    type: "sticker",
    text: emoji,
    x: 300,
    y: 880,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    fontSize: 72,
    fill: "#161616",
  };
}

export function newText(fill: string): OverlayEl {
  return {
    id: `el-${++counter}-${Math.random().toString(36).slice(2, 7)}`,
    type: "text",
    text: "your caption",
    x: 160,
    y: 1620,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    fontSize: 42,
    fill,
  };
}
