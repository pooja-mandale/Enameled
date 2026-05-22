import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, ScrollView, Image } from 'react-native';
import { TextInput, Button, Text, HelperText, useTheme } from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { useRegisterMutation, useSendOTPMutation } from '../redux/apis/authApi';
import { setCredentials } from '../redux/slices/authSlice';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

const RegisterScreen = ({ navigation }) => {
    const theme = useTheme();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isOtpSent, setIsOtpSent] = useState(false);

    const [register, { isLoading, isError, error }] = useRegisterMutation();
    const [sendOTP, { isLoading: isSendingOtp }] = useSendOTPMutation();
    const dispatch = useDispatch();

    const safeBool = (val) => !!val;

    const handleSendOTP = async () => {
        if (!phoneNumber) {
            alert("Please enter a phone number");
            return;
        }
        try {
            const result = await sendOTP(phoneNumber).unwrap();
            setIsOtpSent(true);
            alert(result.message || "OTP sent! Check your phone or server console.");
        } catch (err) {
            console.error('Send OTP Error:', err);
            alert(err.data?.message || "Failed to send OTP");
        }
    };

    const handleRegister = async () => {
        if (!name || !email || !password || !confirmPassword || !phoneNumber || !otpCode) {
            alert("Please fill all fields and verify OTP");
            return;
        }
        if (password !== confirmPassword) {
            alert("Passwords don't match");
            return;
        }
        try {
            const result = await register({ name, email, password, phoneNumber, otpCode }).unwrap();

            const user = result.data.user;
            const token = result.token;
            dispatch(setCredentials({ user, token }));

            // 2. Check role from response
            const userRole = user.role;

            if (userRole === 'admin') {
                alert("Admin Account Created Successfully!");
                navigation.replace('AdminDashboard');
            } else {
                alert("Account Created Successfully!");
                navigation.navigate('Login');
            }
        } catch (err) {
            console.log('Register Failed:', err);
        }
    };

    // Dark Mode Gradient vs Light Mode
    const gradientColors = theme.dark
        ? ['#19692C', '#004085']
        : ['#28A745', '#3565C1']; // Green -> Blue (Daily Challenges theme)

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <StatusBar style={theme.dark ? "light" : "light"} />
            <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.background}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <View style={styles.headerContainer}>
                        <View style={styles.logoCircleSmall}>
                            <Image
                                source={require('../../assets/Screenshot 2025-12-01 135332.png')}
                                style={styles.logoImageSmall}
                                resizeMode="contain"
                            />
                        </View>
                        <Text style={[styles.appTitleText, { color: theme.dark ? theme.colors.primary : '#fff' }]}>Join Enamal</Text>
                        <Text style={[styles.tagline, { color: theme.dark ? theme.colors.secondary : 'rgba(255,255,255,0.8)' }]}>Start your educational journey</Text>
                    </View>

                    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                        <TextInput
                            label="Full Name"
                            value={name}
                            onChangeText={setName}
                            mode="outlined"
                            style={[styles.input, { backgroundColor: theme.colors.background }]}
                            activeOutlineColor={theme.colors.primary}
                            textColor={theme.colors.onSurface}
                            left={<TextInput.Icon icon="account" color={theme.colors.onSurfaceVariant} />}
                        />

                        <TextInput
                            label="Email Address"
                            value={email}
                            onChangeText={setEmail}
                            mode="outlined"
                            style={[styles.input, { backgroundColor: theme.colors.background }]}
                            activeOutlineColor={theme.colors.primary}
                            textColor={theme.colors.onSurface}
                            autoCapitalize="none"
                            keyboardType="email-address"
                            left={<TextInput.Icon icon="email" color={theme.colors.onSurfaceVariant} />}
                        />

                        <View style={styles.phoneContainer}>
                            <TextInput
                                label="Phone Number"
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                                mode="outlined"
                                style={[styles.phoneInput, { backgroundColor: theme.colors.background }]}
                                activeOutlineColor={theme.colors.primary}
                                textColor={theme.colors.onSurface}
                                keyboardType="phone-pad"
                                left={<TextInput.Icon icon="phone" color={theme.colors.onSurfaceVariant} />}
                            />
                            <Button
                                mode="contained"
                                onPress={handleSendOTP}
                                loading={isSendingOtp}
                                disabled={isSendingOtp}
                                style={styles.otpButton}
                                labelStyle={{ fontSize: 12 }}
                            >
                                {isOtpSent ? "Resend" : "Send OTP"}
                            </Button>
                        </View>

                        {isOtpSent && (
                            <TextInput
                                label="Enter OTP"
                                value={otpCode}
                                onChangeText={setOtpCode}
                                mode="outlined"
                                style={[styles.input, { backgroundColor: theme.colors.background }]}
                                activeOutlineColor={theme.colors.primary}
                                textColor={theme.colors.onSurface}
                                keyboardType="number-pad"
                                left={<TextInput.Icon icon="numeric" color={theme.colors.onSurfaceVariant} />}
                            />
                        )}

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

                        <TextInput
                            label="Confirm Password"
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            mode="outlined"
                            style={[styles.input, { backgroundColor: theme.colors.background }]}
                            activeOutlineColor={theme.colors.primary}
                            textColor={theme.colors.onSurface}
                            secureTextEntry={safeBool(!showPassword)}
                            left={<TextInput.Icon icon="lock-check" color={theme.colors.onSurfaceVariant} />}
                        />

                        {isError && (
                            <HelperText type="error" visible={safeBool(isError)} style={styles.errorText}>
                                {error?.data?.message || 'Registration failed.'}
                            </HelperText>
                        )}

                        <Button
                            mode="contained"
                            onPress={handleRegister}
                            style={[styles.registerButton, { backgroundColor: theme.colors.primary }]}
                            contentStyle={styles.buttonContent}
                            labelStyle={[styles.buttonLabel, { color: theme.colors.onPrimary }]}
                            loading={safeBool(isLoading)}
                            disabled={safeBool(isLoading)}
                        >
                            Create Account
                        </Button>

                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={[styles.loginLink, { color: theme.colors.onSurfaceVariant }]}>
                                Already have an account? <Text style={[styles.loginLinkBold, { color: theme.colors.primary }]}>Sign In</Text>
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
    scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 },
    headerContainer: { alignItems: 'center', marginBottom: 15 },
    logoCircleSmall: {
        width: 70, height: 70,
        borderRadius: 35, backgroundColor: '#fff',
        justifyContent: 'center', alignItems: 'center',
        elevation: 8, shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1, shadowRadius: 5,
        marginBottom: 10
    },
    logoImageSmall: { width: 50, height: 50 },
    appTitleText: { fontSize: 28, fontWeight: 'bold' },
    tagline: { fontSize: 14 },
    card: {
        width: width * 0.9, padding: 25, borderRadius: 20,
        elevation: 15, shadowColor: "#000", shadowRadius: 20, shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 10 }
    },
    input: { marginBottom: 15 },
    phoneContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    phoneInput: { flex: 1, marginRight: 10 },
    otpButton: { borderRadius: 10, height: 50, justifyContent: 'center' },
    errorText: { textAlign: 'center', marginBottom: 10, fontSize: 14 },
    registerButton: { borderRadius: 10, marginTop: 10 },
    buttonContent: { height: 50 },
    buttonLabel: { fontSize: 16, fontWeight: 'bold' },
    loginLink: { marginTop: 20, textAlign: 'center' },
    loginLinkBold: { fontWeight: 'bold' },
});

export default RegisterScreen;
