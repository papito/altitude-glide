import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/theme';

/** The brand as the nav of Altitude's web app draws it: the chevron, then the name in lowercase over the gradient. */
const name = 'altitude glide';

export function Brand({ size = 22 }: { size?: number }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel="Altitude Glide" style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.25 }}>
      <Svg width={size * 1.2} height={size * 1.2} viewBox="0 0 100 100">
        <Path d="M22 62 L50 34 L78 62" stroke={theme.accent} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      <Svg width={size * 0.6 * name.length} height={size * 1.35}>
        <Defs>
          <LinearGradient id="brand" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={theme.primary} />
            <Stop offset="1" stopColor={theme.accent} />
          </LinearGradient>
        </Defs>
        <SvgText x={0} y={size} fontSize={size} fontWeight="700" letterSpacing={size * 0.06} fill="url(#brand)">{name}</SvgText>
      </Svg>
    </View>
  );
}
