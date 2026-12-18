import Svg, { Circle, G, Path, Rect, Text as SvgText } from "react-native-svg";

/** Login artwork: an open notebook with English expressions floating out as speech bubbles. */
export function BubblesArt({ width = 360 }: { width?: number }) {
  const h = width * 0.9;
  return (
    <Svg width={width} height={h} viewBox="0 0 400 360">
      {/* soft glow */}
      <Circle cx={210} cy={190} r={150} fill="#2f6bff" opacity={0.18} />
      <Circle cx={120} cy={90} r={46} fill="#ff6b4a" opacity={0.18} />

      {/* bubbles */}
      <G>
        <Rect x={28} y={40} width={170} height={52} rx={14} fill="#ffffff" />
        <Path d="M70 92 l-8 18 l22-18z" fill="#ffffff" />
        <SvgText x={48} y={72} fontSize={18} fontFamily="Pretendard-Bold" fontWeight="700" fill="#1b2340">Phone it in</SvgText>
      </G>
      <G>
        <Rect x={196} y={96} width={180} height={52} rx={14} fill="#ff6b4a" />
        <Path d="M330 148 l10 18 l6-18z" fill="#ff6b4a" />
        <SvgText x={214} y={128} fontSize={18} fontFamily="Pretendard-Bold" fontWeight="700" fill="#ffffff">Then again…</SvgText>
      </G>
      <G>
        <Rect x={40} y={150} width={200} height={52} rx={14} fill="#2f6bff" />
        <Path d="M90 202 l-6 18 l20-18z" fill="#2f6bff" />
        <SvgText x={58} y={182} fontSize={18} fontFamily="Pretendard-Bold" fontWeight="700" fill="#ffffff">That explains a lot</SvgText>
      </G>

      {/* notebook */}
      <G>
        <Path d="M90 330 L200 300 L310 330 L310 250 L200 222 L90 250 Z" fill="#ffebe3" />
        <Path d="M200 222 L200 300" stroke="#1b2340" strokeWidth={3} />
        <Path d="M90 250 L200 222 L310 250" fill="none" stroke="#1b2340" strokeWidth={3} strokeLinejoin="round" />
        <Path d="M90 330 L200 300 L310 330 L310 250 M90 250 L90 330" fill="none" stroke="#1b2340" strokeWidth={3} strokeLinejoin="round" />
        <Path d="M115 262 L180 246 M115 280 L180 264 M115 298 L160 287" stroke="#1b2340" strokeWidth={2.5} strokeLinecap="round" opacity={0.35} />
        <Path d="M220 246 L285 262 M220 264 L285 280 M220 282 L265 293" stroke="#1b2340" strokeWidth={2.5} strokeLinecap="round" opacity={0.35} />
      </G>

      {/* sparkles */}
      <Path d="M330 40 l4 10 l10 4 l-10 4 l-4 10 l-4-10 l-10-4 l10-4z" fill="#ffffff" opacity={0.9} />
      <Path d="M34 250 l3 7 l7 3 l-7 3 l-3 7 l-3-7 l-7-3 l7-3z" fill="#ffc8b8" />
      <Circle cx={356} cy={210} r={5} fill="#ffffff" opacity={0.6} />
      <Circle cx={262} cy={40} r={4} fill="#ffc8b8" />
    </Svg>
  );
}
