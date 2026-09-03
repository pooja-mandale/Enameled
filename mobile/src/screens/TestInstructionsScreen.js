import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { Text, IconButton, Surface, useTheme, Button } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import BrandHeader from '../components/BrandHeader';
import { useGetTestQuery, useGetMyResultsQuery } from '../redux/apis/testApi';

const { width } = Dimensions.get('window');

const InfoCard = ({ icon, label, value, color, theme }) => (
    <Surface style={[styles.infoCard, { backgroundColor: theme.colors.cardVariant, borderColor: theme.colors.outline }]} elevation={1}>
        <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
            <IconButton icon={icon} iconColor={color} size={20} style={{ margin: 0 }} />
        </View>
        <View style={styles.infoText}>
            <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>{label}</Text>
            <Text style={[styles.infoValue, { color: theme.colors.textPrimary }]}>{value}</Text>
        </View>
    </Surface>
);

const GuidelineItem = ({ text, index, theme }) => (
    <Animated.View entering={FadeInDown.delay(400 + index * 100)} style={styles.guidelineRow}>
        <View style={[styles.bulletBox, { backgroundColor: theme.colors.primaryContainer }]}>
            <Text style={[styles.bulletText, { color: theme.colors.primary }]}>{index + 1}</Text>
        </View>
        <Text style={[styles.guidelineText, { color: theme.colors.textPrimary }]}>{text}</Text>
    </Animated.View>
);

const TestInstructionsScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const { testId, testTitle, duration } = route.params;
    const { data: testData, isLoading: testLoading } = useGetTestQuery(testId);
    const { data: resultsData, isLoading: resultsLoading } = useGetMyResultsQuery();

    const questionsCount = testData?.data?.questions?.length || 0;
    const isNeetPattern = testData?.data?.markingScheme?.type === 'NEET' || testData?.data?.type === 'mock' || true;
    const calculatedTotalMarks = testData?.data?.totalMarks || (questionsCount > 0 ? questionsCount * 4 : 0);
    const type = testData?.data?.type || 'Assessment';
    const isSolved = resultsData?.data?.results?.some(r => r.test?._id === testId);

    const handleStart = () => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        navigation.replace('TestMode', { 
            testId, 
            testTitle, 
            duration,
            isDirectStart: true // Tell TestScreen to skip internal instructions
        });
    };

    const guidelines = [
        "NEET Marking Pattern: +4 marks for correct answer, -1 mark deduction for wrong answer.",
        "Unattempted or skipped questions carry 0 marks.",
        "Ensure a stable internet connection throughout the assessment.",
        "Do not minimize the app. Switching apps might lead to auto-submission.",
        "The timer will start immediately after clicking the start button below.",
        "Once submitted, answers cannot be modified. Detailed analysis will be shown instantly."
    ];

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader 
                title="Instructions" 
                subtitle={testTitle} 
                showBack 
                navigation={navigation}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <Animated.View entering={FadeInDown.duration(600)}>
                    <Surface style={[styles.mainCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
                        <LinearGradient 
                            colors={['#4F46E5', '#3730A3']} 
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} 
                            style={styles.cardHeader}
                        >
                            <Text style={styles.cardHeaderTitle}>NEET Mock Test Checklist</Text>
                            <Text style={styles.cardHeaderSub}>Review details & marking rules before starting</Text>
                        </LinearGradient>

                        <View style={styles.statsGrid}>
                            <InfoCard icon="help-circle-outline" label="Questions" value={`${questionsCount} Items`} color="#4F46E5" theme={theme} />
                            <InfoCard icon="clock-outline" label="Duration" value={`${duration} Mins`} color="#D946EF" theme={theme} />
                            <InfoCard icon="trophy-outline" label="Max Marks" value={`${calculatedTotalMarks} Pts`} color="#10B981" theme={theme} />
                            <InfoCard icon="shield-check-outline" label="Type" value={type.toUpperCase()} color="#F59E0B" theme={theme} />
                        </View>
                    </Surface>
                </Animated.View>

                {/* NEET Marking Scheme Highlight */}
                <Animated.View entering={FadeInDown.delay(200)} style={styles.schemeCard}>
                    <Text style={styles.schemeTitle}>NEET Scoring Scheme</Text>
                    <View style={styles.schemeRow}>
                        <View style={[styles.schemePill, { backgroundColor: 'rgba(16,185,129,0.15)', borderColor: '#10B981' }]}>
                            <Text style={[styles.schemeVal, { color: '#10B981' }]}>+4 Marks</Text>
                            <Text style={styles.schemeLabel}>Correct Answer</Text>
                        </View>
                        <View style={[styles.schemePill, { backgroundColor: 'rgba(239,68,68,0.15)', borderColor: '#EF4444' }]}>
                            <Text style={[styles.schemeVal, { color: '#EF4444' }]}>-1 Mark</Text>
                            <Text style={styles.schemeLabel}>Wrong Answer</Text>
                        </View>
                        <View style={[styles.schemePill, { backgroundColor: 'rgba(148,163,184,0.15)', borderColor: '#94A3B8' }]}>
                            <Text style={[styles.schemeVal, { color: '#64748B' }]}>0 Marks</Text>
                            <Text style={styles.schemeLabel}>Unattempted</Text>
                        </View>
                    </View>
                </Animated.View>

                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Exam Guidelines</Text>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>MANDATORY</Text>
                    </View>
                </View>

                <View style={styles.guidelinesBox}>
                    {guidelines.map((text, idx) => (
                        <GuidelineItem key={idx} text={text} index={idx} theme={theme} />
                    ))}
                </View>

                <Animated.View entering={FadeInUp.delay(800)} style={[styles.warningBox, { backgroundColor: theme.dark ? 'rgba(254, 252, 232, 0.05)' : '#FEFCE8', borderColor: theme.dark ? 'rgba(254, 240, 138, 0.2)' : '#FEF08A' }]}>
                    <IconButton icon="information-outline" iconColor={theme.dark ? '#EAB308' : '#854D0E'} size={20} />
                    <Text style={[styles.warningText, { color: theme.dark ? '#FDE047' : '#854D0E' }]}>
                        By starting the test, you agree to our assessment integrity policy.
                    </Text>
                </Animated.View>

                <View style={{ height: 100 }} />
            </ScrollView>

            <View style={[styles.footer, { backgroundColor: theme.dark ? 'rgba(26, 29, 39, 0.95)' : 'rgba(255,255,255,0.9)' }]}>
                <TouchableOpacity 
                    activeOpacity={0.9} 
                    style={[styles.startBtnContainer, isSolved && { opacity: 0.8 }]}
                    onPress={handleStart}
                    disabled={isSolved}
                >
                    <LinearGradient 
                        colors={isSolved ? ['#10B981', '#059669'] : ['#4F46E5', '#3730A3']} 
                        style={styles.startBtn}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    >
                        <Text style={styles.startBtnText}>{isSolved ? 'TEST ALREADY COMPLETED' : "I'M READY, START TEST"}</Text>
                        <IconButton icon={isSolved ? "check-decagram" : "chevron-right"} iconColor="#FFF" size={24} style={{ margin: 0 }} />
                    </LinearGradient>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20 },
    
    mainCard: { 
        borderRadius: 24, 
        overflow: 'hidden',
        marginBottom: 30
    },
    cardHeader: { padding: 20, alignItems: 'center' },
    cardHeaderTitle: { color: '#FFF', fontSize: 20, fontWeight: '900', letterSpacing: 1 },
    cardHeaderSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
    
    statsGrid: { 
        flexDirection: 'row', 
        flexWrap: 'wrap', 
        padding: 15, 
        justifyContent: 'space-between',
        gap: 12
    },
    infoCard: { 
        width: (width - 82) / 2, 
        flexDirection: 'row', 
        alignItems: 'center', 
        padding: 12, 
        borderRadius: 16,
        borderWidth: 1,
    },
    iconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    infoText: { marginLeft: 10, flex: 1 },
    infoLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
    infoValue: { fontSize: 13, fontWeight: '800' },

    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 10 },
    sectionTitle: { fontSize: 18, fontWeight: '900' },
    badge: { backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 6 },
    badgeText: { fontSize: 9, fontWeight: '900', color: '#EF4444' },

    guidelinesBox: { gap: 16 },
    guidelineRow: { flexDirection: 'row', alignItems: 'flex-start' },
    bulletBox: { 
        width: 24, height: 24, borderRadius: 12, 
        justifyContent: 'center', alignItems: 'center',
        marginRight: 15, marginTop: 2
    },
    bulletText: { fontSize: 12, fontWeight: '900', color: '#4F46E5' },
    guidelineText: { flex: 1, fontSize: 14, lineHeight: 22, fontWeight: '500' },

    warningBox: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        padding: 12, 
        borderRadius: 15, 
        marginTop: 30,
        borderWidth: 1,
    },
    warningText: { flex: 1, fontSize: 11, fontWeight: '600', lineHeight: 16 },

    footer: { 
        position: 'absolute', 
        bottom: 0, width: '100%', 
        padding: 20, 
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    startBtnContainer: { height: 56, borderRadius: 18, overflow: 'hidden', elevation: 4 },
    startBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    startBtnText: { color: '#FFF', fontWeight: '900', fontSize: 15, letterSpacing: 1 },

    schemeCard: {
        marginBottom: 25,
        backgroundColor: 'rgba(79, 70, 229, 0.04)',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(79, 70, 229, 0.15)',
    },
    schemeTitle: { fontSize: 14, fontWeight: '800', marginBottom: 12, color: '#4F46E5', textTransform: 'uppercase', letterSpacing: 0.5 },
    schemeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    schemePill: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: 14,
        borderWidth: 1,
    },
    schemeVal: { fontSize: 15, fontWeight: '900' },
    schemeLabel: { fontSize: 10, fontWeight: '700', color: '#64748B', marginTop: 2 },
});

export default TestInstructionsScreen;
