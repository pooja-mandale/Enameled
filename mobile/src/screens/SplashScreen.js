import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Image, Dimensions, StatusBar } from 'react-native';
import { Text } from 'react-native-paper';
import { useSelector, useDispatch } from 'react-redux';
import { setHasShownSplash } from '../redux/slices/authSlice';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const SplashScreen = ({ navigation }) => {
    // Animation Values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const scaleAnim = useRef(new Animated.Value(0.3)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const dispatch = useDispatch();

    const token = useSelector(state => state.auth?.token);

    useEffect(() => {
        // Entrance Animation Sequence
        Animated.sequence([
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    tension: 20,
                    friction: 7,
                    useNativeDriver: true,
                })
            ]),
            // Loop Pulse Animation
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.05,
                        duration: 1500,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 1500,
                        useNativeDriver: true,
                    })
                ])
            )
        ]).start();

        // If the user already has a token, skip the long splash screen wait
        const delay = token ? 1200 : 3500; // 1.2s if logged in, 3.5s if not

        const timer = setTimeout(() => {
            dispatch(setHasShownSplash(true));
        }, delay);

        return () => clearTimeout(timer);
    }, [dispatch, token]);

    return (
        <View style={styles.container}>
            <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
            <LinearGradient
                colors={['#007BFF', '#6F42C1']} // Official Enamel Brand: Primary Blue to Purple
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradient}
            >
                {/* Background Decorative Circles */}
                <View style={styles.bgCircle1} />
                <View style={styles.bgCircle2} />

                <Animated.View style={[styles.content, {
                    opacity: fadeAnim,
                    transform: [
                        { translateY: slideAnim },
                        { scale: Animated.multiply(scaleAnim, pulseAnim) }
                    ]
                }]}>
                    {/* Logo Container with Glass Effect */}
                    <View style={styles.logoWrapper}>
                        <View style={styles.logoCircle}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={styles.logo}
                                resizeMode="contain"
                            />
                        </View>
                    </View>

                    <Text style={styles.brandText}>ENAMEL</Text>

                    <Animated.View style={{ opacity: fadeAnim }}>
                        <Text style={styles.tagline}>Har din Thoda Behtar</Text>
                    </Animated.View>

                    <View style={styles.loaderContainer}>
                        <View style={styles.loaderLine} />
                    </View>
                </Animated.View>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    gradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    bgCircle1: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        top: -50,
        right: -50,
    },
    bgCircle2: {
        position: 'absolute',
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        bottom: 50,
        left: -30,
    },
    content: {
        alignItems: 'center',
    },
    logoWrapper: {
        padding: 15,
        borderRadius: 100,
        backgroundColor: 'rgba(255, 255, 255, 0.15)', // Glass effect border
    },
    logoCircle: {
        width: 130,
        height: 130,
        borderRadius: 65,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
    },
    logo: {
        width: 85,
        height: 85,
    },
    brandText: {
        fontSize: 42,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 6,
        marginTop: 25,
        textShadowColor: 'rgba(0, 0, 0, 0.2)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    tagline: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        fontWeight: '500',
        marginTop: 5,
        letterSpacing: 1.5,
        letterSpacing: 1.5,
    },
    loaderContainer: {
        marginTop: 40,
        width: 100,
        height: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    loaderLine: {
        height: '100%',
        width: '40%',
        backgroundColor: '#FFFFFF',
        borderRadius: 2,
    }
});

export default SplashScreen;