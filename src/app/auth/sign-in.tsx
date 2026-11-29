import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { TextInput, Button, Title, HelperText, Text, useTheme } from 'react-native-paper';
import { useState } from 'react';
import { useRouter, Link } from 'expo-router';
import { di } from '@/core/di/container';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;

  const handleSignIn = async () => {
    if (!email || !password) {
      setError('Please fill all fields');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await di.signInUseCase.execute(email, password);
      router.replace('/(tabs)/home');
    } catch (e: any) {
      setError(e.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      {desktop ? (
        <View style={[styles.brandPanel, { backgroundColor: '#151A63' }]}>
          <View style={styles.brandLogo}><Text style={styles.brandMark}>R</Text></View>
          <Text variant="headlineLarge" style={styles.brandTitle}>Gia nhập cộng đồng ReMarket.</Text>
          <Text style={styles.brandCopy}>Mua bán đồ cũ thông minh và an toàn giữa người dùng.</Text>
        </View>
      ) : null}
      <View style={[styles.formPanel, !desktop && styles.mobilePanel]}>
      <View style={styles.form}>
      <Title style={styles.title}>Đăng nhập</Title>
      <TextInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        style={styles.input}
      />
      <TextInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        mode="contained"
        onPress={handleSignIn}
        loading={loading}
        style={styles.button}
      >
        Sign In
      </Button>
      <Link href="/auth/sign-up" asChild>
        <Button mode="text">Chưa có tài khoản? Tạo tài khoản</Button>
      </Link>
      <Link href="/auth/forgot-password" asChild>
        <Button mode="text">Quên mật khẩu</Button>
      </Link>
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row' },
  brandPanel: { flex: 1, justifyContent: 'center', paddingHorizontal: '10%' },
  brandLogo: { alignItems: 'center', backgroundColor: '#4F46E5', borderRadius: 14, height: 48, justifyContent: 'center', marginBottom: 24, width: 48 },
  brandMark: { color: '#FFFFFF', fontSize: 26, fontWeight: '900' },
  brandTitle: { color: '#FFFFFF', fontWeight: '800', maxWidth: 520 },
  brandCopy: { color: '#CBD5E1', fontSize: 16, lineHeight: 24, marginTop: 12, maxWidth: 480 },
  formPanel: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 32 },
  mobilePanel: { flex: 1 },
  form: { maxWidth: 420, width: '100%' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
  input: { marginBottom: 12 },
  button: { marginTop: 12 },
});
