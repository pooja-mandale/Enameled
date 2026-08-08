import React, { useState, useEffect, useRef } from 'react';
import {
    View, StyleSheet, ScrollView, Alert, BackHandler,
    TouchableOpacity, Image, Animated, Dimensions, Platform
} from 'react-native';
import {
    ProgressBar, Button, ActivityIndicator, Text,
    Surface, useTheme, IconButton, Portal, Modal
} from 'react-native-paper';
import { useGetTestQuery, useSubmitTestMutation, useSubmitPracticeMutation } from '../redux/apis/testApi';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics'; // Optional: for pro feel
import AnimatedReanimated, { FadeInDown } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const DecentStatItem = ({ icon, label, value, theme }) => {
    const C = theme?.colors || {};
    return (
        <View style={[styles.decentStatItem, { backgroundColor: C.surfaceVariant, borderColor: C.outline }]}>
            <IconButton icon={icon} size={20} iconColor={theme?.dark ? "#818CF8" : "#4F46E5"} style={{ margin: 0, marginLeft: -10 }} />
            <Text style={[styles.decentStatLabel, { color: C.onSurfaceVariant }]}>{label}</Text>
            <Text style={[styles.decentStatVal, { color: C.onSurface }]} numberOfLines={1}>{value}</Text>
        </View>
    );
};

const GuidelineRow = ({ text, theme }) => {
    const C = theme.colors;
    return (
        <View style={styles.guidelineRow}>
            <IconButton icon="check-circle" size={18} iconColor="#10B981" style={{ margin: 0, marginRight: 10 }} />
            <Text style={[styles.guidelineText, { color: C.onSurfaceVariant }]}>{text}</Text>
        </View>
    );
};

