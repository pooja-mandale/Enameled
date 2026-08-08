import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Animated, Dimensions, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { Text, Surface, Button, IconButton, useTheme, ProgressBar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { CommonActions } from '@react-navigation/native';
import ConfettiCannon from 'react-native-confetti-cannon';
import * as Haptics from 'expo-haptics'; // Optional: if you have expo-haptics installed

const { width, height } = Dimensions.get('window');

const NewTestResultScreen = ({ route, navigation }) => {
    const { score, totalMarks, percentage, testTitle, streak, streakUpdated, dailySolvedCount } = route.params;
    const theme = useTheme();

    // Animation Values
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideUp = useRef(new Animated.Value(30)).current;

    const getGrade = () => {
        if (percentage >= 90) return { label: 'Outstanding!', color: '#00C853', icon: 'trophy-variant', message: 'Mastery achieved! You are top of the class.' };
        if (percentage >= 75) return { label: 'Great Job!', color: '#6366F1', icon: 'star-circle', message: 'Impressive work. You are mastering these concepts.' };
        if (percentage >= 50) return { label: 'Good Effort', color: '#F59E0B', icon: 'medal-outline', message: 'You are getting there. A bit more practice will do.' };
        return { label: 'Keep Pushing', color: '#EF4444', icon: 'arm-flex', message: 'Review your weak spots and try again. You can do it!' };
    };

    const grade = getGrade();

    useEffect(() => {
        // Trigger Haptics for Success
        if (percentage >= 75 && Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        Animated.parallel([
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(slideUp, { toValue: 0, duration: 600, useNativeDriver: true })
        ]).start();
    }, []);

    const handleBackToHome = () => {
        navigation.dispatch(
            CommonActions.reset({
                index: 0,
                routes: [{ name: 'MainTabs' }],
            })
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
            <LinearGradient colors={['#0F172A', '#1E293B']} style={StyleSheet.absoluteFill} />

            {percentage >= 70 && (
                <ConfettiCannon
                    count={150}
                    origin={{ x: width / 2, y: -20 }}
                    autoStart={true}
                    fadeOut={true}
                    fallSpeed={3000}
                />
            )}

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Result Card */}
                <Animated.View style={[styles.cardWrapper, { opacity: fadeAnim, transform: [{ scale: scaleAnim }, { translateY: slideUp }] }]}>
                    <Surface style={styles.card} elevation={5}>
                        <View style={styles.cardHeader}>
                            <View style={[styles.gradeIconBg, { backgroundColor: `${grade.color}15` }]}>
                                <IconButton icon={grade.icon} iconColor={grade.color} size={48} />
                            </View>
                            <Text style={[styles.gradeTitle, { color: grade.color }]}>{grade.label}</Text>
                            <Text style={styles.testSubtitle}>{testTitle}</Text>
                        </View>

                        {/* Score Visualization */}
                        <View style={styles.scoreContainer}>
                            <View style={[styles.outerRing, { borderColor: `${grade.color}30` }]}>
                                <View style={[styles.innerRing, { borderColor: grade.color }]}>
                                    <Text style={[styles.percentageText, { color: grade.color }]}>{Math.round(percentage)}%</Text>
                                    <Text style={styles.fractionText}>{score} of {totalMarks} Correct</Text>
                                </View>
                            </View>
                        </View>

                        {/* Streak Section */}
                        {streak !== undefined && (
                            <View style={styles.streakWrapper}>
                                <LinearGradient
                                    colors={['#FF416C', '#FF4B2B']}
                                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                    style={styles.streakBadge}
                                >
                                    <IconButton icon="fire" iconColor="#FFF" size={20} style={{ margin: 0 }} />
                                    <Text style={styles.streakText}>{streak} Day Streak</Text>
                                </LinearGradient>
                                {streakUpdated && <Text style={styles.streakAddedText}>Daily Goal Completed! 🔥</Text>}
                            </View>
                        )}



                        <View style={styles.divider} />
                        <Text style={styles.motivationText}>{grade.message}</Text>
                    </Surface>
                </Animated.View>

                {/* Animated Action Buttons */}
                <Animated.View style={[styles.actionArea, { opacity: fadeAnim, transform: [{ translateY: slideUp }] }]}>
                    <TouchableOpacity
                        style={[styles.primaryBtn, { backgroundColor: grade.color }]}
                        onPress={() => navigation.goBack()}
                    >
                        <IconButton icon="book-open-outline" iconColor="#FFF" size={20} />
                        <Text style={styles.primaryBtnText}>Review Performance</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={handleBackToHome}
                    >
                        <Text style={styles.secondaryBtnText}>Back to Dashboard</Text>
                        <IconButton icon="home-outline" iconColor="#FFF" size={18} />
                    </TouchableOpacity>
                </Animated.View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { flexGrow: 1, padding: 25, justifyContent: 'center' },

    cardWrapper: { marginBottom: 30 },
    card: { borderRadius: 35, backgroundColor: '#FFF', overflow: 'hidden', padding: 30, alignItems: 'center' },

    cardHeader: { alignItems: 'center', marginBottom: 20 },
    gradeIconBg: { borderRadius: 25, marginBottom: 10 },
    gradeTitle: { fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
    testSubtitle: { fontSize: 13, color: '#94A3B8', fontWeight: '600', marginTop: 4, textAlign: 'center' },

    scoreContainer: { marginVertical: 20 },
    outerRing: { width: 180, height: 180, borderRadius: 90, borderWidth: 1, justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed' },
    innerRing: {
        width: 155, height: 155, borderRadius: 80,
        borderWidth: 8, justifyContent: 'center', alignItems: 'center',
        backgroundColor: '#FFF', elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10
    },
    percentageText: { fontSize: 44, fontWeight: '900', letterSpacing: -1 },
    fractionText: { fontSize: 12, color: '#64748B', fontWeight: '700', textTransform: 'uppercase', marginTop: -5 },

    streakWrapper: { alignItems: 'center', marginBottom: 20 },
    streakBadge: { flexDirection: 'row', alignItems: 'center', paddingRight: 15, borderRadius: 20, elevation: 3 },
    streakText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
    streakAddedText: { color: '#10B981', fontSize: 11, fontWeight: 'bold', marginTop: 6 },

    divider: { width: '100%', height: 1, backgroundColor: '#F1F5F9', marginBottom: 20 },
    motivationText: { fontSize: 13, color: '#475569', textAlign: 'center', fontStyle: 'italic', lineHeight: 18, paddingHorizontal: 10 },



    actionArea: { gap: 12 },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 60,
        borderRadius: 20,
        elevation: 4
    },
    primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
    secondaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 55,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.3)'
    },
    secondaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700', marginRight: 5 }
});

export default NewTestResultScreen;