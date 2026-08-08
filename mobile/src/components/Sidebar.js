import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Dimensions, Image, ScrollView, Modal, TouchableWithoutFeedback, Share, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, IconButton, Divider, useTheme, Avatar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useSelector, useDispatch } from 'react-redux';
import { logout, setTheme, setSidebarOpen } from '../redux/slices/authSlice';

const { width, height } = Dimensions.get('window');

const Sidebar = ({ visible, onClose }) => {
    const theme = useTheme();
    const navigation = useNavigation();
    const dispatch = useDispatch();
    const { user, darkMode, sidebarOpen } = useSelector((state) => state.auth);
    const slideAnim = useRef(new Animated.Value(-width * 0.8)).current;

    // Calculate days to exam (Target: May 1st, 2026)
    const targetDate = new Date('2026-05-01');
    const today = new Date();
    const diffTime = Math.max(0, targetDate - today);
    const daysToExam = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    useEffect(() => {
        if (sidebarOpen) {
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: -width * 0.8,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [sidebarOpen]);

    const handleClose = () => {
        dispatch(setSidebarOpen(false));
    };

    const handleLogout = () => {
        if (Platform.OS === 'web') {
            const confirmed = window.confirm("Are you sure you want to logout?");
            if (confirmed) {
                dispatch(logout());
                handleClose();
            }
        } else {
            Alert.alert(
                "Logout",
                "Are you sure you want to logout?",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Logout", style: "destructive", onPress: () => {
                            dispatch(logout());
                            handleClose();
                        }
                    }
                ]
            );
        }
    };

    const toggleNightMode = () => {
        dispatch(setTheme(!darkMode));
    };

    const handleInvite = async () => {
        try {
            await Share.share({
                message: 'Check out the Enamel Education App! Learn smart and grow fast. Download now at: https://enamel.app',
            });
        } catch (error) {
            alert(error.message);
        }
    };

    const MenuItem = ({ icon, label, onPress, color }) => (
        <TouchableOpacity style={styles.menuItem} onPress={onPress}>
            <IconButton icon={icon} iconColor={color || (darkMode ? '#fff' : '#555')} size={24} style={styles.menuIcon} />
            <Text style={[styles.menuLabel, { color: darkMode ? '#fff' : '#444' }]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <Modal
            transparent
            visible={sidebarOpen}
            onRequestClose={handleClose}
            animationType="none"
        >
            <View style={styles.overlay}>
                <TouchableWithoutFeedback onPress={handleClose}>
                    <View style={styles.backdrop} />
                </TouchableWithoutFeedback>

                <Animated.View style={[
                    styles.drawer,
                    {
                        transform: [{ translateX: slideAnim }],
                        backgroundColor: darkMode ? '#000' : '#fff'
                    }
                ]}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        {/* Removed Profile Header */}

                        {/* Exam Countdown Section */}
                        <TouchableOpacity style={[styles.streakBox, { backgroundColor: darkMode ? '#1A1A1A' : '#f8f9fa', borderColor: darkMode ? '#333' : '#eee' }]} onPress={() => { }}>
                            <Surface style={[styles.calendarIconContainer, { borderColor: darkMode ? '#fff' : '#333', backgroundColor: darkMode ? '#000' : '#fff' }]}>
                                <View style={[styles.calendarHeader, { backgroundColor: darkMode ? '#fff' : '#333', borderColor: darkMode ? '#fff' : '#333' }]} />
                                <View style={styles.calendarBody}>
                                    <Text style={[styles.streakValue, { color: darkMode ? '#fff' : '#000' }]}>{daysToExam}</Text>
                                </View>
                            </Surface>
                            <Text style={[styles.streakLabel, { color: darkMode ? '#fff' : '#333' }]}>Days To Exam</Text>
                        </TouchableOpacity>

                        {/* Menu Items */}
                        <MenuItem icon="crown" label="Go Premium" color="#FFD700" onPress={() => { handleClose(); navigation.navigate('Subscription'); }} />
                        <MenuItem icon="calendar-question" label="Daily Practice Questions" color="#FF7A00" onPress={() => { handleClose(); navigation.navigate('Attendance'); }} />
                        <MenuItem icon="coffee" label="Chill Corner" onPress={() => { handleClose(); navigation.navigate('MainTabs', { screen: 'ChillCorner' }); }} />

                        <Divider style={[styles.divider, { backgroundColor: darkMode ? '#333' : '#eee' }]} />
                        <Text style={[styles.sectionHeader, { color: darkMode ? '#777' : '#999' }]}>Actions</Text>

                        <MenuItem icon="message-outline" label="Contact Us" onPress={() => { handleClose(); navigation.navigate('ContactUs'); }} />
                        <MenuItem icon="information-outline" label="About Us" onPress={() => { handleClose(); navigation.navigate('AboutUs'); }} />
                        <MenuItem icon="chart-timeline-variant" label="My Activity" onPress={() => { handleClose(); navigation.navigate('MyActivity'); }} />
                        <MenuItem icon="share-variant-outline" label="Invite & Get Premium" onPress={handleInvite} />
                        <MenuItem
                            icon={darkMode ? "weather-sunny" : "weather-night"}
                            label={darkMode ? "Light Mode" : "Night Mode"}
                            onPress={toggleNightMode}
                        />
                        <MenuItem icon="shield-check-outline" label="Privacy Policy" onPress={() => { handleClose(); navigation.navigate('PrivacyPolicy'); }} />
                        <MenuItem icon="logout" label="Logout" color="#F44336" onPress={handleLogout} />
                    </ScrollView>
                </Animated.View>
            </View>
        </Modal>
    );
};

// Surface locally since we can't import Surface from react-native-paper in the component definition block without potential issues if not defined
const Surface = ({ children, style }) => (
    <View style={[styles.surface, style]}>{children}</View>
);

const styles = StyleSheet.create({
    overlay: { flex: 1, flexDirection: 'row' },
    backdrop: { position: 'absolute', width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)' },
    drawer: {
        width: width * 0.8,
        height: '100%',
        paddingTop: 50,
        elevation: 16,
        shadowColor: '#000',
        shadowOffset: { width: 5, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    header: { paddingHorizontal: 20, marginBottom: 20 },
    profileRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    avatar: { backgroundColor: 'rgba(255,255,255,0.1)' },
    editBtn: { margin: 0 },
    userName: { fontSize: 20, fontWeight: 'bold', marginTop: 10 },
    streakBox: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 15,
        marginVertical: 10,
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
    },
    calendarIconContainer: {
        width: 50,
        height: 50,
        borderRadius: 8,
        borderWidth: 1.5,
        overflow: 'hidden',
    },
    calendarHeader: { height: 12, borderBottomWidth: 1 },
    calendarBody: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    streakValue: { fontSize: 18, fontWeight: 'bold' },
    streakLabel: { marginLeft: 15, fontSize: 18, fontWeight: '600' },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    menuIcon: { marginRight: 0 },
    menuLabel: { fontSize: 16, fontWeight: '500' },
    divider: { marginVertical: 15, height: 1 },
    sectionHeader: { paddingHorizontal: 20, fontSize: 14, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
    surface: {
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    }
});

export default Sidebar;
