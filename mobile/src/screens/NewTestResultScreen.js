import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Animated, Dimensions, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { Text, Surface, Button, IconButton, useTheme, ProgressBar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { CommonActions } from '@react-navigation/native';
import ConfettiCannon from 'react-native-confetti-cannon';
import * as Haptics from 'expo-haptics'; // Optional: if you have expo-haptics installed

const { width, height } = Dimensions.get('window');

const NewTestResultScreen = ({ route, navigation }) => {
    const { 
        score, 
        totalMarks, 
        percentage, 
        correctCount, 
        wrongCount, 
        unattemptedCount, 
        testTitle, 
        streak, 
        streakUpdated 
    } = route.params;
    const theme = useTheme();

    // Animation Values
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideUp = useRef(new Animated.Value(30)).current;

    const attemptedTotal = (correctCount || 0) + (wrongCount || 0);
    const accuracy = attemptedTotal > 0 ? Math.round((correctCount / attemptedTotal) * 100) : 0;

    const getGrade = () => {
        if (percentage >= 85) return { label: 'Top Ranker!', color: '#00C853', icon: 'trophy-variant', message: 'Outstanding performance! You are on track for a top rank.' };
        if (percentage >= 70) return { label: 'Great Job!', color: '#6366F1', icon: 'star-circle', message: 'Impressive work. Keep sharpening your speed and accuracy.' };
        if (percentage >= 45) return { label: 'Good Effort', color: '#F59E0B', icon: 'medal-outline', message: 'Good attempt! Focus on reducing negative marks.' };
        return { label: 'Keep Pushing', color: '#EF4444', icon: 'arm-flex', message: 'Analyze your incorrect attempts and revise core concepts!' };
    };

    const grade = getGrade();

    useEffect(() => {
        if (percentage >= 70 && Platform.OS !== 'web') {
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
                                <IconButton icon={grade.icon} iconColor={grade.color} size={44} />
                            </View>
                            <Text style={[styles.gradeTitle, { color: grade.color }]}>{grade.label}</Text>
                            <Text style={styles.testSubtitle}>{testTitle}</Text>
                        </View>

                        {/* Score Visualization */}
                        <View style={styles.scoreContainer}>
                            <View style={[styles.outerRing, { borderColor: `${grade.color}30` }]}>
                                <View style={[styles.innerRing, { borderColor: grade.color }]}>
                                    <Text style={[styles.percentageText, { color: grade.color }]}>{score}</Text>
                                    <Text style={styles.fractionText}>OUT OF {totalMarks} MARKS</Text>
                                </View>
                            </View>
                        </View>

                        {/* NEET Stats Breakdown Grid */}
                        <View style={styles.neetGrid}>
                            <View style={[styles.neetStatBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
                                <Text style={[styles.neetStatValue, { color: '#10B981' }]}>{correctCount ?? score}</Text>
                                <Text style={styles.neetStatLabel}>Correct (+4)</Text>
                            </View>
                            <View style={[styles.neetStatBox, { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }]}>
                                <Text style={[styles.neetStatValue, { color: '#EF4444' }]}>{wrongCount ?? 0}</Text>
                                <Text style={styles.neetStatLabel}>Wrong (-1)</Text>
                            </View>
                            <View style={[styles.neetStatBox, { backgroundColor: 'rgba(148, 163, 184, 0.1)', borderColor: 'rgba(148, 163, 184, 0.3)' }]}>
                                <Text style={[styles.neetStatValue, { color: '#64748B' }]}>{unattemptedCount ?? 0}</Text>
                                <Text style={styles.neetStatLabel}>Unattempted</Text>
                            </View>
                            <View style={[styles.neetStatBox, { backgroundColor: 'rgba(99, 102, 241, 0.1)', borderColor: 'rgba(99, 102, 241, 0.3)' }]}>
                                <Text style={[styles.neetStatValue, { color: '#6366F1' }]}>{accuracy}%</Text>
                                <Text style={styles.neetStatLabel}>Accuracy</Text>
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

                {/* Action Buttons */}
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
    scrollContent: { flexGrow: 1, padding: 20, justifyContent: 'center' },

    cardWrapper: { marginBottom: 20 },
    card: { borderRadius: 30, backgroundColor: '#FFF', overflow: 'hidden', padding: 24, alignItems: 'center' },

    cardHeader: { alignItems: 'center', marginBottom: 15 },
    gradeIconBg: { borderRadius: 20, marginBottom: 6 },
    gradeTitle: { fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
    testSubtitle: { fontSize: 13, color: '#94A3B8', fontWeight: '600', marginTop: 2, textAlign: 'center' },

    scoreContainer: { marginVertical: 15 },
    outerRing: { width: 160, height: 160, borderRadius: 80, borderWidth: 1, justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed' },
    innerRing: {
        width: 140, height: 140, borderRadius: 70,
        borderWidth: 6, justifyContent: 'center', alignItems: 'center',
        backgroundColor: '#FFF', elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10
    },
    percentageText: { fontSize: 38, fontWeight: '900', letterSpacing: -1 },
    fractionText: { fontSize: 10, color: '#64748B', fontWeight: '800', textTransform: 'uppercase', marginTop: -2 },

    neetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 15, width: '100%' },
    neetStatBox: { width: '48%', padding: 12, borderRadius: 16, borderWidth: 1, alignItems: 'center' },
    neetStatValue: { fontSize: 20, fontWeight: '900' },
    neetStatLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', marginTop: 2 },

    streakWrapper: { alignItems: 'center', marginBottom: 15 },
    streakBadge: { flexDirection: 'row', alignItems: 'center', paddingRight: 15, borderRadius: 20, elevation: 3 },
    streakText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
    streakAddedText: { color: '#10B981', fontSize: 11, fontWeight: 'bold', marginTop: 4 },

    divider: { width: '100%', height: 1, backgroundColor: '#F1F5F9', marginBottom: 15 },
    motivationText: { fontSize: 12, color: '#475569', textAlign: 'center', fontStyle: 'italic', lineHeight: 18 },

    actionArea: { gap: 12 },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 56,
        borderRadius: 18,
        elevation: 4
    },
    primaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
    secondaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 50,
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.3)'
    },
    secondaryBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700', marginRight: 5 }
});

export default NewTestResultScreen;