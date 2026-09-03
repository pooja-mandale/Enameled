import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, Image, Alert, ScrollView } from 'react-native';
import { TextInput, Button, Text, Surface, useTheme, IconButton } from 'react-native-paper';
import { useResetPasswordMutation } from '../redux/apis/authApi';
import { setCredentials } from '../redux/slices/authSlice';
import { useDispatch } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const ResetPasswordScreen = ({ navigation, route }) => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const { email, otp } = route.params;
    
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [resetPassword, { isLoading }] = useResetPasswordMutation();

    const handleReset = async () => {
        if (!password || !confirmPassword) return Alert.alert('Error', 'Please fill all fields.');
        if (password !== confirmPassword) return Alert.alert('Error', 'Passwords do not match.');
        if (password.length < 8) return Alert.alert('Error', 'Password must be at least 8 characters long.');

        try {
            const payload = { 
                email, 
                otp, 
                password, 
                passwordConfirm: confirmPassword 
            };
            console.log('Reset Password Payload:', payload);
            
            const result = await resetPassword(payload).unwrap();
            
            // Per requirement: The user is now logged in! Save the token and navigate to Home.
            const { token, data } = result;
            dispatch(setCredentials({ user: data.user, token }));
            
            Alert.alert(
                'Success',
                'Your password has been reset. You are now logged in!',
                [{ text: 'Great!', onPress: () => {} }] // App.js will handle navigation to Home via state change
            );
        } catch (err) {
            console.error('Reset Password Error:', err);
            const msg = err?.data?.message || 'Failed to update password. Please try again.';
            Alert.alert('Error', msg);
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
                        <Text style={styles.titleText}>New Password</Text>
                        <Text style={styles.tagline}>Create a secure password to protect your account</Text>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.delay(300).duration(800)} style={styles.formWrapper}>
                        <Surface style={styles.card} elevation={5}>
                            <TextInput
                                label="New Password"
                                value={password}
                                onChangeText={setPassword}
                                mode="outlined"
                                style={styles.input}
                                outlineStyle={styles.inputOutline}
                                secureTextEntry={!showPassword}
                                left={<TextInput.Icon icon="lock-outline" />}
                                right={<TextInput.Icon icon={showPassword ? "eye-off" : "eye"} onPress={() => setShowPassword(!showPassword)} />}
                            />
                            <TextInput
                                label="Confirm Password"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                mode="outlined"
                                style={styles.input}
                                outlineStyle={styles.inputOutline}
                                secureTextEntry={!showPassword}
                                left={<TextInput.Icon icon="lock-check-outline" />}
                            />
                            <Button
                                mode="contained"
                                onPress={handleReset}
                                style={styles.resetBtn}
                                contentStyle={styles.resetBtnContent}
                                labelStyle={styles.resetBtnLabel}
                                loading={isLoading}
                                disabled={isLoading}
                            >
                                UPDATE & LOGIN
                            </Button>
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
});

export default ResetPasswordScreen;
