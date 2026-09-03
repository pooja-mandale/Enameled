import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, Image, Alert, ScrollView, Keyboard } from 'react-native';
import { TextInput, Button, Text, HelperText, useTheme } from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { useLoginMutation } from '../redux/apis/authApi';
import { useUpdateFcmTokenMutation, useTriggerStreakReminderMutation } from '../redux/apis/userApi';
import { setCredentials } from '../redux/slices/authSlice';
import { setupNotifications } from '../utils/notificationHelper';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isKeyboardVisible, setKeyboardVisible] = useState(false);

    const [login, { isLoading, isError, error }] = useLoginMutation();
    const [updateFcmToken] = useUpdateFcmTokenMutation();
    const [triggerStreakReminder] = useTriggerStreakReminderMutation();
    const dispatch = useDispatch();

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
        const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    // Helper to ensure strict boolean passing to Native
    const safeBool = (val) => !!val;

    const handleLogin = async () => {
        try {
            const payload = { email, password };
            const result = await login(payload).unwrap();
            const user = result.data.user;
            const token = result.token;
            dispatch(setCredentials({ user, token }));
            
            try {
                const fcmToken = await setupNotifications();
                if (fcmToken) {
                    await updateFcmToken({ fcmToken }).unwrap();
                    await triggerStreakReminder().unwrap();
                }
            } catch (notifErr) {
                console.log('Notification sync failed:', notifErr);
            }
        } catch (err) {
            console.log('Login Error Caught:', err);
            const errorMsg = err?.data?.message || 'Wrong ID or Password. Please try again.';
            
            if (Platform.OS === 'android') {
                const { ToastAndroid } = require('react-native');
                ToastAndroid.show(errorMsg, ToastAndroid.LONG);
            } else {
                Alert.alert('Login Failed', errorMsg);
            }
        }
    };

    const gradientColors = theme.dark
        ? ['#19622a', '#002f5c'] // Darker green/blue
        : ['#28A745', '#3565C1'];

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.container}
        >
            <StatusBar style="light" />
            <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.background}
            >
                <ScrollView 
                    style={{ flex: 1 }}
                    contentContainerStyle={isKeyboardVisible ? styles.scrollContentKeyboard : styles.scrollContentNormal}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    automaticallyAdjustKeyboardInsets={true}
                >
                    <View style={[styles.logoContainer, isKeyboardVisible && styles.logoContainerKeyboard]}>
                        <View style={[styles.logoCircle, isKeyboardVisible && styles.logoCircleKeyboard]}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={isKeyboardVisible ? styles.logoImageKeyboard : styles.logoImage}
                                resizeMode="contain"
                            />
                        </View>
                        <Text style={[styles.appTitleText, { color: '#fff' }, isKeyboardVisible && styles.appTitleTextKeyboard]}>Enamel</Text>
                        {!isKeyboardVisible && (
                            <Text style={[styles.tagline, { color: 'rgba(255,255,255,0.8)' }]}>Smart Learning for Everyone</Text>
                        )}
                    </View>

                    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                        <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>Welcome Back</Text>
                        <Text style={[styles.cardSubtitle, { color: theme.colors.onSurfaceVariant }]}>Sign in to continue learning</Text>

                        <View style={styles.inputContainer}>
                            <TextInput
                                label="Email Address"
                                value={email}
                                onChangeText={setEmail}
                                mode="outlined"
                                style={[styles.input, { backgroundColor: theme.colors.background }]}
                                activeOutlineColor={theme.colors.primary}
                                textColor={theme.colors.onSurface}
                                left={<TextInput.Icon icon="email" color={theme.colors.onSurfaceVariant} />}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />

                            <TextInput
                                label="Password"
                                value={password}
                                onChangeText={setPassword}
                                mode="outlined"
                                style={[styles.input, { backgroundColor: theme.colors.background }]}
                                activeOutlineColor={theme.colors.primary}
                                textColor={theme.colors.onSurface}
                                secureTextEntry={!showPassword}
                                left={<TextInput.Icon icon="lock" color={theme.colors.onSurfaceVariant} />}
                                right={
                                    <TextInput.Icon
                                        icon={showPassword ? "eye-off" : "eye"}
                                        color={theme.colors.onSurfaceVariant}
                                        onPress={() => setShowPassword(!showPassword)}
                                    />
                                }
                            />
                        </View>

                        <TouchableOpacity 
                            onPress={() => navigation.navigate('ForgotPassword')}
                            style={{ alignSelf: 'flex-end', marginBottom: 20, marginTop: -5 }}
                        >
                            <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 13 }}>
                                Forgot Password?
                            </Text>
                        </TouchableOpacity>

                        <Button
                            mode="contained"
                            onPress={handleLogin}
                            style={[styles.loginButton, { backgroundColor: theme.colors.primary }]}
                            contentStyle={styles.loginButtonContent}
                            labelStyle={[styles.loginButtonLabel, { color: '#fff' }]}
                            loading={safeBool(isLoading)}
                            disabled={safeBool(isLoading)}
                        >
                            Sign In
                        </Button>

                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={[styles.registerLink, { color: theme.colors.onSurfaceVariant }]}>
                                Don't have an account? <Text style={[styles.registerLinkBold, { color: theme.colors.primary }]}>Sign Up</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </LinearGradient>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    background: { flex: 1 },
    // Keyboard closed (normal screen): 100% original full centered design
    scrollContentNormal: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 40, paddingBottom: 40, paddingHorizontal: 20 },
    // Keyboard open: compact header & bottom scroll space so Sign In button is visible
    scrollContentKeyboard: { flexGrow: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 220, paddingHorizontal: 20 },

    logoContainer: { alignItems: 'center', marginBottom: 20 },
    logoContainerKeyboard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },

    logoCircle: {
        width: 100, height: 100,
        borderRadius: 50, backgroundColor: '#fff',
        justifyContent: 'center', alignItems: 'center',
        elevation: 10, shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, shadowRadius: 8,
        marginBottom: 15
    },
    logoCircleKeyboard: {
        width: 40, height: 40,
        borderRadius: 20, marginBottom: 0
    },

    logoImage: { width: 70, height: 70 },
    logoImageKeyboard: { width: 28, height: 28 },

    appTitleText: { fontSize: 36, fontWeight: 'bold', letterSpacing: 1.5 },
    appTitleTextKeyboard: { fontSize: 20, letterSpacing: 0.5 },

    tagline: { marginTop: 0, fontSize: 16, fontWeight: '500' },
    card: {
        width: width * 0.9, padding: 25, borderRadius: 20,
        elevation: 15, shadowColor: "#000", shadowRadius: 20, shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 10 }
    },
    cardTitle: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 5 },
    cardSubtitle: { fontSize: 14, textAlign: 'center', marginBottom: 25 },
    inputContainer: { marginBottom: 10 },
    input: { marginBottom: 15 },
    errorText: { textAlign: 'center', marginBottom: 10, fontSize: 14 },
    loginButton: { borderRadius: 10, marginTop: 10 },
    loginButtonContent: { height: 50 },
    loginButtonLabel: { fontSize: 16, fontWeight: 'bold' },
    registerLink: { marginTop: 20, textAlign: 'center' },
    registerLinkBold: { fontWeight: 'bold' },
});

export default LoginScreen;