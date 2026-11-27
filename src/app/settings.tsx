import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedButtons, Title } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');

  useEffect(() => {
    AsyncStorage.getItem('remarket-theme').then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') setTheme(saved);
    });
  }, []);

  const saveTheme = (value: string) => {
    const preference = value as 'system' | 'light' | 'dark';
    setTheme(preference);
    AsyncStorage.setItem('remarket-theme', preference);
  };

  return (
    <View style={styles.container}>
      <Title>Giao diện</Title>
      <SegmentedButtons
        value={theme}
        onValueChange={saveTheme}
        buttons={[
          { value: 'system', label: 'Theo hệ thống' },
          { value: 'light', label: 'Sáng' },
          { value: 'dark', label: 'Tối' },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
});
