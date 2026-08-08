import React, { useState } from 'react';
import {
    View, StyleSheet, FlatList, ScrollView,
    TouchableOpacity, Image, Platform, Alert,
    KeyboardAvoidingView, StatusBar, SafeAreaView,
} from 'react-native';
import {
    Text, IconButton, ActivityIndicator, useTheme
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmAction, showAlert } from '../utils/alertHelper';
import { useGetAllDailyQuestionsQuery, useCreateDailyQuestionMutation, useDeleteDailyQuestionMutation, useUpdateDailyQuestionMutation } from '../redux/apis/userApi';
import { useUploadImageMutation } from '../redux/apis/contentApi';
import * as DocumentPicker from 'expo-document-picker';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';
import { TextInput } from 'react-native-paper';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

// ─────────────────────────────────────────────────────────────────────────────

const AdminDailyQuestionsScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const insets = useSafeAreaInsets();
    const { data, isLoading, refetch } = useGetAllDailyQuestionsQuery();
    const [createQuestion] = useCreateDailyQuestionMutation();
    const [updateQuestion] = useUpdateDailyQuestionMutation();
    const [deleteQuestion] = useDeleteDailyQuestionMutation();
    const [uploadImage, { isLoading: isUploading }] = useUploadImageMutation();

    const resolveImageUrl = (path) => {
        if (!path || typeof path !== 'string') return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    const questions = data?.data?.questions || [];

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
    };

    const handleSave = async () => {
        if (!text.trim() || options.some(o => !o.trim())) {
            Alert.alert('Missing Fields', 'Please fill in the question and all 4 options.');
            return;
        }
        setIsSaving(true);
        try {
            const payload = { text, options, correctAnswer, explanation, explanationImage, questionImage, image: questionImage };
            if (editingId) {
                await updateQuestion({ id: editingId, ...payload }).unwrap();
                Alert.alert('Updated!', 'Daily question updated successfully.');
            } else {
                await createQuestion(payload).unwrap();
                Alert.alert('Saved!', 'Daily question added successfully.');
            }
            setShowForm(false);
            resetForm();
            refetch();
        } catch {
            Alert.alert('Error', 'Failed to save question. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = (id) => {
        confirmAction(
            'Delete Question',
            'Are you sure? This cannot be undone.',
            async () => {
                try { await deleteQuestion(id).unwrap(); refetch(); }
                catch { showAlert('Error', 'Failed to delete question.'); }
            }
        );
    };

    const handleEdit = (item) => {
        setEditingId(item._id);
        setText(item.text);
        setOptions(item.options);
        setCorrectAnswer(item.correctAnswer);
        setExplanation(item.explanation || '');
        setExplanationImage(item.explanationImage || '');
        setQuestionImage(item.questionImage || item.image || '');
        setShowForm(true); // Changed from setVisible(true) to setShowForm(true) to match existing state variable
    };

    const handlePickImage = async (imgType = 'explanation') => {
        try {
            const result = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
            if (!result.canceled && result.assets?.length > 0) {
                const file = result.assets[0];
                const formData = new FormData();
                if (Platform.OS === 'web') {
                    const blob = await (await fetch(file.uri)).blob();
                    formData.append('image', blob, file.name);
                } else {
                    formData.append('image', { uri: file.uri, name: file.name, type: file.mimeType || 'image/jpeg' });
                }
                const res = await uploadImage(formData).unwrap();
                if (res.status === 'success') {
                    if (imgType === 'question') {
                        setQuestionImage(res.data.url);
                    } else {
                        setExplanationImage(res.data.url);
                    }
                    Alert.alert('Uploaded', 'Image attached successfully.');
                }
            }
        } catch {
            Alert.alert('Error', 'Failed to upload image.');
        }
    };

    // ── Question card ──────────────────────────────────────────────────────────
    const renderItem = ({ item, index }) => (
        <View style={styles.card}>
            {/* Card top strip */}
            <View style={styles.cardStrip} />

            <View style={styles.cardBody}>
                {/* Header row */}
                <View style={styles.cardRow}>
                    <View style={styles.qNumBadge}>
                        <Text style={styles.qNumText}>Q{index + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.cardQuestion} numberOfLines={4}>{item.text}</Text>
                    </View>

                    <TouchableOpacity style={[styles.cardDeleteBtn, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : C.primaryContainer, marginLeft: 8 }]} onPress={() => handleEdit(item)}>
                        <IconButton icon="pencil-outline" iconColor={C.primary} size={18} style={{ margin: 0 }} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.cardDeleteBtn, { backgroundColor: theme.dark ? 'rgba(255,100,100,0.1)' : C.errorContainer }]} onPress={() => handleDelete(item._id)}>
                        <IconButton icon="trash-can-outline" iconColor={C.error} size={18} style={{ margin: 0 }} />
                    </TouchableOpacity>
                </View>

                {!!(item.questionImage || item.image) && (
                    <Image
                        source={{ uri: resolveImageUrl(item.questionImage || item.image) }}
                        style={styles.cardQuestionImg}
                        resizeMode="contain"
                    />
                )}

                {/* Options */}
                <View style={styles.cardOptions}>
                    {item.options.map((opt, idx) => {
                        const isCorrect = idx === item.correctAnswer;
                        return (
                            <View key={idx} style={[styles.optionRow, isCorrect && styles.optionRowCorrect]}>
                                <View style={[styles.optionBadge, isCorrect && styles.optionBadgeCorrect]}>
                                    <Text style={[styles.optionBadgeText, isCorrect && styles.optionBadgeTextCorrect]}>
                                        {OPTION_LABELS[idx]}
                                    </Text>
                                </View>
                                <Text style={[styles.optionText, isCorrect && styles.optionTextCorrect]} numberOfLines={2}>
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
                <View style={styles.explanationBox}>
                    <Text style={styles.explanationLabel}>💡 Explanation</Text>
                    <Text style={styles.explanationBody}>{item.explanation}</Text>
                    {!!item.explanationImage && (
                        <Image
                            source={{ uri: resolveImageUrl(item.explanationImage) }}
                            style={styles.explanationImg}
                            resizeMode="contain"
                        />
                    )}
                </View>
            </View>
        </View>
    );

    // ── Empty state ────────────────────────────────────────────────────────────
    const ListEmpty = () => (
        <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
                <Text style={styles.emptyEmoji}>📋</Text>
            </View>
            <Text style={styles.emptyTitle}>No Questions Yet</Text>
            <Text style={styles.emptySub}>Tap the button below to add your first daily practice question.</Text>
        </View>
    );

    // ── Main list screen ───────────────────────────────────────────────────────
    if (!showForm) {
        return (
            <View style={[styles.screen, { backgroundColor: C.background }]}>
                <BrandHeader title="Daily Practice" subtitle="Manage Practice Questions" showBack navigation={navigation} />

                {isLoading ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color={C.primary} />
                        <Text style={[styles.loadingText, { color: C.onSurfaceVariant }]}>Loading questions…</Text>
                    </View>
                ) : (
                    <>
                        {/* Count pill */}
                        {questions.length > 0 && (
                            <View style={styles.countRow}>
                                <View style={[styles.countPill, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : C.primaryContainer }]}>
                                    <IconButton icon="help-circle-outline" iconColor={C.primary} size={15} style={{ margin: 0 }} />
                                    <Text style={[styles.countText, { color: C.primary }]}>{questions.length} Question{questions.length !== 1 ? 's' : ''}</Text>
                                </View>
                            </View>
                        )}

                        <FlatList
                            data={questions}
                            keyExtractor={(item) => item._id}
                            renderItem={renderItem}
                            contentContainerStyle={styles.list}
                            showsVerticalScrollIndicator={false}
                            ListEmptyComponent={<ListEmpty />}
                        />
                    </>
                )}

                {/* Add button */}
                <TouchableOpacity style={[styles.addBtn, { backgroundColor: C.primary }]} onPress={() => setShowForm(true)} activeOpacity={0.87}>
                    <IconButton icon="plus" iconColor={C.onPrimary} size={22} style={{ margin: 0 }} />
                    <Text style={[styles.addBtnText, { color: C.onPrimary }]}>Add Daily Question</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // ── Full-screen Add Form ───────────────────────────────────────────────────
    return (
        <View style={styles.screen}>
            <StatusBar barStyle="light-content" backgroundColor={C.primary} />
            {/* Form header */}
            <View style={[styles.formHeader, { paddingTop: Math.max(insets.top, 20), backgroundColor: C.primary }]}>
                <TouchableOpacity
                    style={styles.formBackBtn}
                    onPress={() => { setShowForm(false); resetForm(); }}
                >
                    <IconButton icon="arrow-left" iconColor={C.onPrimary} size={22} style={{ margin: 0 }} />
                </TouchableOpacity>
                <View style={styles.formHeaderText}>
                    <Text style={[styles.formHeaderTitle, { color: C.onPrimary }]}>{editingId ? 'Edit Daily Question' : 'Add Daily Question'}</Text>
                    <Text style={[styles.formHeaderSub, { color: C.onPrimary + 'BB' }]}>Fill in all fields below</Text>
                </View>
            </View>

            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    style={styles.formScroll}
                    contentContainerStyle={styles.formContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >

                    {/* ── Question ─────────────────────────────────── */}
                    <View style={styles.formSection}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.formSectionDot, { backgroundColor: C.primary }]} />
                            <Text style={styles.formSectionTitle}>Question</Text>
                        </View>
                        <TextInput
                            label="Enter question text"
                            value={text}
                            onChangeText={setText}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={styles.inp}
                            outlineStyle={styles.inpOutline}
                            activeOutlineColor={C.primary}
                            outlineColor={C.border}
                        />

                        {/* Question Image Section */}
                        <View style={[styles.diagramCard, { marginTop: 12, borderColor: '#F59E0B', backgroundColor: theme.dark ? 'rgba(245,158,11,0.1)' : '#FFFBEB' }]}>
                            <View style={styles.diagramCardTop}>
                                <View style={[styles.diagramIconBox, { backgroundColor: C.surface }]}>
                                    <Text style={{ fontSize: 22 }}>🖼️</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.diagramCardTitle, { color: theme.dark ? '#F59E0B' : '#92400E' }]}>Question Image (Optional)</Text>
                                    <Text style={[styles.diagramCardSub, { color: C.onSurfaceVariant }]}>Add an image to the question itself</Text>
                                </View>
                                {questionImage ? (
                                    <View style={[styles.diagramAttached, { backgroundColor: '#F59E0B22', borderColor: '#F59E0B', borderWidth: 1 }]}>
                                        <Text style={[styles.diagramAttachedText, { color: '#F59E0B' }]}>✓ Attached</Text>
                                    </View>
                                ) : null}
                            </View>

                            <TouchableOpacity
                                style={[styles.pickBtn, { borderColor: C.orange }, isUploading && { opacity: 0.6 }]}
                                onPress={() => handlePickImage('question')}
                                disabled={isUploading}
                                activeOpacity={0.85}
                            >
                                {isUploading
                                    ? <ActivityIndicator size="small" color={C.orange} />
                                    : <IconButton icon={questionImage ? 'image-edit-outline' : 'image-plus'} iconColor={C.orange} size={20} style={{ margin: 0 }} />
                                }
                                <Text style={[styles.pickBtnText, { color: C.orange }]}>
                                    {isUploading ? 'Uploading…' : questionImage ? 'Change Question Image' : 'Pick Question Image'}
                                </Text>
                                {questionImage && (
                                    <TouchableOpacity onPress={() => setQuestionImage('')} style={{ marginLeft: 10 }}>
                                        <Text style={{ color: C.red, fontSize: 12 }}>Remove</Text>
                                    </TouchableOpacity>
                                )}
                            </TouchableOpacity>

                            {questionImage ? (
                                <View style={styles.formPreviewWrap}>
                                    <Text style={styles.previewLabel}>IMAGE PREVIEW:</Text>
                                    <Image
                                        source={{ 
                                            uri: questionImage.startsWith('http') 
                                                ? questionImage 
                                                : `${getServerUrl()}/${questionImage.replace(/\\/g, '/').replace(/^\//, '')}` 
                                        }}
                                        style={styles.formPreviewImg}
                                        resizeMode="contain"
                                    />
                                </View>
                            ) : null}
                        </View>
                    </View>

                    {/* ── Options ──────────────────────────────────── */}
                    <View style={styles.formSection}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.formSectionDot, { backgroundColor: C.orange }]} />
                            <Text style={styles.formSectionTitle}>Answer Options</Text>
                            <Text style={styles.formSectionHint}>Tap ✓ to mark the correct one</Text>
                        </View>

                        {options.map((opt, idx) => {
                            const isSelected = correctAnswer === idx;
                            return (
                                <View key={idx} style={styles.optionFormRow}>
                                    <View style={[styles.optFormBadge, isSelected && styles.optFormBadgeActive]}>
                                        <Text style={[styles.optFormBadgeLabel, isSelected && styles.optFormBadgeLabelActive]}>
                                            {OPTION_LABELS[idx]}
                                        </Text>
                                    </View>
                                    <TextInput
                                        label={`Option ${OPTION_LABELS[idx]}`}
                                        value={opt}
                                        onChangeText={(val) => {
                                            const n = [...options]; n[idx] = val; setOptions(n);
                                        }}
                                        mode="outlined"
                                        style={[styles.inp, styles.optFormInput]}
                                        outlineStyle={[styles.inpOutline, isSelected && styles.inpOutlineCorrect]}
                                        activeOutlineColor={isSelected ? C.green : C.primary}
                                        outlineColor={isSelected ? C.green : C.border}
                                    />
                                    <TouchableOpacity
                                        style={[styles.checkBtn, isSelected && styles.checkBtnActive]}
                                        onPress={() => setCorrectAnswer(idx)}
                                    >
                                        <Text style={[styles.checkBtnIcon, isSelected && styles.checkBtnIconActive]}>
                                            {isSelected ? '✓' : '○'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            );
                        })}
                    </View>

                    {/* ── Explanation ───────────────────────────────── */}
                    <View style={styles.formSection}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.formSectionDot, { backgroundColor: '#F59E0B' }]} />
                            <Text style={styles.formSectionTitle}>Explanation (Optional)</Text>
                        </View>
                        <TextInput
                            label="Why is this the correct answer?"
                            value={explanation}
                            onChangeText={setExplanation}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={styles.inp}
                            outlineStyle={styles.inpOutline}
                            activeOutlineColor={C.primary}
                            outlineColor={C.border}
                        />
                    </View>

                    {/* ── Diagram ───────────────────────────────────── */}
                    <View style={styles.formSection}>
                        <View style={styles.formSectionHeader}>
                            <View style={[styles.formSectionDot, { backgroundColor: C.primaryDark }]} />
                            <Text style={styles.formSectionTitle}>Diagram (Optional)</Text>
                        </View>

                        <View style={styles.diagramCard}>
                            <View style={styles.diagramCardTop}>
                                <View style={styles.diagramIconBox}>
                                    <Text style={{ fontSize: 22 }}>🖼️</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.diagramCardTitle}>Add a Visual Diagram</Text>
                                    <Text style={styles.diagramCardSub}>Helps students visualize the answer</Text>
                                </View>
                                {explanationImage ? (
                                    <View style={styles.diagramAttached}>
                                        <Text style={styles.diagramAttachedText}>✓ Attached</Text>
                                    </View>
                                ) : null}
                            </View>

                            <TouchableOpacity
                                style={[styles.pickBtn, isUploading && { opacity: 0.6 }]}
                                onPress={handlePickImage}
                                disabled={isUploading}
                                activeOpacity={0.85}
                            >
                                {isUploading
                                    ? <ActivityIndicator size="small" color={C.primary} />
                                    : <IconButton icon={explanationImage ? 'image-edit-outline' : 'image-plus'} iconColor={C.primary} size={20} style={{ margin: 0 }} />
                                }
                                <Text style={styles.pickBtnText}>
                                    {isUploading ? 'Uploading…' : explanationImage ? 'Change Image' : 'Pick Image From Device'}
                                </Text>
                                {explanationImage && (
                                    <TouchableOpacity onPress={() => setExplanationImage('')} style={{ marginLeft: 10 }}>
                                        <Text style={{ color: C.red, fontSize: 12 }}>Remove</Text>
                                    </TouchableOpacity>
                                )}
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            label="Or paste image URL"
                            value={explanationImage}
                            onChangeText={setExplanationImage}
                            mode="outlined"
                            autoCapitalize="none"
                            style={[styles.inp, { marginTop: 10 }]}
                            outlineStyle={styles.inpOutline}
                            activeOutlineColor={C.primary}
                            outlineColor={C.border}
                            left={<TextInput.Icon icon="link-variant" color={C.textMuted} />}
                        />

                        {explanationImage ? (
                            <View style={[styles.formPreviewWrap, { marginTop: 10 }]}>
                                <Text style={styles.previewLabel}>EXPLANATION IMAGE PREVIEW:</Text>
                                <Image
                                    source={{ 
                                        uri: explanationImage.startsWith('http') 
                                            ? explanationImage 
                                            : `${getServerUrl()}/${explanationImage.replace(/\\/g, '/').replace(/^\//, '')}` 
                                    }}
                                    style={styles.formPreviewImg}
                                    resizeMode="contain"
                                />
                            </View>
                        ) : null}
                    </View>

                    {/* ── Actions ───────────────────────────────────── */}
                    <View style={styles.formActions}>
                        <TouchableOpacity
                            style={[styles.saveBtn, isSaving && { opacity: 0.7 }]}
                            onPress={handleSave}
                            disabled={isSaving}
                            activeOpacity={0.87}
                        >
                            {isSaving
                                ? <ActivityIndicator size="small" color={C.white} />
                                : <IconButton icon="content-save-outline" iconColor={C.white} size={20} style={{ margin: 0 }} />
                            }
                            <Text style={styles.saveBtnText}>{isSaving ? 'Saving…' : (editingId ? 'Update Question' : 'Save Question')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.cancelBtn}
                            onPress={() => { setShowForm(false); resetForm(); }}
                        >
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    screen: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
    loadingText: { fontSize: 14 },

    countRow: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2 },
    countPill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: 20,
        paddingRight: 12,
        paddingLeft: 4,
        paddingVertical: 2,
    },
    countText: { fontWeight: '700', fontSize: 13 },
    list: { padding: 16, paddingBottom: 110 },

    card: {
        borderRadius: 16,
        marginBottom: 16,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
    },
    cardStrip: {
        height: 4,
        width: '100%',
    },
    cardBody: { padding: 14 },
    cardRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
    qNumBadge: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    qNumText: { fontWeight: '800', fontSize: 12 },
    cardQuestion: { flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 22 },
    cardDeleteBtn: {
        width: 36, height: 36, borderRadius: 10,
        justifyContent: 'center', alignItems: 'center', marginLeft: 6,
    },
    cardQuestionImg: {
        width: '100%',
        height: 150,
        marginTop: 10,
        borderRadius: 12,
        backgroundColor: '#f0f0f0',
    },

    cardOptions: { gap: 6, marginBottom: 12 },
    optionRow: {
        flexDirection: 'row', alignItems: 'center',
        borderRadius: 10,
        paddingVertical: 7, paddingHorizontal: 10,
        borderWidth: 1, 
    },
    optionRowCorrect: { borderColor: '#A7D7B8' },
    optionBadge: {
        width: 22, height: 22, borderRadius: 6,
        justifyContent: 'center', alignItems: 'center', marginRight: 8,
    },
    optionBadgeCorrect: { backgroundColor: '#4CAF50' },
    optionBadgeText: { fontSize: 11, fontWeight: '800' },
    optionBadgeTextCorrect: { color: '#FFF' },
    optionText: { flex: 1, fontSize: 13 },
    optionTextCorrect: { color: '#1A6632', fontWeight: '600' },
    correctMark: {
        backgroundColor: '#4CAF50', borderRadius: 10,
        paddingHorizontal: 8, paddingVertical: 2, marginLeft: 6,
    },
    correctMarkText: { color: '#fff', fontSize: 10, fontWeight: '700' },

    explanationBox: {
        borderRadius: 12,
        padding: 12, borderWidth: 1,
    },
    explanationLabel: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
    explanationBody: { fontSize: 13, lineHeight: 19, fontStyle: 'italic' },
    explanationImg: {
        width: '100%', height: 160, marginTop: 10,
        borderRadius: 10, backgroundColor: '#f0f0f0',
    },

    emptyBox: { alignItems: 'center', paddingVertical: 70, paddingHorizontal: 30 },
    emptyIconWrap: {
        width: 90, height: 90, borderRadius: 45,
        justifyContent: 'center', alignItems: 'center', marginBottom: 18,
    },
    emptyEmoji: { fontSize: 38 },
    emptyTitle: { fontSize: 19, fontWeight: '800', marginBottom: 8 },
    emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 20 },

    addBtn: {
        position: 'absolute', bottom: 20, left: 20, right: 20,
        height: 52, 
        borderRadius: 14, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center',
        elevation: 5,
    },
    addBtnText: { fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },

    formHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 18,
        paddingHorizontal: 16,
    },
    formBackBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center', alignItems: 'center', marginRight: 12,
    },
    formHeaderText: { flex: 1 },
    formHeaderTitle: { fontSize: 20, fontWeight: '800', letterSpacing: 0.2 },
    formHeaderSub: { fontSize: 13, marginTop: 2 },

    formScroll: { flex: 1 },
    formContent: { padding: 18, paddingBottom: 40 },

    formSection: { marginBottom: 22 },
    formSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 7 },
    formSectionDot: { width: 8, height: 8, borderRadius: 4 },
    formSectionTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
    formSectionHint: { fontSize: 11 },
    requiredBadge: {
        paddingHorizontal: 9,
        paddingVertical: 2, borderRadius: 10,
    },
    requiredBadgeText: { fontSize: 11, fontWeight: '700' },

    inp: { marginBottom: 0 },
    inpOutline: { borderRadius: 12 },
    inpOutlineCorrect: { borderColor: '#4CAF50', borderWidth: 1.5 },

    optionFormRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
    optFormBadge: {
        width: 32, height: 32, borderRadius: 8,
        borderWidth: 1.5,
        justifyContent: 'center', alignItems: 'center',
    },
    optFormBadgeActive: { borderColor: '#4CAF50' },
    optFormBadgeLabel: { fontSize: 13, fontWeight: '800' },
    optFormBadgeLabelActive: { color: '#4CAF50' },
    optFormInput: { flex: 1 },
    checkBtn: {
        width: 36, height: 36, borderRadius: 10,
        borderWidth: 1.5,
        justifyContent: 'center', alignItems: 'center',
    },
    checkBtnActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
    checkBtnIcon: { fontSize: 16, fontWeight: '700' },
    checkBtnIconActive: { color: '#FFF' },

    diagramCard: {
        borderRadius: 14,
        padding: 14, borderWidth: 1.5,
        borderStyle: 'dashed',
    },
    diagramCardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
    diagramIconBox: {
        width: 44, height: 44, borderRadius: 12,
        justifyContent: 'center', alignItems: 'center',
        elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 3,
    },
    diagramCardTitle: { fontSize: 14, fontWeight: '700' },
    diagramCardSub: { fontSize: 12, marginTop: 1 },
    diagramAttached: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10 },
    diagramAttachedText: { fontSize: 11, fontWeight: '700' },
    pickBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        borderRadius: 12,
        paddingVertical: 11, paddingHorizontal: 16,
        borderWidth: 1.5, gap: 4,
    },
    pickBtnText: { fontWeight: '700', fontSize: 14 },

    formPreviewWrap: {
        marginTop: 12,
        padding: 8,
        borderRadius: 10,
        borderWidth: 1,
    },
    previewLabel: {
        fontSize: 10,
        fontWeight: '800',
        marginBottom: 6,
        letterSpacing: 0.5,
    },
    formPreviewImg: {
        width: '100%',
        height: 180,
        backgroundColor: '#f8f8f8',
        borderRadius: 8,
    },

    formActions: { gap: 10, marginTop: 8 },
    saveBtn: {
        height: 52, 
        borderRadius: 14, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center',
        elevation: 3, 
    },
    saveBtnText: { color: '#FFF', fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },
    cancelBtn: { alignItems: 'center', paddingVertical: 12 },
    cancelBtnText: { fontSize: 14, fontWeight: '600' },
});

export default AdminDailyQuestionsScreen;
