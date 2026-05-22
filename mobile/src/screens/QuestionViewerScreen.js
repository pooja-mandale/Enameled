import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Card, IconButton, useTheme, Divider, List } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const QuestionViewerScreen = ({ route, navigation }) => {
    const { title, questions, type } = route.params; // type: 'PYQ' or 'MCQ'
    const theme = useTheme();

    const renderMCQOptions = (options, correctAnswer) => {
        return options.map((opt, index) => {
            const letter = String.fromCharCode(65 + index); // A, B, C, D
            const isCorrect = letter === correctAnswer || opt === correctAnswer;
            return (
                <View key={index} style={styles.optionContainer}>
                    <Text style={[styles.optionText, isCorrect && styles.correctOption]}>
                        {letter}. {opt}
                    </Text>
                </View>
            );
        });
    };

    const renderQuestion = ({ item, index }) => {
        const isMCQ = type === 'MCQ';
        return (
            <Card style={styles.questionCard}>
                <Card.Content>
                    <View style={styles.questionHeader}>
                        <Text style={styles.questionNumber}>Question {index + 1}</Text>
                        {item.year && <Text style={styles.yearBadge}>{item.year}</Text>}
                    </View>
                    <Text style={styles.questionText}>{item.question}</Text>

                    <Divider style={styles.divider} />

                    {isMCQ ? (
                        <View style={styles.optionsList}>
                            {renderMCQOptions(item.options, item.correctAnswer)}
                        </View>
                    ) : (
                        <View style={styles.answerContainer}>
                            <Text style={styles.answerLabel}>Answer:</Text>
                            <Text style={styles.answerText}>{item.answer}</Text>
                        </View>
                    )}

                    {item.explanation && (
                        <View style={styles.explanationContainer}>
                            <Text style={styles.explanationLabel}>Explanation:</Text>
                            <Text style={styles.explanationText}>{item.explanation}</Text>
                        </View>
                    )}
                </Card.Content>
            </Card>
        );
    };

    return (
        <View style={styles.container}>
            <BrandHeader
                title={title}
                subtitle={`${type} Set - ${questions.length} Questions`}
                showBack
            />

            <FlatList
                data={questions}
                keyExtractor={(_, index) => index.toString()}
                renderItem={renderQuestion}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <IconButton icon="help-circle-outline" size={80} iconColor="#ccc" />
                        <Text style={styles.emptyText}>No questions in this set.</Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f6fa',
    },
    listContent: {
        padding: 15,
        paddingBottom: 40,
    },
    questionCard: {
        marginBottom: 15,
        borderRadius: 16,
        elevation: 3,
        backgroundColor: '#fff',
    },
    questionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    questionNumber: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#007BFF',
    },
    yearBadge: {
        fontSize: 12,
        backgroundColor: '#E3F2FD',
        color: '#1976D2',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        fontWeight: 'bold',
    },
    questionText: {
        fontSize: 16,
        color: '#2d3436',
        lineHeight: 24,
        marginBottom: 10,
    },
    divider: {
        marginVertical: 10,
    },
    optionsList: {
        marginTop: 5,
    },
    optionContainer: {
        paddingVertical: 6,
    },
    optionText: {
        fontSize: 15,
        color: '#636e72',
    },
    correctOption: {
        color: '#2ecc71',
        fontWeight: 'bold',
    },
    answerContainer: {
        marginTop: 5,
        backgroundColor: '#F8F9FA',
        padding: 10,
        borderRadius: 8,
    },
    answerLabel: {
        fontSize: 12,
        color: '#7f8c8d',
        fontWeight: 'bold',
        marginBottom: 2,
    },
    answerText: {
        fontSize: 15,
        color: '#2d3436',
    },
    explanationContainer: {
        marginTop: 15,
        padding: 10,
        backgroundColor: '#FFF9E6',
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#FFC107',
    },
    explanationLabel: {
        fontSize: 12,
        color: '#856404',
        fontWeight: 'bold',
        marginBottom: 2,
    },
    explanationText: {
        fontSize: 14,
        color: '#856404',
        fontStyle: 'italic',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
    }
});

export default QuestionViewerScreen;
