import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Dimensions, ScrollView, Image, Modal } from 'react-native';
import { Text, Card, IconButton, useTheme, Divider, Surface, Badge, Button } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useSelector } from 'react-redux';
import { useGetMaterialsByChapterQuery } from '../redux/apis/contentApi';
import { useGetAllTestsQuery } from '../redux/apis/testApi';
import { useGetPYQsQuery, useGetMCQsQuery, useGetNCERTQuery } from '../redux/apis/questionApi';
import { useGetUserActivityQuery, useSaveProgressMutation } from '../redux/apis/userApi';
import { useSubmitPracticeMutation, useGetMyResultsQuery } from '../redux/apis/testApi';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';
import Animated, { FadeInDown, Layout, ZoomIn } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const SectionCard = ({ id, label, icon, color, active, onPress, isDarkMode }) => (
    <TouchableOpacity
        onPress={() => onPress(id)}
        activeOpacity={0.85}
        style={[
            styles.sectionCard,
            {
                backgroundColor: active ? color : (isDarkMode ? '#1E293B' : '#F1F5F9'),
                borderColor: active ? color : (isDarkMode ? '#334155' : '#E2E8F0'),
            }
        ]}
    >
        <View style={[styles.iconCircle, { backgroundColor: active ? 'rgba(255,255,255,0.2)' : 'transparent' }]}>
            <IconButton icon={icon} iconColor={active ? '#fff' : (isDarkMode ? '#94A3B8' : color)} size={18} style={{ margin: 0 }} />
        </View>
        <Text style={[styles.sectionLabel, { color: active ? '#fff' : (isDarkMode ? '#CBD5E1' : '#64748B') }]} numberOfLines={1}>
            {label}
        </Text>
    </TouchableOpacity>
);

const ChapterContentScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const darkMode = useSelector(state => state.auth?.darkMode);
    const isDarkMode = darkMode || theme.dark;

    const { chapterId, chapterTitle } = route.params;
    const [section, setSection] = useState('NOTES');
    const [answers, setAnswers] = useState({});
    const [selectedImage, setSelectedImage] = useState(null);

    // Stats
    const [sessionSolvedCount, setSessionSolvedCount] = useState(0);
    const [sessionCorrectCount, setSessionCorrectCount] = useState(0);
    const [sessionWrongCount, setSessionWrongCount] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [wrongCount, setWrongCount] = useState(0);
    const [solvedCount, setSolvedCount] = useState(0);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isAutoAdvancing, setIsAutoAdvancing] = useState(false);
    const isInitialized = React.useRef(false);

    const [submitPractice, { isLoading: isSubmitting }] = useSubmitPracticeMutation();
    const [saveProgress] = useSaveProgressMutation();
    const { data: activityData } = useGetUserActivityQuery();

    // Data Fetching hooks
    const { data: previousResultsData } = useGetMyResultsQuery({ chapterId, type: section }, { skip: section === 'NOTES' });
    const { data: materialsData, isLoading: loadingMaterials } = useGetMaterialsByChapterQuery(chapterId);
    const { data: testsData, isLoading: loadingTests } = useGetAllTestsQuery({ chapterId, category: section }, { skip: section === 'NOTES' || section === 'NCERT' });
    const { data: pyqsData, isLoading: loadingPYQs } = useGetPYQsQuery(chapterId, { skip: section !== 'PYQ' });
    const { data: mcqsData, isLoading: loadingMCQs } = useGetMCQsQuery(chapterId, { skip: section !== 'MCQ' });
    const { data: ncertData, isLoading: loadingNCERT } = useGetNCERTQuery(chapterId, { skip: section !== 'NCERT' });

    const combinedContent = [
        ...(materialsData?.data?.materials?.filter(m => m.category === section).map(m => ({ ...m, displayType: 'material' })) || []),
        ...(testsData?.data?.tests?.map(t => ({ ...t, displayType: 'test' })) || []),
        ...(section === 'PYQ' ? pyqsData?.data?.pyqs?.flatMap(p => p.questions.map((q, i) => ({ ...q, displayType: 'mcq', index: i + 1 }))) || [] : []),
        ...(section === 'MCQ' ? mcqsData?.data?.mcqs?.flatMap(m => m.questions.map((q, i) => ({ ...q, displayType: 'mcq', index: i + 1 }))) || [] : []),
        ...(section === 'NCERT' ? ncertData?.data?.ncert?.flatMap(n => n.questions.map((q, i) => ({ ...q, displayType: 'mcq', index: i + 1 }))) || [] : [])
    ];

    useEffect(() => {
        isInitialized.current = false;
        setAnswers({}); 
        setCorrectCount(0);
        setWrongCount(0);
        setSolvedCount(0);
        setSessionSolvedCount(0);
        setSessionCorrectCount(0);
        setSessionWrongCount(0);
    }, [section, chapterId]);

    useEffect(() => {
        if (isInitialized.current) return;

        const progressKey = `${chapterId}-${section}`;
        let savedIndex = activityData?.data?.user?.questionProgress?.[progressKey] || 0;

        if (combinedContent.length > 0 && savedIndex >= combinedContent.length) {
            savedIndex = 0;
        }

        const results = previousResultsData?.data?.results || [];

        if (results.length > 0 && savedIndex > 0) {
            const lastResult = results[0];
            setAnswers(lastResult.answers || {});
            setCorrectCount(lastResult.correctAnswers || 0);
            setWrongCount(lastResult.wrongAnswers || 0);
            setSolvedCount(lastResult.totalMarks || 0);
        }

        setCurrentIndex(savedIndex);
        isInitialized.current = true;
    }, [previousResultsData, section, activityData, chapterId, combinedContent.length]);

    const handleSelectAnswer = async (qId, optionIdx, correctIdx) => {
        if (answers[qId] !== undefined || isAutoAdvancing) return;
        
        setAnswers(prev => ({ ...prev, [qId]: optionIdx }));
        setSessionSolvedCount(prev => prev + 1);
        setSolvedCount(prev => prev + 1);

        const isCorrect = optionIdx === correctIdx || 
                         (typeof optionIdx === 'string' && optionIdx.toUpperCase() === String.fromCharCode(65 + correctIdx));

        if (isCorrect) {
            setSessionCorrectCount(prev => prev + 1);
            setCorrectCount(prev => prev + 1);
        } else {
            setSessionWrongCount(prev => prev + 1);
            setWrongCount(prev => prev + 1);
        }

        try {
            await saveProgress({
                chapterId,
                type: section,
                nextIndex: currentIndex,
                resetAnswers: false
            }).unwrap();
        } catch (e) { }
    };

    const handleFinishSession = async () => {
        if (sessionSolvedCount === 0) return navigation.goBack();
        try {
            await submitPractice({
                chapterId, 
                type: section, 
                answers,
                score: correctCount, 
                totalMarks: solvedCount,
                correctAnswers: correctCount, 
                wrongAnswers: wrongCount,
                totalQuestions: combinedContent.length
            }).unwrap();
            navigation.navigate('MyActivity');
        } catch (err) { navigation.goBack(); }
    };

    const sections = [
        { id: 'NOTES', label: 'Notes', icon: 'file-document-outline', color: '#6366F1' },
        { id: 'PYQ', label: 'PYQ', icon: 'history', color: '#F59E0B' },
        { id: 'MCQ', label: 'MCQ', icon: 'format-list-bulleted', color: '#0EA5E9' },
        { id: 'NCERT', label: 'NCERT', icon: 'book-open-page-variant', color: '#10B981' },
    ];

    const activeColor = sections.find(s => s.id === section)?.color || '#6366F1';

    const getCorrectIndex = (item) => {
        const ans = item.correctAnswer || item.answer;
        if (typeof ans === 'number') return ans;
        if (typeof ans === 'string' && ans.length === 1) return ans.toUpperCase().charCodeAt(0) - 65;
        return item.options?.findIndex(o => o === ans);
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

    const renderItem = ({ item }) => {
        if (!item) return null;
        if (item.displayType === 'material') {
            return (
                <Surface style={[styles.contentCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF', borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]} elevation={2}>
                    <TouchableOpacity 
                        style={styles.materialInner}
                        onPress={() => {
                            let url = item.url.startsWith('/') ? `${getServerUrl()}${item.url}` : item.url;
                            navigation.navigate('StudyMaterialViewer', { url: encodeURI(url), title: item.title });
                        }}
                    >
                        <View style={[styles.materialIconBox, { backgroundColor: isDarkMode ? '#334155' : '#EEF2FF' }]}>
                            <IconButton icon={item.type === 'pdf' ? 'notebook-outline' : 'play-circle'} iconColor={activeColor} size={24} style={{ margin: 0 }} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.materialTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>{item.title}</Text>
                            <Text style={[styles.materialSubtitle, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>{item.type.toUpperCase()}</Text>
                        </View>
                        <IconButton icon="chevron-right" iconColor={isDarkMode ? '#94A3B8' : '#64748B'} size={20} />
                    </TouchableOpacity>
                </Surface>
            );
        }

        if (item.displayType === 'mcq') {
            const qId = item._id || `q_${item.index}`;
            const userSelected = answers[qId];
            const isAnswered = userSelected !== undefined;
            const correctIdx = getCorrectIndex(item);

            return (
                <Surface key={qId} style={[styles.mcqCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF', borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]} elevation={3}>
                    <View style={styles.mcqHeader}>
                        <View style={[styles.indexBadge, { backgroundColor: activeColor }]}>
                            <Text style={styles.indexBadgeText}>{item.index}</Text>
                        </View>
                        <Text style={[styles.questionText, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>{item.question}</Text>
                    </View>

                    {(item.questionImage || item.image) && (
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => {
                                const qImg = item.questionImage || item.image;
                                setSelectedImage(resolveImageUrl(qImg));
                            }}
                            style={[styles.qImageWrapper, { borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]}
                        >
                            <Image
                                source={{ uri: resolveImageUrl(item.questionImage || item.image) }}
                                style={styles.questionImageSmall}
                                resizeMode="contain"
                            />
                        </TouchableOpacity>
                    )}

                    {(!item.options || item.options.length === 0) ? (
                        <View style={{ marginTop: 10 }}>
                            {!isAnswered ? (
                                <Button mode="contained" onPress={() => handleSelectAnswer(qId, 'revealed', 'revealed')} style={{ borderRadius: 12, backgroundColor: activeColor }}>
                                    Reveal Answer
                                </Button>
                            ) : (
                                <View style={{ backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5', padding: 15, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: '#10B981' }}>
                                    <Text style={{ fontSize: 11, fontWeight: '900', color: isDarkMode ? '#34D399' : '#065F46', textTransform: 'uppercase', marginBottom: 4 }}>Correct Answer</Text>
                                    <Text style={{ fontSize: 16, color: isDarkMode ? '#4ADE80' : '#064E3B', fontWeight: '600' }}>{item.answer || item.correctAnswer || "Answer revealed in explanation below."}</Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        item.options.map((opt, idx) => {
                            const isCorrect = idx === correctIdx;
                            const isSelected = idx === userSelected;

                            let optBg = isDarkMode ? '#0F172A' : '#F8FAFC';
                            let optBorder = isDarkMode ? '#334155' : '#E2E8F0';
                            let optTextColor = isDarkMode ? '#F8FAFC' : '#0F172A';
                            let badgeBg = isDarkMode ? '#334155' : '#EEF2FF';
                            let badgeText = isDarkMode ? '#CBD5E1' : '#4F46E5';
                            let optIcon = null;

                            if (isAnswered) {
                                if (isCorrect) {
                                    optBg = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5';
                                    optBorder = '#10B981';
                                    optTextColor = isDarkMode ? '#34D399' : '#065F46';
                                    badgeBg = '#10B981';
                                    badgeText = '#FFFFFF';
                                    optIcon = 'check-circle';
                                } else if (isSelected) {
                                    optBg = isDarkMode ? 'rgba(239, 68, 68, 0.18)' : '#FEF2F2';
                                    optBorder = '#EF4444';
                                    optTextColor = isDarkMode ? '#FCA5A5' : '#991B1B';
                                    badgeBg = '#EF4444';
                                    badgeText = '#FFFFFF';
                                    optIcon = 'close-circle';
                                }
                            }

                            return (
                                <TouchableOpacity
                                    key={idx}
                                    style={[styles.optionBtn, { backgroundColor: optBg, borderColor: optBorder }]}
                                    onPress={() => handleSelectAnswer(qId, idx, correctIdx)}
                                    disabled={isAnswered}
                                    activeOpacity={0.7}
                                >
                                    <View style={[styles.optionLetterBadge, { backgroundColor: badgeBg }]}>
                                        <Text style={[styles.optionLetterText, { color: badgeText }]}>{String.fromCharCode(65 + idx)}</Text>
                                    </View>
                                    <Text style={[styles.optionText, { color: optTextColor }]}>{opt}</Text>
                                    {optIcon && <IconButton icon={optIcon} iconColor={optBorder} size={22} style={{ margin: 0 }} />}
                                </TouchableOpacity>
                            );
                        })
                    )}

                    {isAnswered && (item.explanation?.trim() || item.explanationImage) && (
                        <Animated.View entering={FadeInDown.duration(400)} style={[styles.explanationContainer, { borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]}>
                            <LinearGradient
                                colors={isDarkMode ? ['#1E293B', '#0F172A'] : ['#F8FAFC', '#F1F5F9']}
                                style={styles.explanationGradient}
                            >
                                <View style={styles.explanationHeader}>
                                    <View style={[styles.explanationIconWrapper, { backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7' }]}>
                                        <IconButton icon="lightbulb-on" iconColor="#F59E0B" size={20} style={{ margin: 0 }} />
                                    </View>
                                    <Text style={[styles.explanationTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Detailed Explanation</Text>
                                </View>

                                {item.explanation?.trim() ? (
                                    <Text style={[styles.explanationText, { color: isDarkMode ? '#CBD5E1' : '#475569' }]}>
                                        {item.explanation}
                                    </Text>
                                ) : null}

                                {item.explanationImage && (
                                    <View style={styles.imageSection}>
                                        <TouchableOpacity
                                            activeOpacity={0.9}
                                            onPress={() => setSelectedImage(resolveImageUrl(item.explanationImage))}
                                            style={styles.imageWrapper}
                                        >
                                            <Image
                                                source={{ uri: resolveImageUrl(item.explanationImage) }}
                                                style={styles.explanationImage}
                                                resizeMode="contain"
                                            />
                                            <LinearGradient
                                                colors={['transparent', 'rgba(0,0,0,0.6)']}
                                                style={styles.imageOverlay}
                                            >
                                                <View style={styles.zoomHint}>
                                                    <IconButton icon="magnify-plus-outline" iconColor="#FFF" size={18} style={{ margin: 0 }} />
                                                    <Text style={styles.zoomText}>Tap to enlarge</Text>
                                                </View>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                        <Text style={styles.imageCaption}>Reference Illustration</Text>
                                    </View>
                                )}
                            </LinearGradient>
                        </Animated.View>
                    )}
                </Surface>
            );
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
            <BrandHeader title={chapterTitle} subtitle="Learning Hub" showBack />

            {/* Segmented Top Section Tabs */}
            <View style={[styles.headerTabs, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF', borderBottomColor: isDarkMode ? '#334155' : '#E2E8F0' }]}>
                {sections.map(s => (
                    <SectionCard key={s.id} {...s} active={section === s.id} onPress={setSection} isDarkMode={isDarkMode} />
                ))}
            </View>

            {section === 'NOTES' ? (
                <View style={{ flex: 1 }}>
                    <FlatList
                        data={combinedContent}
                        renderItem={renderItem}
                        keyExtractor={item => item._id}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            loadingMaterials ? <ActivityIndicator style={{ marginTop: 40 }} color={activeColor} /> :
                                <Text style={[styles.emptyText, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>No content available yet.</Text>
                        }
                    />
                </View>
            ) : (
                <>
                    <Animated.View style={[styles.practiceContainer]} layout={Layout}>
                        {combinedContent.length > 0 ? (
                            <View style={{ flex: 1 }}>
                                {/* Glassmorphic Feedback Banner */}
                                <Surface style={[styles.statsBoard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF', borderColor: isDarkMode ? '#334155' : '#E2E8F0' }]} elevation={3}>
                                    <View style={styles.statsBoardItem}>
                                        <Text style={[styles.statsBoardValue, { color: isDarkMode ? '#38BDF8' : '#0284C7' }]}>{sessionSolvedCount}</Text>
                                        <Text style={[styles.statsBoardLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>SOLVED</Text>
                                    </View>
                                    <Divider style={[styles.statsBoardDivider, { backgroundColor: isDarkMode ? '#334155' : '#E2E8F0' }]} />
                                    <View style={styles.statsBoardItem}>
                                        <Text style={[styles.statsBoardValue, { color: isDarkMode ? '#34D399' : '#059669' }]}>{sessionCorrectCount}</Text>
                                        <Text style={[styles.statsBoardLabel, { color: isDarkMode ? '#34D399' : '#059669' }]}>RIGHT</Text>
                                    </View>
                                    <Divider style={[styles.statsBoardDivider, { backgroundColor: isDarkMode ? '#334155' : '#E2E8F0' }]} />
                                    <View style={styles.statsBoardItem}>
                                        <Text style={[styles.statsBoardValue, { color: isDarkMode ? '#FBBF24' : '#D97706' }]}>
                                            {sessionSolvedCount > 0 ? Math.round((sessionCorrectCount / sessionSolvedCount) * 100) : 0}%
                                        </Text>
                                        <Text style={[styles.statsBoardLabel, { color: isDarkMode ? '#FBBF24' : '#D97706' }]}>ACCURACY</Text>
                                    </View>
                                </Surface>

                                <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                                    {renderItem({ item: combinedContent[currentIndex] })}
                                </ScrollView>

                                {/* Clean Bottom Control Panel */}
                                <Surface style={[styles.navigationRow, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF', borderTopColor: isDarkMode ? '#334155' : '#E2E8F0' }]} elevation={6}>
                                    <Button
                                        mode="outlined"
                                        onPress={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                                        disabled={currentIndex === 0}
                                        style={[styles.navBtn, { borderColor: isDarkMode ? '#334155' : '#CBD5E1' }]}
                                        icon="chevron-left"
                                        textColor={isDarkMode ? '#F8FAFC' : activeColor}
                                    >
                                        Previous
                                    </Button>

                                    <View style={styles.navCounterBox}>
                                        <Text style={[styles.navCounter, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>
                                            {currentIndex + 1} <Text style={{ fontSize: 13, color: isDarkMode ? '#94A3B8' : '#64748B' }}>/ {combinedContent.length}</Text>
                                        </Text>
                                    </View>

                                    {currentIndex === combinedContent.length - 1 || sessionSolvedCount > 0 ? (
                                        <Button
                                            mode="contained"
                                            onPress={handleFinishSession}
                                            style={[styles.navBtn, { backgroundColor: '#10B981' }]}
                                            icon="check-bold"
                                        >
                                            Finish
                                        </Button>
                                    ) : (
                                        <Button
                                            mode="contained"
                                            onPress={() => setCurrentIndex(prev => Math.min(combinedContent.length - 1, prev + 1))}
                                            disabled={currentIndex === combinedContent.length - 1 || isAutoAdvancing}
                                            style={[styles.navBtn, { backgroundColor: activeColor }]}
                                            contentStyle={{ flexDirection: 'row-reverse' }}
                                            icon="chevron-right"
                                        >
                                            Next
                                        </Button>
                                    )}
                                </Surface>
                            </View>
                        ) : (
                            <View style={styles.emptyContainer}>
                                <IconButton icon="check-decagram" size={60} iconColor="#10B981" />
                                <Text style={[styles.emptyText, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>Awesome Effort! 🎉</Text>
                                <Text style={[styles.emptySubText, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>You've reached the end of this list. Your next session will start from Question 1 again.</Text>
                            </View>
                        )}
                    </Animated.View>

                    <Modal
                        visible={!!selectedImage}
                        transparent={true}
                        animationType="fade"
                        onRequestClose={() => setSelectedImage(null)}
                    >
                        <View style={styles.modalContainer}>
                            <TouchableOpacity
                                style={styles.modalBackdrop}
                                activeOpacity={1}
                                onPress={() => setSelectedImage(null)}
                            >
                                <Animated.View entering={ZoomIn} style={styles.modalContent}>
                                    <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
                                    <IconButton
                                        icon="close"
                                        iconColor="#fff"
                                        size={28}
                                        style={styles.closeBtn}
                                        onPress={() => setSelectedImage(null)}
                                    />
                                </Animated.View>
                            </TouchableOpacity>
                        </View>
                    </Modal>
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerTabs: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    sectionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        borderWidth: 1,
        gap: 2,
    },
    iconCircle: { borderRadius: 10 },
    sectionLabel: { fontSize: 12, fontWeight: '700' },
    listContent: { padding: 15, paddingBottom: 110 },
    contentCard: { marginBottom: 12, borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
    materialInner: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
    materialIconBox: { borderRadius: 14, padding: 4 },
    materialTitle: { fontSize: 15, fontWeight: '700' },
    materialSubtitle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
    mcqCard: { padding: 18, borderRadius: 22, marginBottom: 15, borderWidth: 1 },
    mcqHeader: { flexDirection: 'row', gap: 12, marginBottom: 16, alignItems: 'flex-start' },
    indexBadge: { width: 28, height: 28, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
    indexBadgeText: { color: '#FFF', fontWeight: '900', fontSize: 13 },
    questionText: { flex: 1, fontSize: 16, fontWeight: '700', lineHeight: 24 },
    qImageWrapper: { marginVertical: 12, borderRadius: 15, overflow: 'hidden', padding: 5, borderWidth: 1 },
    questionImageSmall: { width: '100%', height: 180 },
    optionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1.5,
        marginBottom: 10,
        gap: 12,
    },
    optionLetterBadge: {
        width: 32,
        height: 32,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    optionLetterText: { fontSize: 14, fontWeight: '900' },
    optionText: { flex: 1, fontSize: 15, fontWeight: '600', lineHeight: 20 },

    // Explanation Styles
    explanationContainer: {
        marginTop: 18,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
    },
    explanationGradient: {
        padding: 18,
    },
    explanationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    explanationIconWrapper: {
        width: 32,
        height: 32,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    explanationTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    explanationText: {
        fontSize: 14,
        lineHeight: 22,
        fontWeight: '500',
    },

    // Image Section Styles
    imageSection: {
        marginTop: 16,
    },
    imageWrapper: {
        width: '100%',
        height: 200,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
    },
    explanationImage: {
        width: '100%',
        height: '100%',
    },
    imageOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 50,
        justifyContent: 'flex-end',
        padding: 10,
    },
    zoomHint: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    zoomText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    imageCaption: {
        marginTop: 6,
        fontSize: 11,
        color: '#94A3B8',
        textAlign: 'center',
        fontWeight: '600',
    },

    // Modal Styles
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: width * 0.95,
        height: height * 0.85,
        borderRadius: 24,
        backgroundColor: '#1E293B',
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullImage: {
        width: '100%',
        height: '100%',
    },
    closeBtn: {
        position: 'absolute',
        top: 20,
        right: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },

    emptyText: { textAlign: 'center', marginTop: 40, fontSize: 18, fontWeight: '800' },
    emptySubText: { textAlign: 'center', marginTop: 8, fontSize: 14, paddingHorizontal: 30, lineHeight: 20 },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 60 },
    practiceContainer: { flex: 1 },
    navigationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderTopWidth: 1,
    },
    navBtn: { borderRadius: 14, flex: 0.32 },
    navCounterBox: { alignItems: 'center', justifyContent: 'center' },
    navCounter: { fontSize: 16, fontWeight: '800' },
    statsBoard: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginTop: 12,
        marginBottom: 8,
        borderRadius: 18,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'space-around',
        borderWidth: 1,
    },
    statsBoardItem: {
        alignItems: 'center',
        flex: 1,
    },
    statsBoardValue: {
        fontSize: 18,
        fontWeight: '900',
    },
    statsBoardLabel: {
        fontSize: 10,
        fontWeight: '800',
        marginTop: 2,
        letterSpacing: 0.5,
    },
    statsBoardDivider: {
        height: '50%',
        width: 1,
    },
});

export default ChapterContentScreen;