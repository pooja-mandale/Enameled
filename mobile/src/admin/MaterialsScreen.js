import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, Alert, Linking, TouchableOpacity, Platform, Image } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, RadioButton, SegmentedButtons, useTheme } from 'react-native-paper';
import { useGetMaterialsByChapterQuery, useUploadMaterialMutation, useDeleteMaterialMutation, useUpdateMaterialMutation, useUploadImageMutation } from '../redux/apis/contentApi';
import { useGetPYQsQuery, useCreatePYQMutation, useDeletePYQMutation, useUpdatePYQMutation, useGetMCQsQuery, useCreateMCQMutation, useDeleteMCQMutation, useUpdateMCQMutation, useGetNCERTQuery, useCreateNCERTMutation, useDeleteNCERTMutation, useUpdateNCERTMutation, useUpdateManualQuestionMutation, useDeleteManualQuestionMutation } from '../redux/apis/questionApi';
import BrandHeader from '../components/BrandHeader';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import { getServerUrl } from '../utils/config';
import { confirmAction, showAlert } from '../utils/alertHelper';

const MaterialsScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { chapterId, chapterTitle } = route.params;
    const { data, isLoading, refetch } = useGetMaterialsByChapterQuery(chapterId);
    const [uploadMaterial, { isLoading: isUploading }] = useUploadMaterialMutation();
    const { data: pyqsData, isLoading: isLoadingPYQs, refetch: refetchPYQs } = useGetPYQsQuery(chapterId);
    const { data: mcqsData, isLoading: isLoadingMCQs, refetch: refetchMCQs } = useGetMCQsQuery(chapterId);
    const { data: ncertData, isLoading: isLoadingNCERT, refetch: refetchNCERT } = useGetNCERTQuery(chapterId);

    const [createPYQ, { isLoading: isCreatingPYQ }] = useCreatePYQMutation();
    const [deletePYQ] = useDeletePYQMutation();
    const [updatePYQ, { isLoading: isUpdatingPYQ }] = useUpdatePYQMutation();

    const [createMCQ, { isLoading: isCreatingMCQ }] = useCreateMCQMutation();
    const [deleteMCQ] = useDeleteMCQMutation();
    const [updateMCQ, { isLoading: isUpdatingMCQ }] = useUpdateMCQMutation();

    const [createNCERT, { isLoading: isCreatingNCERT }] = useCreateNCERTMutation();
    const [deleteNCERT] = useDeleteNCERTMutation();
    const [updateNCERT, { isLoading: isUpdatingNCERT }] = useUpdateNCERTMutation();
    const [updateManualQuestion, { isLoading: isManualUpdating }] = useUpdateManualQuestionMutation();
    const [deleteManualQuestion] = useDeleteManualQuestionMutation();

    const [deleteMaterial] = useDeleteMaterialMutation();
    const [updateMaterial] = useUpdateMaterialMutation();
    const [uploadImage, { isLoading: isUploadingImage }] = useUploadImageMutation();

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
    const [materialImage, setMaterialImage] = useState('');
    const [materialImageFile, setMaterialImageFile] = useState(null);

    const [addChoiceVisible, setAddChoiceVisible] = useState(false);
    const [expandedCardId, setExpandedCardId] = useState(null);

    // Question Form State
    const [questionVisible, setQuestionVisible] = useState(false);
    const [qTitle, setQTitle] = useState('');
    const [qList, setQList] = useState([{ question: '', answer: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', explanationImage: '', questionImage: '' }]);
    const [isSavingQuestions, setIsSavingQuestions] = useState(false);

    const showModal = (material = null) => {
        if (material) {
            setIsEditMode(true);
            setEditId(material._id);
            setTitle(material.title);
            setDescription(material.description || '');
            setType(material.type);
            setUrl(material.url);
            setCategory(material.category || selectedTab);
            setSelectedFile(null); // Reset file selection
            setMaterialImage(material.image || '');
            setMaterialImageFile(null);
        } else {
            setIsEditMode(false);
            setEditId(null);
            setTitle('');
            setDescription('');
            setType('pdf');
            setUrl('');
            setCategory(selectedTab);
            setSelectedFile(null);
            setMaterialImage('');
            setMaterialImageFile(null);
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

        if (selectedFile) {
            if (Platform.OS === 'web') {
                try {
                    const response = await fetch(selectedFile.uri);
                    const blob = await response.blob();
                    formData.append('file', blob, selectedFile.name);
                } catch (error) {
                    Alert.alert("Error", "Could not process the selected file.");
                    return;
                }
            } else {
                formData.append('file', {
                    uri: selectedFile.uri,
                    name: selectedFile.name,
                    type: selectedFile.mimeType || 'application/pdf'
                });
            }
        }

        if (materialImageFile) {
            if (Platform.OS === 'web') {
                try {
                    const response = await fetch(materialImageFile.uri);
                    const blob = await response.blob();
                    formData.append('image', blob, materialImageFile.name);
                } catch (error) {
                }
            } else {
                formData.append('image', {
                    uri: materialImageFile.uri,
                    name: materialImageFile.name,
                    type: materialImageFile.type || 'image/jpeg'
                });
            }
        } else if (materialImage) {
            formData.append('image', materialImage);
        }

        if (type === 'link' && url) {
            formData.append('url', url);
        } else if (isEditMode && type !== 'link' && !selectedFile) {
            const oldMaterial = materials.find(m => m._id === editId);
            if (oldMaterial?.type === 'link') {
                Alert.alert("Error", "You must upload a file when switching from Link to File.");
                return;
            }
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
            Alert.alert("Error", `Failed to ${isEditMode ? 'update' : 'upload'} material.`);
        }
    };

    const handleAddPress = () => {
        if (selectedTab === 'NOTES') {
            showModal(null);
        } else {
            setAddChoiceVisible(false);
            setIsEditMode(false);
            setEditId(null);
            setQTitle('');
            setQList([{ question: '', answer: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', explanationImage: '', questionImage: '' }]);
            setQuestionVisible(true);
        }
    };

    const handleStartEdit = (item) => {
        setIsEditMode(true);
        setEditId(item._id); 
        const formattedQuestion = {
            question: item.question || item.text || '',
            answer: item.answer || item.correctAnswer || '',
            options: item.options && item.options.length ? item.options : ['', '', '', ''],
            correctAnswer: item.correctAnswer || item.answer || '',
            explanation: item.explanation || '',
            explanationImage: item.explanationImage || '',
            questionImage: item.questionImage || item.image || ''
        };
        setQList([formattedQuestion]);
        setQuestionVisible(true);
    };

    const resolveImageUrl = (path) => {
        if (!path) return null;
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

    const handlePickQuestionImage = async (index, imgType = 'explanation') => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'image/*',
                copyToCacheDirectory: true
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const file = result.assets[0];
                const fileData = {
                    uri: file.uri,
                    name: file.name,
                    type: file.mimeType || 'image/jpeg',
                    isWeb: Platform.OS === 'web'
                };

                const newList = [...qList];
                if (imgType === 'question') {
                    newList[index].questionImageFile = fileData;
                    newList[index].questionImage = file.uri; 
                    newList[index].image = file.uri; 
                } else {
                    newList[index].explanationImageFile = fileData;
                    newList[index].explanationImage = file.uri;
                }
                setQList(newList);
            }
        } catch (err) {
            Alert.alert("Error", "Failed to select image.");
        }
    };

    const handlePickMaterialImage = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'image/*',
                copyToCacheDirectory: true
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const file = result.assets[0];
                setMaterialImageFile({
                    uri: file.uri,
                    name: file.name,
                    type: file.mimeType || 'image/jpeg'
                });
                setMaterialImage(file.uri);
            }
        } catch (err) {
        }
    };

    const handleSaveQuestions = async () => {
        if (qList.some(q => !q.question?.trim())) {
            Alert.alert("Error", "Please provide a question text before saving.");
            return;
        }
        setIsSavingQuestions(true);
        try {
            const buildFormData = async (qObj) => {
                const formData = new FormData();
                // Send both field variants for maximum backend compatibility
                const questionText = qObj.question || qObj.text || '';
                formData.append('text', questionText);
                formData.append('question', questionText);
                
                const correctAns = qObj.correctAnswer || qObj.answer || '';
                formData.append('answer', correctAns);
                formData.append('correctAnswer', correctAns);
                
                formData.append('explanation', qObj.explanation || '');
                formData.append('marks', '1'); // Default marks to prevent validation errors

                if (qObj.options && Array.isArray(qObj.options)) {
                    formData.append('options', JSON.stringify(qObj.options));
                }

                if (qObj.questionImage && !qObj.questionImageFile) formData.append('questionImage', qObj.questionImage);
                if (qObj.explanationImage && !qObj.explanationImageFile) formData.append('explanationImage', qObj.explanationImage);

                const appendFile = async (key, fileData) => {
                    if (!fileData) return;
                    if (fileData.isWeb) {
                        const response = await fetch(fileData.uri);
                        const blob = await response.blob();
                        formData.append(key, blob, fileData.name);
                    } else {
                        formData.append(key, {
                            uri: fileData.uri,
                            name: fileData.name || `${key}.jpg`,
                            type: fileData.type || 'image/jpeg'
                        });
                    }
                };

                await appendFile('questionImage', qObj.questionImageFile);
                await appendFile('explanationImage', qObj.explanationImageFile);

                return formData;
            };

            if (isEditMode) {
                const formData = await buildFormData(qList[0]);
                formData.append('type', selectedTab.toLowerCase());
                formData.append('targetId', chapterId);
                formData.append('questionId', editId); // The ID of the specific question

                try {
                    // VERIFIED APPROACH: Use type-specific update routes directly
                    let res;
                    if (selectedTab === 'PYQ') res = await updatePYQ({ id: editId, formData }).unwrap();
                    else if (selectedTab === 'MCQ') res = await updateMCQ({ id: editId, formData }).unwrap();
                    else if (selectedTab === 'NCERT') res = await updateNCERT({ id: editId, formData }).unwrap();
                    
                    Alert.alert("Success", `${selectedTab} Question updated!`);
                } catch (err) {
                    // Fallback to manual path ONLY IF specific path fails with 404
                    console.log("Update Primary Path Error:", err);
                    if (err.status === 404 || err.status === 405) {
                        try {
                            await updateManualQuestion(formData).unwrap();
                            Alert.alert("Success", "Question updated via system fallback.");
                        } catch (manualErr) {
                            Alert.alert("Error", manualErr.data?.message || "All update paths failed. Please check backend routes.");
                        }
                    } else {
                        Alert.alert("Technical Error", err.data?.message || "Server rejected the update format.");
                    }
                }
            } else {
                // ... Creation logic remains stable
                if (selectedTab === 'PYQ') {
                    for (const q of qList) {
                        const formData = await buildFormData(q);
                        await createPYQ({ chapterId, formData }).unwrap();
                    }
                    Alert.alert("Success", "PYQ(s) added!");
                } else if (selectedTab === 'MCQ') {
                    for (const q of qList) {
                        const formData = await buildFormData(q);
                        await createMCQ({ chapterId, formData }).unwrap();
                    }
                    Alert.alert("Success", "MCQ(s) added!");
                } else if (selectedTab === 'NCERT') {
                    for (const q of qList) {
                        const formData = await buildFormData(q);
                        await createNCERT({ chapterId, formData }).unwrap();
                    }
                    Alert.alert("Success", "NCERT(s) added!");
                }
            }
            if (selectedTab === 'PYQ') refetchPYQs();
            else if (selectedTab === 'MCQ') refetchMCQs();
            else if (selectedTab === 'NCERT') refetchNCERT();
            refetch(); // Refresh materials list
            setQuestionVisible(false);
        } catch (err) {
            Alert.alert("Save Error", "Network or server failure. Check your connection.");
        } finally {
            setIsSavingQuestions(false);
        }
    };

    const handleDelete = (item) => {
        const type = (item?.displayType || '').toLowerCase();
        if (['pyq', 'mcq', 'ncert'].includes(type)) {
            confirmAction(
                "Delete Question",
                "Permanent action. Proceed?",
                async () => {
                    try {
                        let sets, updateFn, deleteMutation, refetchFn;
                        if (type === 'pyq') {
                            sets = pyqsData?.data?.pyqs || [];
                            updateFn = updatePYQ; deleteMutation = deletePYQ; refetchFn = refetchPYQs;
                        } else if (type === 'mcq') {
                            sets = mcqsData?.data?.mcqs || [];
                            updateFn = updateMCQ; deleteMutation = deleteMCQ; refetchFn = refetchMCQs;
                        } else {
                            sets = ncertData?.data?.ncert || [];
                            updateFn = updateNCERT; deleteMutation = deleteNCERT; refetchFn = refetchNCERT;
                        }

                        // 1. Try Set-based deletion (if it's in an array)
                        const parentDoc = sets.find(set => set.questions && set.questions.some(q => q._id === item._id));
                        if (parentDoc) {
                            // SANITIZATION: Ensure every question in the set has the 'text' field before re-saving
                            const sanitizedRemaining = parentDoc.questions
                                .filter(q => q._id !== item._id)
                                .map(q => ({
                                    ...q,
                                    text: q.text || q.question || '', // satisfy backend validation
                                    question: q.question || q.text || ''
                                }));

                            await updateFn({ id: parentDoc._id, questions: sanitizedRemaining }).unwrap();
                        } else {
                            // 2. Fallback to Standalone deletion
                            await deleteMutation(item._id).unwrap();
                        }
                        
                        refetchFn();
                        showAlert("Deleted", "Question removed from chapter.");
                    } catch (err) {
                        console.log("Primary Delete Error:", err);
                        // 3. Fallback to Robust Query-based deletion
                        try {
                            await deleteManualQuestion({ 
                                type, 
                                questionId: item._id, 
                                targetId: chapterId 
                            }).unwrap();
                            refetchFn();
                            showAlert("Deleted", "Question removed via robust system.");
                        } catch (manualErr) {
                            showAlert("Error", manualErr.data?.message || "Server could not delete item. Check your permissions.");
                        }
                    }
                }
            );
            return;
        }

        confirmAction(
            "Delete Material",
            "Delete this file/link?",
            async () => {
                try {
                    await deleteMaterial(item._id).unwrap();
                    refetch();
                    showAlert("Deleted", "Material deleted successfully.");
                } catch (err) {
                    showAlert("Error", err.data?.message || "Failed to delete material.");
                }
            }
        );
    };

    const FileIcon = ({ type }) => {
        let colors, icon;
        switch (type?.toLowerCase()) {
            case 'pdf': colors = ['#FF3B30', '#D32F2F']; icon = 'file-pdf-box'; break;
            case 'video': colors = ['#448AFF', '#2979FF']; icon = 'play-circle'; break;
            default: colors = ['#00BFA5', '#00796B']; icon = 'link-variant';
        }

        return (
            <LinearGradient colors={colors} style={styles.iconBox} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <IconButton icon={icon} iconColor="#fff" size={24} />
            </LinearGradient>
        );
    };

    const materials = data?.data?.materials || (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
    const pyqs = pyqsData?.data?.pyqs || pyqsData?.data || (Array.isArray(pyqsData) ? pyqsData : []);
    const mcqs = mcqsData?.data?.mcqs || mcqsData?.data || (Array.isArray(mcqsData) ? mcqsData : []);
    const ncert = ncertData?.data?.ncert || ncertData?.data || (Array.isArray(ncertData) ? ncertData : []);

    const filteredMaterials = materials.filter(m => m.category === selectedTab);
    let combinedContent = [...filteredMaterials.map(m => ({ ...m, displayType: 'material' }))];

    const processQuestions = (dataArray, type) => {
        if (!Array.isArray(dataArray)) return [];
        const isNested = dataArray.length > 0 && Array.isArray(dataArray[0].questions);
        if (isNested) {
            return dataArray.flatMap(doc =>
                (doc.questions || []).map((q, i) => ({
                    ...doc,
                    ...q,
                    explanationImage: q.explanationImage || doc.explanationImage || '',
                    questionImage: q.questionImage || q.image || doc.questionImage || doc.image || '',
                    displayType: type,
                    index: i + 1,
                    docId: doc._id 
                }))
            );
        } else {
            return dataArray.map((q, i) => ({
                ...q,
                explanationImage: q.explanationImage || '',
                questionImage: q.questionImage || q.image || '',
                displayType: type,
                index: i + 1
            }));
        }
    };

    if (selectedTab === 'PYQ') {
        const pyqList = pyqsData?.data?.pyqs || pyqsData?.data || (Array.isArray(pyqsData) ? pyqsData : []);
        combinedContent = [...combinedContent, ...processQuestions(pyqList, 'pyq')];
    } else if (selectedTab === 'MCQ') {
        const mcqList = mcqsData?.data?.mcqs || mcqsData?.data || (Array.isArray(mcqsData) ? mcqsData : []);
        combinedContent = [...combinedContent, ...processQuestions(mcqList, 'mcq')];
    } else if (selectedTab === 'NCERT') {
        const ncertList = ncertData?.data?.ncert || ncertData?.data || (Array.isArray(ncertData) ? ncertData : []);
        combinedContent = [...combinedContent, ...processQuestions(ncertList, 'ncert')];
    }

    const addQuestionField = () => {
        setQList([...qList, { question: '', answer: '', options: ['', '', '', ''], correctAnswer: '', explanation: '', explanationImage: '', questionImage: '' }]);
    };

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title={chapterTitle} subtitle="Resource Management" showBack navigation={navigation} />

            <View style={[styles.tabContainer, { backgroundColor: C.background }]}>
                <SegmentedButtons
                    value={selectedTab}
                    onValueChange={setSelectedTab}
                    buttons={tabs}
                    style={[styles.segmentedButtons, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', borderColor: C.outline }]}
                />
            </View>

            <FlatList
                data={combinedContent}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                // Performance optimizations
                initialNumToRender={8}
                maxToRenderPerBatch={10}
                windowSize={5}
                removeClippedSubviews={Platform.OS === 'android'}
                renderItem={({ item }) => {
                    const isMaterial = item?.displayType === 'material';
                    const color = item.displayType === 'pyq' ? '#FFC107' : (item.displayType === 'mcq' ? '#9C27B0' : '#009688');
                    
                    return (
                        <Card style={[styles.card, { backgroundColor: C.surface, borderColor: expandedCardId === item._id ? C.primary : C.outlineVariant, borderWidth: expandedCardId === item._id ? 2 : 1 }]}>
                            <TouchableOpacity onPress={() => setExpandedCardId(expandedCardId === item._id ? null : item._id)} activeOpacity={0.7}>
                                <View style={{ padding: 16 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
                                        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: isMaterial ? C.primaryContainer : (color + '15'), justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                                            <Text style={{ fontWeight: 'bold', color: isMaterial ? C.primary : color, fontSize: 13 }}>{isMaterial ? 'M' : `Q${item.index || ''}`}</Text>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 16, fontWeight: '800', color: C.onSurface, lineHeight: 22 }} numberOfLines={2}>{isMaterial ? item.title : (item.question || item.text)}</Text>
                                            <Text style={{ fontSize: 11, color: C.onSurfaceVariant, fontWeight: '600', marginTop: 2 }}>{isMaterial ? `Material • ${item.type?.toUpperCase()}` : `${selectedTab} Section`}</Text>
                                        </View>
                                        <View style={{ flexDirection: 'row', marginTop: -8 }}>
                                            {isMaterial && (item.url || item.file) && (
                                                <IconButton 
                                                    icon="eye-outline" 
                                                    iconColor={C.secondary} 
                                                    size={20} 
                                                    onPress={() => {
                                                        const fileUrl = resolveImageUrl(item.url || item.file);
                                                        if (fileUrl) {
                                                            navigation.navigate('StudyMaterialViewer', { 
                                                                url: fileUrl, 
                                                                title: item.title 
                                                            });
                                                        }
                                                    }} 
                                                />
                                            )}
                                            <IconButton icon="pencil-outline" iconColor={C.primary} size={20} onPress={() => isMaterial ? showModal(item) : handleStartEdit(item)} />
                                            <IconButton icon="trash-can-outline" iconColor={C.error} size={20} onPress={() => handleDelete(item)} />
                                        </View>
                                    </View>

                                    {/* Constant Option View (as per Daily Practice) */}
                                    {(!isMaterial && item.options && item.options.length > 0) ? (
                                        <View style={{ gap: 8, marginTop: 4 }}>
                                            {item.options.map((opt, idx) => {
                                                const label = String.fromCharCode(65 + idx);
                                                const isCorrect = (item.correctAnswer || item.answer) === label || (item.correctAnswer || item.answer) === opt;
                                                return (
                                                    <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, backgroundColor: isCorrect ? '#F1F8E9' : theme.dark ? 'rgba(255,255,255,0.02)' : '#F5F5F5', borderWidth: 1, borderColor: isCorrect ? '#C5E1A5' : 'transparent' }}>
                                                        <View style={{ width: 24, height: 24, borderRadius: 6, backgroundColor: isCorrect ? '#4CAF50' : '#E0E0E0', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                                                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>{label}</Text>
                                                        </View>
                                                        <Text style={{ flex: 1, fontSize: 14, color: isCorrect ? '#2E7D32' : C.onSurface, fontWeight: isCorrect ? '700' : '500' }}>{opt}</Text>
                                                        {isCorrect ? (
                                                            <View style={{ backgroundColor: '#4CAF50', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                                                <Text style={{ color: '#fff', fontSize: 10, fontWeight: 'bold' }}>✔ Correct</Text>
                                                            </View>
                                                        ) : null}
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    ) : null}

                                    {/* Explanation Preview */}
                                    {(!isMaterial && (item.explanation || item.explanationImage)) ? (
                                        <View style={{ marginTop: 12, padding: 12, backgroundColor: theme.dark ? 'rgba(33, 150, 243, 0.05)' : '#F8FBFF', borderRadius: 14, borderLeftWidth: 4, borderLeftColor: '#2196F3' }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                                <IconButton icon="lightbulb-outline" iconColor="#1976D2" size={16} style={{ margin: 0 }} />
                                                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1976D2' }}>Solution Explanation</Text>
                                            </View>
                                            <Text style={{ fontSize: 13, color: C.onSurfaceVariant, lineHeight: 18, marginLeft: 4 }}>{item.explanation || 'See attached solution image.'}</Text>
                                            {item.explanationImage ? (
                                                <Image source={{ uri: resolveImageUrl(item.explanationImage) }} style={{ width: '100%', height: 120, borderRadius: 10, marginTop: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' }} resizeMode="contain" />
                                            ) : null}
                                        </View>
                                    ) : null}
                                </View>
                            </TouchableOpacity>
                        </Card>
                    );
                }}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: C.onSurfaceDisabled }]}>No content available in this section yet.</Text>}
            />
            <Portal>
                {/* Modern Question Management Modal */}
                <Modal visible={questionVisible} onDismiss={() => setQuestionVisible(false)} contentContainerStyle={[styles.modal, { backgroundColor: C.background, maxHeight: '95%' }]}>
                    <FlatList
                        ListHeaderComponent={
                            <View style={{ marginBottom: 20 }}>
                                <Text style={[styles.modalTitle, { color: C.onSurface, marginBottom: 4 }]}>{isEditMode ? `Edit ${selectedTab} Question` : `Add ${selectedTab} Questions`}</Text>
                                <Text style={{ fontSize: 13, color: C.onSurfaceVariant, textAlign: 'center' }}>Provide accurate details for students</Text>
                            </View>
                        }
                        data={qList}
                        keyExtractor={(_, index) => index.toString()}
                        renderItem={({ item, index }) => (
                            <View style={[styles.questionItem, { borderBottomColor: C.outlineVariant }]}>
                                {/* 1. Question Section */}
                                <View style={styles.formSectionHeader}>
                                    <View style={[styles.sectionDot, { backgroundColor: C.primary }]} />
                                    <Text style={styles.sectionLabel}>Question Text</Text>
                                </View>
                                <TextInput
                                    label="Enter question here..."
                                    value={item.question || item.text}
                                    onChangeText={(val) => {
                                        const nl = [...qList]; nl[index].question = val; setQList(nl);
                                    }}
                                    style={styles.input}
                                    mode="outlined"
                                    multiline
                                    numberOfLines={3}
                                />

                                {/* Question Image Area */}
                                <View style={[styles.uploadBox, { borderColor: '#FFA000', backgroundColor: theme.dark ? 'rgba(255,160,0,0.05)' : '#FFF9F0' }]}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                        <IconButton icon="image-plus" iconColor="#FFA000" size={24} style={{ margin: 0 }} />
                                        <View>
                                            <Text style={{ fontWeight: 'bold', color: '#E65100' }}>Question Image (Optional)</Text>
                                            <Text style={{ fontSize: 11, color: C.onSurfaceVariant }}>Add a diagram to the question</Text>
                                        </View>
                                    </View>
                                    <Button mode="contained-tonal" compact onPress={() => handlePickQuestionImage(index, 'question')} loading={isUploadingImage} style={{ borderRadius: 10 }}>
                                        {item.questionImage ? "Change Image" : "Select Image"}
                                    </Button>
                                    {item.questionImage ? (
                                        <View style={{ marginTop: 12, alignItems: 'center' }}>
                                            <Image source={{ uri: resolveImageUrl(item.questionImage) }} style={[styles.previewImage, { borderWidth: 1, borderColor: '#ddd' }]} resizeMode="contain" />
                                            <TouchableOpacity onPress={() => {
                                                const nl = [...qList]; nl[index].questionImage = ''; nl[index].image = ''; setQList(nl);
                                            }}>
                                                <Text style={styles.removeText}>Remove Image</Text>
                                            </TouchableOpacity>
                                        </View>
                                    ) : null}
                                </View>

                                {/* 2. Answer Options Section */}
                                <View style={[styles.formSectionHeader, { marginTop: 15 }]}>
                                    <View style={[styles.sectionDot, { backgroundColor: '#4CAF50' }]} />
                                    <Text style={styles.sectionLabel}>Answer Options</Text>
                                    <Text style={{ fontSize: 11, color: C.onSurfaceVariant }}>Pick the correct one</Text>
                                </View>
                                {(item.options || ['', '', '', '']).map((opt, oIdx) => {
                                    const label = String.fromCharCode(65 + oIdx);
                                    const currentCorrect = item.correctAnswer || item.answer;
                                    const isCorrect = currentCorrect === label;
                                    return (
                                        <View key={oIdx} style={styles.optionRow}>
                                            <View style={[styles.optionLabelBadge, isCorrect ? { backgroundColor: '#4CAF50', borderColor: '#4CAF50' } : null]}>
                                                <Text style={[styles.optionLabelText, isCorrect ? { color: '#fff' } : null]}>{label}</Text>
                                            </View>
                                            <TextInput
                                                label={`Option ${label}`}
                                                value={opt}
                                                onChangeText={(val) => {
                                                    const nl = [...qList];
                                                    const newOpts = [...(nl[index].options || ['', '', '', ''])];
                                                    newOpts[oIdx] = val;
                                                    nl[index].options = newOpts;
                                                    setQList(nl);
                                                }}
                                                style={{ flex: 1, height: 45, backgroundColor: C.surface }}
                                                mode="outlined"
                                                outlineColor={isCorrect ? '#4CAF50' : C.outline}
                                            />
                                            <TouchableOpacity 
                                                style={[styles.selectCircle, isCorrect ? { backgroundColor: '#4CAF50', borderColor: '#4CAF50' } : null]}
                                                onPress={() => {
                                                    const nl = [...qList]; nl[index].correctAnswer = label; setQList(nl);
                                                }}
                                            >
                                                {isCorrect ? <IconButton icon="check" iconColor="#fff" size={14} style={{ margin: 0 }} /> : null}
                                            </TouchableOpacity>
                                        </View>
                                    );
                                })}

                                {/* 3. Explanation Section */}
                                <View style={[styles.formSectionHeader, { marginTop: 15 }]}>
                                    <View style={[styles.sectionDot, { backgroundColor: '#2196F3' }]} />
                                    <Text style={styles.sectionLabel}>Explanation (Optional)</Text>
                                </View>
                                <TextInput
                                    label="Explain the solution..."
                                    value={item.explanation}
                                    onChangeText={(val) => {
                                        const nl = [...qList]; nl[index].explanation = val; setQList(nl);
                                    }}
                                    style={styles.input}
                                    mode="outlined"
                                    multiline
                                    numberOfLines={2}
                                />

                                {/* Explanation Image Area */}
                                <View style={[styles.uploadBox, { borderColor: '#2196F3', backgroundColor: theme.dark ? 'rgba(33,150,243,0.05)' : '#F0F7FF' }]}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                        <IconButton icon="book-open-variant" iconColor="#2196F3" size={24} style={{ margin: 0 }} />
                                        <View>
                                            <Text style={{ fontWeight: 'bold', color: '#1565C0' }}>Explanation Image (Optional)</Text>
                                            <Text style={{ fontSize: 11, color: C.onSurfaceVariant }}>Help students visualize the solution</Text>
                                        </View>
                                    </View>
                                    <Button mode="contained-tonal" compact onPress={() => handlePickQuestionImage(index, 'explanation')} loading={isUploadingImage} style={{ borderRadius: 10 }}>
                                        {item.explanationImage ? "Change Diagram" : "Add Diagram"}
                                    </Button>
                                    {item.explanationImage ? (
                                        <View style={{ marginTop: 12, alignItems: 'center' }}>
                                            <Image source={{ uri: resolveImageUrl(item.explanationImage) }} style={[styles.previewImage, { borderWidth: 1, borderColor: '#ddd' }]} resizeMode="contain" />
                                            <TouchableOpacity onPress={() => {
                                                const nl = [...qList]; nl[index].explanationImage = ''; setQList(nl);
                                            }}>
                                                <Text style={styles.removeText}>Remove Diagram</Text>
                                            </TouchableOpacity>
                                        </View>
                                    ) : null}
                                </View>
                            </View>
                        )}
                        ListFooterComponent={
                            <View style={{ gap: 12, marginTop: 10, paddingBottom: 20 }}>
                                <Button mode="contained" onPress={handleSaveQuestions} loading={isSavingQuestions} style={{ backgroundColor: C.primary, borderRadius: 15, paddingVertical: 8 }} labelStyle={{ fontWeight: 'bold', fontSize: 16 }}>
                                    {isEditMode ? 'Update Question' : (qList.length > 1 ? `Save All ${qList.length} Questions` : 'Save Question')}
                                </Button>
                                {!isEditMode && (
                                    <Button mode="outlined" icon="plus" onPress={() => addQuestionField()} textColor={C.primary} style={{ borderRadius: 15 }}>
                                        Add Another Question
                                    </Button>
                                )}
                            </View>
                        }
                        showsVerticalScrollIndicator={false}
                    />
                </Modal>

                {/* Material Management Modal */}
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modal, { backgroundColor: C.background }]}>
                    <Text style={[styles.modalTitle, { color: C.onSurface }]}>{isEditMode ? 'Edit Resource' : 'Add Content'}</Text>
                    <TextInput label="Title" value={title} onChangeText={setTitle} style={styles.input} mode="outlined" />

                    <View style={styles.radioGroup}>
                        <Text style={{ color: C.onSurface, fontWeight: 'bold' }}>Type:</Text>
                        <RadioButton.Group onValueChange={newValue => setType(newValue)} value={type}>
                            <View style={styles.radioItem}><RadioButton value="pdf" /><Text style={{ color: C.onSurface }}>PDF</Text></View>
                            <View style={styles.radioItem}><RadioButton value="video" /><Text style={{ color: C.onSurface }}>Video</Text></View>
                            <View style={styles.radioItem}><RadioButton value="link" /><Text style={{ color: C.onSurface }}>Link</Text></View>
                        </RadioButton.Group>
                    </View>

                    <TextInput label="Description (Optional)" value={description} onChangeText={setDescription} style={styles.input} mode="outlined" multiline />

                    {type !== 'link' ? (
                        <Button mode="outlined" onPress={pickDocument} style={styles.fileButton} textColor={C.primary}>
                            {selectedFile ? selectedFile.name : (isEditMode ? 'Change File' : 'Select File')}
                        </Button>
                    ) : (
                        <TextInput label="URL Link" value={url} onChangeText={setUrl} style={styles.input} mode="outlined" autoCapitalize="none" />
                    )}

                    <Button mode="contained" onPress={handleSubmit} loading={isUploading} style={styles.saveButton}>
                        {isEditMode ? 'Update Content' : 'Upload Content'}
                    </Button>
                </Modal>

                {/* Initial "Add" Choice Modal */}
                <Modal visible={addChoiceVisible} onDismiss={() => setAddChoiceVisible(false)} contentContainerStyle={[styles.modal, { backgroundColor: C.background, height: 350 }]}>
                    <Text style={[styles.modalTitle, { color: C.onSurface, marginBottom: 25 }]}>What would you like to add?</Text>
                    <Button 
                        mode="contained" 
                        icon="file-document-outline"
                        style={styles.choiceBtn} 
                        onPress={() => { setAddChoiceVisible(false); showModal(); }}
                    >
                        Material (PDF/Video/Link)
                    </Button>
                    <Button 
                        mode="outlined" 
                        icon="help-circle-outline"
                        style={styles.choiceBtn} 
                        onPress={() => { setAddChoiceVisible(false); handleAddPress(); }} 
                        textColor={C.primary}
                    >
                        Question (PYQ/MCQ/NCERT)
                    </Button>
                </Modal>
            </Portal>

            <FAB icon="plus" style={[styles.fab, { backgroundColor: C.primary }]} color="#fff" onPress={() => setAddChoiceVisible(true)} label="Add Content" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    tabContainer: { padding: 10, marginBottom: 5 },
    segmentedButtons: { borderRadius: 15, borderWidth: 1 },
    listContent: { padding: 15, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 24, elevation: 2, borderWidth: 1, overflow: 'hidden' },
    iconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    fab: { position: 'absolute', margin: 20, right: 0, bottom: 80, borderRadius: 20 },
    emptyText: { textAlign: 'center', marginTop: 50, fontSize: 14, fontWeight: '500' },
    modal: { padding: 20, margin: 15, borderRadius: 25, flex: 1 },
    modalTitle: { fontSize: 24, fontWeight: '900', textAlign: 'center', letterSpacing: -0.5 },
    input: { marginBottom: 12, backgroundColor: 'transparent' },
    saveButton: { marginTop: 10, borderRadius: 15, paddingVertical: 10 },
    radioGroup: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 },
    radioItem: { flexDirection: 'row', alignItems: 'center' },
    fileButton: { marginBottom: 15, borderRadius: 15, borderStyle: 'dashed' },
    choiceBtn: { width: '100%', marginVertical: 8, borderRadius: 15, paddingVertical: 10 },
    questionItem: { paddingBottom: 25, marginBottom: 25 },
    
    // Modern Form Styles
    formSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    sectionDot: { width: 8, height: 8, borderRadius: 4 },
    sectionLabel: { fontSize: 14, fontWeight: 'bold', flex: 1 },
    uploadBox: { padding: 16, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', marginTop: 8 },
    previewImage: { width: '100%', height: 160, borderRadius: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
    removeText: { color: '#D32F2F', fontSize: 12, fontWeight: 'bold', marginTop: 8 },
    
    optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
    optionLabelBadge: { width: 32, height: 32, borderRadius: 10, borderWidth: 1.5, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center' },
    optionLabelText: { fontWeight: 'bold', fontSize: 13 },
    selectCircle: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center' }
});

export default MaterialsScreen;
