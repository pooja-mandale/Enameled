import React, { useState } from 'react';
import { View, StyleSheet, FlatList, ScrollView, Modal, TouchableOpacity } from 'react-native';
import { Text, Card, IconButton, Button, TextInput, useTheme, FAB, Portal, ActivityIndicator, Divider } from 'react-native-paper';
import { useGetAllDailyQuestionsQuery, useCreateDailyQuestionMutation, useDeleteDailyQuestionMutation } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

const AdminDailyQuestionsScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data, isLoading, refetch } = useGetAllDailyQuestionsQuery();
    const [createQuestion] = useCreateDailyQuestionMutation();
    const [deleteQuestion] = useDeleteDailyQuestionMutation();

    const questions = data?.data?.questions || [];
    const [isModalVisible, setIsModalVisible] = useState(false);

    // Form State
    const [text, setText] = useState('');
    const [options, setOptions] = useState(['', '', '', '']);
    const [correctAnswer, setCorrectAnswer] = useState(0);
    const [explanation, setExplanation] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleAddQuestion = async () => {
        if (!text || options.some(o => !o) || !explanation) {
            alert("Please fill all fields");
            return;
        }

        setIsSaving(true);
        try {
            await createQuestion({
                text,
                options,
                correctAnswer,
                explanation
            }).unwrap();
            setIsModalVisible(false);
            resetForm();
            refetch();
        } catch (err) {
            alert("Failed to create question");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (confirm("Are you sure you want to delete this question?")) {
            try {
                await deleteQuestion(id).unwrap();
                refetch();
            } catch (err) {
                alert("Failed to delete");
            }
        }
    };

    const resetForm = () => {
        setText('');
        setOptions(['', '', '', '']);
        setCorrectAnswer(0);
        setExplanation('');
    };

    const renderItem = ({ item }) => (
        <Card style={styles.card}>
            <Card.Content>
                <View style={styles.cardHeader}>
                    <Text style={styles.questionText}>{item.text}</Text>
                    <IconButton icon="delete" iconColor="#F44336" size={20} onPress={() => handleDelete(item._id)} />
                </View>
                <View style={styles.optionsList}>
                    {item.options.map((opt, idx) => (
                        <Text key={idx} style={[styles.optionItem, idx === item.correctAnswer && styles.correctOption]}>
                            {idx + 1}. {opt} {idx === item.correctAnswer && "✓"}
                        </Text>
                    ))}
                </View>
                <Divider style={styles.divider} />
                <Text style={styles.explanationLabel}>Explanation:</Text>
                <Text style={styles.explanationText}>{item.explanation}</Text>
            </Card.Content>
        </Card>
    );

    return (
        <View style={styles.container}>
            <BrandHeader title="Daily Practice" subtitle="Manage Practice Questions" showBack navigation={navigation} />

            {isLoading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={theme.colors.primary} /></View>
            ) : (
                <FlatList
                    data={questions}
                    keyExtractor={(item) => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Text style={styles.emptyText}>No daily questions added yet.</Text>
                        </View>
                    }
                />
            )}

            <Portal>
                <Modal visible={isModalVisible} onDismiss={() => setIsModalVisible(false)} contentContainerStyle={styles.modal}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Text style={styles.modalTitle}>Add Daily Question</Text>

                        <TextInput label="Question Text" value={text} onChangeText={setText} mode="outlined" multiline style={styles.input} />

                        <Text style={styles.subTitle}>Options</Text>
                        {options.map((opt, idx) => (
                            <View key={idx} style={styles.optionInputRow}>
                                <TextInput
                                    label={`Option ${idx + 1}`}
                                    value={opt}
                                    onChangeText={(val) => {
                                        const newOpts = [...options];
                                        newOpts[idx] = val;
                                        setOptions(newOpts);
                                    }}
                                    mode="outlined"
                                    style={[styles.input, { flex: 1 }]}
                                />
                                <IconButton
                                    icon={correctAnswer === idx ? "check-circle" : "circle-outline"}
                                    iconColor={correctAnswer === idx ? "#4CAF50" : "#ccc"}
                                    onPress={() => setCorrectAnswer(idx)}
                                />
                            </View>
                        ))}

                        <TextInput label="Explanation" value={explanation} onChangeText={setExplanation} mode="outlined" multiline style={styles.input} />

                        <Button mode="contained" onPress={handleAddQuestion} disabled={isSaving} loading={isSaving} style={styles.saveBtn}>
                            Save Question
                        </Button>
                        <Button mode="text" onPress={() => setIsModalVisible(false)} textColor="#666">
                            Cancel
                        </Button>
                    </ScrollView>
                </Modal>
            </Portal>

            <FAB icon="plus" style={[styles.fab, { backgroundColor: theme.colors.primary }]} color="#fff" onPress={() => setIsModalVisible(true)} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { padding: 15, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 15, elevation: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    questionText: { fontSize: 16, fontWeight: 'bold', flex: 1, marginRight: 10 },
    optionsList: { marginTop: 10 },
    optionItem: { fontSize: 14, color: '#666', marginBottom: 4 },
    correctOption: { color: '#4CAF50', fontWeight: 'bold' },
    divider: { marginVertical: 10 },
    explanationLabel: { fontSize: 12, fontWeight: 'bold', color: '#333' },
    explanationText: { fontSize: 13, color: '#666', fontStyle: 'italic' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
    emptyText: { color: '#999', fontSize: 16 },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15, maxHeight: '80%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    subTitle: { fontSize: 16, fontWeight: 'bold', marginVertical: 10 },
    input: { marginBottom: 10 },
    optionInputRow: { flexDirection: 'row', alignItems: 'center' },
    saveBtn: { marginTop: 10, borderRadius: 10, height: 48, justifyContent: 'center' }
});

export default AdminDailyQuestionsScreen;
