import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, BackHandler, TouchableOpacity } from 'react-native';
import { ProgressBar, Button, RadioButton, ActivityIndicator, Text, Surface, useTheme, IconButton } from 'react-native-paper';
import { useGetTestQuery, useSubmitTestMutation } from '../redux/apis/testApi';
import { CommonActions } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

const TestScreen = ({ route, navigation }) => {
    const { testId, testTitle, duration } = route.params;
    const theme = useTheme();
    const { data, isLoading } = useGetTestQuery(testId);
    const [submitTest, { isLoading: isSubmitting }] = useSubmitTestMutation();

    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(duration * 60);

    // Prevent going back
    useEffect(() => {
        const backAction = () => {
            Alert.alert("Hold on!", "Are you sure you want to quit the test? Progress will be lost.", [
                { text: "Cancel", onPress: () => null, style: "cancel" },
                { text: "YES", onPress: () => navigation.goBack() }
            ]);
            return true;
        };

        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
        return () => backHandler.remove();
    }, []);

    useEffect(() => {
        if (timeLeft <= 0) {
            handleFinish();
            return;
        }
        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [timeLeft]);

    const handleSelectAnswer = (questionId, index) => {
        if (answers[questionId] !== undefined) return;
        setAnswers(prev => ({ ...prev, [questionId]: index }));
    };

    const handleNext = () => {
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        }
    };

    const confirmFinish = () => {
        Alert.alert(
            "Final Submission",
            "Are you sure you want to end the test and submit your answers?",
            [
                { text: "Continue Test", style: "cancel" },
                { text: "Submit Now", onPress: handleFinish, style: 'destructive' }
            ]
        );
    };

    const handleFinish = async () => {
        try {
            const result = await submitTest({ id: testId, answers }).unwrap();
            const { score, totalMarks, percentage } = result.data.result;

            navigation.replace('TestResult', {
                score,
                totalMarks,
                percentage,
                testTitle
            });
        } catch (err) {
            console.error(err);
            Alert.alert("Submission Error", "There was an issue submitting your test. Please try again.");
        }
    };

    if (isLoading) return (
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={{ marginTop: 20, opacity: 0.6 }}>Preparing your assessment...</Text>
        </View>
    );

    const questions = data?.data?.questions || [];
    const currentQuestion = questions[currentQuestionIndex];

    if (!currentQuestion) return (
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
            <IconButton icon="alert-circle-outline" size={60} iconColor={theme.colors.error} />
            <Text style={{ color: theme.colors.onSurface }}>No questions found.</Text>
        </View>
    );

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    const userSelected = answers[currentQuestion._id];
    const isAnswered = userSelected !== undefined;

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {/* Dynamic Header */}
            <Surface style={styles.header} elevation={4}>
                <LinearGradient
                    colors={['#007BFF', '#FF3B30']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.headerGradient}
                >
                    <View style={styles.headerTop}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.headerTitle} numberOfLines={1}>{testTitle}</Text>
                            <Text style={styles.qIndicator}>Portal of Excellence • Active</Text>
                        </View>
                        <Surface style={[styles.timerSurface, { backgroundColor: timeLeft < 60 ? '#FF3B3020' : 'rgba(255,255,255,0.2)' }]} elevation={0}>
                            <IconButton icon="clock-fast" size={20} iconColor={timeLeft < 60 ? '#FF3B30' : '#fff'} style={{ margin: 0 }} />
                            <Text style={[styles.timerText, { color: timeLeft < 60 ? '#FF3B30' : '#fff' }]}>{formatTime(timeLeft)}</Text>
                        </Surface>
                    </View>
                    <View style={styles.progressContainer}>
                        <ProgressBar
                            progress={(currentQuestionIndex + 1) / questions.length}
                            color="#fff"
                            style={styles.mainProgress}
                        />
                        <View style={styles.progressTextRow}>
                            <Text style={styles.progressText}>Step {currentQuestionIndex + 1} of {questions.length}</Text>
                            <Text style={styles.progressText}>{Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% Complete</Text>
                        </View>
                    </View>
                </LinearGradient>
            </Surface>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Surface style={[styles.questionCard, { backgroundColor: theme.dark ? '#1e1e1e' : '#fff' }]} elevation={2}>
                    <View style={styles.questionHeader}>
                        <View style={styles.qTag}>
                            <Text style={styles.qTagText}>QUESTION {currentQuestionIndex + 1}</Text>
                        </View>
                        <View style={styles.marksBadge}>
                            <IconButton icon="shield-check-outline" size={14} iconColor={theme.colors.primary} style={{ margin: 0 }} />
                            <Text style={[styles.marksText, { color: theme.colors.primary }]}>1.0 Mark</Text>
                        </View>
                    </View>

                    <Text style={[styles.questionText, { color: theme.colors.onSurface }]}>{currentQuestion.text}</Text>

                    <View style={styles.optionsList}>
                        {currentQuestion.options.map((opt, idx) => {
                            const isSelected = userSelected === idx;
                            const isCorrect = currentQuestion.correctAnswer === idx;

                            let bgColor = theme.colors.surface;
                            let bColor = theme.colors.outlineVariant;
                            let tColor = theme.colors.onSurface;

                            if (isAnswered) {
                                if (isCorrect) {
                                    bgColor = '#28A74520'; // Zen Green
                                    bColor = '#28A745';
                                    tColor = '#19692C';
                                } else if (isSelected) {
                                    bgColor = '#FF3B3020'; // Gentle Red
                                    bColor = '#FF3B30';
                                    tColor = '#801D18';
                                }
                            } else if (isSelected) {
                                bgColor = theme.colors.primaryContainer;
                                bColor = theme.colors.primary;
                                tColor = theme.colors.onPrimaryContainer;
                            }

                            return (
                                <TouchableOpacity
                                    key={idx}
                                    activeOpacity={0.8}
                                    onPress={() => handleSelectAnswer(currentQuestion._id, idx)}
                                    disabled={isAnswered}
                                    style={styles.optionWrapper}
                                >
                                    <View style={[styles.optionBox, { backgroundColor: bgColor, borderColor: bColor, borderWidth: (isSelected || (isAnswered && isCorrect)) ? 2 : 1 }]}>
                                        <View style={[styles.alphaIcon, { backgroundColor: bColor + '20' }]}>
                                            <Text style={[styles.alphaText, { color: bColor }]}>{String.fromCharCode(65 + idx)}</Text>
                                        </View>
                                        <Text style={[styles.optionLabel, { color: tColor, fontWeight: (isSelected || (isAnswered && isCorrect)) ? '700' : '500' }]}>{opt}</Text>
                                        {(isAnswered && isCorrect) && <IconButton icon="check-decagram" iconColor="#28A745" size={20} style={{ margin: 0 }} />}
                                        {(isAnswered && isSelected && !isCorrect) && <IconButton icon="close-circle-outline" iconColor="#FF3B30" size={20} style={{ margin: 0 }} />}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {isAnswered && (
                        <Surface style={[styles.explanationCard, { backgroundColor: userSelected === currentQuestion.correctAnswer ? '#28A74520' : '#FF7A0020' }]}>
                            <View style={styles.expHeader}>
                                <IconButton icon="lightbulb-outline" iconColor={userSelected === currentQuestion.correctAnswer ? "#28A745" : "#FF7A00"} size={18} />
                                <Text style={[styles.expTitle, { color: userSelected === currentQuestion.correctAnswer ? "#19692C" : "#803D00" }]}>Learning Perspective</Text>
                            </View>
                            <Text style={styles.expContent}>
                                {currentQuestion.explanation || "The correct choice is Option " + String.fromCharCode(65 + currentQuestion.correctAnswer) + "."}
                            </Text>
                        </Surface>
                    )}
                </Surface>
            </ScrollView>

            {/* Premium Footer */}
            <Surface style={styles.footer} elevation={5}>
                <View style={styles.footerInner}>
                    <Button
                        mode="outlined"
                        onPress={confirmFinish}
                        style={styles.endBtn}
                        textColor="#FF3B30"
                        labelStyle={{ fontWeight: 'bold' }}
                    >
                        End Test
                    </Button>
                    <Button
                        mode="contained"
                        disabled={!isAnswered}
                        onPress={currentQuestionIndex === questions.length - 1 ? confirmFinish : handleNext}
                        style={[styles.nextBtn, { backgroundColor: theme.colors.primary }]}
                        contentStyle={{ height: 50 }}
                        labelStyle={{ fontWeight: 'bold', fontSize: 16 }}
                        loading={isSubmitting}
                    >
                        {currentQuestionIndex === questions.length - 1 ? "Analyze Results" : "Continue"}
                    </Button>
                </View>
            </Surface>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { overflow: 'hidden', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerGradient: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20 },
    headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    qIndicator: { color: 'rgba(255,255,255,0.6)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 },
    timerSurface: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
    timerText: { fontSize: 16, fontWeight: '900', marginLeft: 4 },
    progressContainer: { marginTop: 5 },
    mainProgress: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)' },
    progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    progressText: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '600' },

    content: { padding: 20, paddingBottom: 150 },
    questionCard: { borderRadius: 25, padding: 20 },
    questionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    qTag: { backgroundColor: '#f0f0f0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
    qTagText: { fontSize: 10, fontWeight: 'bold', color: '#666' },
    marksBadge: { flexDirection: 'row', alignItems: 'center' },
    marksText: { fontSize: 12, fontWeight: 'bold' },
    questionText: { fontSize: 20, lineHeight: 28, fontWeight: '600', marginBottom: 25 },

    optionsList: { gap: 12 },
    optionWrapper: { width: '100%' },
    optionBox: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 18, borderVertical: 1.5 },
    alphaIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    alphaText: { fontSize: 14, fontWeight: 'bold' },
    optionLabel: { flex: 1, fontSize: 16 },

    explanationCard: { marginTop: 25, padding: 15, borderRadius: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: '#ddd' },
    expHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
    expTitle: { fontSize: 13, fontWeight: 'bold', marginLeft: 5 },
    expContent: { fontSize: 14, lineHeight: 22, color: '#555', paddingHorizontal: 5 },

    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 30 },
    footerInner: { flexDirection: 'row', padding: 20, gap: 15 },
    endBtn: { flex: 0.8, borderRadius: 15, borderColor: '#FF3B30', borderWidth: 1.5 },
    nextBtn: { flex: 1.2, borderRadius: 15 },
});

export default TestScreen;