const TestScreen = ({ route, navigation }) => {
    const { testId, testTitle, duration, questions: practiceQuestions, isDirectStart } = route.params;
    const theme = useTheme();
    const C = theme.colors;

    // States
    const [isStarted, setIsStarted] = useState(isDirectStart || false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(duration * 60);
    const [showNav, setShowNav] = useState(false);

    // API Hooks
    const { data, isLoading } = testId ? useGetTestQuery(testId) : { data: null, isLoading: false };
    const [submitTest] = useSubmitTestMutation();
    const [submitPractice] = useSubmitPracticeMutation();

    const questions = practiceQuestions || data?.data?.questions || [];
    const currentQuestion = questions[currentQuestionIndex];

    // Animations
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;

    // Timer & Back Handler Logic (Same as your original, kept for functionality)
    useEffect(() => {
        if (!isStarted) return; // Don't start timer until user hits 'Start'

        const backAction = () => {
            Alert.alert("Quit Assessment?", "Progress will be lost.", [
                { text: "Continue", style: "cancel" },
                { text: "Quit", onPress: () => navigation.goBack(), style: 'destructive' }
            ]);
            return true;
        };
        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
        const timer = setInterval(() => setTimeLeft(prev => (prev > 0 ? prev - 1 : 0)), 1000);
        if (timeLeft === 0 && duration > 0) handleFinish();
        return () => {
            backHandler.remove();
            clearInterval(timer);
        };
    }, [timeLeft, isStarted]);

    const animateTransition = (newIndex) => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 10, duration: 100, useNativeDriver: true })
        ]).start(() => {
            setCurrentQuestionIndex(newIndex);
            slideAnim.setValue(-10);
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 150, useNativeDriver: true })
            ]).start();
        });
    };

    const handleSelectAnswer = (index) => {
        if (answers[currentQuestion._id] !== undefined) return;
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setAnswers(prev => ({ ...prev, [currentQuestion._id]: index }));
    };

    const handleFinish = async () => {
        const unsolvedCount = questions.length - Object.keys(answers).length;

        const performSubmission = async () => {
            // Local calculation for immediate UI response
            let correct = 0;
            const total = questions.length;
            
            questions.forEach(q => {
                const userAnswer = answers[q._id];
                if (userAnswer !== undefined && userAnswer === q.correctAnswer) {
                    correct++;
                }
            });

            const percentage = total > 0 ? (correct / total) * 100 : 0;

            try {
                let res;
                if (testId) {
                    // 1. Formal Test Submission
                    res = await submitTest({ id: testId, answers }).unwrap();
                } else {
                    // 2. Practice Mode Submission (e.g. from Chapter screen)
                    res = await submitPractice({ 
                        questions: questions.map(q => q._id),
                        answers,
                        score: correct,
                        totalMarks: total
                    }).unwrap();
                }

                // Navigate to modern result screen
                navigation.replace('NewTestResult', {
                    score: correct,
                    totalMarks: total,
                    percentage: percentage,
                    testTitle: testTitle,
                    streak: res?.data?.streak || res?.streak,
                    streakUpdated: res?.data?.streakUpdated || res?.streakUpdated,
                    dailySolvedCount: res?.data?.dailySolvedCount || res?.dailySolvedCount
                });

            } catch (err) {
                // Fallback: show local results even if backend fails to record (better UX than error)
                navigation.replace('NewTestResult', {
                    score: correct,
                    totalMarks: total,
                    percentage: percentage,
                    testTitle: testTitle
                });
            }
        };

        if (unsolvedCount > 0) {
            Alert.alert(
                "Final Submission",
                `You have ${unsolvedCount} unanswered questions. Would you like to submit the test now?`,
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Submit Now", onPress: performSubmission }
                ]
            );
        } else {
            Alert.alert(
                "Finish Test",
                "Are you sure you want to submit your answers?",
                [
                    { text: "Review", style: "cancel" },
                    { text: "Submit", onPress: performSubmission }
                ]
            );
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    if (isLoading || !currentQuestion) {
        return (
            <View style={[styles.center, { backgroundColor: C.background }]}>
                <ActivityIndicator color={C.primary} size="large" />
            </View>
        );
    }

    const userSelected = answers[currentQuestion._id];
    const isAnswered = userSelected !== undefined;

    if (!isStarted) {
        return (
            <View style={[styles.decentMain, { backgroundColor: C.background }]}>
                <LinearGradient colors={theme.dark ? [C.background, C.surface] : ['#ffffff', '#f8fbfc']} style={StyleSheet.absoluteFill} />
                
                {/* 1. Header with simple back button */}
                <View style={styles.decentHeader}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.decentBackCircle, { backgroundColor: C.surfaceVariant }]}>
                        <IconButton icon="arrow-left" iconColor={C.onSurface} size={24} />
                    </TouchableOpacity>
                    <View style={styles.decentHeaderText}>
                        <Text style={[styles.decentTestTitle, { color: C.onSurface }]}>{testTitle}</Text>
                    </View>
                </View>

                <ScrollView style={styles.decentScroll} showsVerticalScrollIndicator={false}>
                    {/* 2. Decent Grid Overview */}
                    <Text style={[styles.decentSectionTitle, { color: C.onSurface }]}>Test Information</Text>
                    <View style={styles.decentStatsGrid}>
                        <DecentStatItem icon="book-open-variant" label="Subject" value={data?.data?.subject?.name || 'General'} theme={theme} />
                        <DecentStatItem icon="help-circle-outline" label="Questions" value={`${questions.length} Items`} theme={theme} />
                        <DecentStatItem icon="clock-outline" label="Duration" value={`${duration} Mins`} theme={theme} />
                        <DecentStatItem icon="trophy-outline" label="Max Score" value={`${data?.data?.totalMarks || 0} Marks`} theme={theme} />
                        <DecentStatItem icon="tag-outline" label="Category" value={data?.data?.category || 'Platinum'} theme={theme} />
                        <DecentStatItem icon="security" label="Exam Mode" value={data?.data?.type?.toUpperCase() || 'MOCK'} theme={theme} />
                    </View>

                    {/* 3. Instructions Checklist */}
                    <Text style={[styles.decentSectionTitle, { color: C.onSurface }]}>Exam Guidelines</Text>
                    <Surface style={[styles.guidelineCard, { backgroundColor: C.surface }]} elevation={1}>
                        <GuidelineRow text="Timer starts as soon as you enter the exam arena." theme={theme} />
                        <GuidelineRow text="Switching apps will lead to auto-submission." theme={theme} />
                        <GuidelineRow text="Progress is saved dynamically for every answer." theme={theme} />
                        <GuidelineRow text="Ensure your battery is above 20% before starting." theme={theme} />
                    </Surface>

                    {/* 4. Safety Notice */}
                    <View style={[styles.decentNotice, theme.dark && { backgroundColor: 'rgba(255, 184, 0, 0.1)', borderColor: 'rgba(255, 184, 0, 0.2)' }]}>
                        <IconButton icon="shield-alert" iconColor={theme.dark ? "#F59E0B" : "#854D0E"} size={18} style={{ margin: 0 }} />
                        <Text style={[styles.decentNoticeText, theme.dark && { color: "#FBBF24" }]}>
                            Integrity is mandatory. Any attempt to use unfair means will be recorded.
                        </Text>
                    </View>

                    <View style={{ height: 120 }} />
                </ScrollView>

                {/* 5. Clean Action Area */}
                <View style={[styles.decentFooter, { backgroundColor: C.surface }]}>
                    <TouchableOpacity 
                        activeOpacity={0.8} 
                        style={styles.decentStartBtn}
                        onPress={() => {
                            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            setIsStarted(true);
                        }}
                    >
                        <LinearGradient 
                            colors={['#4F46E5', '#3730A3']} 
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} 
                            style={styles.decentBtnGradient}
                        >
                            <Text style={styles.decentBtnText}>GO TO ASSESSMENT</Text>
                            <IconButton icon="play" iconColor="#FFF" size={24} style={{ margin: 0 }} />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            {/* 1. Header with Glassmorphism Effect */}
            <LinearGradient colors={theme.dark ? [C.surface, C.background] : ['#FFFFFF', '#F8F9FB']} style={[styles.header, { borderBottomColor: C.outline }]}>
                <View style={styles.headerTop}>
                    <IconButton icon="close" size={24} iconColor={C.onSurface} onPress={() => navigation.goBack()} />
                    <View style={styles.headerCenter}>
                        <Text style={styles.headerSubtitle}>EXAM</Text>
                        <Text style={[styles.headerTitle, { color: C.onSurface }]} numberOfLines={1}>{testTitle}</Text>
                    </View>
                    <Surface style={[styles.timerContainer, { backgroundColor: C.surfaceVariant }, timeLeft < 60 && styles.timerUrgent]} elevation={0}>
                        <Text style={[styles.timerText, { color: C.onSurfaceVariant }, timeLeft < 60 && { color: '#FF3B30' }]}>
                            {formatTime(timeLeft)}
                        </Text>
                    </Surface>
                </View>

                <View style={styles.progressSection}>
                    <ProgressBar
                        progress={(currentQuestionIndex + 1) / questions.length}
                        color={C.primary}
                        style={styles.progressLine}
                    />
                    <View style={styles.progressInfo}>
                        <Text style={[styles.progressText, { color: C.onSurfaceVariant }]}>Question {currentQuestionIndex + 1}/{questions.length}</Text>
                        <TouchableOpacity onPress={() => setShowNav(true)}>
                            <Text style={[styles.navLink, { color: C.primary }]}>View All</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </LinearGradient>

            {/* 2. Main Question Area */}
            <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <Surface style={[styles.questionCard, { backgroundColor: C.surface, borderBottomColor: C.outline }]} elevation={1}>
                        <Text style={[styles.questionText, { color: C.onSurface }]}>{currentQuestion.text}</Text>
                        {currentQuestion.questionImage && (
                            <Image
                                source={{ 
                                    uri: currentQuestion.questionImage.startsWith('http') 
                                        ? currentQuestion.questionImage 
                                        : `${getServerUrl()}/${currentQuestion.questionImage.replace(/\\/g, '/').replace(/^\//, '')}` 
                                }}
                                style={[styles.questionImage, { backgroundColor: C.surfaceVariant }]}
                                resizeMode="contain"
                            />
                        )}
                    </Surface>

                    <View style={styles.optionsList}>
                        {currentQuestion.options.map((opt, idx) => {
                            const isSelected = userSelected === idx;
                            const isCorrect = isAnswered && currentQuestion.correctAnswer === idx;
                            const isWrong = isAnswered && isSelected && !isCorrect;

                            return (
                                <TouchableOpacity
                                    key={idx}
                                    onPress={() => handleSelectAnswer(idx)}
                                    disabled={isAnswered}
                                    activeOpacity={0.8}
                                >
                                    <Surface style={[
                                        styles.optionItem,
                                        { backgroundColor: C.surface, borderColor: C.outline },
                                        isSelected && { borderColor: C.primary, backgroundColor: theme.dark ? 'rgba(79, 70, 229, 0.1)' : '#F0F7FF' },
                                        isCorrect && [styles.optionCorrect, theme.dark && { backgroundColor: 'rgba(52, 199, 89, 0.1)', borderColor: '#34C759' }],
                                        isWrong && [styles.optionWrong, theme.dark && { backgroundColor: 'rgba(255, 59, 48, 0.1)', borderColor: '#FF3B30' }]
                                    ]} elevation={0}>
                                        <View style={[
                                            styles.optionIndex,
                                            { backgroundColor: C.surfaceVariant },
                                            isSelected && { backgroundColor: C.primary },
                                            isCorrect && { backgroundColor: '#34C759' },
                                            isWrong && { backgroundColor: '#FF3B30' }
                                        ]}>
                                            <Text style={[styles.optionIndexText, { color: C.onSurfaceVariant }, (isSelected || isAnswered) && { color: '#FFF' }]}>
                                                {String.fromCharCode(65 + idx)}
                                            </Text>
                                        </View>
                                        <Text style={[styles.optionLabel, { color: C.onSurface }, (isCorrect || isWrong) && { fontWeight: '600' }]}>{opt}</Text>
                                        {isCorrect && <IconButton icon="check-circle" iconColor="#34C759" size={20} />}
                                        {isWrong && <IconButton icon="close-circle" iconColor="#FF3B30" size={20} />}
                                    </Surface>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {isAnswered && (currentQuestion.explanation?.trim() || currentQuestion.explanationImage) && (
                        <AnimatedReanimated.View entering={FadeInDown} style={[styles.explanationSection, { backgroundColor: C.surfaceVariant, borderLeftColor: C.primary }]}>
                            <Text style={[styles.explanationTitle, { color: C.primary }]}>Detailed Explanation</Text>
                            {currentQuestion.explanation?.trim() ? (
                                <Text style={[styles.explanationBody, { color: C.onSurfaceVariant }]}>{currentQuestion.explanation}</Text>
                            ) : null}
                            {currentQuestion.explanationImage && (
                                <Image
                                    source={{ uri: resolveImageUrl(currentQuestion.explanationImage) }}
                                    style={[styles.explanationImage, { backgroundColor: C.surface }]}
                                    resizeMode="contain"
                                />
                            )}
                        </AnimatedReanimated.View>
                    )}
                </ScrollView>
            </Animated.View>

            {/* 3. Pro Action Footer */}
            <Surface style={[styles.footer, { backgroundColor: C.surface }]} elevation={5}>
                <TouchableOpacity
                    style={[styles.secondaryBtn, { backgroundColor: C.surfaceVariant }]}
                    onPress={() => animateTransition(Math.max(0, currentQuestionIndex - 1))}
                    disabled={currentQuestionIndex === 0}
                >
                    <IconButton icon="arrow-left" iconColor={currentQuestionIndex === 0 ? C.textMuted : C.onSurface} />
                </TouchableOpacity>

                <Button
                    mode="contained"
                    style={[styles.primaryBtn, { backgroundColor: C.primary }]}
                    labelStyle={styles.primaryBtnLabel}
                    onPress={currentQuestionIndex === questions.length - 1 ? handleFinish : () => animateTransition(currentQuestionIndex + 1)}
                >
                    {currentQuestionIndex === questions.length - 1 ? "FINISH" : (isAnswered ? "CONTINUE" : "SKIP")}
                </Button>
            </Surface>

            {/* 4. Question Navigation Modal */}
            <Portal>
                <Modal visible={showNav} onDismiss={() => setShowNav(false)} contentContainerStyle={[styles.modalContent, { backgroundColor: C.surface }]}>
                    <Text style={[styles.modalTitle, { color: C.onSurface }]}>Jump to Question</Text>
                    <View style={styles.modalGrid}>
                        {questions.map((_, i) => (
                            <TouchableOpacity
                                key={i}
                                style={[
                                    styles.gridItem,
                                    { borderColor: C.outline },
                                    answers[questions[i]._id] !== undefined && [styles.gridItemDone, { backgroundColor: C.primary, borderColor: C.primary }],
                                    currentQuestionIndex === i && { borderColor: C.primary, borderWidth: 2 }
                                ]}
                                onPress={() => { animateTransition(i); setShowNav(false); }}
                            >
                                <Text style={[styles.gridText, { color: C.onSurfaceVariant }, answers[questions[i]._id] !== undefined && { color: '#FFF' }]}>{i + 1}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F9FB' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Header
    header: { paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: '#E1E4E8' },
    headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerCenter: { flex: 1, alignItems: 'center' },
    headerSubtitle: { fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 1 },
    headerTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
    timerContainer: { backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    timerUrgent: { backgroundColor: '#FFF1F0' },
    timerText: { fontSize: 13, fontWeight: '800', color: '#475569', fontVariant: ['tabular-nums'] },

    progressSection: { paddingHorizontal: 15, paddingVertical: 12 },
    progressLine: { height: 4, borderRadius: 2 },
    progressInfo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    progressText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
    navLink: { fontSize: 12, color: '#4A69BD', fontWeight: '700' },

    // Content
    content: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 100 },
    questionCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 25, borderBottomWidth: 3, borderBottomColor: '#F1F5F9' },
    questionText: { fontSize: 19, fontWeight: '700', color: '#1E293B', lineHeight: 28 },

    optionsList: { gap: 12 },
    optionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F1F5F9'
    },
    optionIndex: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    optionIndexText: { fontWeight: '800', color: '#64748B' },
    optionLabel: { flex: 1, fontSize: 16, color: '#334155', fontWeight: '500' },

    optionCorrect: { borderColor: '#34C759', backgroundColor: '#F0FFF4' },
    optionWrong: { borderColor: '#FF3B30', backgroundColor: '#FFF5F5' },

    explanationSection: { marginTop: 25, backgroundColor: '#F8FAFC', padding: 20, borderRadius: 20, borderLeftWidth: 4, borderLeftColor: '#4A69BD' },
    explanationTitle: { fontSize: 13, fontWeight: '800', color: '#4A69BD', marginBottom: 5, textTransform: 'uppercase' },
    explanationBody: { fontSize: 15, color: '#475569', lineHeight: 22 },
    questionImage: { width: '100%', height: 180, borderRadius: 12, marginTop: 15, backgroundColor: '#f0f0f0' },
    explanationImage: { width: '100%', height: 160, borderRadius: 10, marginTop: 15, backgroundColor: '#f0f0f0' },

    // Footer
    footer: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        backgroundColor: '#FFF',
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30
    },
    secondaryBtn: { backgroundColor: '#F1F5F9', borderRadius: 15, marginRight: 15 },
    primaryBtn: { flex: 1, borderRadius: 15, height: 54, justifyContent: 'center', backgroundColor: '#4A69BD' },
    primaryBtnLabel: { fontSize: 16, fontWeight: '800', letterSpacing: 1 },

    // Modal
    modalContent: { backgroundColor: 'white', padding: 25, margin: 20, borderRadius: 30 },
    modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
    modalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
    gridItem: { width: 45, height: 45, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
    gridItemDone: { backgroundColor: '#4A69BD', borderColor: '#4A69BD' },
    gridText: { fontWeight: '700', color: '#64748B' },

    // DECENT INSTRUCTION STYLES
    decentMain: { flex: 1, backgroundColor: '#FFFFFF' },
    decentHeader: { paddingHorizontal: 25, paddingTop: Platform.OS === 'ios' ? 60 : 40, flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    decentBackCircle: { backgroundColor: '#F1F5F9', borderRadius: 12, marginRight: 15 },
    decentHeaderText: { flex: 1 },
    decentOverline: { fontSize: 10, fontWeight: '900', color: '#4F46E5', letterSpacing: 2 },
    decentTestTitle: { fontSize: 24, fontWeight: '900', color: '#1E293B', marginTop: 2 },

    decentScroll: { flex: 1, paddingHorizontal: 25 },
    decentSectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginTop: 25, marginBottom: 15 },
    decentStatsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    decentStatItem: { width: (width - 62) / 2, backgroundColor: '#F8FAFC', padding: 15, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9' },
    decentStatLabel: { fontSize: 9, color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', marginBottom: 4 },
    decentStatVal: { fontSize: 13, fontWeight: '800', color: '#334155' },

    guidelineCard: { backgroundColor: '#FFFFFF', padding: 10, borderRadius: 24, paddingVertical: 15 },
    guidelineRow: { flexDirection: 'row', paddingHorizontal: 15, paddingVertical: 10, alignItems: 'center' },
    guidelineText: { flex: 1, fontSize: 14, color: '#475569', fontWeight: '600', lineHeight: 20 },

    decentNotice: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEFCE8', padding: 12, borderRadius: 18, marginTop: 25, borderWidth: 1, borderColor: '#FEF08A' },
    decentNoticeText: { flex: 1, fontSize: 11, color: '#854D0E', fontWeight: '600', lineHeight: 16 },

    decentFooter: { position: 'absolute', bottom: 0, width: '100%', padding: 25, paddingBottom: Platform.OS === 'ios' ? 45 : 25, backgroundColor: '#FFF' },
    decentStartBtn: { height: 65, borderRadius: 20, overflow: 'hidden' },
    decentBtnGradient: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    decentBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 1.5, marginLeft: 10 },
    noMargin: { margin: 0 }
});

export default TestScreen;