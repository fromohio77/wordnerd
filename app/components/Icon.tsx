import Svg, { Circle, Path, Rect } from "react-native-svg";

export type IconName =
  | "home" | "book" | "cards" | "timer" | "star" | "pen" | "bin" | "plus" | "check"
  | "search" | "left" | "right" | "flame" | "logout" | "refresh" | "quote" | "down" | "gear";

type Props = { name: IconName; size?: number; color: string; fill?: boolean; strokeWidth?: number };

export function Icon({ name, size = 20, color, fill = false, strokeWidth = 1.8 }: Props) {
  const p = { stroke: color, strokeWidth, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "home" && <Path {...p} d="M3.5 10.5 12 3.5l8.5 7V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z" />}
      {name === "book" && <Path {...p} d="M2.5 5.5c2.5-1.3 6-1.3 9.5.8v14c-3.5-2.1-7-2.1-9.5-.8zM21.5 5.5c-2.5-1.3-6-1.3-9.5.8v14c3.5-2.1 7-2.1 9.5-.8z" />}
      {name === "cards" && (<><Rect {...p} x={3} y={6} width={14} height={15} rx={2.5} /><Path {...p} d="M7 3h11.5A2.5 2.5 0 0 1 21 5.5V17" /></>)}
      {name === "timer" && (<><Circle {...p} cx={12} cy={13.5} r={7.5} /><Path {...p} d="M12 9.5v4l2.5 2M9.5 2.5h5" /></>)}
      {name === "star" && <Path {...p} fill={fill ? color : "none"} d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.03 6L12 17l-5.38 2.85 1.03-6L3.3 9.6l6-.9z" />}
      {name === "pen" && (<><Path {...p} d="M16.9 3.6a2.1 2.1 0 0 1 3 3L8 18.5l-4 1 1-4z" /><Path {...p} d="M14.5 6l3.5 3.5" /></>)}
      {name === "bin" && (<><Path {...p} d="M3.5 6.5h17M8.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h4.4c.7 0 1.3.6 1.3 1.3v1.7" /><Path {...p} d="M18.5 6.5l-.8 12.6a1.9 1.9 0 0 1-1.9 1.8H8.2a1.9 1.9 0 0 1-1.9-1.8L5.5 6.5M10 11v5.5M14 11v5.5" /></>)}
      {name === "plus" && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === "check" && <Path {...p} d="m5 12.5 4.5 4.5L19 7.5" />}
      {name === "search" && (<><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="m20 20-3.5-3.5" /></>)}
      {name === "left" && <Path {...p} d="m14.5 6-6 6 6 6" />}
      {name === "right" && <Path {...p} d="m9.5 6 6 6-6 6" />}
      {name === "flame" && <Path {...p} d="M12 21.5c4 0 7-2.8 7-6.8 0-3.6-2.6-6.1-4.4-8.2-.3 2-1.4 3.3-2.6 3.8.3-3.2-1.3-6-4-7.8.2 3-1.8 5.1-3.2 7.4A7.6 7.6 0 0 0 5 14.7c0 4 3 6.8 7 6.8z" />}
      {name === "logout" && <Path {...p} d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" />}
      {name === "quote" && <Path {...p} d="M7 7h4v5H6.5V9.5A2.5 2.5 0 0 1 9 7M14 7h4v5h-4.5V9.5A2.5 2.5 0 0 1 16 7M4 17.5h16" />}
      {name === "down" && <Path {...p} d="m6 9 6 6 6-6" />}
      {name === "gear" && (<><Circle {...p} cx={12} cy={12} r={3} /><Path {...p} d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>)}
      {name === "refresh" && <Path {...p} d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />}
    </Svg>
  );
}
