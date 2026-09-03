import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, Image, Alert, ScrollView } from 'react-native';
import { TextInput, Button, Text, Surface, useTheme, IconButton } from 'react-native-paper';
import { useVerifyResetOTPMutation, useForgotPasswordMutation } from '../redux/apis/authApi';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const VerifyOTPScreen = ({ navigation, route }) => {
    const theme = useTheme();
    const { email } = route.params;
    const [otp, setOtp] = useState('');

    const [verifyOTP, { isLoading }] = useVerifyResetOTPMutation();
    const [resendOTP, { isLoading: isResending }] = useForgotPasswordMutation();

    const handleVerify = async () => {
        if (!otp.trim() || otp.length < 6) return Alert.alert('Error', 'Please enter a valid 6-digit OTP.');
        try {
            console.log('Verify OTP Payload:', { email, otp });
            await verifyOTP({ email, otp }).unwrap();
            
            // Move to Step 3: Reset Password
            navigation.navigate('ResetPassword', { email, otp });
        } catch (err) {
            console.error('Verify OTP Error:', err);
            const msg = err?.data?.message || 'Invalid or expired OTP. Please check your email.';
            Alert.alert('Error', msg);
        }
    };

    const handleResend = async () => {
        try {
            await resendOTP({ email }).unwrap();
            Alert.alert('Success', 'A new OTP has been sent to your email.');
        } catch (err) {
            Alert.alert('Error', 'Failed to resend OTP. Please try again later.');
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.container}
        >
            <StatusBar style="light" />
            <LinearGradient
                colors={['#1e3c72', '#2a5298']}
                style={styles.background}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
                    <Animated.View entering={FadeInDown.duration(800)} style={styles.headerContainer}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                            <IconButton icon="arrow-left" iconColor="#fff" size={24} />
                        </TouchableOpacity>
                        <Surface style={styles.logoCircle} elevation={4}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={styles.logoImage}
                                resizeMode="contain"
                            />
                        </Surface>
                        <Text style={styles.titleText}>Verify OTP</Text>
                        <Text style={styles.tagline}>Enter the 6-digit code sent to {email}</Text>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.delay(300).duration(800)} style={styles.formWrapper}>
                        <Surface style={styles.card} elevation={5}>
                            <TextInput
                                label="Verification Code"
                                value={otp}
                                onChangeText={setOtp}
                                mode="outlined"
                                style={styles.input}
                                outlineStyle={styles.inputOutline}
                                keyboardType="number-pad"
                                maxLength={6}
                                left={<TextInput.Icon icon="numeric" />}
                            />
                            <Button
                                mode="contained"
                                onPress={handleVerify}
                                style={styles.resetBtn}
                                contentStyle={styles.resetBtnContent}
                                labelStyle={styles.resetBtnLabel}
                                loading={isLoading}
                                disabled={isLoading}
                            >
                                VERIFY OTP
                            </Button>

                            <TouchableOpacity 
                                onPress={handleResend} 
                                style={styles.footerLink}
                                disabled={isResending}
                            >
                                <Text style={styles.footerText}>
                                    Didn't receive code? <Text style={styles.footerTextBold}>Resend ({isResending ? '...' : email})</Text>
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
    scrollContent: { flexGrow: 1, justifyContent: 'center', paddingTop: 30, paddingBottom: 60, paddingHorizontal: 20 },
    backBtn: { position: 'absolute', top: 0, left: -10, zIndex: 10 },
    headerContainer: { alignItems: 'center', marginBottom: 30, marginTop: 40 },
    logoCircle: {
        width: 80, height: 80,
        borderRadius: 40, backgroundColor: '#fff',
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 20,
    },
    logoImage: { width: 50, height: 50 },
    titleText: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
    tagline: { fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 8, paddingHorizontal: 30 },
    formWrapper: { width: '100%', alignItems: 'center' },
    card: {
        width: width * 0.9,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        padding: 24,
        borderRadius: 25,
    },
    input: { marginBottom: 15, backgroundColor: 'transparent' },
    inputOutline: { borderRadius: 12 },
    resetBtn: { borderRadius: 12, marginTop: 10 },
    resetBtnContent: { height: 54 },
    resetBtnLabel: { fontWeight: 'bold', fontSize: 15 },
    footerLink: { marginTop: 25, alignSelf: 'center' },
    footerText: { color: '#64748b', fontSize: 13 },
    footerTextBold: { color: '#1e3c72', fontWeight: '800' },
});

export default VerifyOTPScreen;
