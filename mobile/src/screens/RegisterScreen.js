import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, ScrollView, Image, Alert, Keyboard } from 'react-native';
import { TextInput, Button, Text, HelperText, useTheme, Surface } from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { useRegisterMutation } from '../redux/apis/authApi';
import { setCredentials } from '../redux/slices/authSlice';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const RegisterScreen = ({ navigation }) => {
    const theme = useTheme();
    const dispatch = useDispatch();

    // Form State
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isKeyboardVisible, setKeyboardVisible] = useState(false);

    const [register, { isLoading: isRegistering, isError: isRegError, error: regError }] = useRegisterMutation();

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

    const handleRegister = async () => {
        const trimmedName = name.trim();
        const trimmedEmail = email.trim().toLowerCase();
        const trimmedPhone = phoneNumber.trim();

        if (!trimmedName || !trimmedEmail || !password || !trimmedPhone) {
            Alert.alert("Required", "All fields are required.");
            return;
        }
        if (password !== confirmPassword) {
            Alert.alert("Mismatch", "Passwords do not match.");
            return;
        }

        try {
            const payload = { 
                name: trimmedName, 
                email: trimmedEmail, 
                password, 
                passwordConfirm: confirmPassword, 
                phoneNumber: trimmedPhone 
            };
            const result = await register(payload).unwrap();
            
            if (Platform.OS === 'android') {
                const { ToastAndroid } = require('react-native');
                ToastAndroid.show("Registration Successful!", ToastAndroid.LONG);
            }
            Alert.alert("Success", "Account created! You can now log in.");
            navigation.navigate('Login');
        } catch (err) {
            console.log('Registration Error Caught:', err);
            const errorMsg = err?.data?.message || "Registration failed. Try a different email.";
            
            // Explicitly show backend errors for transparency
            Alert.alert('Registration Error', errorMsg);

            if (Platform.OS === 'android') {
                const { ToastAndroid } = require('react-native');
                ToastAndroid.show(errorMsg, ToastAndroid.LONG);
            }
        }
    };

    const gradientColors = theme.dark
        ? ['#0F172A', '#1E293B', '#166534'] // Midnight -> Deep Green
        : ['#1e3c72', '#2a5298', '#2ecc71'];

    const C = theme.colors;

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[styles.container, { backgroundColor: C.background }]}
        >
            <StatusBar style="light" />
            <LinearGradient
                colors={gradientColors}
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

                    <Animated.View entering={FadeInDown.duration(800)} style={[styles.headerContainer, isKeyboardVisible && styles.headerContainerKeyboard]}>
                        <Surface style={[styles.logoCircle, { backgroundColor: '#fff' }, isKeyboardVisible && styles.logoCircleKeyboard]} elevation={4}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={isKeyboardVisible ? styles.logoImageKeyboard : styles.logoImage}
                                resizeMode="contain"
                            />
                        </Surface>
                        <Text style={[styles.appTitleText, { color: '#fff' }, isKeyboardVisible && styles.appTitleTextKeyboard]}>Create Account</Text>
                        {!isKeyboardVisible && (
                            <Text style={[styles.tagline, { color: 'rgba(255,255,255,0.85)' }]}>Unlock your personalized learning path</Text>
                        )}
                    </Animated.View>

                    <Animated.View entering={FadeInUp.delay(300).duration(800)} style={styles.formWrapper}>
                        <Surface style={[styles.card, { backgroundColor: theme.dark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(255, 255, 255, 0.95)' }]} elevation={5}>

                            <TextInput 
                                label="Full Name" 
                                value={name} 
                                onChangeText={setName} 
                                mode="outlined" 
                                style={styles.input} 
                                textColor={C.onSurface}
                                outlineStyle={[styles.inputOutline, { borderColor: C.outline }]} 
                                activeOutlineColor={C.primary}
                                left={<TextInput.Icon icon="account-outline" color={C.onSurfaceVariant} />} 
                            />
                            <TextInput 
                                label="Email Address" 
                                value={email} 
                                onChangeText={setEmail} 
                                mode="outlined" 
                                style={styles.input} 
                                textColor={C.onSurface}
                                outlineStyle={[styles.inputOutline, { borderColor: C.outline }]} 
                                activeOutlineColor={C.primary}
                                keyboardType="email-address" 
                                autoCapitalize="none" 
                                left={<TextInput.Icon icon="email-outline" color={C.onSurfaceVariant} />} 
                            />
                            <TextInput 
                                label="Phone Number" 
                                value={phoneNumber} 
                                onChangeText={setPhoneNumber} 
                                mode="outlined" 
                                style={styles.input} 
                                textColor={C.onSurface}
                                outlineStyle={[styles.inputOutline, { borderColor: C.outline }]} 
                                activeOutlineColor={C.primary}
                                keyboardType="phone-pad" 
                                left={<TextInput.Icon icon="phone-outline" color={C.onSurfaceVariant} />} 
                            />

                            <TextInput 
                                label="Password" 
                                value={password} 
                                onChangeText={setPassword} 
                                mode="outlined" 
                                style={styles.input} 
                                textColor={C.onSurface}
                                outlineStyle={[styles.inputOutline, { borderColor: C.outline }]} 
                                activeOutlineColor={C.primary}
                                secureTextEntry={!showPassword} 
                                left={<TextInput.Icon icon="lock-outline" color={C.onSurfaceVariant} />} 
                                right={<TextInput.Icon icon={showPassword ? "eye-off" : "eye"} onPress={() => setShowPassword(!showPassword)} color={C.onSurfaceVariant}/>} 
                            />
                            <TextInput 
                                label="Confirm Password" 
                                value={confirmPassword} 
                                onChangeText={setConfirmPassword} 
                                mode="outlined" 
                                style={styles.input} 
                                textColor={C.onSurface}
                                outlineStyle={[styles.inputOutline, { borderColor: C.outline }]} 
                                activeOutlineColor={C.primary}
                                secureTextEntry={!showPassword} 
                                left={<TextInput.Icon icon="lock-check-outline" color={C.onSurfaceVariant} />} 
                            />

                            <Button
                                mode="contained"
                                onPress={handleRegister}
                                style={[styles.registerBtn, { backgroundColor: C.primary }]}
                                contentStyle={styles.registerBtnContent}
                                labelStyle={[styles.registerBtnLabel, { color: '#fff' }]}
                                loading={isRegistering}
                                disabled={isRegistering}
                            >
                                REGISTER
                            </Button>

                            <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginLinkArea}>
                                <Text style={[styles.loginText, { color: C.onSurfaceVariant }]}>
                                    Already a member? <Text style={[styles.loginTextBold, { color: C.primary }]}>Sign In</Text>
                                </Text>
                            </TouchableOpacity>

                        </Surface>
                    </Animated.View>
                </ScrollView>
            </LinearGradient>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    background: { flex: 1 },
    // Keyboard closed (normal screen): 100% original full centered layout
    scrollContentNormal: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 30, paddingBottom: 40, paddingHorizontal: 20 },
    // Keyboard open: compact header & bottom scroll padding so Register button is visible
    scrollContentKeyboard: { flexGrow: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 220, paddingHorizontal: 20 },

    // Header
    headerContainer: { alignItems: 'center', marginBottom: 20 },
    headerContainerKeyboard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },

    logoCircle: {
        width: 70, height: 70,
        borderRadius: 18,
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 10,
    },
    logoCircleKeyboard: {
        width: 36, height: 36,
        borderRadius: 10,
        marginBottom: 0
    },

    logoImage: { width: 55, height: 55 },
    logoImageKeyboard: { width: 26, height: 26 },

    appTitleText: { fontSize: 32, fontWeight: '900', letterSpacing: 1 },
    appTitleTextKeyboard: { fontSize: 20, letterSpacing: 0.5 },

    tagline: { fontSize: 13, textAlign: 'center', fontWeight: '500' },

    // Card
    formWrapper: { width: '100%', maxWidth: 400 },
    card: {
        padding: 24,
        borderRadius: 30,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
    },
    input: { marginBottom: 12, backgroundColor: 'transparent' },
    inputOutline: { borderRadius: 15, borderWidth: 1.5 },

    // Buttons
    registerBtn: { marginTop: 10, borderRadius: 15, elevation: 4 },
    registerBtnContent: { height: 56 },
    registerBtnLabel: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },

    loginLinkArea: { marginTop: 20, alignSelf: 'center' },
    loginText: { fontSize: 14 },
    loginTextBold: { fontWeight: '800' },
    errorText: { textAlign: 'center', fontWeight: 'bold' }
});

export default RegisterScreen;