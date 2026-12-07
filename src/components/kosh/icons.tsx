import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'eye'
  | 'eye-off'
  | 'close'
  | 'search'
  | 'trash'
  | 'plus'
  | 'bell'
  | 'menu'
  | 'user'
  | 'lock'
  | 'settings'
  | 'calendar'
  | 'chevron-left'
  | 'chevron-right'
  | 'fingerprint'
  | 'shield'
  | 'database'
  | 'refresh'
  | 'filter';

/** Lucide-style outline icons: 24px box, 1.75 stroke, rounded joins. */
export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round">
      {name === 'eye' && (
        <>
          <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <Circle cx={12} cy={12} r={3} />
        </>
      )}
      {name === 'eye-off' && (
        <>
          <Path d="M3 3l18 18" />
          <Path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A16.6 16.6 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.2-1" />
          <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </>
      )}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" />}
      {name === 'search' && (
        <>
          <Circle cx={11} cy={11} r={7} />
          <Path d="M20 20l-4-4" />
        </>
      )}
      {name === 'trash' && (
        <>
          <Path d="M4 7h16M10 11v6M14 11v6" />
          <Path d="M6 7l1 13h10l1-13M9 7V4h6v3" />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" />}
      {name === 'bell' && <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4" />}
      {name === 'menu' && <Path d="M4 6h16M4 12h16M4 18h16" />}
      {name === 'user' && (
        <>
          <Circle cx={12} cy={8} r={4} />
          <Path d="M4 21a8 8 0 0 1 16 0" />
        </>
      )}
      {name === 'lock' && (
        <>
          <Rect x={4} y={11} width={16} height={10} rx={2} />
          <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </>
      )}
      {name === 'settings' && (
        <>
          <Circle cx={12} cy={12} r={3} />
          <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x={3} y={5} width={18} height={16} rx={2} />
          <Path d="M3 10h18M8 3v4M16 3v4" />
        </>
      )}
      {name === 'chevron-left' && <Path d="M15 18l-6-6 6-6" />}
      {name === 'chevron-right' && <Path d="M9 18l6-6-6-6" />}
      {name === 'fingerprint' && (
        <Path d="M12 11v3a7 7 0 0 1-1.5 4.3M8.5 7.5A5 5 0 0 1 17 11v2.5M7 11a5 5 0 0 1 .4-2M7 14v-3M16.6 17a12 12 0 0 0 .4-3M9.7 21a10 10 0 0 0 2.2-4.2M5 9a8 8 0 0 1 13.8-2.6M3 14v-2" />
      )}
      {name === 'shield' && <Path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" />}
      {name === 'database' && (
        <>
          <Path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z" />
          <Path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
        </>
      )}
      {name === 'refresh' && <Path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5M20 4v4.5h-4.5" />}
      {name === 'filter' && <Path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" />}
    </Svg>
  );
}
