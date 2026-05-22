import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, ScrollView } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, RadioButton } from 'react-native-paper';
import { useGetTestQuery, useCreateQuestionMutation, useDeleteQuestionMutation } from '../redux/apis/testApi';
import { LinearGradient } from 'expo-linear-gradient';

const QuestionsScreen = ({ route, navigation }) => {
    const { testId, testTitle } = route.params;
    const { data, isLoading } = useGetTestQuery(testId);
    const [createQuestion, { isLoading: isCreating }] = useCreateQuestionMutation();
    const [deleteQuestion] = useDeleteQuestionMutation();

    const [visible, setVisible] = useState(false);
    const [text, setText] = useState('');
    const [option1, setOption1] = useState('');
    const [option2, setOption2] = useState('');
    const [option3, setOption3] = useState('');
    const [option4, setOption4] = useState('');
    const [correctAnswer, setCorrectAnswer] = useState('0'); // Index
    const [marks, setMarks] = useState('1');
    const [explanation, setExplanation] = useState('');

    const showModal = () => setVisible(true);
    const hideModal = () => {
        setVisible(false);
        setText('');
        setOption1(''); setOption2(''); setOption3(''); setOption4('');
        setCorrectAnswer('0');
        setMarks('1');
        setExplanation('');
    };

    const handleCreate = async () => {
        if (!text || !option1 || !option2) {
            Alert.alert("Error", "Question and at least 2 options are required");
            return;
        }

        const options = [option1, option2];
        if (option3) options.push(option3);
        if (option4) options.push(option4);

        try {
            await createQuestion({
                testId,
                text,
                options,
                correctAnswer: Number(correctAnswer),
                marks: Number(marks),
                explanation
            }).unwrap();
            hideModal();
            Alert.alert("Success", "Question added!");
        } catch (err) {
            console.error("Failed to add question", err);
            Alert.alert("Error", "Failed to add question.");
        }
    };

    const handleDelete = (id) => {
        Alert.alert("Delete Question", "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => deleteQuestion(id) }
        ]);
    };

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#007BFF" />;

    const questions = data?.data?.questions || [];

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <View>
                    <Text style={styles.headerTitle}>{testTitle}</Text>
                    <Text style={styles.headerSubtitle}>Manage Questions</Text>
                </View>
            </LinearGradient>

            <FlatList
                data={questions}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item, index }) => (
                    <Card style={styles.card}>
                        <Card.Title
                            title={`Q${index + 1}: ${item.text}`}
                            subtitle={`${item.options.length} Options • Correct: ${item.options[item.correctAnswer]}`}
                            right={(props) => (
                                <IconButton {...props} icon="delete" iconColor="#777" onPress={() => handleDelete(item._id)} />
                            )}
                        />
                        <Card.Content>
                            <Text style={{ color: '#666', fontSize: 12 }}>Marks: {item.marks}</Text>
                        </Card.Content>
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No questions yet. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modal}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Text style={styles.modalTitle}>New Question</Text>
                        <TextInput label="Question Text" value={text} onChangeText={setText} style={styles.input} mode="outlined" multiline />

                        <TextInput label="Option 1" value={option1} onChangeText={setOption1} style={styles.input} mode="outlined" />
                        <TextInput label="Option 2" value={option2} onChangeText={setOption2} style={styles.input} mode="outlined" />
                        <TextInput label="Option 3 (Optional)" value={option3} onChangeText={setOption3} style={styles.input} mode="outlined" />
                        <TextInput label="Option 4 (Optional)" value={option4} onChangeText={setOption4} style={styles.input} mode="outlined" />

                        <Text style={{ marginTop: 10 }}>Correct Option Index (0-3):</Text>
                        <TextInput value={correctAnswer} onChangeText={setCorrectAnswer} keyboardType="numeric" style={styles.input} mode="outlined" />

                        <TextInput label="Marks" value={marks} onChangeText={setMarks} keyboardType="numeric" style={styles.input} mode="outlined" />

                        <TextInput label="Short Explanation (Optional)" value={explanation} onChangeText={setExplanation} style={styles.input} mode="outlined" multiline />

                        <Button mode="contained" onPress={handleCreate} loading={isCreating} disabled={isCreating} style={styles.saveButton}>
                            Save Question
                        </Button>
                    </ScrollView>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" onPress={showModal} label="Add Question" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2, backgroundColor: '#fff' },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#007BFF' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15, maxHeight: '90%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center', color: '#007BFF' },
    input: { marginBottom: 10, backgroundColor: '#fff' },
    saveButton: { marginTop: 10, backgroundColor: '#007BFF' }
});

export default QuestionsScreen;

