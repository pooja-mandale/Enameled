import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions } from 'react-native';
import { Text, Button, IconButton, ProgressBar, useTheme, Card } from 'react-native-paper';
import { useGetAttendanceQuestionsQuery, useMarkAttendanceMutation } from '../redux/apis/userApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const AttendanceScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data: questionsData, isLoading, isError } = useGetAttendanceQuestionsQuery();
    const [markAttendance, { isLoading: isMarking }] = useMarkAttendanceMutation();

    const questions = questionsData?.data?.questions || [];
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);

    const fadeAnim = useState(new Animated.Value(1))[0];

    const currentQuestion = questions[currentIndex];
    const totalQuestions = questions.length || 5;
    const progress = (currentIndex + 1) / totalQuestions;

    const handleOptionSelect = (index) => {
        if (isAnswered) return;
        setSelectedOption(index);
        setIsAnswered(true);
        if (index === currentQuestion.correctAnswer) {
            setScore(prev => prev + 1);
        }
    };

    const nextQuestion = () => {
        if (currentIndex < totalQuestions - 1) {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }).start(() => {
                setCurrentIndex(currentIndex + 1);
                setSelectedOption(null);
                setIsAnswered(false);
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }).start();
            });
        } else {
            setFinished(true);
        }
    };

    const handleFinish = async () => {
        try {
            await markAttendance().unwrap();
            alert("Daily Practice completed and streak updated!");
            navigation.goBack();
        } catch (err) {
            alert(err.data?.message || "Failed to mark attendance. You might have already done it today.");
            navigation.goBack();
        }
    };

    if (isLoading) return <View style={styles.center}><ProgressBar indeterminate color={theme.colors.primary} style={{ width: 200 }} /></View>;

    if (finished) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <BrandHeader title="Daily Practice" subtitle="Questions Completed!" />
                <View style={styles.resultContainer}>
                    <IconButton icon="trophy" iconColor="#FFD700" size={100} />
                    <Text style={styles.resultTitle}>Well Done!</Text>
                    <Text style={styles.resultText}>You've solved {totalQuestions} questions.</Text>
                    <Text style={[styles.scoreText, { color: theme.colors.primary }]}>Score: {score}/{totalQuestions}</Text>
                    <Button
                        mode="contained"
                        style={styles.finishButton}
                        onPress={handleFinish}
                        loading={isMarking}
                        disabled={isMarking}
                    >
                        Mark me Present
                    </Button>
                </View>
            </View>
        );
    }

    if (!currentQuestion) return <View style={styles.center}><Text>No questions available</Text></View>;

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title="Daily Practice" subtitle={`Question ${currentIndex + 1} of ${totalQuestions}`} />

            <View style={styles.progressContainer}>
                <ProgressBar progress={progress} color={theme.colors.primary} style={styles.progressBar} />
            </View>

            <Animated.View style={[styles.quizContainer, { opacity: fadeAnim }]}>
                <Card style={styles.questionCard}>
                    <Card.Content>
                        <Text style={styles.questionText}>{currentQuestion.text}</Text>
                    </Card.Content>
                </Card>

                <ScrollView style={styles.optionsContainer}>
                    {currentQuestion.options.map((option, index) => {
                        let bgColor = theme.colors.surface;
                        let borderColor = '#ddd';

                        if (isAnswered) {
                            if (index === currentQuestion.correctAnswer) {
                                bgColor = '#d4edda'; // green
                                borderColor = '#28a745';
                            } else if (index === selectedOption) {
                                bgColor = '#f8d7da'; // red
                                borderColor = '#dc3545';
                            }
                        } else if (selectedOption === index) {
                            borderColor = theme.colors.primary;
                        }

                        return (
                            <TouchableOpacity
                                key={index}
                                style={[styles.optionButton, { backgroundColor: bgColor, borderColor: borderColor }]}
                                onPress={() => handleOptionSelect(index)}
                                disabled={isAnswered}
                            >
                                <Text style={styles.optionText}>{option}</Text>
                                {isAnswered && index === currentQuestion.correctAnswer && <IconButton icon="check-circle" iconColor="#28a745" size={20} />}
                                {isAnswered && index === selectedOption && index !== currentQuestion.correctAnswer && <IconButton icon="close-circle" iconColor="#dc3545" size={20} />}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {isAnswered && (
                    <Card style={[styles.explanationCard, { backgroundColor: selectedOption === currentQuestion.correctAnswer ? '#e8f5e9' : '#fff3e0' }]}>
                        <Card.Content>
                            <View style={styles.explanationHeader}>
                                <IconButton icon="information" size={20} iconColor={selectedOption === currentQuestion.correctAnswer ? '#2e7d32' : '#e65100'} />
                                <Text style={[styles.explanationTitle, { color: selectedOption === currentQuestion.correctAnswer ? '#2e7d32' : '#e65100' }]}>
                                    {selectedOption === currentQuestion.correctAnswer ? "Correct!" : "Explanation"}
                                </Text>
                            </View>
                            <Text style={styles.explanationText}>
                                {currentQuestion.explanation}
                            </Text>
                        </Card.Content>
                    </Card>
                )}
            </Animated.View>

            {isAnswered && (
                <Button mode="contained" style={styles.nextButton} onPress={nextQuestion}>
                    {currentIndex === totalQuestions - 1 ? "Finish & Collect Streak" : "Next Question"}
                </Button>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    progressContainer: { paddingHorizontal: 20, marginTop: 10 },
    progressBar: { height: 8, borderRadius: 4 },
    quizContainer: { flex: 1, padding: 20 },
    questionCard: { elevation: 4, borderRadius: 15, marginBottom: 20 },
    questionText: { fontSize: 18, fontWeight: 'bold' },
    optionsContainer: { flex: 1 },
    optionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 12,
        borderWidth: 1.5,
        marginBottom: 10,
        justifyContent: 'space-between'
    },
    optionText: { fontSize: 16, flex: 1 },
    nextButton: { margin: 20, borderRadius: 10, height: 50, justifyContent: 'center' },
    explanationCard: { marginTop: 20, borderRadius: 12, borderLeftWidth: 5, borderLeftColor: '#007BFF' },
    explanationHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
    explanationTitle: { fontWeight: 'bold', fontSize: 16 },
    explanationText: { fontSize: 14, color: '#555', lineHeight: 20 },
    resultContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    resultTitle: { fontSize: 28, fontWeight: 'bold', marginTop: 10 },
    resultText: { fontSize: 16, color: '#666', marginTop: 5 },
    scoreText: { fontSize: 24, fontWeight: 'bold', marginVertical: 20 },
    finishButton: { width: '80%', borderRadius: 10, height: 50, justifyContent: 'center' }
});

export default AttendanceScreen;
