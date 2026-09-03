import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, Image, Alert, ScrollView } from 'react-native';
import { TextInput, Button, Text, Surface, useTheme, IconButton } from 'react-native-paper';
import { useForgotPasswordMutation } from '../redux/apis/authApi';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const ForgotPasswordScreen = ({ navigation }) => {
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

    const handleSendOTP = async () => {
        if (!email.trim()) return Alert.alert('Error', 'Please enter your email address.');
        try {
            console.log('Forgot Password Payload:', { email });
            await forgotPassword({ email }).unwrap();
            
            // Move to Step 2: OTP Verification
            navigation.navigate('VerifyOTP', { email });
        } catch (err) {
            console.error('Forgot Password Error:', err);
            const msg = err?.data?.message || 'Something went wrong. Please try again.';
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
                        <Text style={styles.titleText}>Forgot Password</Text>
                        <Text style={styles.tagline}>Enter your email to receive a verification code</Text>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.delay(300).duration(800)} style={styles.formWrapper}>
                        <Surface style={styles.card} elevation={5}>
                            <TextInput
                                label="Email Address"
                                value={email}
                                onChangeText={setEmail}
                                mode="outlined"
                                style={styles.input}
                                outlineStyle={styles.inputOutline}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                left={<TextInput.Icon icon="email-outline" />}
                            />
                            <Button
                                mode="contained"
                                onPress={handleSendOTP}
                                style={styles.resetBtn}
                                contentStyle={styles.resetBtnContent}
                                labelStyle={styles.resetBtnLabel}
                                loading={isLoading}
                                disabled={isLoading}
                            >
                                SEND OTP
                            </Button>

                            <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.footerLink}>
                                <Text style={styles.footerText}>Back to <Text style={styles.footerTextBold}>Sign In</Text></Text>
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

export default ForgotPasswordScreen;
