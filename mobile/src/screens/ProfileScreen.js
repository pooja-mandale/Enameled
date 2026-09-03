import React, { useState } from 'react';
import {
    View, StyleSheet, ScrollView, Alert, Switch,
    TouchableOpacity, Image, Platform
} from 'react-native';
import {
    Avatar, Divider, Text, useTheme, TextInput,
    IconButton, Portal, Dialog, Paragraph, Surface,
    ActivityIndicator, Button
} from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { logout, setCredentials, setTheme } from '../redux/slices/authSlice';
import { useUpdateMeMutation, useUpdatePasswordMutation } from '../redux/apis/userApi';
import { LinearGradient } from 'expo-linear-gradient';
import { getServerUrl } from '../utils/config';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeInDown, FadeInUp, ZoomIn, Layout } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ProfileScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const dispatch = useDispatch();
    const insets = useSafeAreaInsets();
    const { user, darkMode, token } = useSelector((state) => state.auth);

    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user?.name || '');
    const [uploading, setUploading] = useState(false);
    const [helpVisible, setHelpVisible] = useState(false);
    const [updateMe, { isLoading: isUpdating }] = useUpdateMeMutation();
    const [updatePassword, { isLoading: isPassUpdating }] = useUpdatePasswordMutation();

    const [passwordVisible, setPasswordVisible] = useState(false);
    const [passwordData, setPasswordData] = useState({ currentPassword: '', password: '', passwordConfirm: '' });
    const [secureEntries, setSecureEntries] = useState({ current: true, new: true, confirm: true });

    const handleGoBack = () => {
        if (navigation && navigation.canGoBack()) {
            navigation.goBack();
        } else {
            const isAdmin = user?.role === 'admin' || user?.email === 'admin@gmail.com';
            if (isAdmin) {
                navigation.navigate('AdminDashboard');
            } else {
                navigation.navigate('MainTabs');
            }
        }
    };

    const handleLogout = () => {
        if (Platform.OS === 'web') {
            if (window.confirm('Logout? Leaving so soon?')) {
                dispatch(logout());
            }
        } else {
            Alert.alert('Logout', 'Leaving so soon?', [
                { text: 'Stay', style: 'cancel' },
                { text: 'Logout', style: 'destructive', onPress: () => dispatch(logout()) },
            ]);
        }
    };

    const resolveImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') return Alert.alert('Permission Denied', 'Allow access to gallery to change photo.');
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true, aspect: [1, 1], quality: 0.5,
        });
        if (!result.canceled) handleImageUpload(result.assets[0]);
    };

    const handleImageUpload = async (imageAsset) => {
        setUploading(true);
        try {
            const formData = new FormData();
            const uri = imageAsset.uri;
            const name = imageAsset.fileName || uri.split('/').pop() || 'profile_image.jpg';
            const type = imageAsset.mimeType || `image/${name.split('.').pop()}`;

            formData.append('avatar', {
                uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
                type,
                name: name
            });
            const result = await updateMe(formData).unwrap();
            dispatch(setCredentials({ user: result.data.user, token }));
        } catch (err) {
            const errMsg = err?.data?.message || err?.message || JSON.stringify(err) || 'Server could not process image.';
            Alert.alert('Upload Error', errMsg);
        } finally { setUploading(false); }
    };

    const handleSaveProfile = async () => {
        if (!editName.trim()) return;
        try {
            const result = await updateMe({ name: editName }).unwrap();
            dispatch(setCredentials({ user: result.data.user, token }));
            setIsEditing(false);
        } catch { Alert.alert('Error', 'Update failed.'); }
    };

    const handleUpdatePassword = async () => {
        const { currentPassword, password, passwordConfirm } = passwordData;
        if (!currentPassword || !password || !passwordConfirm) {
            return Alert.alert('Error', 'Please fill all password fields.');
        }
        if (password !== passwordConfirm) {
            return Alert.alert('Error', 'New passwords do not match.');
        }

        try {
            const payload = {
                passwordCurrent: currentPassword,
                password: password,
                passwordConfirm: passwordConfirm
            };
            console.log('Update Password Payload:', payload);
            await updatePassword(payload).unwrap();

            Alert.alert('Success', 'Password updated successfully!');
            setPasswordVisible(false);
            setPasswordData({ currentPassword: '', password: '', passwordConfirm: '' });
        } catch (err) {
            console.error('Password Update Error:', err);
            const msg = err?.data?.message || 'Failed to update password. Ensure your current password is correct.';
            Alert.alert('Error', msg);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <StatusBar style={darkMode ? 'light' : 'dark'} />

            {/* Header */}
            <Animated.View entering={FadeInUp.duration(500)} style={styles.headerWrapper}>
                <LinearGradient
                    colors={['#4158D0', '#C850C0']}
                    style={[styles.headerGradient, { paddingTop: Math.max(insets.top, 20) }]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                >
                    <View style={styles.topNav}>
                        <TouchableOpacity onPress={handleGoBack} style={styles.navCircle} activeOpacity={0.7}>
                            <IconButton icon="chevron-left" iconColor="#fff" size={26} style={{ margin: 0 }} onPress={handleGoBack} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>My Profile</Text>
                        <TouchableOpacity onPress={handleLogout} style={styles.navCircle} activeOpacity={0.7}>
                            <IconButton icon="logout-variant" iconColor="#fff" size={22} style={{ margin: 0 }} onPress={handleLogout} />
                        </TouchableOpacity>
                    </View>
                </LinearGradient>
            </Animated.View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Avatar */}
                <Animated.View entering={ZoomIn.delay(200)} style={styles.avatarSection}>
                    <View style={styles.avatarWrapper}>
                        <Surface style={[styles.avatarSurface, { borderColor: C.card }]} elevation={6}>
                            {user?.avatar ? (
                                <Image source={{ uri: resolveImageUrl(user.avatar) }} style={styles.profileImg} />
                            ) : (
                                <Avatar.Text size={110} label={user?.name?.[0] || 'U'} style={{ backgroundColor: '#4158D0' }} />
                            )}
                            {uploading && <View style={styles.loaderOverlay}><ActivityIndicator color="#fff" /></View>}
                        </Surface>
                        <TouchableOpacity style={styles.cameraPill} onPress={pickImage}>
                            <IconButton icon="camera-outline" iconColor="#fff" size={18} style={{ margin: 0 }} />
                        </TouchableOpacity>
                    </View>

                    {isEditing ? (
                        <View style={[styles.editContainer, { backgroundColor: C.card }]}>
                            <TextInput
                                value={editName} onChangeText={setEditName}
                                mode="outlined" style={{ backgroundColor: C.card, marginBottom: 10 }}
                                outlineStyle={{ borderRadius: 14 }} label="Full Name"
                                activeOutlineColor={C.primary} outlineColor={C.border}
                            />
                            <View style={styles.editActionRow}>
                                <Button mode="contained" onPress={handleSaveProfile} loading={isUpdating} style={styles.saveBtn}>Save</Button>
                                <Button mode="text" onPress={() => setIsEditing(false)} textColor={C.textSecondary}>Cancel</Button>
                            </View>
                        </View>
                    ) : (
                        <View style={{ alignItems: 'center' }}>
                            <Text style={[styles.userName, { color: C.textPrimary }]}>{user?.name}</Text>
                            <Text style={[styles.userEmail, { color: C.textSecondary }]}>{user?.email}</Text>
                            {user?.isPaid && (
                                <Surface style={[styles.premiumPill, { backgroundColor: '#FFFBEB' }]} elevation={1}>
                                    <IconButton icon="crown" iconColor="#F59E0B" size={14} style={{ margin: 0 }} />
                                    <Text style={styles.premiumLabel}>PLATINUM USER</Text>
                                </Surface>
                            )}
                        </View>
                    )}
                </Animated.View>

                {/* General Settings */}
                <Animated.View entering={FadeInDown.delay(300)} layout={Layout.springify()}>
                    <Text style={[styles.sectionHeading, { color: C.textMuted }]}>GENERAL SETTINGS</Text>
                    <Surface style={[styles.settingsCard, { backgroundColor: C.card }]} elevation={2}>

                        <SettingItem
                            icon="account-edit-outline" title="Edit Profile"
                            subtitle="Name and photo" iconBg={C.iconBg}
                            titleColor={C.textPrimary} subColor={C.textMuted}
                            onPress={() => setIsEditing(true)}
                        />
                        <Divider style={{ backgroundColor: C.divider }} />

                        <SettingItem
                            icon="moon-waning-crescent"
                            title={darkMode ? 'Dark Mode  On' : 'Dark Mode  Off'}
                            subtitle={darkMode ? 'Switch to light appearance' : 'Reduce eye strain'}
                            iconBg={darkMode ? '#1E1B4B' : C.iconBg}
                            titleColor={C.textPrimary} subColor={C.textMuted}
                            right={
                                <Switch
                                    value={darkMode}
                                    onValueChange={() => dispatch(setTheme(!darkMode))}
                                    trackColor={{ false: C.border, true: '#4158D0' }}
                                    thumbColor={darkMode ? '#C850C0' : '#fff'}
                                />
                            }
                        />
                        <Divider style={{ backgroundColor: C.divider }} />

                        <SettingItem
                            icon="lock-reset" title="Change Password"
                            subtitle="Security and privacy" iconBg={C.iconBg}
                            titleColor={C.textPrimary} subColor={C.textMuted}
                            onPress={() => setPasswordVisible(true)}
                            right={<IconButton icon="chevron-right" iconColor={C.textMuted} />}
                        />
                        <Divider style={{ backgroundColor: C.divider }} />

                        <SettingItem
                            icon="history" title="My Activity"
                            subtitle="View your daily progress" iconBg={C.iconBg}
                            titleColor={C.textPrimary} subColor={C.textMuted}
                            onPress={() => navigation.navigate('MyActivity')}
                            right={<IconButton icon="chevron-right" iconColor={C.textMuted} />}
                        />
                        <Divider style={{ backgroundColor: C.divider }} />

                        <SettingItem
                            icon="logout-variant" title="Sign Out"
                            subtitle="Securely exit your account"
                            iconBg="#FFF0F0" titleColor={C.textPrimary}
                            subColor={C.textMuted} onPress={handleLogout}
                            right={<IconButton icon="power" iconColor="#EF4444" />}
                        />
                    </Surface>
                </Animated.View>

                {/* Subscription Card */}
                <Animated.View entering={FadeInDown.delay(500)} layout={Layout.springify()} style={{ marginTop: 22 }}>
                    <LinearGradient
                        colors={user?.isPaid ? ['#10B981', '#059669'] : ['#4158D0', '#C850C0']}
                        style={styles.subCard}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    >
                        <View style={styles.subInfo}>
                            <View>
                                <Text style={styles.subStatus}>Current Status</Text>
                                <Text style={styles.subName}>{user?.isPaid ? 'Platinum Active' : 'Free Plan'}</Text>
                            </View>
                            <IconButton icon="shield-check-outline" iconColor="rgba(255,255,255,0.6)" size={44} />
                        </View>
                        {!user?.isPaid && (
                            <TouchableOpacity style={styles.upgradeAction} onPress={() => navigation.navigate('Subscription')}>
                                <Text style={styles.upgradeText}>🚀 Unlock Full Access</Text>
                                <IconButton icon="arrow-right" iconColor="#4158D0" size={18} />
                            </TouchableOpacity>
                        )}
                    </LinearGradient>
                </Animated.View>

                {/* Footer */}
                <Animated.View entering={FadeInDown.delay(700)} style={styles.footerArea}>
                    <TouchableOpacity onPress={() => setHelpVisible(true)} style={styles.helpLink}>
                        <IconButton icon="help-circle-outline" iconColor={C.textMuted} size={20} />
                        <Text style={[styles.helpText, { color: C.textSecondary }]}>Need Help?</Text>
                    </TouchableOpacity>
                    <Text style={[styles.versionText, { color: C.textMuted }]}>Enamel • Version 1.5.0</Text>
                </Animated.View>
            </ScrollView>

            <Portal>
                <Dialog visible={helpVisible} onDismiss={() => setHelpVisible(false)}
                    style={[styles.dialog, { backgroundColor: C.card }]}>
                    <Dialog.Title style={{ color: C.textPrimary }}>Support Center</Dialog.Title>
                    <Dialog.Content>
                        <Paragraph style={{ color: C.textSecondary }}>
                            If you encounter issues with payments or course access, reach out to support@enamal.app.
                        </Paragraph>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setHelpVisible(false)} textColor={C.primary}>Got it</Button>
                    </Dialog.Actions>
                </Dialog>

                {/* Password Dialog */}
                <Dialog visible={passwordVisible} onDismiss={() => setPasswordVisible(false)}
                    style={[styles.dialog, { backgroundColor: C.card }]}>
                    <Dialog.Title style={{ color: C.textPrimary }}>Change Password</Dialog.Title>
                    <Dialog.Content>
                        <TextInput
                            label="Current Password"
                            value={passwordData.currentPassword}
                            onChangeText={(t) => setPasswordData({ ...passwordData, currentPassword: t })}
                            mode="outlined" style={styles.dialogInput}
                            secureTextEntry={secureEntries.current}
                            right={<TextInput.Icon icon={secureEntries.current ? "eye" : "eye-off"} onPress={() => setSecureEntries({ ...secureEntries, current: !secureEntries.current })} />}
                        />
                        <TextInput
                            label="New Password"
                            value={passwordData.password}
                            onChangeText={(t) => setPasswordData({ ...passwordData, password: t })}
                            mode="outlined" style={styles.dialogInput}
                            secureTextEntry={secureEntries.new}
                            right={<TextInput.Icon icon={secureEntries.new ? "eye" : "eye-off"} onPress={() => setSecureEntries({ ...secureEntries, new: !secureEntries.new })} />}
                        />
                        <TextInput
                            label="Confirm New Password"
                            value={passwordData.passwordConfirm}
                            onChangeText={(t) => setPasswordData({ ...passwordData, passwordConfirm: t })}
                            mode="outlined" style={styles.dialogInput}
                            secureTextEntry={secureEntries.confirm}
                            right={<TextInput.Icon icon={secureEntries.confirm ? "eye" : "eye-off"} onPress={() => setSecureEntries({ ...secureEntries, confirm: !secureEntries.confirm })} />}
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setPasswordVisible(false)} textColor={C.textSecondary}>Cancel</Button>
                        <Button onPress={handleUpdatePassword} loading={isPassUpdating} mode="contained" style={{ borderRadius: 10 }}>Update</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>
        </View>
    );
};

