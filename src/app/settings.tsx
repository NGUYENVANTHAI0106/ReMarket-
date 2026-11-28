import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, SegmentedButtons, Title } from 'react-native-paper';
import { ThemePreference, useAppearance } from '@/presentation/hooks/useAppearance';

export default function SettingsScreen() {
  const { preference, loadError, setPreference } = useAppearance();
  const [error, setError] = useState('');

  const saveTheme = async (value: string) => {
    setError('');
    try {
      await setPreference(value as ThemePreference);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể lưu cài đặt giao diện');
    }
  };

  return (
    <View style={styles.container}>
      <Title>Giao diện</Title>
      <SegmentedButtons
        value={preference}
        onValueChange={saveTheme}
        buttons={[
          { value: 'system', label: 'Theo hệ thống' },
          { value: 'light', label: 'Sáng' },
          { value: 'dark', label: 'Tối' },
        ]}
      />
      {loadError ? <HelperText type="error">{loadError}</HelperText> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
});
