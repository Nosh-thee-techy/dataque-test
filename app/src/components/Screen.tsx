import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useWideLayout } from '../layout/useWideLayout';
import { colors, space } from '../theme';

type Props = ViewProps & {
  scroll?: boolean;
  children: ReactNode;
};

export function Screen({ scroll, children, style, ...rest }: Props) {
  const wide = useWideLayout();
  const contentStyle = [styles.content, wide && styles.contentWide, style];
  const inner = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={contentStyle}
      automaticallyAdjustKeyboardInsets>
      {children}
    </ScrollView>
  ) : (
    <View style={contentStyle}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.flex} {...rest}>
          {inner}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: space.md, gap: space.md },
  contentWide: {
    paddingHorizontal: 32,
    paddingVertical: 28,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
});
