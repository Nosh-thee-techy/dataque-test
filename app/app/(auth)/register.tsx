import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { register } from '@/src/api/auth';
import { ApiError } from '@/src/api/errors';
import { listCounties, listSubCounties, listWards } from '@/src/api/lookups';
import { useSession } from '@/src/auth/SessionProvider';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { Field } from '@/src/components/Field';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { Screen } from '@/src/components/Screen';
import { SelectField } from '@/src/components/SelectField';
import { bodyStyle, colors, font, headingStyle } from '@/src/theme';
import { hasErrors, validateRegister, type FieldErrors, type RegisterFields } from '@/src/validation/register';

const empty: RegisterFields = {
  full_name: '',
  national_id: '',
  phone: '',
  county_id: '',
  sub_county_id: '',
  ward_id: '',
  password: '',
};

export default function RegisterScreen() {
  const { signIn } = useSession();
  const [fields, setFields] = useState(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const counties = useQuery({ queryKey: ['counties'], queryFn: listCounties });
  const subCounties = useQuery({
    queryKey: ['sub-counties', fields.county_id],
    queryFn: () => listSubCounties(fields.county_id),
    enabled: !!fields.county_id,
  });
  const wards = useQuery({
    queryKey: ['wards', fields.sub_county_id],
    queryFn: () => listWards(fields.sub_county_id),
    enabled: !!fields.sub_county_id,
  });

  function patch(next: Partial<RegisterFields>) {
    setFields((current) => ({ ...current, ...next }));
  }

  async function onSubmit() {
    if (submitting) return;
    const nextErrors = validateRegister(fields);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await register({
        full_name: fields.full_name.trim(),
        national_id: fields.national_id.trim(),
        phone: fields.phone.trim(),
        password: fields.password,
        ward_id: fields.ward_id,
      });
      signIn();
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(err.details);
      }
      setFormError(err instanceof ApiError ? err.message : 'Could not register. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll>
      <Text style={styles.title}>Join the co-op</Text>
      <Text style={styles.subtitle}>Register once. Then you can record what you grow.</Text>
      <ErrorBanner message={formError} />

      <Text style={styles.section}>About you</Text>
      <Field
        label="Full name"
        value={fields.full_name}
        onChangeText={(full_name) => patch({ full_name })}
        error={errors.full_name}
      />
      <Field
        label="National ID"
        keyboardType="number-pad"
        value={fields.national_id}
        onChangeText={(national_id) => patch({ national_id })}
        error={errors.national_id}
      />
      <Field
        label="Phone"
        keyboardType="phone-pad"
        placeholder="2547XXXXXXXX"
        value={fields.phone}
        onChangeText={(phone) => patch({ phone })}
        error={errors.phone}
      />

      <Text style={styles.section}>Where you farm</Text>
      <SelectField
        label="County"
        value={fields.county_id}
        options={counties.data ?? []}
        error={errors.county_id}
        onChange={(county_id) => patch({ county_id, sub_county_id: '', ward_id: '' })}
      />
      <SelectField
        label="Sub-county"
        value={fields.sub_county_id}
        options={subCounties.data ?? []}
        error={errors.sub_county_id}
        disabled={!fields.county_id}
        onChange={(sub_county_id) => patch({ sub_county_id, ward_id: '' })}
      />
      <SelectField
        label="Ward"
        value={fields.ward_id}
        options={wards.data ?? []}
        error={errors.ward_id}
        disabled={!fields.sub_county_id}
        onChange={(ward_id) => patch({ ward_id })}
      />

      <Text style={styles.section}>Sign-in details</Text>
      <Field
        label="Password"
        secureTextEntry
        value={fields.password}
        onChangeText={(password) => patch({ password })}
        error={errors.password}
      />
      <View style={{ height: 4 }} />
      <PrimaryButton label="Create account" onPress={onSubmit} loading={submitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...headingStyle, fontSize: 32, letterSpacing: -0.6, lineHeight: 38 },
  subtitle: { ...bodyStyle, fontSize: font.bodyLg, lineHeight: 26, color: colors.muted, marginBottom: 8 },
  section: {
    ...headingStyle,
    fontSize: 15,
    color: colors.primary,
    marginTop: 8,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
