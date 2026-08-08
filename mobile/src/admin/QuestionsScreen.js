import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, ScrollView, Platform, Image } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, RadioButton, useTheme } from 'react-native-paper';
import { useGetTestQuery, useCreateQuestionMutation, useDeleteQuestionMutation, useUpdateQuestionMutation } from '../redux/apis/testApi';
import { useUploadImageMutation } from '../redux/apis/contentApi';
import * as DocumentPicker from 'expo-document-picker';
import BrandHeader from '../components/BrandHeader';
import { confirmAction } from '../utils/alertHelper';
import { getServerUrl } from '../utils/config';

const QuestionsScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { testId, testTitle } = route.params;
    const { data, isLoading } = useGetTestQuery(testId);
    const [createQuestion, { isLoading: isCreating }] = useCreateQuestionMutation();
    const [updateQuestion, { isLoading: isUpdating }] = useUpdateQuestionMutation();
    const [deleteQuestion] = useDeleteQuestionMutation();
    const [uploadImage, { isLoading: isUploading }] = useUploadImageMutation();

    const [visible, setVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [text, setText] = useState('');
    const [option1, setOption1] = useState('');
    const [option2, setOption2] = useState('');
    const [option3, setOption3] = useState('');
    const [option4, setOption4] = useState('');
    const [correctAnswer, setCorrectAnswer] = useState('0'); // Index
    const [marks, setMarks] = useState('1');
    const [explanation, setExplanation] = useState('');
    const [explanationImage, setExplanationImage] = useState('');
    const [questionImage, setQuestionImage] = useState('');

    const showModal = () => {
        setIsEditMode(false);
        setEditId(null);
        setVisible(true);
    };

    const handleEdit = (item) => {
        setIsEditMode(true);
        setEditId(item._id);
        setText(item.text);
        setOption1(item.options[0] || '');
        setOption2(item.options[1] || '');
        setOption3(item.options[2] || '');
        setOption4(item.options[3] || '');
        setCorrectAnswer(String(item.correctAnswer || '0'));
        setMarks(String(item.marks || '1'));
        setExplanation(item.explanation || '');
        setExplanationImage(item.explanationImage || '');
        setQuestionImage(item.questionImage || item.image || '');
        setVisible(true);
    };

    const hideModal = () => {
        setVisible(false);
        setIsEditMode(false);
        setEditId(null);
        setText('');
        setOption1(''); setOption2(''); setOption3(''); setOption4('');
        setCorrectAnswer('0');
        setMarks('1');
        setExplanation('');
        setExplanationImage('');
        setQuestionImage('');
    };

    const handlePickImage = async (imgType = 'explanation') => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'image/*',
                copyToCacheDirectory: true
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const file = result.assets[0];
                const formData = new FormData();

                if (Platform.OS === 'web') {
                    const response = await fetch(file.uri);
                    const blob = await response.blob();
                    formData.append('image', blob, file.name);
                } else {
                    formData.append('image', {
                        uri: file.uri,
                        name: file.name,
                        type: file.mimeType || 'image/jpeg'
                    });
                }

                const uploadRes = await uploadImage(formData).unwrap();
                if (uploadRes.status === 'success') {
                    if (imgType === 'question') {
                        setQuestionImage(uploadRes.data.url);
                    } else {
                        setExplanationImage(uploadRes.data.url);
                    }
                    Alert.alert("Success", "Image uploaded successfully!");
                }
            }
        } catch (err) {
            Alert.alert("Error", "Failed to upload image.");
        }
    };

    const resolveImageUrl = (path) => {
        if (!path || typeof path !== 'string') return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    const handleSave = async () => {
        if (!text || !option1 || !option2) {
            Alert.alert("Error", "Question and at least 2 options are required");
            return;
        }

        const options = [option1, option2];
        if (option3) options.push(option3);
        if (option4) options.push(option4);

        try {
            const payload = {
                text,
                options,
                correctAnswer: Number(correctAnswer),
                marks: Number(marks),
                explanation,
                explanationImage,
                questionImage,
                image: questionImage // Standard key
            };
            if (isEditMode) {
                await updateQuestion({
                    id: editId,
                    ...payload
                }).unwrap();
                hideModal();
                Alert.alert("Success", "Question updated!");
            } else {
                await createQuestion({
                    testId,
                    ...payload
                }).unwrap();
                hideModal();
                Alert.alert("Success", "Question added!");
            }
        } catch (err) {
            Alert.alert("Error", `Failed to ${isEditMode ? 'update' : 'add'} question.`);
        }
    };

    const handleDelete = (id) => {
        confirmAction(
            "Delete Question",
            "Are you sure?",
            () => deleteQuestion(id)
        );
    };

    if (isLoading) return (
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.background }}>
            <ActivityIndicator size="large" color={C.primary} />
        </View>
    );

    const questions = data?.data?.questions || [];

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title={testTitle} subtitle="Manage Questions" showBack navigation={navigation} />

            <FlatList
                data={questions}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item, index }) => {
                    const qImg = item.questionImage || item.image;
                    const correctVal = item.correctAnswer;
                    let correctDisplay = 'N/A';
                    if (correctVal !== undefined && item.options) {
                        if (typeof correctVal === 'number' && item.options[correctVal]) {
                            correctDisplay = item.options[correctVal];
                        } else if (typeof correctVal === 'string') {
                            const code = correctVal.toUpperCase().charCodeAt(0);
                            const idx = (code >= 65 && code <= 90) ? code - 65 : -1;
                            correctDisplay = (idx !== -1 && item.options[idx]) ? item.options[idx] : correctVal;
                        }
                    }

                    return (
                        <Card style={[styles.card, { backgroundColor: C.surface, borderColor: C.outlineVariant }]}>
                            <View style={{ overflow: 'hidden' }}>
                                {!!qImg && (
                                    <View>
                                        <Image
                                            source={{ uri: resolveImageUrl(qImg) }}
                                            style={{ width: '100%', height: 160, backgroundColor: C.surfaceVariant }}
                                            resizeMode="contain"
                                        />
                                        <View style={{ backgroundColor: theme.dark ? '#1A1A1A' : '#F8F9FA', padding: 4, borderBottomWidth: 1, borderColor: C.outlineVariant }}>
                                            <Text style={{ fontSize: 9, color: C.onSurfaceDisabled, textAlign: 'center' }}>
                                                Media: {qImg.substring(qImg.lastIndexOf('/') + 1)}
                                            </Text>
                                        </View>
                                    </View>
                                )}
                                <Card.Title
                                    title={`Q${index + 1}: ${item.text}`}
                                    titleStyle={{ color: C.onSurface, fontWeight: 'bold' }}
                                    subtitle={`${item.options?.length || 0} Options • Ans: ${correctDisplay}`}
                                    subtitleStyle={{ color: C.onSurfaceVariant }}
                                    left={(props) => qImg ? (
                                        <Image
                                            source={{ uri: resolveImageUrl(qImg) }}
                                            style={{ width: 40, height: 40, borderRadius: 5 }}
                                        />
                                    ) : (
                                        <IconButton {...props} icon="help-circle-outline" iconColor={C.primary} />
                                    )}
                                    right={(props) => (
                                        <View style={{ flexDirection: 'row' }}>
                                            <IconButton {...props} icon="pencil" iconColor={C.primary} onPress={() => handleEdit(item)} />
                                            <IconButton {...props} icon="delete" iconColor={C.error} onPress={() => handleDelete(item._id)} />
                                        </View>
                                    )}
                                />
                            </View>
                            <Card.Content>
                                <Text style={{ color: C.onSurfaceVariant, fontSize: 12 }}>Marks: {item.marks}</Text>
                            </Card.Content>
                        </Card>
                    );
                }}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: C.onSurfaceDisabled }]}>No questions yet. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modal, { backgroundColor: C.background }]}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Text style={[styles.modalTitle, { color: C.onSurface }]}>{isEditMode ? 'Edit Question' : 'New Question'}</Text>
                        <TextInput label="Question Text" value={text} onChangeText={setText} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" multiline />

                        <View style={{ marginVertical: 10, padding: 15, backgroundColor: theme.dark ? '#3D2200' : '#FFF5F0', borderRadius: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: '#FF7A00' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                <IconButton icon="camera" iconColor="#FF7A00" size={24} style={{ margin: 0 }} />
                                <Text style={{ fontWeight: 'bold', color: C.onSurface }}>Add Image to Question?</Text>
                            </View>
                            <Button
                                mode="contained"
                                onPress={() => handlePickImage('question')}
                                loading={isUploading}
                                disabled={isUploading}
                                icon="image-plus"
                                style={{ backgroundColor: '#FF7A00', borderRadius: 12 }}
                            >
                                {questionImage ? "Change Question Image" : "Pick Question Image"}
                            </Button>
                            {questionImage ? (
                                <View style={{ marginTop: 10 }}>
                                    <Image source={{ uri: resolveImageUrl(questionImage) }} style={{ width: '100%', height: 120, borderRadius: 10, backgroundColor: C.surfaceVariant }} resizeMode="contain" />
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
                                        <Text style={{ fontSize: 11, color: '#4CAF50', fontWeight: 'bold' }}>Image Attached ✓</Text>
                                        <TouchableOpacity onPress={() => setQuestionImage('')} style={{ marginLeft: 10 }}>
                                            <Text style={{ color: C.error, fontSize: 11 }}>Remove</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ) : null}
                        </View>
                        <TextInput label="Question Image URL (Manual)" value={questionImage} onChangeText={setQuestionImage} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" autoCapitalize="none" />

                        <TextInput label="Option 1" value={option1} onChangeText={setOption1} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" />
                        <TextInput label="Option 2" value={option2} onChangeText={setOption2} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" />
                        <TextInput label="Option 3 (Optional)" value={option3} onChangeText={setOption3} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" />
                        <TextInput label="Option 4 (Optional)" value={option4} onChangeText={setOption4} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" />

                        <Text style={{ marginTop: 10, color: C.onSurface }}>Correct Option Index (0-3):</Text>
                        <TextInput value={correctAnswer} onChangeText={setCorrectAnswer} keyboardType="numeric" style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" />

                        <TextInput label="Marks" value={marks} onChangeText={setMarks} keyboardType="numeric" style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" />
                        <TextInput label="Explanation (Optional)" value={explanation} onChangeText={setExplanation} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" multiline />

                        <View style={{ marginVertical: 10, padding: 15, backgroundColor: theme.dark ? '#002E5C' : '#F0F7FF', borderRadius: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: '#007BFF' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                <IconButton icon="camera" iconColor="#007BFF" size={24} style={{ margin: 0 }} />
                                <Text style={{ fontWeight: 'bold', color: C.onSurface }}>Add a Diagram to Explanation?</Text>
                            </View>
                            <Button
                                mode="contained"
                                onPress={handlePickImage}
                                loading={isUploading}
                                disabled={isUploading}
                                icon="image-plus"
                                style={{ backgroundColor: '#007BFF', borderRadius: 12 }}
                            >
                                {explanationImage ? "Change Image" : "Pick Image From Device"}
                            </Button>
                            {explanationImage ? (
                                <View style={{ marginTop: 10 }}>
                                    <Image source={{ uri: resolveImageUrl(explanationImage) }} style={{ width: '100%', height: 120, borderRadius: 10, backgroundColor: C.surfaceVariant }} resizeMode="contain" />
                                    <Text style={{ fontSize: 11, color: '#4CAF50', textAlign: 'center', marginTop: 8, fontWeight: 'bold' }}>Image Attached ✓</Text>
                                    <TouchableOpacity onPress={() => setExplanationImage('')} style={{ alignSelf: 'center', marginTop: 5 }}>
                                        <Text style={{ color: C.error, fontSize: 11 }}>Remove Image</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <Text style={{ fontSize: 10, color: C.onSurfaceDisabled, textAlign: 'center', marginTop: 8 }}>Help students visualize the answer</Text>
                            )}
                        </View>

                        <TextInput label="Explanation Image URL (Manual Link)" value={explanationImage} onChangeText={setExplanationImage} style={[styles.input, { backgroundColor: C.surface }]} mode="outlined" autoCapitalize="none" />

                        <Button mode="contained" onPress={handleSave} loading={isCreating || isUpdating} disabled={isCreating || isUpdating} style={[styles.saveButton, { backgroundColor: C.primary }]}>
                            {isEditMode ? 'Update Question' : 'Save Question'}
                        </Button>
                    </ScrollView>
                </Modal>
            </Portal>

            <FAB style={[styles.fab, { backgroundColor: C.primary }]} icon="plus" onPress={showModal} label="Add Question" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2, borderWidth: 1 },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0 },
    emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16 },
    modal: { padding: 20, margin: 20, borderRadius: 15, maxHeight: '90%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    input: { marginBottom: 10 },
    fileButton: { marginBottom: 5, borderRadius: 10 },
    saveButton: { marginTop: 10 }
});

export default QuestionsScreen;

