import { fireEvent, render } from '@testing-library/react-native';

import { PrimaryButton } from './PrimaryButton';

describe('PrimaryButton', () => {
  test('does not fire again while loading (blocks double taps)', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <PrimaryButton label="Save item" onPress={onPress} loading />,
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
