import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Button, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { useAuth } from '@/presentation/hooks/useAuth';

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const signOut = async () => {
    await di.signOutUseCase.execute();
    router.replace('/auth/sign-in');
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Title>Hồ sơ</Title>
      {user ? <Title>{user.displayName || user.email}</Title> : null}
      <Button mode="outlined" onPress={signOut}>Đăng xuất</Button>
    </View>
  );
}
