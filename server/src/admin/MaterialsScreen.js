import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, Linking, TouchableOpacity, Platform } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, RadioButton, SegmentedButtons } from 'react-native-paper';
import { useGetMaterialsByChapterQuery, useUploadMaterialMutation, useDeleteMaterialMutation, useUpdateMaterialMutation } from '../redux/apis/contentApi';
import { useGetPYQsQuery, useCreatePYQMutation, useDeletePYQMutation, useGetMCQsQuery, useCreateMCQMutation, useDeleteMCQMutation } from '../redux/apis/questionApi';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import { getServerUrl } from '../utils/config';

const MaterialsScreen = ({ route, navigation }) => {
    const { chapterId, chapterTitle } = route.params;
    const { data, isLoading, refetch } = useGetMaterialsByChapterQuery(chapterId);
    const [uploadMaterial, { isLoading: isUploading }] = useUploadMaterialMutation();
    const { data: pyqsData, isLoading: isLoadingPYQs, refetch: refetchPYQs } = useGetPYQsQuery(chapterId);
    const { data: mcqsData, isLoading: isLoadingMCQs, refetch: refetchMCQs } = useGetMCQsQuery(chapterId);

    const [createPYQ, { isLoading: isCreatingPYQ }] = useCreatePYQMutation();
    const [deletePYQ] = useDeletePYQMutation();
    const [createMCQ, { isLoading: isCreatingMCQ }] = useCreateMCQMutation();
    const [deleteMCQ] = useDeleteMCQMutation();
    const [deleteMaterial] = useDeleteMaterialMutation();
    const [updateMaterial] = useUpdateMaterialMutation();

    const [selectedTab, setSelectedTab] = useState('NOTES');

    const [visible, setVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [type, setType] = useState('pdf');
    const [url, setUrl] = useState('');
    const [category, setCategory] = useState('NOTES');
    const [selectedFile, setSelectedFile] = useState(null);

    const [addChoiceVisible, setAddChoiceVisible] = useState(false);

    // Question Form State
    const [questionVisible, setQuestionVisible] = useState(false);
    const [qTitle, setQTitle] = useState('');
    const [qList, setQList] = useState([{ question: '', answer: '', options: ['', '', '', ''], correctAnswer: '', explanation: '' }]);

    const showModal = (material = null) => {
        if (material) {
            setIsEditMode(true);
            setEditId(material._id);
            setTitle(material.title);
            setDescription(material.description || '');
            setType(material.type);
            setUrl(material.url);
            setCategory(material.category || 'NOTES');
            setSelectedFile(null); // Reset file selection
        } else {
            setIsEditMode(false);
            setEditId(null);
            setTitle('');
            setDescription('');
            setType('pdf');
            setUrl('');
            setCategory('NOTES');
            setSelectedFile(null);
        }
        setVisible(true);
    };

    const tabs = [
        { value: 'NOTES', label: 'Notes', icon: 'file-pdf-box' },
        { value: 'PYQ', label: 'PYQ', icon: 'trophy-outline' },
        { value: 'MCQ', label: 'MCQ', icon: 'help-circle-outline' },
        { value: 'NCERT', label: 'NCERT', icon: 'book-open-variant' },
    ];

    const hideModal = () => setVisible(false);

    const pickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: type === 'pdf' ? 'application/pdf' : 'video/*',
                copyToCacheDirectory: true
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setSelectedFile(result.assets[0]);
            }
        } catch (err) {
            console.error('Pick Error', err);
        }
    };

    const handleSubmit = async () => {
        if (!title) {
            Alert.alert("Error", "Please enter a title");
            return;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('type', type);
        formData.append('category', category);
        formData.append('description', description);

        // File handling logic
        // File handling logic
        const isTypeChanging = isEditMode && (type !== 'link') && (type !== (materials.find(m => m._id === editId)?.type));
        // If type changed from link to file, REQUIRE file.
        // If type changed from file to file, optional (keep old).

        if (selectedFile) {
            const fileName = selectedFile.name.split('/').pop(); // Ensure clean filename
            const match = /\.(\w+)$/.exec(fileName);
            const type = match ? `application/${match[1]}` : `image`; // Fallback type logic or leverage mimeType from picker if avail

            formData.append('file', {
                uri: selectedFile.uri,
                name: fileName,
                type: selectedFile.mimeType || 'application/octet-stream' // Fallback to generic binary
            });
        } else if (type === 'link' && url) {
            formData.append('url', url);
        } else if (isEditMode && type !== 'link' && !selectedFile) {
            // Logic: If I am editing, and I didn't pick a file.
            // If I changed type from Link to PDF, I MUST pick a file.
            const oldMaterial = materials.find(m => m._id === editId);
            if (oldMaterial?.type === 'link') {
                Alert.alert("Error", "You must upload a file when switching from Link to File.");
                return;
            }
            // If old material was PDF/Video, we can keep it.
        } else if (!isEditMode && !selectedFile && type !== 'link') {
            Alert.alert("Error", "Please upload a file");
            return;
        }

        try {
            if (isEditMode) {
                await updateMaterial({ id: editId, formData }).unwrap();
                Alert.alert("Success", "Material updated successfully!");
            } else {
                await uploadMaterial({ chapterId, formData }).unwrap();
                Alert.alert("Success", "Material uploaded successfully!");
            }
            refetch();
            hideModal();
        } catch (err) {
            console.error("Operation Error", err);
            Alert.alert("Error", `Failed to ${isEditMode ? 'update' : 'upload'} material.`);
        }
    };

    const handleCreateTestShortcut = async () => {
        if (!testTitle || !testDuration) {
            Alert.alert("Error", "Please fill all fields");
            return;
        }

        try {
            await createTest({
                title: testTitle,
                type: 'chapter-wise',
                duration: Number(testDuration),
                category: selectedTab, // PYQ or MCQ
                chapter: chapterId
            }).unwrap();

            Alert.alert("Success", "Interactive Test category created!");
            setTestVisible(false);
            setTestTitle('');
            setTestDuration('');
            if (refetchTests) refetchTests();
        } catch (err) {
            console.error(err);
            Alert.alert("Error", "Failed to create test.");
        }
    };

    const handleAddPress = () => {
        if (selectedTab === 'NOTES' || selectedTab === 'NCERT') {
            showModal(null);
        } else {
            setAddChoiceVisible(true);
        }
    };

    const handleSaveQuestions = async () => {
        if (!qTitle || qList.some(q => !q.question)) {
            Alert.alert("Error", "Please fill in the title and at least one question.");
            return;
        }

        try {
            if (selectedTab === 'PYQ') {
                await createPYQ({ chapterId, title: qTitle, questions: qList }).unwrap();
            } else if (selectedTab === 'MCQ') {
                await createMCQ({ chapterId, title: qTitle, questions: qList }).unwrap();
            }
            Alert.alert("Success", `${selectedTab} set created!`);
            setQuestionVisible(false);
            setQTitle('');
            setQList([{ question: '', answer: '', options: ['', '', '', ''], correctAnswer: '', explanation: '' }]);
            selectedTab === 'PYQ' ? refetchPYQs() : refetchMCQs();
        } catch (err) {
            console.error(err);
            Alert.alert("Error", "Failed to save questions.");
        }
    };

    const handleOpenLink = (item) => {
        const fileUrl = item.url.startsWith('http') ? item.url : `${getServerUrl()}/${item.url}`;
        Linking.openURL(fileUrl);
    };

    const handleDelete = (item) => {
        const type = item.displayType;
        let deleteFn, refetchFn;

        if (type === 'pyq') { deleteFn = deletePYQ; refetchFn = refetchPYQs; }
        else if (type === 'mcq') { deleteFn = deleteMCQ; refetchFn = refetchMCQs; }
        else { deleteFn = deleteMaterial; refetchFn = refetch; }

        Alert.alert(`Delete ${type.toUpperCase()}`, "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => deleteFn(item._id).then(refetchFn) }
        ]);
    };

    const FileIcon = ({ type }) => {
        let colors, icon;
        switch (type?.toLowerCase()) {
            case 'pdf':
                colors = ['#FF3B30', '#D32F2F'];
                icon = 'file-pdf-box';
                break;
            case 'video':
                colors = ['#448AFF', '#2979FF'];
                icon = 'play-circle';
                break;
            default:
                colors = ['#00BFA5', '#00796B'];
                icon = 'link-variant';
        }

        return (
            <LinearGradient colors={colors} style={styles.iconBox} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <IconButton icon={icon} iconColor="#fff" size={24} />
            </LinearGradient>
        );
    };

    const materials = data?.data?.materials || [];
    const pyqs = pyqsData?.data?.pyqs || [];
    const mcqs = mcqsData?.data?.mcqs || [];

    const filteredMaterials = materials.filter(m => m.category === selectedTab);

    let combinedContent = [...filteredMaterials.map(m => ({ ...m, displayType: 'material' }))];
    if (selectedTab === 'PYQ') {
        combinedContent = [...combinedContent, ...pyqs.map(p => ({ ...p, displayType: 'pyq' }))];
    } else if (selectedTab === 'MCQ') {
        combinedContent = [...combinedContent, ...mcqs.map(m => ({ ...m, displayType: 'mcq' }))];
    }

    const addQuestionField = (type) => {
        setQList([...qList, { question: '', answer: '', options: ['', '', '', ''], correctAnswer: '', explanation: '' }]);
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <View>
                    <Text style={styles.headerTitle}>{chapterTitle}</Text>
                    <Text style={styles.headerSubtitle}>Manage Content Categories</Text>
                </View>
            </LinearGradient>

            <View style={styles.tabContainer}>
                <SegmentedButtons
                    value={selectedTab}
                    onValueChange={setSelectedTab}
                    buttons={tabs}
                    style={styles.segmentedButtons}
                />
            </View>

            <FlatList
                data={combinedContent}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => {
                    const isMaterial = item.displayType === 'material';
                    const icon = isMaterial ? null : (item.displayType === 'pyq' ? 'trophy' : 'help-circle');
                    const color = item.displayType === 'pyq' ? '#FFC107' : '#9C27B0';

                    return (
                        <Card style={styles.card} onPress={() => {
                            if (!isMaterial) {
                                navigation.navigate('QuestionViewer', {
                                    title: item.title,
                                    questions: item.questions,
                                    type: item.displayType.toUpperCase()
                                });
                            } else {
                                handleOpenLink(item);
                            }
                        }}>
                            <Card.Title
                                title={item.title}
                                titleStyle={{ fontSize: 16, fontWeight: 'bold' }}
                                subtitle={isMaterial ? item.type.toUpperCase() : `${item.questions?.length || 0} Questions`}
                                subtitleStyle={{ fontSize: 11 }}
                                left={(props) => !isMaterial ? (
                                    <View style={[styles.iconBox, { backgroundColor: color }]}>
                                        <IconButton icon={icon} iconColor="#fff" size={24} />
                                    </View>
                                ) : (
                                    <FileIcon type={item.type} />
                                )}
                                right={(props) => (
                                    <View style={{ flexDirection: 'row' }}>
                                        <IconButton {...props} icon="delete" iconColor="#777" onPress={() => handleDelete(item)} />
                                    </View>
                                )}
                            />
                        </Card>
                    );
                }}
                ListEmptyComponent={<Text style={styles.emptyText}>No content available in this section yet.</Text>}
            />

            <Portal>
                {/* Choice Modal */}
                <Modal visible={addChoiceVisible} onDismiss={() => setAddChoiceVisible(false)} contentContainerStyle={styles.choiceModal}>
                    <Text style={styles.modalTitle}>Choose Action</Text>
                    <Button
                        mode="contained"
                        onPress={() => { setAddChoiceVisible(false); showModal(null); }}
                        style={styles.choiceBtn}
                        icon="file-upload"
                    >
                        Upload PDF / Video
                    </Button>
                    <Button
                        mode="contained"
                        onPress={() => { setAddChoiceVisible(false); setQuestionVisible(true); }}
                        style={[styles.choiceBtn, { backgroundColor: '#FFC107' }]}
                        icon="playlist-plus"
                    >
                        Add Manual Questions
                    </Button>
                </Modal>

                {/* Question Bank Modal */}
                <Modal visible={questionVisible} onDismiss={() => setQuestionVisible(false)} contentContainerStyle={styles.modal}>
                    <FlatList
                        ListHeaderComponent={() => (
                            <>
                                <Text style={styles.modalTitle}>New {selectedTab} Set</Text>
                                <TextInput label="Set Title" value={qTitle} onChangeText={setQTitle} style={styles.input} mode="outlined" />
                            </>
                        )}
                        data={qList}
                        keyExtractor={(_, index) => index.toString()}
                        renderItem={({ item, index }) => (
                            <View style={styles.questionItem}>
                                <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>Question {index + 1}</Text>
                                <TextInput
                                    label="Question Text"
                                    value={item.question}
                                    onChangeText={(val) => {
                                        const newList = [...qList];
                                        newList[index].question = val;
                                        setQList(newList);
                                    }}
                                    style={styles.input}
                                    mode="outlined"
                                    multiline
                                />
                                {selectedTab === 'MCQ' ? (
                                    item.options.map((opt, optIdx) => (
                                        <TextInput
                                            key={optIdx}
                                            label={`Option ${optIdx + 1}`}
                                            value={opt}
                                            onChangeText={(val) => {
                                                const newList = [...qList];
                                                newList[index].options[optIdx] = val;
                                                setQList(newList);
                                            }}
                                            style={styles.inputSmall}
                                            mode="outlined"
                                        />
                                    ))
                                ) : null}
                                <TextInput
                                    label={selectedTab === 'MCQ' ? "Correct Answer (A, B, C, or D)" : "Answer Text"}
                                    value={selectedTab === 'MCQ' ? item.correctAnswer : item.answer}
                                    onChangeText={(val) => {
                                        const newList = [...qList];
                                        if (selectedTab === 'MCQ') newList[index].correctAnswer = val;
                                        else newList[index].answer = val;
                                        setQList(newList);
                                    }}
                                    style={styles.input}
                                    mode="outlined"
                                />
                            </View>
                        )}
                        ListFooterComponent={() => (
                            <View style={{ gap: 10, marginTop: 10 }}>
                                <Button mode="outlined" onPress={addQuestionField} icon="plus">Add Another Question</Button>
                                <Button
                                    mode="contained"
                                    onPress={handleSaveQuestions}
                                    loading={isCreatingPYQ || isCreatingMCQ}
                                    disabled={isCreatingPYQ || isCreatingMCQ}
                                >
                                    Save {selectedTab} Set
                                </Button>
                            </View>
                        )}
                        style={{ maxHeight: 500 }}
                    />
                </Modal>

                {/* Upload Modal */}
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modal}>
                    <Text style={styles.modalTitle}>{isEditMode ? 'Edit Material' : 'Upload Material'}</Text>
                    <TextInput label="Title" value={title} onChangeText={setTitle} style={styles.input} mode="outlined" />

                    <View style={styles.radioGroup}>
                        <Text>Type:</Text>
                        <RadioButton.Group onValueChange={newValue => setType(newValue)} value={type}>
                            <View style={styles.radioItem}><RadioButton value="pdf" /><Text>PDF</Text></View>
                            <View style={styles.radioItem}><RadioButton value="video" /><Text>Video</Text></View>
                            <View style={styles.radioItem}><RadioButton value="link" /><Text>Link</Text></View>
                        </RadioButton.Group>
                    </View>

                    <View style={styles.radioGroup}>
                        <Text>Category:</Text>
                        <RadioButton.Group onValueChange={newValue => setCategory(newValue)} value={category}>
                            <View style={styles.radioItem}><RadioButton value="NOTES" /><Text>Notes</Text></View>
                            <View style={styles.radioItem}><RadioButton value="PYQ" /><Text>PYQ</Text></View>
                            <View style={styles.radioItem}><RadioButton value="MCQ" /><Text>MCQ</Text></View>
                            <View style={styles.radioItem}><RadioButton value="NCERT" /><Text>NCERT</Text></View>
                        </RadioButton.Group>
                    </View>

                    {type === 'link' ? (
                        <TextInput label="External URL" value={url} onChangeText={setUrl} style={styles.input} mode="outlined" autoCapitalize="none" />
                    ) : (
                        <View>
                            <Button mode="outlined" onPress={pickDocument} style={styles.fileButton}>
                                {selectedFile ? selectedFile.name : (isEditMode ? 'Change File (Optional)' : `Select ${type.toUpperCase()} File`)}
                            </Button>
                        </View>
                    )}

                    <TextInput label="Description (Optional)" value={description} onChangeText={setDescription} style={styles.input} mode="outlined" multiline />

                    <Button mode="contained" onPress={handleSubmit} loading={isUploading} disabled={isUploading} style={styles.saveButton}>
                        {isEditMode ? 'Update' : 'Upload'}
                    </Button>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" onPress={handleAddPress} label="Add Content" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 16, elevation: 3, backgroundColor: '#fff', overflow: 'hidden' },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#007BFF' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center', color: '#007BFF' },
    input: { marginBottom: 15, backgroundColor: '#fff' },
    saveButton: { marginTop: 10, backgroundColor: '#007BFF' },
    radioGroup: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    radioItem: { flexDirection: 'row', alignItems: 'center', marginRight: 15 },
    fileButton: { marginBottom: 15, borderColor: '#007BFF' },
    tabContainer: {
        padding: 10,
        backgroundColor: '#fff',
        elevation: 2,
        marginBottom: 5
    },
    segmentedButtons: {
        borderRadius: 10
    },
    choiceModal: {
        backgroundColor: 'white',
        padding: 25,
        margin: 30,
        borderRadius: 20,
        alignItems: 'center'
    },
    choiceBtn: {
        width: '100%',
        marginVertical: 10,
        paddingVertical: 5
    },
    questionItem: {
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 15,
        marginBottom: 15
    },
    inputSmall: {
        marginBottom: 8,
        backgroundColor: '#fff',
        height: 40,
        fontSize: 12
    }
});

export default MaterialsScreen;

