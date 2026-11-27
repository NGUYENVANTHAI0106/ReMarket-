import { View, StyleSheet } from 'react-native';
import { TextInput, Button, Title, HelperText } from 'react-native-paper';
import { useState } from 'react';
import { useRouter, Link } from 'expo-router';
import { di } from '@/core/di/container';

export default function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  const handleSignUp = async () => {
    if (!email.trim() || !password || !displayName.trim()) {
      setError('Vui lòng điền đầy đủ các trường.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const result = await di.signUpUseCase.execute(email, password, displayName);
      if (result.requiresEmailConfirmation) {
        setError('Tài khoản đã được tạo nhưng Supabase chưa cấp phiên đăng nhập. Hãy thử đăng nhập; nếu vẫn không được, liên hệ hỗ trợ.');
      } else {
        router.replace('/(tabs)/home');
      }
    } catch (caught) {
      setError(getSignUpErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Title style={styles.title}>Tạo tài khoản</Title>
      <TextInput
        label="Tên hiển thị"
        value={displayName}
        onChangeText={setDisplayName}
        style={styles.input}
      />
      <TextInput
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      <TextInput
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {success ? <HelperText type="info">{success}</HelperText> : null}
      <Button
        mode="contained"
        onPress={handleSignUp}
        loading={loading}
        disabled={loading}
        style={styles.button}
      >
        Đăng ký
      </Button>
      <Link href="/auth/sign-in" asChild>
        <Button mode="text">Bạn đã có tài khoản? Đăng nhập</Button>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    marginBottom: 12,
  },
  button: {
    marginTop: 12,
  },
});

function getSignUpErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  const normalized = message.toLowerCase();

  if (message === 'VALIDATION_ERROR') return 'Kiểm tra email hợp lệ, tên hiển thị và mật khẩu tối thiểu 8 ký tự.';
  if (normalized.includes('failed to fetch') || normalized.includes('network request failed') || normalized.includes('networkerror')) {
    return 'Không kết nối được Supabase. Kiểm tra mạng, URL dự án và cấu hình Auth.';
  }
  if (normalized.includes('email address') && normalized.includes('invalid')) {
    return 'Địa chỉ email không hợp lệ. Hãy kiểm tra lại định dạng email.';
  }
  if (normalized.includes('user already registered') || normalized.includes('user_already_exists')) {
    return 'Không thể hoàn tất đăng ký. Nếu đã có tài khoản, hãy đăng nhập hoặc dùng chức năng quên mật khẩu.';
  }
  if (normalized.includes('weak_password') || normalized.includes('password should be')) {
    return 'Mật khẩu chưa đạt yêu cầu của Supabase. Hãy dùng mật khẩu dài hơn.';
  }
  if (normalized.includes('database error saving new user')) {
    return 'Supabase không tạo được hồ sơ tài khoản. Kiểm tra migration và trigger handle_new_user đã được áp dụng.';
  }
  if (normalized.includes('email rate limit') || normalized.includes('rate limit')) {
    return 'Supabase đang giới hạn yêu cầu đăng ký. Dừng thử liên tục, chờ vài phút rồi thử lại.';
  }
  return message || 'Không thể tạo tài khoản. Vui lòng thử lại.';
}
