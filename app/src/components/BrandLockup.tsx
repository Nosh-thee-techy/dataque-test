import { StyleSheet, Text, View } from 'react-native';

import { bodyStyle, colors, headingStyle } from '../theme';
import { LogoMark } from './LogoMark';

type Props = {
  light?: boolean;
  size?: number;
};

export function BrandLockup({ light, size = 44 }: Props) {
  return (
    <View style={styles.row}>
      <LogoMark size={size} light={light} />
      <View>
        <Text style={[styles.name, light && styles.nameLight]}>Shamba Co-op</Text>
        <Text style={[styles.meta, light && styles.metaLight]}>Farmer inventory</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { ...headingStyle, fontSize: 18, letterSpacing: -0.3 },
  nameLight: { color: colors.onPrimary },
  meta: {
    ...bodyStyle,
    fontSize: 13,
    color: colors.muted,
    marginTop: 1,
  },
  metaLight: { color: 'rgba(255,255,255,0.78)' },
});
