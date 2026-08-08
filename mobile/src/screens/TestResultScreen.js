import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, Animated, Dimensions, Easing } from 'react-native';
import { Text, Button, Surface, useTheme, IconButton } from 'react-native-paper';
import { CommonActions } from '@react-navigation/native';
import BrandHeader from '../components/BrandHeader';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const TestResultScreen = ({ route, navigation }) => {
    const { score, totalMarks, percentage, testTitle, streak, streakUpdated } = route.params;
    const theme = useTheme();

    // Animation States
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideUp = useRef(new Animated.Value(50)).current;
    const countValue = useRef(new Animated.Value(0)).current;
    const [displayCount, setDisplayCount] = useState(0);

    // Percentage Counting Animation
    useEffect(() => {
        // Start Page Animations
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.spring(slideUp, { toValue: 0, friction: 6, tension: 40, useNativeDriver: true }),
            Animated.timing(countValue, { toValue: percentage, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: false })
        ]).start();

        // Listener for the counting text
        const id = countValue.addListener(({ value }) => {
            setDisplayCount(Math.floor(value));
        });

        return () => countValue.removeListener(id);
    }, [percentage]);

    const getStatusDetails = (pct) => {
        if (pct >= 80) return { title: "Elite Mastery", sub: "Brilliant! You've crushed this.", colors: ['#00d2ff', '#3a7bd5'], icon: "trophy-variant", label: "GOLD" };
        if (pct >= 60) return { title: "Great Progress", sub: "Strong work, keep this momentum!", colors: ['#11998e', '#38ef7d'], icon: "medal", label: "SILVER" };
        return { title: "Keep Growing", sub: "Review your gaps to level up!", colors: ['#FF512F', '#DD2476'], icon: "arm-flex", label: "BRONZE" };
    };

    const status = getStatusDetails(percentage);

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title="Performance" subtitle={testTitle} showBack navigation={navigation} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* Hero Section - Elevated Glass Card */}
                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideUp }] }}>
                    <Surface style={[styles.mainScoreCard, { backgroundColor: theme.colors.surface }]} elevation={5}>
                        <LinearGradient colors={status.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientHeader}>
                            <View style={styles.statusLabelContainer}>
                                <Text style={styles.statusLabelText}>{status.label}</Text>
                            </View>
                            <IconButton icon={status.icon} iconColor="#FFF" size={44} />
                            <Text style={styles.scoreTitleText}>{status.title}</Text>
                        </LinearGradient>

                        <View style={styles.scoreBody}>
                            <View style={styles.percentageContainer}>
                                <Text style={[styles.percentageText, { color: status.colors[0] }]}>{displayCount}%</Text>
                                <Text style={[styles.overallText, { color: theme.colors.textMuted }]}>OVERALL SCORE</Text>
                            </View>

                            <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />

                            <View style={styles.quickStatsRow}>
                                <View style={styles.quickStatItem}>
                                    <Text style={[styles.quickStatValue, { color: theme.colors.textPrimary }]}>{score}</Text>
                                    <Text style={[styles.quickStatLabel, { color: theme.colors.textMuted }]}>Correct</Text>
                                </View>
                                <View style={[styles.verticalDivider, { backgroundColor: theme.colors.divider }]} />
                                <View style={styles.quickStatItem}>
                                    <Text style={[styles.quickStatValue, { color: theme.colors.textPrimary }]}>{totalMarks}</Text>
                                    <Text style={[styles.quickStatLabel, { color: theme.colors.textMuted }]}>Questions</Text>
                                </View>
                            </View>
                        </View>
                    </Surface>
                </Animated.View>

                {/* Secondary Stats Section */}
                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideUp }] }}>
                    <Text style={[styles.sectionHeader, { color: theme.colors.textPrimary }]}>Detailed Breakdown</Text>

                    <View style={styles.gridContainer}>
                        <Surface style={[styles.infoBox, { backgroundColor: theme.colors.surface }]} elevation={1}>
                            <IconButton icon="timer-outline" size={24} iconColor="#5C6BC0" />
                            <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>12m 30s</Text>
                            <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Time Spent</Text>
                        </Surface>

                        <Surface style={[styles.infoBox, { backgroundColor: theme.colors.surface }]} elevation={1}>
                            <IconButton icon="bullseye-arrow" size={24} iconColor="#FF7043" />
                            <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{Math.round(percentage)}%</Text>
                            <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Accuracy</Text>
                        </Surface>
                    </View>

                    {/* Streak Celebration (Conditional) */}
                    {streakUpdated && (
                        <LinearGradient colors={['#FF8008', '#FFC837']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.streakBanner}>
                            <View style={styles.streakIconCircle}>
                                <IconButton icon="fire" iconColor="#FF8008" size={24} />
                            </View>
                            <View style={{ marginLeft: 15 }}>
                                <Text style={styles.streakMainText}>Fire Streak! {streak} Days</Text>
                                <Text style={styles.streakSubText}>Consistency is your superpower.</Text>
                            </View>
                        </LinearGradient>
                    )}

                    {/* Pro Insight Card */}
                    <Surface style={[styles.insightCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={0}>
                        <View style={styles.insightHeader}>
                            <IconButton icon="creation" iconColor={theme.colors.primary} size={20} />
                            <Text style={[styles.insightTitle, { color: theme.colors.textMuted }]}>AI ADVISOR</Text>
                        </View>
                        <Text style={[styles.insightContent, { color: theme.colors.textSecondary }]}>
                            {percentage >= 80
                                ? "Your speed and accuracy are in the top 5%. You should focus on 'Advanced Applications' in the next module."
                                : "You struggled with the last 3 questions. Try reviewing 'Chapter 4: Core Concepts' before retaking."}
                        </Text>
                    </Surface>
                </Animated.View>

                {/* Action Footer */}
                <View style={styles.footer}>
                    <Button
                        mode="outlined"
                        onPress={() => navigation.dispatch(CommonActions.goBack())}
                        style={[styles.btnSecondary, { borderColor: theme.colors.outline }]}
                        textColor={theme.colors.textPrimary}
                    >
                        Review
                    </Button>
                    <Button
                        mode="contained"
                        onPress={() => navigation.navigate('Home')}
                        style={styles.btnPrimary}
                        contentStyle={{ height: 55 }}
                        labelStyle={{ fontWeight: 'bold', fontSize: 16 }}
                    >
                        Continue Journey
                    </Button>
                </View>

                <View style={{ height: 50 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20 },

    // Main Score Card Styles
    mainScoreCard: {
        borderRadius: 32,
        overflow: 'hidden',
        marginBottom: 30,
    },
    gradientHeader: {
        paddingVertical: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusLabelContainer: {
        position: 'absolute',
        top: 15,
        right: 15,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
    },
    statusLabelText: { color: '#FFF', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
    scoreTitleText: { color: '#FFF', fontSize: 24, fontWeight: 'bold', marginTop: 5 },

    scoreBody: {
        padding: 25,
        alignItems: 'center',
    },
    percentageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    percentageText: { fontSize: 64, fontWeight: '900', letterSpacing: -2 },
    overallText: { fontSize: 12, fontWeight: 'bold', letterSpacing: 2 },

    divider: { height: 1, width: '100%', marginBottom: 20 },

    quickStatsRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-evenly' },
    quickStatItem: { alignItems: 'center' },
    quickStatValue: { fontSize: 20, fontWeight: 'bold' },
    quickStatLabel: { fontSize: 12 },
    verticalDivider: { width: 1, height: 30 },

    // Grid / Breakdown
    sectionHeader: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, marginLeft: 5 },
    gridContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    infoBox: {
        width: (width - 55) / 2,
        borderRadius: 24,
        padding: 15,
        alignItems: 'center',
    },
    infoValue: { fontSize: 18, fontWeight: 'bold' },
    infoLabel: { fontSize: 11, marginTop: 4 },

    // Streak Banner
    streakBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: 24,
        marginBottom: 25,
    },
    streakIconCircle: { backgroundColor: '#FFF', borderRadius: 50, padding: 2 },
    streakMainText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
    streakSubText: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },

    // Insight Card
    insightCard: {
        borderRadius: 24,
        padding: 20,
        marginBottom: 30,
        borderWidth: 1,
    },
    insightHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, marginLeft: -10 },
    insightTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
    insightContent: { fontSize: 14, lineHeight: 22 },

    // Footer
    footer: { flexDirection: 'row', gap: 15, alignItems: 'center' },
    btnPrimary: { flex: 2, borderRadius: 18, elevation: 3 },
    btnSecondary: { flex: 1, borderRadius: 18, borderWidth: 1.5 },
});

export default TestResultScreen;