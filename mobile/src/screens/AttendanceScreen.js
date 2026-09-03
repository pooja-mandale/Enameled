import React, { useState, useEffect, useRef } from 'react';
import {
    View, StyleSheet, TouchableOpacity, ScrollView,
    Animated, Dimensions, Image, Modal, Alert
} from 'react-native';
import { Text, Button, IconButton, ProgressBar, useTheme, Card, Surface } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useSelector } from 'react-redux';
import {
    useGetAttendanceQuestionsQuery,
    useMarkAttendanceMutation,
    useGetUserActivityQuery,
    useSaveProgressMutation
} from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';

const { width } = Dimensions.get('window');
const MILESTONE = 10;

// Key to store today's attendance status in AsyncStorage (user-scoped)
const getTodayKey = (id) => {
    const d = new Date();
    return `attendance_marked_${id || 'guest'}_${d.getFullYear()}_${d.getMonth()}_${d.getDate()}`;
};

// ─── Animated loading dot ────────────────────────────────────────────────────
const LoadingDot = ({ delay }) => {
    const anim = useRef(new Animated.Value(0.3)).current;
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.delay(delay),
                Animated.timing(anim, { toValue: 1, duration: 400, useNativeDriver: true }),
                Animated.timing(anim, { toValue: 0.3, duration: 400, useNativeDriver: true }),
            ])
        ).start();
    }, []);
    return <Animated.View style={[styles.dot, { opacity: anim }]} />;
};

const AttendanceScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;

    const { user, darkMode } = useSelector((state) => state.auth);
    const userId = user?._id || user?.id || '';

    const { data: questionsData, isLoading, isFetching, isError, refetch } = useGetAttendanceQuestionsQuery();
    const [markAttendance, { isLoading: isMarkingAttendance }] = useMarkAttendanceMutation();
    const { data: activityData } = useGetUserActivityQuery();
    const [saveProgress] = useSaveProgressMutation();

    // Support both response shapes: { data: [] } and { data: { questions: [] } }
    const rawData = questionsData?.data;
    const questions = Array.isArray(rawData) ? rawData
        : Array.isArray(rawData?.questions) ? rawData.questions
            : [];

    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [solvedThisSession, setSolvedThisSession] = useState(0);

    // ─── Attendance marked state ─────────────────────────────────────────────
    const [attendanceMarked, setAttendanceMarked] = useState(false);
    const [attendanceChecked, setAttendanceChecked] = useState(false); // true once AsyncStorage read done

    // Helper: persist marked status locally for current user
    const persistMarked = async () => {
        try {
            if (userId) {
                await AsyncStorage.setItem(getTodayKey(userId), 'true');
            }
        } catch (_) { }
    };

    // Helper: update state + persist
    const markLocally = async () => {
        setAttendanceMarked(true);
        await persistMarked();
    };

    // On mount or user change: check AsyncStorage for today's attendance for THIS user
    useEffect(() => {
        const checkLocalAttendance = async () => {
            try {
                if (userId) {
                    const val = await AsyncStorage.getItem(getTodayKey(userId));
                    if (val === 'true') {
                        setAttendanceMarked(true);
                    } else {
                        setAttendanceMarked(false);
                    }
                } else {
                    setAttendanceMarked(false);
                }
            } catch (_) {
                setAttendanceMarked(false);
            }
            setAttendanceChecked(true);
        };
        checkLocalAttendance();
    }, [userId]);

    // ── Guard: only restore currentIndex ONCE on first load ─────────────────
    const progressInitialized = useRef(false);

    // Sync from server: restore progress (once) + check attendance for current user
    useEffect(() => {
        if (activityData) {
            // Restore question index ONLY on first load
            if (!progressInitialized.current && questions.length > 0) {
                progressInitialized.current = true;
                const savedIndex = activityData?.data?.user?.questionProgress?.['daily-practice'] || 0;
                const safeIndex = savedIndex < questions.length ? savedIndex : 0;
                setCurrentIndex(safeIndex);
            }
            // Check server attendance
            const userObj = activityData?.data?.user;
            const attendanceArr = userObj?.attendance;
            const lastAttendanceDate = userObj?.lastAttendanceDate;

            let markedToday = false;

            if (lastAttendanceDate) {
                const lastD = new Date(lastAttendanceDate);
                const today = new Date();
                if (lastD.getFullYear() === today.getFullYear() &&
                    lastD.getMonth() === today.getMonth() &&
                    lastD.getDate() === today.getDate()) {
                    markedToday = true;
                }
            }

            if (!markedToday && Array.isArray(attendanceArr) && attendanceArr.length > 0) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                markedToday = attendanceArr.some(entry => {
                    const entryDate = typeof entry === 'string' || entry instanceof Date ? entry : entry?.date;
                    if (!entryDate) return false;
                    const d = new Date(entryDate);
                    d.setHours(0, 0, 0, 0);
                    return d.getTime() === today.getTime();
                });
            }

            if (markedToday) {
                setAttendanceMarked(true);
                if (userId) {
                    AsyncStorage.setItem(getTodayKey(userId), 'true').catch(() => { });
                }
            } else {
                setAttendanceMarked(false);
                if (userId) {
                    AsyncStorage.removeItem(getTodayKey(userId)).catch(() => { });
                }
            }
        }
    }, [activityData, questions, userId]);

    // ─── Milestone toast ────────────────────────────────────────────────────
    const [showMilestoneToast, setShowMilestoneToast] = useState(false);
    const milestoneAnim = useRef(new Animated.Value(0)).current;
    const toastShownForMilestone = useRef(false);

    useEffect(() => {
        if (solvedThisSession >= MILESTONE && !toastShownForMilestone.current && !attendanceMarked) {
            toastShownForMilestone.current = true;
            setShowMilestoneToast(true);
            Animated.sequence([
                Animated.spring(milestoneAnim, { toValue: 1, useNativeDriver: true, friction: 5 }),
                Animated.delay(3500),
                Animated.timing(milestoneAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
            ]).start(() => setShowMilestoneToast(false));
        }
    }, [solvedThisSession, attendanceMarked]);

    const [selectedImage, setSelectedImage] = useState(null);
    const fadeAnim = useRef(new Animated.Value(1)).current;

    const totalQuestions = questions.length;
    const currentQuestion = questions[currentIndex % (totalQuestions || 1)];
    const canMarkAttendance = solvedThisSession >= MILESTONE;
    const milestoneProgress = attendanceMarked ? 1 : Math.min(solvedThisSession, MILESTONE) / MILESTONE;
    const isDarkMode = darkMode || theme.dark;

    const resolveImageUrl = (path) => {
        if (!path || typeof path !== 'string') return null;
        if (path.startsWith('http') || path.startsWith('file') || path.startsWith('content') || path.startsWith('data') || path.startsWith('blob')) return path;
        let cleanPath = path.replace(/\\/g, '/');
        if (cleanPath.includes('uploads/')) {
            cleanPath = 'uploads/' + cleanPath.split('uploads/').pop();
        } else {
            cleanPath = cleanPath.replace(/^\//, '');
        }
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    // ─── Handlers ───────────────────────────────────────────────────────────
    const handleOptionSelect = async (index) => {
        if (isAnswered) return;
        setSelectedOption(index);
        setIsAnswered(true);
        setSolvedThisSession(prev => prev + 1);

        const nextIdx = currentIndex + 1;
        try {
            await saveProgress({
                chapterId: 'daily',
                type: 'practice',
                nextIndex: nextIdx >= totalQuestions ? 0 : nextIdx,
            }).unwrap();
        } catch (e) {
        }
    };

    const nextQuestion = () => {
        Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
            const nextIdx = currentIndex + 1 >= totalQuestions ? 0 : currentIndex + 1;
            setCurrentIndex(nextIdx);
            setSelectedOption(null);
            setIsAnswered(false);
            Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
        });
    };

    const handleMarkAttendance = async () => {
        // ── Guard: user must solve at least 10 questions ─────────────────────
        if (!canMarkAttendance) {
            Alert.alert(
                '🔥 Keep Going!',
                `You must solve at least ${MILESTONE} questions to mark your daily attendance. You have solved ${solvedThisSession}/${MILESTONE} questions so far!`,
                [{ text: 'Continue' }]
            );
            return;
        }

        // ── 10+ questions solved — mark attendance ──────────────────
        try {
            await markAttendance().unwrap();
            await markLocally();
            Alert.alert(
                '🎉 Attendance Marked!',
                'Keep the streak alive! 🔥 Come back tomorrow!',
                [{ text: 'Done', onPress: () => navigation.goBack() }]
            );
        } catch (err) {
            const msg = (err?.data?.message || 'Failed to mark attendance.').toLowerCase();
            if (msg.includes('already')) {
                await markLocally();
                Alert.alert('✅ Already Marked!', 'Your attendance for today is already recorded!');
            } else {
                Alert.alert('Error', err?.data?.message || 'Failed to mark attendance.');
            }
        }
    };

    // ─── Render guards ──────────────────────────────────────────────────────
    if (isLoading || isFetching) {
        return (
            <LinearGradient
                colors={['#4158D0', '#C850C0', '#FF7A00']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.brandedScreen}
            >
                <View style={styles.brandedBlob1} />
                <View style={styles.brandedBlob2} />
                <Image
                    source={require('../../assets/logo.png')}
                    style={styles.brandedLogo}
                    resizeMode="contain"
                />
                <Text style={styles.brandedTitle}>Daily Practice</Text>
                <Text style={styles.brandedSub}>Loading your questions...</Text>
                <View style={styles.dotsRow}>
                    {[0, 1, 2].map(i => (
                        <LoadingDot key={i} delay={i * 200} />
                    ))}
                </View>
            </LinearGradient>
        );
    }

    if (isError || totalQuestions === 0) {
        return (
            <LinearGradient
                colors={['#4158D0', '#C850C0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.brandedScreen}
            >
                <View style={styles.brandedBlob1} />
                <View style={styles.brandedBlob2} />
                <Image
                    source={require('../../assets/logo.png')}
                    style={[styles.brandedLogo, { opacity: 0.5 }]}
                    resizeMode="contain"
                />
                <IconButton icon="wifi-off" size={48} iconColor="#fff" style={{ margin: 0 }} />
                <Text style={styles.brandedTitle}>
                    {isError ? 'Connection Error' : 'No Questions Yet'}
                </Text>
                <Text style={styles.brandedSub}>
                    {isError
                        ? 'Could not load questions.\nCheck your connection and try again.'
                        : 'Admin has not added daily practice questions yet.'}
                </Text>
                <Button
                    mode="contained"
                    onPress={refetch}
                    icon="refresh"
                    style={styles.brandedBtn}
                    buttonColor="rgba(255,255,255,0.25)"
                    textColor="#fff"
                >
                    Retry
                </Button>
                <Button
                    mode="text"
                    onPress={() => navigation.goBack()}
                    textColor="rgba(255,255,255,0.7)"
                    style={{ marginTop: 8 }}
                >
                    Go Back
                </Button>
            </LinearGradient>
        );
    }

    // ─── Main render ────────────────────────────────────────────────────────
    return (
        <View style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : C.background }]}>
            {/* Background elements must render first without zIndex:-1 to work on Android */}
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]} pointerEvents="none">
                <Image
                    source={require('../../assets/adaptive-icon.png')}
                    style={{ width: width * 0.75, height: width * 0.75, opacity: isDarkMode ? 0.04 : 0.12, marginTop: -50 }}
                    resizeMode="contain"
                />
            </View>

            {/* Header */}
            <BrandHeader
                title="Daily Practice"
                subtitle={`Question ${currentIndex + 1} of ${totalQuestions}  •  Solved Today: ${solvedThisSession}`}
                showBack
                navigation={navigation}
            />

            {/* ── Attendance status strip ─────────────────────────────────── */}
            {attendanceMarked ? (
                // GREEN BANNER: attendance already done today — no button shown
                <View style={styles.alreadyMarkedBanner}>
                    <IconButton icon="check-circle" iconColor="#fff" size={20} style={{ margin: 0 }} />
                    <Text style={styles.alreadyMarkedText}>
                        ✅ Attendance marked for today! Keep practising 🔥
                    </Text>
                </View>
            ) : (
                // PROGRESS STRIP: shows how close to 10
                <View style={styles.milestoneStrip}>
                    <Text style={[styles.milestoneLabel, { color: isDarkMode ? '#CBD5E1' : '#555' }]}>
                        {canMarkAttendance
                            ? '✅ Ready to mark attendance!'
                            : `🔥 ${solvedThisSession}/${MILESTONE} to unlock attendance`}
                    </Text>
                    <ProgressBar
                        progress={milestoneProgress}
                        color={canMarkAttendance ? '#10B981' : theme.colors.primary}
                        style={styles.milestoneBar}
                    />
                </View>
            )}

            {/* Quiz area */}
            <Animated.View style={[styles.quizContainer, { opacity: fadeAnim }]}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <Card style={[styles.questionCard, {
                        backgroundColor: isDarkMode ? '#1E293B' : C.card,
                        borderColor: isDarkMode ? '#334155' : 'transparent',
                        borderWidth: isDarkMode ? 1 : 0
                    }]}>
                        <Card.Content>
                            <Text style={[styles.questionText, { color: isDarkMode ? '#F8FAFC' : '#1A1C1E' }]}>{currentQuestion.text}</Text>
                            {(currentQuestion.questionImage || currentQuestion.image) && (
                                <Image
                                    source={{ uri: resolveImageUrl(currentQuestion.questionImage || currentQuestion.image) }}
                                    style={styles.questionImage}
                                    resizeMode="contain"
                                />
                            )}
                        </Card.Content>
                    </Card>

                    <View style={styles.optionsContainer}>
                        {currentQuestion.options.map((option, index) => {
                            let bgColor = isDarkMode ? '#1E293B' : C.card;
                            let borderColor = isDarkMode ? '#334155' : '#E2E8F0';
                            let optionTextColor = isDarkMode ? '#F1F5F9' : '#333333';

                            if (isAnswered) {
                                if (index === currentQuestion.correctAnswer) {
                                    bgColor = isDarkMode ? 'rgba(16, 185, 129, 0.2)' : '#d4edda';
                                    borderColor = isDarkMode ? '#10B981' : '#28a745';
                                    optionTextColor = isDarkMode ? '#6EE7B7' : '#155724';
                                } else if (index === selectedOption) {
                                    bgColor = isDarkMode ? 'rgba(239, 68, 68, 0.2)' : '#f8d7da';
                                    borderColor = isDarkMode ? '#EF4444' : '#dc3545';
                                    optionTextColor = isDarkMode ? '#FCA5A5' : '#721c24';
                                }
                            } else if (selectedOption === index) {
                                borderColor = isDarkMode ? '#60A5FA' : theme.colors.primary;
                                bgColor = isDarkMode ? 'rgba(59, 130, 246, 0.15)' : 'rgba(0, 123, 255, 0.05)';
                            }

                            return (
                                <TouchableOpacity
                                    key={index}
                                    style={[styles.optionButton, { backgroundColor: bgColor, borderColor }]}
                                    onPress={() => handleOptionSelect(index)}
                                    disabled={isAnswered}
                                >
                                    <Text style={[styles.optionText, { color: optionTextColor }]}>{option}</Text>
                                    {isAnswered && index === currentQuestion.correctAnswer && (
                                        <IconButton icon="check-circle" iconColor={isDarkMode ? '#10B981' : '#28a745'} size={20} />
                                    )}
                                    {isAnswered && index === selectedOption && index !== currentQuestion.correctAnswer && (
                                        <IconButton icon="close-circle" iconColor={isDarkMode ? '#EF4444' : '#dc3545'} size={20} />
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {isAnswered && (currentQuestion.explanation || currentQuestion.explanationImage) && (
                        <Card style={[styles.explanationCard, {
                            backgroundColor: selectedOption === currentQuestion.correctAnswer 
                                ? (isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#e8f5e9')
                                : (isDarkMode ? 'rgba(249, 115, 22, 0.15)' : '#fff3e0'),
                            borderLeftColor: selectedOption === currentQuestion.correctAnswer
                                ? (isDarkMode ? '#10B981' : '#2e7d32')
                                : (isDarkMode ? '#F97316' : '#e65100'),
                            borderColor: isDarkMode ? '#334155' : 'transparent',
                            borderWidth: isDarkMode ? 1 : 0
                        }]}>
                            <Card.Content>
                                <View style={styles.explanationHeader}>
                                    <IconButton
                                        icon="information" size={20}
                                        iconColor={selectedOption === currentQuestion.correctAnswer 
                                            ? (isDarkMode ? '#6EE7B7' : '#2e7d32') 
                                            : (isDarkMode ? '#FDBA74' : '#e65100')}
                                    />
                                    <Text style={[styles.explanationTitle, {
                                        color: selectedOption === currentQuestion.correctAnswer 
                                            ? (isDarkMode ? '#6EE7B7' : '#2e7d32') 
                                            : (isDarkMode ? '#FDBA74' : '#e65100')
                                    }]}>
                                        {selectedOption === currentQuestion.correctAnswer ? 'Correct!' : 'Explanation'}
                                    </Text>
                                </View>
                                <Text style={[styles.explanationText, { color: isDarkMode ? '#CBD5E1' : '#555' }]}>
                                    {currentQuestion.explanation || "See illustration below."}
                                </Text>
                                {currentQuestion.explanationImage && (
                                    <TouchableOpacity onPress={() => setSelectedImage(resolveImageUrl(currentQuestion.explanationImage))}>
                                        <Image
                                            source={{ uri: resolveImageUrl(currentQuestion.explanationImage) }}
                                            style={styles.explanationImage}
                                            resizeMode="contain"
                                        />
                                    </TouchableOpacity>
                                )}
                            </Card.Content>
                        </Card>
                    )}

                    <View style={{ height: 110 }} />
                </ScrollView>
            </Animated.View>

            {/* Image modal */}
            <Modal visible={!!selectedImage} transparent animationType="fade" onRequestClose={() => setSelectedImage(null)}>
                <TouchableOpacity style={styles.modalBackground} activeOpacity={1} onPress={() => setSelectedImage(null)}>
                    <View style={styles.modalContent}>
                        <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
                        <IconButton icon="close" iconColor="#fff" size={30} style={styles.closeBtn} onPress={() => setSelectedImage(null)} />
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* ── Bottom action bar ──────────────────────────────────────── */}
            {isAnswered && (
                <Surface style={[styles.bottomActions, { 
                    backgroundColor: isDarkMode ? '#0F172A' : C.card,
                    borderTopColor: isDarkMode ? '#1E293B' : 'transparent',
                    borderTopWidth: isDarkMode ? 1 : 0
                }]} elevation={8}>
                    {/* Only show Mark Attendance button AFTER AsyncStorage check is done AND not yet marked */}
                    {attendanceChecked && !attendanceMarked && (
                        <Button
                            mode={canMarkAttendance ? 'contained' : 'outlined'}
                            style={[styles.quitBtn, canMarkAttendance ? styles.quitBtnActive : styles.quitBtnLocked]}
                            contentStyle={{ height: 48 }}
                            onPress={handleMarkAttendance}
                            loading={isMarkingAttendance}
                            disabled={!canMarkAttendance || isMarkingAttendance}
                            icon={canMarkAttendance ? 'calendar-check' : 'lock'}
                            buttonColor={canMarkAttendance ? (isDarkMode ? '#10B981' : '#28a745') : undefined}
                            textColor={canMarkAttendance ? '#fff' : (isDarkMode ? '#64748B' : '#999')}
                        >
                            {canMarkAttendance ? 'Mark Attendance' : `Solve ${MILESTONE - solvedThisSession} more`}
                        </Button>
                    )}
                    <Button
                        mode="contained"
                        style={[styles.mainActionBtn, attendanceMarked && { flex: 2 }]}
                        contentStyle={{ height: 48 }}
                        onPress={nextQuestion}
                    >
                        Next Question
                    </Button>
                </Surface>
            )}

            {/* 🔥 Milestone Toast */}
            {showMilestoneToast && (
                <Animated.View style={[styles.milestoneToast, { transform: [{ scale: milestoneAnim }], opacity: milestoneAnim }]}>
                    <Text style={styles.toastEmoji}>🔥</Text>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.toastTitle}>Keep Your Fire Alive!</Text>
                        <Text style={styles.toastSubtitle}>You've solved 10 questions! Tap "Mark Attendance" now 🎉</Text>
                    </View>
                </Animated.View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    // Attendance already marked banner
    alreadyMarkedBanner: {
        marginHorizontal: 16,
        marginTop: 10,
        marginBottom: 4,
        backgroundColor: '#28a745',
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    alreadyMarkedText: { color: '#fff', fontWeight: '700', fontSize: 13, flex: 1 },

    // Progress strip (shown when not yet marked)
    milestoneStrip: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4 },
    milestoneLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4, color: '#555' },
    milestoneBar: { height: 6, borderRadius: 3 },

    quizContainer: { flex: 1 },
    scrollContent: { padding: 20 },

    questionCard: { elevation: 4, borderRadius: 15, marginBottom: 20 },
    questionText: { fontSize: 18, fontWeight: 'bold' },

    optionsContainer: { paddingBottom: 20 },
    optionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 12,
        borderWidth: 1.5,
        marginBottom: 10,
        justifyContent: 'space-between',
    },
    optionText: { fontSize: 16, flex: 1 },

    explanationCard: { marginTop: 10, borderRadius: 12, borderLeftWidth: 5, borderLeftColor: '#007BFF', marginBottom: 20 },
    explanationHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
    explanationTitle: { fontWeight: 'bold', fontSize: 16 },
    explanationText: { fontSize: 14, color: '#555', lineHeight: 20 },
    explanationImage: { width: '100%', height: 200, borderRadius: 10, marginTop: 15 },
    questionImage: { width: '100%', height: 180, borderRadius: 12, marginTop: 15, backgroundColor: '#f0f0f0' },

    bottomActions: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        padding: 16,
        paddingBottom: 30,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        flexDirection: 'row',
        gap: 10,
        elevation: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    quitBtn: { flex: 1, borderRadius: 12 },
    quitBtnActive: { borderColor: '#28a745' },
    quitBtnLocked: { borderColor: '#ccc' },
    mainActionBtn: { flex: 1.2, borderRadius: 12 },

    modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width, height: Dimensions.get('window').height, justifyContent: 'center', alignItems: 'center' },
    fullImage: { width: '100%', height: '80%' },
    closeBtn: { position: 'absolute', top: 40, right: 20 },

    milestoneToast: {
        position: 'absolute',
        bottom: 120,
        left: 20,
        right: 20,
        backgroundColor: '#1a1a2e',
        borderRadius: 18,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#FF6B35',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 20,
        borderWidth: 1.5,
        borderColor: '#FF6B35',
        zIndex: 999,
    },
    toastEmoji: { fontSize: 36 },
    toastTitle: { fontSize: 15, fontWeight: 'bold', color: '#FF6B35' },
    toastSubtitle: { fontSize: 12, color: '#ccc', marginTop: 2 },

    // ─── Branded loading / error screens ────────────────────────────────────
    brandedScreen: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        overflow: 'hidden',
    },
    brandedBlob1: {
        position: 'absolute',
        width: 350,
        height: 350,
        borderRadius: 175,
        backgroundColor: 'rgba(255,255,255,0.07)',
        top: -80,
        right: -80,
    },
    brandedBlob2: {
        position: 'absolute',
        width: 280,
        height: 280,
        borderRadius: 140,
        backgroundColor: 'rgba(255,255,255,0.05)',
        bottom: -60,
        left: -60,
    },
    brandedLogo: {
        width: width * 0.45,
        height: width * 0.45,
        marginBottom: 20,
    },
    brandedTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 0.5,
        marginBottom: 8,
        textAlign: 'center',
    },
    brandedSub: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.75)',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 28,
    },
    brandedBtn: {
        borderRadius: 12,
        paddingHorizontal: 24,
        marginTop: 8,
    },
    dotsRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#fff',
    },
});

export default AttendanceScreen;
