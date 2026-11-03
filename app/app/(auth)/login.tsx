import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { login } from '@/src/api/auth';
import { ApiError } from '@/src/api/errors';
import { USE_MOCK } from '@/src/api/config';
import { useSession } from '@/src/auth/SessionProvider';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { Field } from '@/src/components/Field';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { Screen } from '@/src/components/Screen';
import { DEMO_PASSWORD, DEMO_PHONE } from '@/src/mock/state';
import { colors, font } from '@/src/theme';
import { validatePassword } from '@/src/validation/register';

export default function LoginScreen() {
  const { signIn } = useSession();
  const [identifier, setIdentifier] = useState(USE_MOCK ? DEMO_PHONE : '');
  const [password, setPassword] = useState(USE_MOCK ? DEMO_PASSWORD : '');
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    if (submitting) return;
    const next = {
      identifier: identifier.trim() ? undefined : 'Phone or email is required',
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

  return (
    <Screen scroll>
      <Text style={styles.title}>Farmer inventory</Text>
      <Text style={styles.subtitle}>Sign in with your phone or email.</Text>
      <ErrorBanner message={formError} />
      <Field
        label="Phone or email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={identifier}
        onChangeText={setIdentifier}
        error={errors.identifier}
      />
      <Field
        label="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        error={errors.password}
      />
      <PrimaryButton label="Sign in" onPress={onSubmit} loading={submitting} />
      <Link href="/register" style={styles.link}>
        New member? Register
      </Link>
      {USE_MOCK ? (
        <Text style={styles.hint}>
          Mock demo: {DEMO_PHONE} / {DEMO_PASSWORD}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: font.body, color: colors.muted, marginBottom: 8 },
  link: { color: colors.primary, fontSize: font.body, fontWeight: '700', textAlign: 'center' },
  hint: { fontSize: font.small, color: colors.muted, textAlign: 'center' },
});
