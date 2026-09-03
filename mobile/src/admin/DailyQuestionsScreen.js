import React, { useState } from 'react';
import {
    View, StyleSheet, FlatList, ScrollView,
    TouchableOpacity, Image, Platform, Alert,
    KeyboardAvoidingView, StatusBar
} from 'react-native';
import {
    Text, IconButton, ActivityIndicator, useTheme, TextInput, Surface
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmAction, showAlert } from '../utils/alertHelper';
import {
    useGetAllDailyQuestionsQuery,
    useCreateDailyQuestionMutation,
    useDeleteDailyQuestionMutation,
    useUpdateDailyQuestionMutation
} from '../redux/apis/userApi';
import { useUploadImageMutation } from '../redux/apis/contentApi';
import * as DocumentPicker from 'expo-document-picker';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

const AdminDailyQuestionsScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const insets = useSafeAreaInsets();
    const isDarkMode = theme.dark;

    const { data, isLoading, isFetching, refetch } = useGetAllDailyQuestionsQuery();
    const [createQuestion] = useCreateDailyQuestionMutation();
    const [updateQuestion] = useUpdateDailyQuestionMutation();
    const [deleteQuestion] = useDeleteDailyQuestionMutation();
    const [uploadImage, { isLoading: isUploading }] = useUploadImageMutation();

    const [uploadingTarget, setUploadingTarget] = useState(null); // 'question' | 'explanation' | null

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

    const rawQuestions = data?.data?.questions || data?.questions || data?.data || [];
    const questions = Array.isArray(rawQuestions) ? rawQuestions : [];

    // Screen state
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // Form state
    const [text, setText] = useState('');
    const [options, setOptions] = useState(['', '', '', '']);
    const [correctAnswer, setCorrectAnswer] = useState(0);
    const [explanation, setExplanation] = useState('');
    const [explanationImage, setExplanationImage] = useState('');
    const [questionImage, setQuestionImage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const resetForm = () => {
        setEditingId(null);
        setText('');
        setOptions(['', '', '', '']);
        setCorrectAnswer(0);
        setExplanation('');
        setExplanationImage('');
        setQuestionImage('');
        setUploadingTarget(null);
    };

    const handleSave = async () => {
        if (!text.trim()) {
            Alert.alert('Missing Question Text', 'Please enter the question text.');
            return;
        }
        if (options.some(o => !o.trim())) {
            Alert.alert('Missing Options', 'Please fill in all 4 answer options.');
            return;
        }
        setIsSaving(true);
        try {
            const payload = {
                text: text.trim(),
                options: options.map(o => o.trim()),
                correctAnswer,
                explanation: explanation.trim(),
                explanationImage,
                questionImage,
                image: questionImage
            };
            if (editingId) {
                await updateQuestion({ id: editingId, ...payload }).unwrap();
                Alert.alert('Success 🎉', 'Daily question updated successfully.');
            } else {
                await createQuestion(payload).unwrap();
                Alert.alert('Success 🎉', 'Daily question added successfully.');
            }
            setShowForm(false);
            resetForm();
            refetch();
        } catch (err) {
            console.error('Error saving daily question:', err);
            const serverMsg = err?.data?.message || err?.error || err?.message || 'Failed to save question. Please verify backend fields.';
            Alert.alert('Save Failed', serverMsg);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = (id) => {
        confirmAction(
            'Delete Question',
            'Are you sure you want to delete this question? This cannot be undone.',
            async () => {
                try {
                    await deleteQuestion(id).unwrap();
                    refetch();
                    Alert.alert('Deleted', 'Question deleted successfully.');
                } catch (err) {
                    const serverMsg = err?.data?.message || 'Failed to delete question.';
                    showAlert('Error', serverMsg);
                }
            }
        );
    };

    const handleEdit = (item) => {
        setEditingId(item._id);
        setText(item.text || '');
        setOptions(Array.isArray(item.options) && item.options.length === 4 ? item.options : ['', '', '', '']);
        setCorrectAnswer(typeof item.correctAnswer === 'number' ? item.correctAnswer : 0);
        setExplanation(item.explanation || '');
        setExplanationImage(item.explanationImage || '');
        setQuestionImage(item.questionImage || item.image || '');
        setShowForm(true);
    };

    const handlePickImage = async (imgType = 'explanation') => {
        try {
            setUploadingTarget(imgType);
            const result = await DocumentPicker.getDocumentAsync({
                type: 'image/*',
                copyToCacheDirectory: true
            });
            
            if (!result.canceled && result.assets?.length > 0) {
                const file = result.assets[0];
                const formData = new FormData();
                if (Platform.OS === 'web') {
                    const blob = await (await fetch(file.uri)).blob();
                    formData.append('image', blob, file.name || 'upload.jpg');
                } else {
                    formData.append('image', {
                        uri: file.uri,
                        name: file.name || `image_${Date.now()}.jpg`,
                        type: file.mimeType || 'image/jpeg'
                    });
                }
                const res = await uploadImage(formData).unwrap();
                const uploadedUrl = res?.data?.url || res?.url || res?.fileUrl || (typeof res?.data === 'string' ? res.data : null);

                if (uploadedUrl) {
                    if (imgType === 'question') {
                        setQuestionImage(uploadedUrl);
                    } else {
                        setExplanationImage(uploadedUrl);
                    }
                    Alert.alert('Upload Complete', 'Image attached successfully!');
                } else {
                    Alert.alert('Upload Warning', 'Image was uploaded but server did not return a valid URL.');
                }
            }
        } catch (err) {
            console.error('Image upload error:', err);
            const msg = err?.data?.message || err?.message || 'Failed to upload image to server.';
            Alert.alert('Upload Error', msg);
        } finally {
            setUploadingTarget(null);
        }
    };

    // ── Question List Item ───────────────────────────────────────────────────
    const renderItem = ({ item, index }) => (
        <Surface style={[styles.card, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]} elevation={3}>
            <View style={[styles.cardStrip, { backgroundColor: C.primary }]} />

            <View style={styles.cardBody}>
                {/* Header row */}
                <View style={styles.cardRow}>
                    <View style={[styles.qNumBadge, { backgroundColor: isDarkMode ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF' }]}>
                        <Text style={[styles.qNumText, { color: C.primary }]}>Q{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.cardQuestion, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>{item.text}</Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.cardActionBtn, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }]}
                        onPress={() => handleEdit(item)}
                    >
                        <IconButton icon="pencil-outline" iconColor={C.primary} size={18} style={{ margin: 0 }} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.cardActionBtn, { backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2' }]}
                        onPress={() => handleDelete(item._id)}
                    >
                        <IconButton icon="trash-can-outline" iconColor="#EF4444" size={18} style={{ margin: 0 }} />
                    </TouchableOpacity>
                </View>

                {/* Question Image */}
                {!!(item.questionImage || item.image) && (
                    <Image
                        source={{ uri: resolveImageUrl(item.questionImage || item.image) }}
                        style={styles.cardQuestionImg}
                        resizeMode="contain"
                    />
                )}

                {/* Options List */}
                <View style={styles.cardOptions}>
                    {item.options?.map((opt, idx) => {
                        const isCorrect = idx === item.correctAnswer;
                        return (
                            <View
                                key={idx}
                                style={[
                                    styles.optionRow,
                                    {
                                        backgroundColor: isCorrect
                                            ? (isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#DCFCE7')
                                            : (isDarkMode ? '#0F172A' : '#F8FAFC'),
                                        borderColor: isCorrect ? '#10B981' : (isDarkMode ? '#334155' : '#E2E8F0')
                                    }
                                ]}
                            >
                                <View style={[styles.optionBadge, { backgroundColor: isCorrect ? '#10B981' : (isDarkMode ? '#334155' : '#CBD5E1') }]}>
                                    <Text style={[styles.optionBadgeText, { color: isCorrect ? '#FFF' : (isDarkMode ? '#F8FAFC' : '#334155') }]}>
                                        {OPTION_LABELS[idx]}
                                    </Text>
                                </View>
                                <Text style={[styles.optionText, { color: isCorrect ? (isDarkMode ? '#6EE7B7' : '#15803D') : (isDarkMode ? '#CBD5E1' : '#334155'), fontWeight: isCorrect ? '700' : '400' }]}>
                                    {opt}
                                </Text>
                                {isCorrect && (
                                    <View style={styles.correctMark}>
                                        <Text style={styles.correctMarkText}>✓ Correct</Text>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </View>

                {/* Explanation */}
                {!!item.explanation && (
                    <View style={[styles.explanationBox, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]}>
                        <Text style={[styles.explanationLabel, { color: C.primary }]}>💡 Explanation</Text>
                        <Text style={[styles.explanationBody, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>{item.explanation}</Text>
                        {!!item.explanationImage && (
                            <Image
                                source={{ uri: resolveImageUrl(item.explanationImage) }}
                                style={styles.explanationImg}
                                resizeMode="contain"
                            />
                        )}
                    </View>
                )}
            </View>
        </Surface>
    );

    // ── Empty State ─────────────────────────────────────────────────────────
    const ListEmpty = () => (
        <View style={styles.emptyBox}>
            <View style={[styles.emptyIconWrap, { backgroundColor: isDarkMode ? '#1E293B' : '#EEF2FF' }]}>
                <Text style={{ fontSize: 42 }}>📝</Text>
            </View>
            <Text style={[styles.emptyTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>No Daily Questions Yet</Text>
            <Text style={[styles.emptySub, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                Tap the button below to add your first daily practice question for students.
            </Text>
        </View>
    );

    // ── Main List Screen ─────────────────────────────────────────────────────
    if (!showForm) {
        return (
            <View style={[styles.screen, { backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9' }]}>
                <BrandHeader
                    title="Daily Practice Admin"
                    subtitle="Create & Manage Daily Questions"
                    showBack
                    navigation={navigation}
                />

                {isLoading || isFetching ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color={C.primary} />
                        <Text style={[styles.loadingText, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>Loading questions…</Text>
                    </View>
                ) : (
                    <>
                        {questions.length > 0 && (
                            <View style={styles.countRow}>
                                <Surface style={[styles.countPill, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]} elevation={1}>
                                    <IconButton icon="help-circle-outline" iconColor={C.primary} size={18} style={{ margin: 0 }} />
                                    <Text style={[styles.countText, { color: C.primary }]}>
                                        {questions.length} Question{questions.length !== 1 ? 's' : ''} Managed
                                    </Text>
                                </Surface>
                            </View>
                        )}

                        <FlatList
                            data={questions}
                            keyExtractor={(item) => item._id || Math.random().toString()}
                            renderItem={renderItem}
                            contentContainerStyle={styles.list}
                            showsVerticalScrollIndicator={false}
                            ListEmptyComponent={<ListEmpty />}
                        />
                    </>
                )}

                {/* Floating Add Question Button */}
                <TouchableOpacity
                    style={[styles.addBtn, { backgroundColor: C.primary }]}
                    onPress={() => { resetForm(); setShowForm(true); }}
                    activeOpacity={0.88}
                >
                    <IconButton icon="plus" iconColor="#FFF" size={24} style={{ margin: 0 }} />
                    <Text style={styles.addBtnText}>Add Daily Question</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // ── Full-Screen Add / Edit Form ──────────────────────────────────────────
    return (
        <View style={[styles.screen, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
            <StatusBar barStyle="light-content" backgroundColor={C.primary} />

            {/* Header */}
            <View style={[styles.formHeader, { paddingTop: Math.max(insets.top, 16), backgroundColor: C.primary }]}>
                <TouchableOpacity
                    style={styles.formBackBtn}
                    onPress={() => { setShowForm(false); resetForm(); }}
                >
                    <IconButton icon="arrow-left" iconColor="#FFF" size={22} style={{ margin: 0 }} />
                </TouchableOpacity>
                <View style={styles.formHeaderText}>
                    <Text style={styles.formHeaderTitle}>{editingId ? 'Edit Question' : 'Add Daily Question'}</Text>
                    <Text style={styles.formHeaderSub}>Fill in question details and options below</Text>
                </View>
            </View>

            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    style={styles.formScroll}
                    contentContainerStyle={styles.formContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* 1. Question Text */}
                    <Surface style={[styles.formSectionCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]} elevation={2}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.sectionIcon, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
                                <Text style={{ fontSize: 16 }}>❓</Text>
                            </View>
                            <Text style={[styles.formSectionTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Question Text *</Text>
                        </View>

                        <TextInput
                            label="Enter daily question text"
                            value={text}
                            onChangeText={setText}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={styles.inp}
                            outlineStyle={{ borderRadius: 12 }}
                            activeOutlineColor={C.primary}
                            textColor={isDarkMode ? '#F8FAFC' : '#0F172A'}
                        />

                        {/* Question Image Attachment */}
                        <View style={[styles.uploadBox, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]}>
                            <View style={styles.uploadBoxRow}>
                                <IconButton icon="image-outline" iconColor={C.primary} size={22} style={{ margin: 0 }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.uploadTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Question Image (Optional)</Text>
                                    <Text style={[styles.uploadSub, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>Attach diagram or image for question</Text>
                                </View>
                            </View>

                            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                                <TouchableOpacity
                                    style={[styles.uploadBtn, { borderColor: C.primary }]}
                                    onPress={() => handlePickImage('question')}
                                    disabled={isUploading}
                                >
                                    {isUploading && uploadingTarget === 'question' ? (
                                        <ActivityIndicator size="small" color={C.primary} />
                                    ) : (
                                        <IconButton icon={questionImage ? 'image-edit' : 'upload'} iconColor={C.primary} size={18} style={{ margin: 0 }} />
                                    )}
                                    <Text style={[styles.uploadBtnText, { color: C.primary }]}>
                                        {questionImage ? 'Change Image' : 'Pick Image'}
                                    </Text>
                                </TouchableOpacity>

                                {questionImage ? (
                                    <TouchableOpacity style={styles.removeBtn} onPress={() => setQuestionImage('')}>
                                        <Text style={styles.removeBtnText}>Remove</Text>
                                    </TouchableOpacity>
                                ) : null}
                            </View>

                            {questionImage ? (
                                <View style={styles.imagePreviewWrap}>
                                    <Text style={styles.imagePreviewLabel}>PREVIEW:</Text>
                                    <Image
                                        source={{ uri: resolveImageUrl(questionImage) }}
                                        style={styles.imagePreview}
                                        resizeMode="contain"
                                    />
                                </View>
                            ) : null}
                        </View>
                    </Surface>

                    {/* 2. Answer Options */}
                    <Surface style={[styles.formSectionCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]} elevation={2}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.sectionIcon, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                                <Text style={{ fontSize: 16 }}>🎯</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.formSectionTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Answer Options *</Text>
                                <Text style={styles.formSectionHint}>Fill all 4 options & tap ✓ for correct answer</Text>
                            </View>
                        </View>

                        {options.map((opt, idx) => {
                            const isSelected = correctAnswer === idx;
                            return (
                                <View key={idx} style={styles.optionFormRow}>
                                    <View style={[styles.optFormBadge, { backgroundColor: isSelected ? '#10B981' : (isDarkMode ? '#334155' : '#E2E8F0') }]}>
                                        <Text style={[styles.optFormBadgeLabel, { color: isSelected ? '#FFF' : (isDarkMode ? '#F8FAFC' : '#475569') }]}>
                                            {OPTION_LABELS[idx]}
                                        </Text>
                                    </View>

                                    <TextInput
                                        label={`Option ${OPTION_LABELS[idx]}`}
                                        value={opt}
                                        onChangeText={(val) => {
                                            const n = [...options];
                                            n[idx] = val;
                                            setOptions(n);
                                        }}
                                        mode="outlined"
                                        style={[styles.inp, { flex: 1 }]}
                                        outlineStyle={{ borderRadius: 10, borderColor: isSelected ? '#10B981' : (isDarkMode ? '#334155' : '#E2E8F0'), borderWidth: isSelected ? 2 : 1 }}
                                        activeOutlineColor={isSelected ? '#10B981' : C.primary}
                                        textColor={isDarkMode ? '#F8FAFC' : '#0F172A'}
                                    />

                                    <TouchableOpacity
                                        style={[styles.checkBtn, { backgroundColor: isSelected ? '#10B981' : 'transparent', borderColor: isSelected ? '#10B981' : (isDarkMode ? '#334155' : '#CBD5E1') }]}
                                        onPress={() => setCorrectAnswer(idx)}
                                    >
                                        <Text style={[styles.checkBtnIcon, { color: isSelected ? '#FFF' : (isDarkMode ? '#64748B' : '#94A3B8') }]}>
                                            {isSelected ? '✓' : '○'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            );
                        })}
                    </Surface>

                    {/* 3. Explanation & Diagram */}
                    <Surface style={[styles.formSectionCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]} elevation={2}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.sectionIcon, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                                <Text style={{ fontSize: 16 }}>💡</Text>
                            </View>
                            <Text style={[styles.formSectionTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Explanation & Solution (Optional)</Text>
                        </View>

                        <TextInput
                            label="Explain why this answer is correct..."
                            value={explanation}
                            onChangeText={setExplanation}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={styles.inp}
                            outlineStyle={{ borderRadius: 12 }}
                            activeOutlineColor={C.primary}
                            textColor={isDarkMode ? '#F8FAFC' : '#0F172A'}
                        />

                        {/* Explanation Diagram Upload */}
                        <View style={[styles.uploadBox, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC', borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]}>
                            <View style={styles.uploadBoxRow}>
                                <IconButton icon="file-image-outline" iconColor="#F59E0B" size={22} style={{ margin: 0 }} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.uploadTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Explanation Image / Diagram</Text>
                                    <Text style={[styles.uploadSub, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>Upload solution diagram for students</Text>
                                </View>
                            </View>

                            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                                <TouchableOpacity
                                    style={[styles.uploadBtn, { borderColor: '#F59E0B' }]}
                                    onPress={() => handlePickImage('explanation')}
                                    disabled={isUploading}
                                >
                                    {isUploading && uploadingTarget === 'explanation' ? (
                                        <ActivityIndicator size="small" color="#F59E0B" />
                                    ) : (
                                        <IconButton icon={explanationImage ? 'image-edit' : 'upload'} iconColor="#F59E0B" size={18} style={{ margin: 0 }} />
                                    )}
                                    <Text style={[styles.uploadBtnText, { color: '#F59E0B' }]}>
                                        {explanationImage ? 'Change Image' : 'Pick Image'}
                                    </Text>
                                </TouchableOpacity>

                                {explanationImage ? (
                                    <TouchableOpacity style={styles.removeBtn} onPress={() => setExplanationImage('')}>
                                        <Text style={styles.removeBtnText}>Remove</Text>
                                    </TouchableOpacity>
                                ) : null}
                            </View>

                            {explanationImage ? (
                                <View style={styles.imagePreviewWrap}>
                                    <Text style={styles.imagePreviewLabel}>EXPLANATION DIAGRAM PREVIEW:</Text>
                                    <Image
                                        source={{ uri: resolveImageUrl(explanationImage) }}
                                        style={styles.imagePreview}
                                        resizeMode="contain"
                                    />
                                </View>
                            ) : null}
                        </View>
                    </Surface>

                    {/* Form Action Buttons */}
                    <View style={styles.formActions}>
                        <TouchableOpacity
                            style={[styles.saveBtn, { backgroundColor: C.primary }, isSaving && { opacity: 0.7 }]}
                            onPress={handleSave}
                            disabled={isSaving}
                            activeOpacity={0.88}
                        >
                            {isSaving ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : (
                                <IconButton icon="content-save-check-outline" iconColor="#FFF" size={22} style={{ margin: 0 }} />
                            )}
                            <Text style={styles.saveBtnText}>{isSaving ? 'Saving Question...' : (editingId ? 'Update Daily Question' : 'Save Daily Question')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.cancelBtn}
                            onPress={() => { setShowForm(false); resetForm(); }}
                        >
                            <Text style={[styles.cancelBtnText, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
    loadingText: { fontSize: 14, fontWeight: '600' },

    countRow: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
    countPill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: 20,
        paddingRight: 14,
        paddingLeft: 4,
        paddingVertical: 2,
    },
    countText: { fontWeight: '700', fontSize: 13 },
    list: { padding: 16, paddingBottom: 110 },

    card: {
        borderRadius: 16,
        marginBottom: 16,
        overflow: 'hidden',
    },
    cardStrip: { height: 4, width: '100%' },
    cardBody: { padding: 16 },
    cardRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 10 },
    qNumBadge: {
        width: 38,
        height: 38,
        borderRadius: 12,
        justify: 'center',
        alignItems: 'center',
    },
    qNumText: { fontWeight: '800', fontSize: 14 },
    cardQuestion: { flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 22 },
    cardActionBtn: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardQuestionImg: {
        width: '100%',
        height: 160,
        marginBottom: 12,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
    },

    cardOptions: { gap: 8, marginBottom: 12 },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderWidth: 1,
    },
    optionBadge: {
        width: 24,
        height: 24,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    optionBadgeText: { fontSize: 12, fontWeight: '800' },
    optionText: { flex: 1, fontSize: 13 },
    correctMark: {
        backgroundColor: '#10B981',
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 2,
        marginLeft: 6,
    },
    correctMarkText: { color: '#FFF', fontSize: 11, fontWeight: '700' },

    explanationBox: {
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        marginTop: 4,
    },
    explanationLabel: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
    explanationBody: { fontSize: 13, lineHeight: 20 },
    explanationImg: {
        width: '100%',
        height: 160,
        marginTop: 10,
        borderRadius: 10,
        backgroundColor: '#F8FAFC',
    },

    emptyBox: { alignItems: 'center', paddingVertical: 80, paddingHorizontal: 32 },
    emptyIconWrap: {
        width: 84,
        height: 84,
        borderRadius: 42,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    emptyTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8 },
    emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 20 },

    addBtn: {
        position: 'absolute',
        bottom: 24,
        left: 20,
        right: 20,
        height: 54,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    addBtnText: { color: '#FFF', fontWeight: '800', fontSize: 16, letterSpacing: 0.2 },

    // Form Styles
    formHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 16,
        paddingHorizontal: 16,
    },
    formBackBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    formHeaderText: { flex: 1 },
    formHeaderTitle: { fontSize: 20, fontWeight: '800', color: '#FFF' },
    formHeaderSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },

    formScroll: { flex: 1 },
    formContent: { padding: 16, paddingBottom: 40, gap: 16 },

    formSectionCard: {
        borderRadius: 16,
        padding: 16,
    },
    formSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 },
    sectionIcon: {
        width: 32,
        height: 32,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    formSectionTitle: { fontSize: 15, fontWeight: '700' },
    formSectionHint: { fontSize: 11, color: '#94A3B8', marginTop: 2 },

    inp: { marginBottom: 12 },

    uploadBox: {
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        marginTop: 4,
    },
    uploadBoxRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    uploadTitle: { fontSize: 13, fontWeight: '700' },
    uploadSub: { fontSize: 11, marginTop: 1 },
    uploadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 10,
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderWidth: 1.5,
    },
    uploadBtnText: { fontWeight: '700', fontSize: 13 },
    removeBtn: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    removeBtnText: { color: '#EF4444', fontSize: 13, fontWeight: '700' },
    imagePreviewWrap: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
    imagePreviewLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', marginBottom: 6 },
    imagePreview: { width: '100%', height: 160, borderRadius: 10, backgroundColor: '#F1F5F9' },

    optionFormRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
    optFormBadge: {
        width: 34,
        height: 34,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    optFormBadgeLabel: { fontSize: 14, fontWeight: '800' },
    checkBtn: {
        width: 38,
        height: 38,
        borderRadius: 10,
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkBtnIcon: { fontSize: 18, fontWeight: '800' },

    formActions: { gap: 12, marginTop: 8 },
    saveBtn: {
        height: 54,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
    },
    saveBtnText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
    cancelBtn: { alignItems: 'center', paddingVertical: 12 },
    cancelBtnText: { fontSize: 14, fontWeight: '700' },
});

export default AdminDailyQuestionsScreen;