// ─── Setting Row Component ─────────────────────────────────────────────────────
const SettingItem = ({ icon, title, subtitle, onPress, right, iconBg, titleColor, subColor }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.settingItem}>
        <View style={[styles.settingIconBox, { backgroundColor: iconBg || '#EEF2FF' }]}>
            <IconButton icon={icon} iconColor="#4158D0" size={22} style={{ margin: 0 }} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.settingTitle, { color: titleColor }]}>{title}</Text>
            <Text style={[styles.settingSub, { color: subColor }]}>{subtitle}</Text>
        </View>
        {right}
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: { flex: 1 },

    // Header
    headerWrapper: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 },
    headerGradient: { paddingBottom: 24, paddingHorizontal: 20, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
    topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
    navCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 0.5 },

    scrollContent: { paddingHorizontal: 20, paddingTop: 120, paddingBottom: 60 },

    // Avatar section
    avatarSection: { alignItems: 'center', marginBottom: 32 },
    avatarWrapper: { position: 'relative', marginBottom: 16 },
    avatarSurface: { width: 120, height: 120, borderRadius: 60, overflow: 'hidden', borderWidth: 4 },
    profileImg: { width: '100%', height: '100%' },
    cameraPill: {
        position: 'absolute', bottom: 2, right: 2,
        backgroundColor: '#4158D0', borderRadius: 20,
        elevation: 4, borderWidth: 3, borderColor: '#fff',
        width: 38, height: 38, justifyContent: 'center', alignItems: 'center',
    },
    loaderOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },

    userName: { fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
    userEmail: { fontSize: 14, fontWeight: '500', marginBottom: 12 },
    premiumPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    premiumLabel: { fontSize: 10, fontWeight: '900', color: '#B45309', marginRight: 4 },

    editContainer: { width: '100%', padding: 16, borderRadius: 22, marginTop: 8 },
    editActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
    saveBtn: { borderRadius: 12 },

    // Settings card
    sectionHeading: { fontSize: 11, fontWeight: '800', marginLeft: 4, marginBottom: 10, letterSpacing: 1.8 },
    settingsCard: { borderRadius: 24, paddingVertical: 6 },
    settingItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 },
    settingIconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
    settingTitle: { fontSize: 15, fontWeight: '700' },
    settingSub: { fontSize: 12, marginTop: 1 },

    // Subscription card
    subCard: { padding: 22, borderRadius: 28, elevation: 8 },
    subInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    subStatus: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700' },
    subName: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 2 },
    upgradeAction: {
        marginTop: 16, backgroundColor: '#fff', borderRadius: 16,
        flexDirection: 'row', alignItems: 'center', paddingLeft: 16, alignSelf: 'flex-start',
    },
    upgradeText: { color: '#4158D0', fontWeight: '900', fontSize: 13 },

    // Footer
    footerArea: { alignItems: 'center', marginTop: 30 },
    helpLink: { flexDirection: 'row', alignItems: 'center' },
    helpText: { fontWeight: '700', fontSize: 13, marginLeft: -8 },
    versionText: { fontSize: 11, marginTop: 6 },
    dialog: { borderRadius: 22 },
    dialogInput: { marginBottom: 12, backgroundColor: 'transparent' },
});

export default ProfileScreen;