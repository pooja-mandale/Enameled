import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Switch, TouchableOpacity, Image, ActionSheetIOS, Platform } from 'react-native';
import { Button, Avatar, Title, Caption, List, Divider, Text, TouchableRipple, useTheme, TextInput, IconButton, Portal, Dialog, Paragraph, Surface, ActivityIndicator } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { logout, setCredentials, setTheme } from '../redux/slices/authSlice';
import { useUpdateMeMutation } from '../redux/apis/userApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';
import * as ImagePicker from 'expo-image-picker';

const ProfileScreen = ({ navigation }) => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const { user, darkMode, token } = useSelector((state) => state.auth);

    // States
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user?.name || '');
    const [uploading, setUploading] = useState(false);
    const [helpVisible, setHelpVisible] = useState(false);

    const [updateMe, { isLoading: isUpdating }] = useUpdateMeMutation();

    const handleLogout = () => {
        Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Logout",
                    style: "destructive",
                    onPress: () => {
                        dispatch(logout());
                        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                    }
                }
            ]
        );
    };

    const toggleTheme = () => {
        dispatch(setTheme(!darkMode));
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to make this work!');
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!result.canceled) {
            handleImageUpload(result.assets[0]);
        }
    };

    const handleImageUpload = async (imageAsset) => {
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('avatar', {
                uri: imageAsset.uri,
                type: 'image/jpeg',
                name: 'profile.jpg',
            });

            const result = await updateMe(formData).unwrap();
            dispatch(setCredentials({ user: result.data.user, token: token }));
            Alert.alert("Success", "Profile picture updated!");
        } catch (err) {
            console.error("Upload failed details:", JSON.stringify(err));
            Alert.alert("Error", "Failed to upload image. Please try again.");
        } finally {
            setUploading(false);
        }
    };

    const handleSaveProfile = async () => {
        if (!editName.trim()) return;
        try {
            const result = await updateMe({ name: editName }).unwrap();
            dispatch(setCredentials({ user: result.data.user, token: token }));
            setIsEditing(false);
            Alert.alert("Success", "Profile updated!");
        } catch (err) {
            console.error("Update failed", err);
            Alert.alert("Error", "Failed to update profile.");
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <View style={styles.headerContainer}>
                <LinearGradient
                    colors={['#007BFF', '#0056b3']}
                    style={styles.gradientHeader}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <View style={styles.topBar}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIconCircle}>
                            <IconButton icon="arrow-left" iconColor="#fff" size={24} style={{ margin: 0 }} />
                        </TouchableOpacity>
                        <Text style={styles.immersiveTitle}>My Profile</Text>
                        <TouchableOpacity onPress={handleLogout} style={styles.headerIconCircle}>
                            <IconButton icon="logout" iconColor="#fff" size={24} style={{ margin: 0 }} />
                        </TouchableOpacity>
                    </View>
                </LinearGradient>
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={{ paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Profile Avatar Section (Overlapping Header) */}
                <View style={styles.avatarOverlapSection}>
                    <View style={styles.avatarWrapper}>
                        <Surface style={styles.avatarMain} elevation={8}>
                            {user?.avatar ? (
                                <Image source={{ uri: user.avatar }} style={styles.profileImg} />
                            ) : (
                                <Avatar.Text
                                    size={110}
                                    label={user?.name ? user.name.substring(0, 2).toUpperCase() : "U"}
                                    style={{ backgroundColor: '#007BFF' }}
                                    color="#fff"
                                />
                            )}
                            {uploading && (
                                <View style={styles.uploadOverlay}>
                                    <ActivityIndicator color="#fff" />
                                </View>
                            )}
                        </Surface>
                        <TouchableOpacity style={styles.cameraBtn} onPress={pickImage} disabled={uploading}>
                            <IconButton icon="camera" iconColor="#fff" size={20} />
                        </TouchableOpacity>
                    </View>

                    {isEditing ? (
                        <View style={styles.editForm}>
                            <TextInput
                                value={editName}
                                onChangeText={setEditName}
                                mode="outlined"
                                style={styles.editInput}
                                outlineColor="#007BFF"
                                activeOutlineColor="#007BFF"
                                label="Display Name"
                            />
                            <View style={styles.editActions}>
                                <TouchableOpacity style={styles.mainUpdateBtn} onPress={handleSaveProfile} disabled={isUpdating}>
                                    <LinearGradient colors={['#007BFF', '#0056b3']} style={styles.btnGradient}>
                                        {isUpdating ? <ActivityIndicator color="#fff" /> : <Text style={styles.updateBtnText}>Save Changes</Text>}
                                    </LinearGradient>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setIsEditing(false)} style={styles.cancelBtnText}>
                                    <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : (
                        <View style={styles.userNameContainer}>
                            <Text style={[styles.name, { color: theme.colors.onSurface }]}>{user?.name}</Text>
                            <Text style={styles.email}>{user?.email}</Text>
                            {user?.isPaid && (
                                <Surface style={styles.premiumBadge} elevation={0}>
                                    <IconButton icon="crown" iconColor="#FFD700" size={14} style={{ margin: 0 }} />
                                    <Text style={styles.premiumText}>PLATINUM MEMBER</Text>
                                </Surface>
                            )}
                        </View>
                    )}
                </View>

                {/* Account Settings */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>ACCOUNT SETTINGS</Text>
                    <Surface style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
                        <List.Item
                            title="Edit Name"
                            description="Change your display name"
                            left={props => <List.Icon {...props} icon="account-edit-outline" color={theme.colors.primary} />}
                            right={props => <List.Icon {...props} icon="chevron-right" />}
                            onPress={() => setIsEditing(true)}
                        />
                        <Divider style={styles.divider} />
                        <List.Item
                            title="Email Address"
                            description={user?.email}
                            left={props => <List.Icon {...props} icon="email-outline" color={theme.colors.primary} />}
                        />
                        <Divider style={styles.divider} />
                        <List.Item
                            title="Phone Number"
                            description={user?.phoneNumber || "Not provided"}
                            left={props => <List.Icon {...props} icon="phone-outline" color={theme.colors.primary} />}
                        />
                    </Surface>
                </View>

                {/* Preferences */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>PREFERENCES</Text>
                    <Surface style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
                        <List.Item
                            title="Dark Theme"
                            description="Toggle app appearance"
                            left={props => <List.Icon {...props} icon="moon-waning-crescent" color={theme.colors.primary} />}
                            right={() => <Switch value={darkMode} onValueChange={toggleTheme} color={theme.colors.primary} />}
                        />
                        <Divider style={styles.divider} />
                        <List.Item
                            title="Help Center"
                            description="FAQs and common questions"
                            left={props => <List.Icon {...props} icon="help-circle-outline" color={theme.colors.primary} />}
                            onPress={() => setHelpVisible(true)}
                        />
                    </Surface>
                </View>

                {/* Subscription Status */}
                <View style={[styles.section]}>
                    <LinearGradient
                        colors={user?.isPaid ? ['#28A745', '#218838'] : ['#6c757d', '#495057']}
                        style={styles.subCard}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.subContent}>
                            <View>
                                <Text style={styles.subLabel}>Current Plan</Text>
                                <Text style={styles.subValue}>{user?.isPaid ? "Platinum Access" : "Standard Student"}</Text>
                            </View>
                            <IconButton icon="shield-check" iconColor="#fff" size={40} />
                        </View>
                        {!user?.isPaid && (
                            <Button
                                mode="contained"
                                style={styles.upgradeBtn}
                                buttonColor="#fff"
                                textColor="#007BFF"
                                onPress={() => navigation.navigate('Subscription')}
                            >
                                Get Platinum
                            </Button>
                        )}
                    </LinearGradient>
                </View>

                <Text style={styles.version}>Enamal App Version 1.5.0</Text>
            </ScrollView>

            <Portal>
                <Dialog visible={helpVisible} onDismiss={() => setHelpVisible(false)} style={{ backgroundColor: theme.colors.surface, borderRadius: 20 }}>
                    <Dialog.Title style={{ color: theme.colors.primary }}>Help Center</Dialog.Title>
                    <Dialog.Content>
                        <Paragraph>If you have any issues with your profile or subscription, please contact us via the sidebar. We are here to help!</Paragraph>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setHelpVisible(false)}>Got it</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerContainer: {
        height: 180,
    },
    gradientHeader: {
        flex: 1,
        paddingTop: Platform.OS === 'ios' ? 50 : 30,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 35,
        borderBottomRightRadius: 35,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    headerIconCircle: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    immersiveTitle: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    scrollView: {
        flex: 1,
        marginTop: -60,
    },
    avatarOverlapSection: {
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: 15,
    },
    avatarMain: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 5,
        borderColor: '#fff',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
    },
    profileImg: {
        width: '100%',
        height: '100%',
    },
    uploadOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cameraBtn: {
        position: 'absolute',
        bottom: 5,
        right: 0,
        backgroundColor: '#007BFF',
        borderRadius: 20,
        width: 38,
        height: 38,
        borderWidth: 3,
        borderColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
    },
    userNameContainer: {
        alignItems: 'center',
    },
    name: {
        fontSize: 26,
        fontWeight: '900',
        marginBottom: 4,
        letterSpacing: -0.5,
    },
    email: {
        fontSize: 14,
        color: '#666',
        marginBottom: 12,
    },
    premiumBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF8E1',
        paddingHorizontal: 15,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#FFE082',
    },
    premiumText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#FF8F00',
        letterSpacing: 0.8,
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 30,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 12,
        marginLeft: 5,
        letterSpacing: 1.5,
        opacity: 0.7,
    },
    settingsCard: {
        borderRadius: 25,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    divider: {
        marginHorizontal: 20,
        height: 0.8,
        backgroundColor: '#F0F0F0',
    },
    editForm: {
        width: '100%',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 25,
        elevation: 4,
    },
    editInput: {
        width: '100%',
        backgroundColor: '#fff',
        marginBottom: 15,
    },
    editActions: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        justifyContent: 'space-between',
    },
    mainUpdateBtn: {
        flex: 1,
        height: 50,
        borderRadius: 15,
        overflow: 'hidden',
        marginRight: 15,
    },
    btnGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    updateBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    cancelBtnText: {
        paddingHorizontal: 15,
    },
    subCard: {
        padding: 25,
        borderRadius: 30,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    subContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    subLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 13,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    subValue: {
        color: '#fff',
        fontSize: 22,
        fontWeight: '900',
    },
    upgradeBtn: {
        marginTop: 20,
        borderRadius: 20,
        height: 48,
    },
    version: {
        textAlign: 'center',
        opacity: 0.4,
        fontSize: 12,
        marginTop: 10,
        marginBottom: 40,
    }
});

export default ProfileScreen;
