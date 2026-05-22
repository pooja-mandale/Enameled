import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Dimensions, Image } from 'react-native';
import { TextInput, Button, Text, HelperText, useTheme } from 'react-native-paper';
import { useDispatch } from 'react-redux';
import { useLoginMutation } from '../redux/apis/authApi';
import { setCredentials } from '../redux/slices/authSlice';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [login, { isLoading, isError, error }] = useLoginMutation();
    const dispatch = useDispatch();

    // Helper to ensure strict boolean passing to Native
    const safeBool = (val) => !!val;

    const handleLogin = async () => {
        try {
            const result = await login({ email, password }).unwrap();
            const user = result.data.user;
            const token = result.token;
            dispatch(setCredentials({ user, token }));
            const userRole = user.role;

            // Ensure this logic matches your backend output
            // Ensure this logic matches your backend output
            if (userRole === 'admin' || user.email === 'admin@gmail.com') {
                navigation.replace('AdminDashboard');
            } else {
                navigation.replace('MainTabs');
            }
        } catch (err) {
            console.log("Login Error", err);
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
                <View style={styles.logoContainer}>
                    <View style={styles.logoCircle}>
                        <Image
                            source={require('../../assets/Screenshot 2025-12-01 135332.png')}
                            style={styles.logoImage}
                            resizeMode="contain"
                        />
                    </View>
                    <Text style={[styles.appTitleText, { color: theme.dark ? theme.colors.primary : '#fff' }]}>Enamal</Text>
                    <Text style={[styles.tagline, { color: theme.dark ? theme.colors.secondary : 'rgba(255,255,255,0.8)' }]}>Smart Learning for Everyone</Text>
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

                    {isError && (
                        <HelperText type="error" visible={safeBool(isError)} style={styles.errorText}>
                            {error?.data?.message || 'Invalid credentials. Please try again.'}
                        </HelperText>
                    )}

                    <Button
                        mode="contained"
                        onPress={handleLogin}
                        style={[styles.loginButton, { backgroundColor: theme.colors.primary }]}
                        contentStyle={styles.loginButtonContent}
                        labelStyle={[styles.loginButtonLabel, { color: theme.colors.onPrimary }]}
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
            </LinearGradient>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    background: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    logoContainer: { alignItems: 'center', marginBottom: 25 },
    logoCircle: {
        width: 100, height: 100,
        borderRadius: 50, backgroundColor: '#fff',
        justifyContent: 'center', alignItems: 'center',
        elevation: 10, shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, shadowRadius: 8,
        marginBottom: 15
    },
    logoImage: { width: 70, height: 70 },
    appTitleText: { fontSize: 36, fontWeight: 'bold', letterSpacing: 1.5 },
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