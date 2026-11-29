import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Avatar,
  Button,
  Chip,
  Dialog,
  Divider,
  HelperText,
  List,
  Portal,
  Text,
  TextInput,
  Title,
} from 'react-native-paper';
import { di } from '@/core/di/container';
import { SellerRevenue } from '@/domain/request/entities/SellerRevenue';
import { SellerRevenueCard } from '@/presentation/components/SellerRevenueCard';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

type AvatarSelection = {
  uri: string;
  mimeType?: string;
  fileName?: string;
  fileSize?: number;
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, signOut, refreshUser } = useAuth();
  const [avatarUri, setAvatarUri] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [profileError, setProfileError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<AvatarSelection | null>(null);
  const [revenue, setRevenue] = useState<SellerRevenue | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState('');

  useEffect(() => {
    setDisplayName(user?.displayName ?? '');
    setPhone(user?.phone ?? '');
    setAvatar(null);
    setAvatarError('');
    if (!user?.avatarUrl) {
      setAvatarUri('');
      return;
    }

    let active = true;
    di.authRepository.getAvatarUrl(user.avatarUrl)
      .then((url) => { if (active) setAvatarUri(url); })
      .catch((caught) => { if (active) setAvatarError(caught instanceof Error ? caught.message : 'Không thể tải ảnh đại diện'); });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setRevenue(null);
      setRevenueLoading(false);
      return () => { active = false; };
    }

    setRevenueLoading(true);
    setRevenueError('');
    di.getSellerRevenueUseCase.execute()
      .then((summary) => { if (active) setRevenue(summary); })
      .catch((caught) => {
        if (active) setRevenueError(caught instanceof Error ? caught.message : 'Không thể tải doanh thu');
      })
      .finally(() => { if (active) setRevenueLoading(false); });
    return () => { active = false; };
  }, [user]);

  const pickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const mimeType = getImageMimeType(asset.mimeType, asset.fileName, asset.uri);
      if (!mimeType || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
        setProfileError('Ảnh đại diện chỉ hỗ trợ JPEG, PNG hoặc WebP.');
        return;
      }
      if ((asset.fileSize ?? 0) > 5 * 1024 * 1024) {
        setProfileError('Ảnh đại diện không được vượt quá 5 MB.');
        return;
      }
      setProfileError('');
      setAvatar({ uri: asset.uri, mimeType, fileName: asset.fileName ?? undefined, fileSize: asset.fileSize });
    } catch (caught) {
      setProfileError(caught instanceof Error ? caught.message : 'Không thể chọn ảnh đại diện');
    }
  };

  const saveProfile = async () => {
    if (!displayName.trim()) {
      setProfileError('Tên hiển thị không được để trống.');
      return;
    }
    setSaving(true);
    setProfileError('');
    try {
      const avatarPath = avatar ? await di.authRepository.uploadAvatar(avatar) : undefined;
      await di.authRepository.updateProfile({
        displayName: displayName.trim(),
        phone: phone.trim(),
        avatarPath,
      });
      await refreshUser();
      setEditOpen(false);
    } catch (caught) {
      setProfileError(caught instanceof Error ? caught.message : 'Không thể cập nhật hồ sơ');
    } finally {
      setSaving(false);
    }
  };

  const confirmSignOut = async () => {
    setProfileError('');
    try {
      await signOut();
      setSignOutOpen(false);
      router.replace('/auth/sign-in');
    } catch (caught) {
      setProfileError(caught instanceof Error ? caught.message : 'Không thể đăng xuất');
      setSignOutOpen(false);
    }
  };

  if (authLoading) {
    return <View style={styles.center}><ActivityIndicator /></View>;
  }

  if (!user) {
    return (
      <View style={styles.guest}>
        <Avatar.Text size={88} label="R" />
        <Title>Hồ sơ ReMarket</Title>
        <Text>Đăng nhập để quản lý hồ sơ, tin đăng, đơn mua và yêu thích.</Text>
        <Button mode="contained" onPress={() => router.push('/auth/sign-in')}>Đăng nhập</Button>
        <Button mode="text" onPress={() => router.push('/auth/sign-up')}>Tạo tài khoản</Button>
      </View>
    );
  }

  const initials = (user.displayName || user.email).trim().slice(0, 1).toUpperCase() || 'U';
  return (
    <>
      <MarketplaceHeader />
      <ScrollView contentContainerStyle={styles.container}>
        <SellerRevenueCard revenue={revenue} loading={revenueLoading} error={revenueError} />
        <View style={styles.header}>
          {avatarUri
            ? <Avatar.Image size={88} source={{ uri: avatarUri }} />
            : <Avatar.Text size={88} label={initials} />}
          <View style={styles.identity}>
            <Title>{user.displayName || 'Thành viên ReMarket'}</Title>
            <Text>{user.email}</Text>
            <Chip compact style={styles.roleChip}>{user.role === 'admin' ? 'Admin' : 'Thành viên'}</Chip>
          </View>
        </View>
        {avatarError ? <HelperText type="error">{avatarError}</HelperText> : null}
        <Button mode="outlined" icon="account-edit" onPress={() => {
          setProfileError('');
          setEditOpen(true);
        }}>Chỉnh sửa hồ sơ</Button>

        <View style={styles.details}>
          <Text variant="labelLarge">Thông tin tài khoản</Text>
          <Text>Tên hiển thị: {user.displayName || 'Chưa cập nhật'}</Text>
          <Text>Email: {user.email}</Text>
          <Text>Số điện thoại: {user.phone || 'Chưa cập nhật'}</Text>
          <Text>Vai trò: {user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</Text>
        </View>

        <Divider />
        <List.Item title="Tin đăng của tôi" description="Quản lý, chỉnh sửa tin đã đăng" left={(props) => <List.Icon {...props} icon="tag-multiple-outline" />} right={(props) => <List.Icon {...props} icon="chevron-right" />} onPress={() => router.push('/my-listings')} />
        <List.Item title="Đơn mua & yêu cầu mua hàng" description="Theo dõi giao dịch và yêu cầu" left={(props) => <List.Icon {...props} icon="receipt-text-outline" />} right={(props) => <List.Icon {...props} icon="chevron-right" />} onPress={() => router.push('/requests')} />
        <List.Item title="Cài đặt giao diện" description="Sáng, tối hoặc theo hệ thống" left={(props) => <List.Icon {...props} icon="theme-light-dark" />} right={(props) => <List.Icon {...props} icon="chevron-right" />} onPress={() => router.push('/settings')} />
        {user.role === 'admin' ? (
          <List.Item title="Bảng điều khiển Quản trị" description="Kiểm duyệt tin đăng" left={(props) => <List.Icon {...props} icon="shield-account-outline" />} right={(props) => <List.Icon {...props} icon="chevron-right" />} onPress={() => router.push('/admin')} />
        ) : null}
        <Divider />
        <List.Item title="Đăng xuất" titleStyle={styles.signOutText} left={(props) => <List.Icon {...props} color="#b3261e" icon="logout" />} onPress={() => setSignOutOpen(true)} />
        {profileError ? <HelperText type="error">{profileError}</HelperText> : null}
      </ScrollView>

      <Portal>
        <Dialog visible={editOpen} onDismiss={() => setEditOpen(false)}>
          <Dialog.Title>Chỉnh sửa hồ sơ</Dialog.Title>
          <Dialog.Content>
            <View style={styles.editAvatar}>
              {avatar
                ? <Image source={{ uri: avatar.uri }} style={styles.preview} />
                : avatarUri
                  ? <Avatar.Image size={72} source={{ uri: avatarUri }} />
                  : <Avatar.Text size={72} label={initials} />}
              <Button mode="outlined" onPress={pickAvatar}>Đổi ảnh đại diện</Button>
            </View>
            <TextInput label="Tên hiển thị" value={displayName} onChangeText={setDisplayName} maxLength={80} />
            <TextInput label="Số điện thoại" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            {profileError ? <HelperText type="error">{profileError}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditOpen(false)} disabled={saving}>Hủy</Button>
            <Button onPress={saveProfile} loading={saving} disabled={saving}>Lưu</Button>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={signOutOpen} onDismiss={() => setSignOutOpen(false)}>
          <Dialog.Title>Đăng xuất?</Dialog.Title>
          <Dialog.Content><Text>Bạn có chắc muốn đăng xuất khỏi ReMarket không?</Text></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSignOutOpen(false)}>Hủy</Button>
            <Button onPress={confirmSignOut}>Đăng xuất</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

function getImageMimeType(mimeType?: string | null, fileName?: string | null, uri?: string): string | undefined {
  if (mimeType) return mimeType.toLowerCase();
  const extension = (fileName || uri || '').split('?')[0].split('.').pop()?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  return undefined;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  guest: { alignItems: 'center', flex: 1, gap: 16, justifyContent: 'center', padding: 24 },
  container: { alignSelf: 'center', gap: 12, maxWidth: 1120, padding: 16, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', gap: 16, paddingVertical: 8 },
  identity: { flex: 1, gap: 4 },
  roleChip: { alignSelf: 'flex-start', marginTop: 4 },
  details: { gap: 8, paddingVertical: 8 },
  signOutText: { color: '#b3261e' },
  editAvatar: { alignItems: 'center', gap: 12, marginBottom: 16 },
  preview: { borderRadius: 36, height: 72, width: 72 },
});
