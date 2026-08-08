import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Dimensions, ScrollView, Image, Modal } from 'react-native';

import { Text, Card, IconButton, useTheme, Divider, Snackbar, Surface, Badge, Button, Switch } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetMaterialsByChapterQuery } from '../redux/apis/contentApi';
import { useGetAllTestsQuery } from '../redux/apis/testApi';
import { useGetPYQsQuery, useGetMCQsQuery, useGetNCERTQuery } from '../redux/apis/questionApi';
import { useGetUserActivityQuery, useSaveProgressMutation } from '../redux/apis/userApi';
import { useSubmitPracticeMutation, useGetMyResultsQuery } from '../redux/apis/testApi';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';
import Animated, { FadeIn, FadeInDown, Layout, ZoomIn } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const SectionCard = ({ id, label, icon, color, active, onPress, inactiveBg, inactiveIconBg, inactiveText }) => (
    <TouchableOpacity
        onPress={() => onPress(id)}
        activeOpacity={0.85}
        style={[
            styles.sectionCard,
            { backgroundColor: active ? color : 'transparent' }
        ]}
    >
        <Surface elevation={active ? 4 : 0} style={[styles.iconCircle, { backgroundColor: active ? 'rgba(255,255,255,0.2)' : (inactiveIconBg || '#f0f0f0') }]}>
            <IconButton icon={icon} iconColor={active ? '#fff' : color} size={24} style={{ margin: 0 }} />
        </Surface>
        <Text style={[styles.sectionLabel, { color: active ? '#fff' : (inactiveText || '#666') }]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
);

const ChapterContentScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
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

    // Data Fetching hooks (RESTORED)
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

        // AUTO-NEXT removed as per user request. User must click 'Next' button manually.
        try {
            await saveProgress({
                chapterId,
                type: section,
                nextIndex: currentIndex, // Stay on current index for progress save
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
                totalQuestions: combinedContent.length // Added total count
            }).unwrap();
            navigation.navigate('MyActivity');
        } catch (err) { navigation.goBack(); }
    };

    const sections = [
        { id: 'NOTES', label: 'Notes', icon: 'file-document-outline', color: '#6200ee' },
        { id: 'PYQ', label: 'PYQ', icon: 'history', color: '#fb8c00' },
        { id: 'MCQ', label: 'MCQ', icon: 'format-list-bulleted', color: '#03a9f4' },
        { id: 'NCERT', label: 'NCERT', icon: 'book-open-page-variant', color: '#43a047' },
    ];

    const activeColor = sections.find(s => s.id === section)?.color || '#6200ee';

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
                <Card style={styles.contentCard} mode="elevated" onPress={() => {
                    let url = item.url.startsWith('/') ? `${getServerUrl()}${item.url}` : item.url;
                    navigation.navigate('StudyMaterialViewer', { url: encodeURI(url), title: item.title });
                }}>
                    <Card.Title
                        title={item.title}
                        subtitle={item.type.toUpperCase()}
                        left={(props) => <IconButton {...props} icon={item.type === 'pdf' ? 'notebook-outline' : 'play-circle'} iconColor={activeColor} />}
                        right={(props) => <IconButton {...props} icon="chevron-right" />}
                    />
                </Card>
            );
        }

        if (item.displayType === 'mcq') {
            const qId = item._id || `q_${item.index}`;
            const userSelected = answers[qId];
            const isAnswered = userSelected !== undefined;
            const correctIdx = getCorrectIndex(item);

            return (
                <Card key={qId} style={[styles.mcqCard, { backgroundColor: C.surface }]}>
                    <View style={styles.mcqHeader}>
                        <Badge size={24} style={{ backgroundColor: activeColor, color: '#fff' }}>{item.index}</Badge>
                        <Text style={[styles.questionText, { color: C.textPrimary }]}>{item.question}</Text>
                    </View>

                    {(item.questionImage || item.image) && (
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => {
                                const qImg = item.questionImage || item.image;
                                setSelectedImage(resolveImageUrl(qImg));
                            }}
                            style={styles.qImageWrapper}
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
                                <Button mode="contained" onPress={() => handleSelectAnswer(qId, 'revealed', 'revealed')} style={{ borderRadius: 12 }}>
                                    Reveal Answer
                                </Button>
                            ) : (
                                <View style={{ backgroundColor: theme.dark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5', padding: 15, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: '#10B981' }}>
                                    <Text style={{ fontSize: 11, fontWeight: '900', color: theme.dark ? '#34D399' : '#065F46', textTransform: 'uppercase', marginBottom: 4 }}>Correct Answer</Text>
                                    <Text style={{ fontSize: 16, color: theme.dark ? '#4ADE80' : '#064E3B', fontWeight: '600' }}>{item.answer || item.correctAnswer || "Answer revealed in explanation below."}</Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        item.options.map((opt, idx) => {
                            const userSelected = answers[qId];
                            const isAnswered = userSelected !== undefined;
                            const correctIdx = getCorrectIndex(item);

                            const isCorrect = idx === correctIdx;
                            const isSelected = idx === userSelected;
                            let bg = theme.dark ? '#1e293b' : '#f5f5f5', border = theme.dark ? '#334155' : '#e0e0e0', icon = null;

                            if (isAnswered) {
                                if (isCorrect) { bg = theme.dark ? 'rgba(76, 175, 80, 0.15)' : '#e8f5e9'; border = '#4caf50'; icon = 'check-circle'; }
                                else if (isSelected) { bg = theme.dark ? 'rgba(244, 67, 54, 0.15)' : '#ffebee'; border = '#f44336'; icon = 'close-circle'; }
                            } else if (isSelected) { border = activeColor; bg = theme.dark ? 'rgba(98, 0, 238, 0.15)' : '#f0eaff'; }

                            return (
                                <TouchableOpacity
                                    key={idx}
                                    style={[styles.optionBtn, { backgroundColor: bg, borderColor: border }]}
                                    onPress={() => handleSelectAnswer(qId, idx, correctIdx)}
                                    disabled={isAnswered}
                                >
                                    <Text style={[styles.optionLetter, { color: theme.dark ? '#64748B' : '#94A3B8' }]}>{String.fromCharCode(65 + idx)}</Text>
                                    <Text style={[styles.optionText, { color: C.textPrimary }]}>{opt}</Text>
                                    {icon && <IconButton icon={icon} iconColor={border} size={20} style={{ margin: 0 }} />}
                                </TouchableOpacity>
                            );
                        })
                    )}

                    {isAnswered && (item.explanation?.trim() || item.explanationImage) && (
                        <Animated.View entering={FadeInDown.duration(400)} style={[styles.explanationContainer, { borderColor: C.outline }]}>
                            <LinearGradient
                                colors={theme.dark ? [C.surfaceVariant, C.surface] : ['#F8FAFC', '#F1F5F9']}
                                style={styles.explanationGradient}
                            >
                                <View style={styles.explanationHeader}>
                                    <View style={[styles.explanationIconWrapper, { backgroundColor: theme.dark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7' }]}>
                                        <IconButton icon="lightbulb-on" iconColor="#F59E0B" size={20} style={{ margin: 0 }} />
                                    </View>
                                    <Text style={[styles.explanationTitle, { color: C.textPrimary }]}>Detailed Explanation</Text>
                                </View>

                                {item.explanation?.trim() ? (
                                    <Text style={[styles.explanationText, { color: C.textSecondary }]}>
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
                </Card>
            );
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title={chapterTitle} subtitle="Learning Hub" showBack />

            <View style={[styles.headerTabs, { backgroundColor: C.surface }]}>
                {sections.map(s => (
                    <SectionCard key={s.id} {...s} active={section === s.id} onPress={setSection} inactiveText={C.textSecondary} inactiveIconBg={C.iconBg} />
                ))}
            </View>

            {section === 'NOTES' ? (
                <View style={{ flex: 1, overflow: 'hidden' }}>
                    {/* Beautiful Background Blobs */}
                    <View style={{ position: 'absolute', top: -50, right: -80, width: 300, height: 300, borderRadius: 150, backgroundColor: '#C850C0', opacity: 0.08, zIndex: -1 }} />
                    <View style={{ position: 'absolute', bottom: 100, left: -80, width: 250, height: 250, borderRadius: 125, backgroundColor: '#4158D0', opacity: 0.1, zIndex: -1 }} />
                    <View style={{ position: 'absolute', top: '35%', alignSelf: 'center', width: 200, height: 200, borderRadius: 100, backgroundColor: '#FFD700', opacity: 0.08, zIndex: -1 }} />

                    <Image
                        source={require('../../assets/logo.png')}
                        style={{ position: 'absolute', width: width * 0.6, height: width * 0.6, opacity: 0.04, alignSelf: 'center', top: '25%', zIndex: -1 }}
                        resizeMode="contain"
                    />
                    <FlatList
                        data={combinedContent}
                        renderItem={renderItem}
                        keyExtractor={item => item._id}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            loadingMaterials ? <ActivityIndicator style={{ marginTop: 40 }} color={activeColor} /> :
                                <Text style={styles.emptyText}>No content available yet.</Text>
                        }
                    />
                </View>
            ) : (
                <>
                    <Animated.View style={[styles.practiceContainer, { overflow: 'hidden' }]} layout={Layout}>
                        {/* Beautiful Background Blobs */}
                        <View style={{ position: 'absolute', top: -50, right: -80, width: 300, height: 300, borderRadius: 150, backgroundColor: '#C850C0', opacity: 0.08, zIndex: -1 }} />
                        <View style={{ position: 'absolute', bottom: 100, left: -80, width: 250, height: 250, borderRadius: 125, backgroundColor: '#4158D0', opacity: 0.1, zIndex: -1 }} />
                        <View style={{ position: 'absolute', top: '35%', alignSelf: 'center', width: 200, height: 200, borderRadius: 100, backgroundColor: '#FFD700', opacity: 0.08, zIndex: -1 }} />

                        <Image
                            source={require('../../assets/logo.png')}
                            style={{ position: 'absolute', width: width * 0.6, height: width * 0.6, opacity: 0.04, alignSelf: 'center', top: '25%', zIndex: -1 }}
                            resizeMode="contain"
                        />
                        {combinedContent.length > 0 ? (
                            <View style={{ flex: 1 }}>
                                {/* Floating Stats Board for Immediate Feedback */}
                                <Surface style={[styles.statsBoard, { backgroundColor: C.surface, borderColor: C.outline }]} elevation={2}>
                                    <View style={styles.statsBoardItem}>
                                        <Text style={[styles.statsBoardValue, { color: C.textPrimary }]}>{sessionSolvedCount}</Text>
                                        <Text style={[styles.statsBoardLabel, { color: C.textMuted }]}>SOLVED</Text>
                                    </View>
                                    <Divider style={[styles.statsBoardDivider, { backgroundColor: C.outline }]} />
                                    <View style={styles.statsBoardItem}>
                                        <Text style={[styles.statsBoardValue, { color: '#4caf50' }]}>{sessionCorrectCount}</Text>
                                        <Text style={[styles.statsBoardLabel, { color: '#4caf50' }]}>RIGHT</Text>
                                    </View>
                                    <Divider style={[styles.statsBoardDivider, { backgroundColor: C.outline }]} />
                                    <View style={styles.statsBoardItem}>
                                        <Text style={[styles.statsBoardValue, { color: '#fb8c00' }]}>
                                            {sessionSolvedCount > 0 ? Math.round((sessionCorrectCount / sessionSolvedCount) * 100) : 0}%
                                        </Text>
                                        <Text style={[styles.statsBoardLabel, { color: '#fb8c00' }]}>ACCURACY</Text>
                                    </View>
                                </Surface>

                                <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                                    {renderItem({ item: combinedContent[currentIndex] })}
                                </ScrollView>

                                <View style={[styles.navigationRow, { backgroundColor: C.surface, borderTopColor: C.outline }]}>
                                    <Button
                                        mode="outlined"
                                        onPress={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                                        disabled={currentIndex === 0}
                                        style={[styles.navBtn, { borderColor: C.outline }]}
                                        icon="chevron-left"
                                        textColor={activeColor}
                                    >
                                        Previous
                                    </Button>
                                    <Text style={[styles.navCounter, { color: C.textSecondary }]}>{currentIndex + 1} / {combinedContent.length}</Text>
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
                                </View>
                            </View>
                        ) : (
                            <View style={styles.emptyContainer}>
                                <IconButton icon="check-decagram" size={60} iconColor="#4caf50" />
                                <Text style={styles.emptyText}>Awesome Effort! 🎉</Text>
                                <Text style={styles.emptySubText}>You've reached the end of this list. Your next session will start from Question 1 again.</Text>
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

            {section !== 'NOTES' && (
                <Surface style={[styles.floatingBottomBar, { backgroundColor: C.surface, shadowColor: theme.dark ? '#000' : '#4158D0' }]} elevation={4}>
                    <View>
                        <Text style={[styles.statsTitle, { color: C.textPrimary }]}>{sessionSolvedCount} Solved</Text>
                        <Text style={[styles.statsSub, { color: '#4caf50' }]}>{sessionCorrectCount} Correct Today</Text>
                    </View>
                    <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: activeColor }]} onPress={handleFinishSession}>
                        <Text style={styles.primaryBtnText}>{sessionSolvedCount > 0 ? 'FINISH' : 'BACK'}</Text>
                    </TouchableOpacity>
                </Surface>
            )}

        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerTabs: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        padding: 15,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        elevation: 5,
        marginBottom: 10
    },
    sectionCard: { width: (width - 60) / 4, alignItems: 'center', paddingVertical: 10, borderRadius: 20 },
    iconCircle: { borderRadius: 50, padding: 2, marginBottom: 5 },
    sectionLabel: { fontSize: 11, fontWeight: '700' },
    listContent: { padding: 15, paddingBottom: 100 },
    contentCard: { marginBottom: 12, borderRadius: 15 },
    mcqCard: { padding: 15, borderRadius: 20, marginBottom: 15, elevation: 2 },
    mcqHeader: { flexDirection: 'row', gap: 10, marginBottom: 15 },
    questionText: { flex: 1, fontSize: 16, fontWeight: '600', lineHeight: 22 },
    qImageWrapper: { marginVertical: 12, borderRadius: 15, overflow: 'hidden', padding: 5, borderWidth: 1 },
    questionImageSmall: { width: '100%', height: 180 },
    optionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        marginBottom: 8
    },
    optionLetter: { width: 25, fontWeight: '900' },
    optionText: { flex: 1, fontSize: 15, fontWeight: '500' },

    // Explanation Styles
    explanationContainer: {
        marginTop: 20,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
    },
    explanationGradient: {
        padding: 20,
    },
    explanationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    explanationIconWrapper: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#FEF3C7',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    explanationTitle: {
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    explanationText: {
        fontSize: 14,
        lineHeight: 22,
        fontWeight: '500',
    },

    // Image Section Styles
    imageSection: {
        marginTop: 20,
    },
    imageWrapper: {
        width: '100%',
        height: 220,
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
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
        height: 60,
        justifyContent: 'flex-end',
        padding: 12,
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
        marginLeft: -4,
    },
    imageCaption: {
        marginTop: 8,
        fontSize: 11,
        color: '#94A3B8',
        textAlign: 'center',
        fontWeight: '600',
        fontStyle: 'italic',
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
        borderRadius: 30,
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

    floatingBottomBar: {
        position: 'absolute',
        bottom: 25,
        left: 20,
        right: 20,
        borderRadius: 24,
        padding: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
    },
    statsTitle: { fontSize: 18, fontWeight: '900' },
    statsSub: { fontSize: 13, fontWeight: '700' },
    primaryBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 16 },
    primaryBtnText: { color: '#fff', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    emptyText: { textAlign: 'center', color: '#64748B', marginTop: 50, fontSize: 18, fontWeight: '700' },
    emptySubText: { textAlign: 'center', marginTop: 12, color: '#94A3B8', fontSize: 14, paddingHorizontal: 40, lineHeight: 20 },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 100 },
    practiceContainer: { flex: 1 },
    navigationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 18,
        borderTopWidth: 1,
        marginBottom: 90
    },
    navBtn: { borderRadius: 14, flex: 0.42 },
    navCounter: { fontSize: 15, fontWeight: '800', color: '#64748B' },
    statsBoard: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginTop: 12,
        marginBottom: 8,
        borderRadius: 16,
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
        fontWeight: '700',
        marginTop: 2,
        letterSpacing: 0.5,
    },
    statsBoardDivider: {
        height: '60%',
        width: 1,
        backgroundColor: '#f0f0f0',
    },
});

export default ChapterContentScreen;