import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, SegmentedButtons, Title } from 'react-native-paper';
import { ThemePreference, useAppearance } from '@/presentation/hooks/useAppearance';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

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
    <View style={styles.screen}>
      <MarketplaceHeader />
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignSelf: 'center', flex: 1, gap: 16, maxWidth: 1120, padding: 16, width: '100%' },
});
