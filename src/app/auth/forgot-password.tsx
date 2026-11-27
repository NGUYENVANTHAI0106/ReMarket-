import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, TextInput, Title } from 'react-native-paper';
import { Link } from 'expo-router';
import { di } from '@/core/di/container';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await di.resetPasswordUseCase.execute(email);
      setMessage('Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể gửi email đặt lại mật khẩu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Title style={styles.title}>Quên mật khẩu</Title>
      <TextInput label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {message ? <HelperText type="info">{message}</HelperText> : null}
      <Button mode="contained" onPress={submit} loading={loading} disabled={loading} style={styles.button}>
        Gửi liên kết
      </Button>
      <Link href="/auth/sign-in" asChild>
        <Button mode="text">Quay lại đăng nhập</Button>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { marginBottom: 20, textAlign: 'center' },
  button: { marginTop: 12 },
});
