import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { login } from '@/src/api/auth';
import { ApiError } from '@/src/api/errors';
import { useSession } from '@/src/auth/SessionProvider';
import { BrandLockup } from '@/src/components/BrandLockup';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { Field, type FieldInputRef } from '@/src/components/Field';
import { LogoMark } from '@/src/components/LogoMark';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useWideLayout } from '@/src/layout/useWideLayout';
import { DEMO_PASSWORD, DEMO_PHONE } from '@/src/mock/state';
import { bodyStyle, colors, font, headingStyle, radius, shadow } from '@/src/theme';
import { validatePassword } from '@/src/validation/register';

export default function LoginScreen() {
  const wide = useWideLayout();
  const router = useRouter();
  const { signIn } = useSession();
  const passwordRef = useRef<FieldInputRef>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    if (submitting) return;
    const next = {
      identifier: identifier.trim() ? undefined : 'Enter your phone or email',
      password: validatePassword(password),
    };
    setErrors(next);
    if (next.identifier || next.password) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await login({ identifier: identifier.trim(), password });
      signIn();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not sign in. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const form = (
    <View style={styles.formBlock}>
      <View style={styles.intro}>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>
          Sign in with the phone number you used to join the co-op.
        </Text>
      </View>

      <ErrorBanner message={formError} />

      <View style={styles.form}>
        <Field
          label="Phone or email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          placeholder="2547XXXXXXXX"
          value={identifier}
          onChangeText={(value) => {
            setIdentifier(value);
            if (errors.identifier) setErrors((current) => ({ ...current, identifier: undefined }));
          }}
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={errors.identifier}
        />
        <Field
          ref={passwordRef}
          label="Password"
          autoComplete="password"
          textContentType="password"
          returnKeyType="go"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
          }}
          onSubmitEditing={() => {
            void onSubmit();
          }}
          error={errors.password}
          rightSlot={
            <Pressable
              onPress={() => setShowPassword((value) => !value)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              hitSlop={8}
              style={styles.show}>
              <Text style={styles.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
            </Pressable>
          }
        />
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Sign in" onPress={onSubmit} loading={submitting} />
        <Text style={styles.footer}>
          New to the co-op?{' '}
          <Text
            accessibilityRole="link"
            onPress={() => router.push('/register')}
            style={styles.footerLink}>
            Create an account
          </Text>
        </Text>
        <Pressable
          onPress={() => {
            setIdentifier(DEMO_PHONE);
            setPassword(DEMO_PASSWORD);
            setErrors({});
            setFormError(null);
          }}
          accessibilityRole="button"
          style={styles.demo}>
          <Text style={styles.demoText}>Use demo farmer</Text>
        </Pressable>
      </View>
    </View>
  );

  if (wide) {
    return (
      <View style={styles.split}>
        <View style={styles.brandPane}>
          <LogoMark size={56} light />
          <Text style={styles.brandTitle}>Shamba Co-op</Text>
          <Text style={styles.brandLead}>
            Record what you grow, keep sold lots honest, and see your harvest in one place.
          </Text>
        </View>
        <View style={styles.formPane}>
          <View style={styles.formCard}>{form}</View>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          automaticallyAdjustKeyboardInsets>
          <BrandLockup />
          <View style={styles.goldBar} />
          {form}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
  },
  split: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  brandPane: {
    flex: 1.05,
    backgroundColor: colors.primary,
    paddingHorizontal: 56,
    paddingVertical: 64,
    justifyContent: 'center',
    gap: 16,
  },
  brandTitle: {
    ...headingStyle,
    color: colors.onPrimary,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.2,
  },
  brandLead: {
    ...bodyStyle,
    color: '#C5C9D1',
    fontSize: 20,
    lineHeight: 30,
    maxWidth: 420,
  },
  formPane: {
    flex: 1.15,
    justifyContent: 'center',
    paddingHorizontal: 48,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: 40,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    ...shadow,
  },
  formBlock: { gap: 0 },
  goldBar: {
    width: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.gold,
    marginTop: 20,
    marginBottom: 28,
  },
  form: { gap: 16 },
  intro: { gap: 8, marginBottom: 28 },
  title: {
    ...headingStyle,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  subtitle: {
    ...bodyStyle,
    fontSize: font.bodyLg,
    lineHeight: 26,
    color: colors.muted,
    maxWidth: 340,
  },
  show: {
    minHeight: 44,
    minWidth: 52,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showText: {
    ...bodyStyle,
    color: colors.accent,
    fontWeight: '700',
    fontSize: 14,
  },
  actions: { marginTop: 20, gap: 18 },
  footer: {
    ...bodyStyle,
    textAlign: 'center',
    color: colors.muted,
    fontSize: font.body,
  },
  footerLink: {
    color: colors.accent,
    fontWeight: '700',
  },
  demo: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoText: {
    ...bodyStyle,
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
});
