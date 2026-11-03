import { StyleSheet, Text, View } from 'react-native';

import { bodyStyle, colors, font, headingStyle } from '../theme';
import { LogoMark } from './LogoMark';
import { PrimaryButton } from './PrimaryButton';

type Props = {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, body, actionLabel, onAction }: Props) {
  return (
    <View style={styles.box}>
      <LogoMark size={64} />
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {actionLabel && onAction ? <PrimaryButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { paddingVertical: 48, gap: 12, alignItems: 'center' },
  title: { ...headingStyle, fontSize: 18, textAlign: 'center' },
  body: { ...bodyStyle, fontSize: font.body, color: colors.muted, textAlign: 'center' },
});
