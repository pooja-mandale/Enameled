import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, Linking, ActivityIndicator, Platform, Dimensions, TouchableOpacity, ScrollView, Image, Modal } from 'react-native';
import { Text, Card, IconButton, useTheme, SegmentedButtons, Button, Divider, Surface } from 'react-native-paper';
import Animated, { FadeIn, FadeInDown, FadeInUp, Layout, ZoomIn } from 'react-native-reanimated';
import { useGetMaterialsByChapterQuery } from '../redux/apis/contentApi';
import { useGetPYQsQuery, useGetMCQsQuery, useGetNCERTQuery } from '../redux/apis/questionApi';
import { useSubmitPracticeMutation } from '../redux/apis/testApi';
import { LinearGradient } from 'expo-linear-gradient';
import { getServerUrl } from '../utils/config';
import BrandHeader from '../components/BrandHeader';
import { useGetUserActivityQuery, useSaveProgressMutation } from '../redux/apis/userApi';

const { width, height } = Dimensions.get('window');

const StudentMaterialsScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const { chapterId, chapterTitle } = route.params;
    const [selectedTab, setSelectedTab] = useState('NOTES');
    const [answers, setAnswers] = useState({});
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedImage, setSelectedImage] = useState(null);
    const [sessionSolvedCount, setSessionSolvedCount] = useState(0);

    const { data: activityData } = useGetUserActivityQuery();
    const [saveProgress] = useSaveProgressMutation();

    useEffect(() => {
        setAnswers({});
        setSessionSolvedCount(0);

        // Initialize currentIndex from backend progress
        const progressKey = `${chapterId}-${selectedTab}`;
        const savedIndex = activityData?.data?.user?.questionProgress?.[progressKey] || 0;
        setCurrentIndex(savedIndex);

    }, [selectedTab, activityData, chapterId]);

    // API Hooks
    const [submitPractice, { isLoading: isSubmitting }] = useSubmitPracticeMutation();
    const { data: materialsData, isLoading: isMLoading } = useGetMaterialsByChapterQuery(chapterId);
    const { data: pyqsData, isLoading: isPLoading } = useGetPYQsQuery(chapterId);
    const { data: mcqsData, isLoading: isMCLoading } = useGetMCQsQuery(chapterId);
    const { data: ncertData, isLoading: isNLoading } = useGetNCERTQuery(chapterId);

    const isLoading = isMLoading || isPLoading || isMCLoading || isNLoading;

    // Data Mapping
    // Safe extraction of materials and questions
    const materials = materialsData?.data?.materials || (Array.isArray(materialsData?.data) ? materialsData.data : (Array.isArray(materialsData) ? materialsData : []));
    const pyqs = pyqsData?.data?.pyqs || pyqsData?.data || (Array.isArray(pyqsData) ? pyqsData : []);
    const mcqs = mcqsData?.data?.mcqs || mcqsData?.data || (Array.isArray(mcqsData) ? mcqsData : []);
    const ncert = ncertData?.data?.ncert || ncertData?.data || (Array.isArray(ncertData) ? ncertData : []);

    const tabs = [
        { value: 'NOTES', label: 'Notes', icon: 'book-open-page-variant' },
        { value: 'PYQ', label: 'PYQ', icon: 'medal-outline' },
        { value: 'MCQ', label: 'MCQ', icon: 'help-circle-outline' },
        { value: 'NCERT', label: 'NCERT', icon: 'shield-check-outline' },
    ];

    const handleOpenLink = (item) => {
        let url = item.url;
        if (!url) return;
        if (url.startsWith('/')) {
            url = `${getServerUrl()}${url}`;
        } else if (!url.startsWith('http')) {
            url = `${getServerUrl()}/${url}`;
        }

        url = url.replace(/\\/g, '/');
        const encodedUrl = encodeURI(url);
        if (item.type?.toLowerCase() === 'pdf' || encodedUrl.toLowerCase().endsWith('.pdf')) {
            navigation.navigate('StudyMaterialViewer', { url: encodedUrl, title: item.title });
        } else {
            Linking.openURL(encodedUrl).catch(err => { });
        }
    };

    const getCorrectIndex = (q) => {
        const ans = q.correctAnswer || q.answer;
        if (!ans) return -1;
        if (typeof ans === 'string' && ans.length === 1) {
            const code = ans.toUpperCase().charCodeAt(0);
            return (code >= 65 && code <= 90) ? code - 65 : -1;
        }
        return q.options?.findIndex(opt => opt === ans);
    };

    const handleSelectAnswer = async (qId, idx) => {
        if (answers[qId] !== undefined) return;
        setAnswers(prev => ({ ...prev, [qId]: idx }));
        setSessionSolvedCount(prev => prev + 1);

        try {
            await saveProgress({
                chapterId,
                type: selectedTab,
                nextIndex: currentIndex + 1
            }).unwrap();
        } catch (e) {
        }
    };

    const handleFinishSession = async () => {
        const solvedCount = Object.keys(answers).length;
        if (solvedCount === 0) return navigation.goBack();

        let correct = 0;
        // Need to calculate correct count
        // This is a bit tricky here as we don't have all question data easily accessible 
        // without mapping again, but for now we'll submit what we have.
        // Usually, the backend could calculate this if we send the answers object.

        try {
            await submitPractice({
                chapterId,
                type: selectedTab,
                answers,
                score: 0, // Score calculation would ideally happen here or backend
                totalMarks: solvedCount,
                correctAnswers: 0,
                wrongAnswers: 0
            }).unwrap();
            navigation.navigate('MyActivity');
        } catch (err) {
            navigation.goBack();
        }
    };

    const resolveImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    const renderNoteItem = ({ item, index }) => (
        <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
            <TouchableOpacity activeOpacity={0.9} onPress={() => handleOpenLink(item)}>
                <Surface style={[styles.modernNoteCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
                    <View style={[styles.noteIndicator, { backgroundColor: theme.colors.primary }]} />
                    <View style={styles.cardLeft}>
                        {item.image ? (
                            <Image
                                source={{ uri: resolveImageUrl(item.image) }}
                                style={[styles.squircleIcon, { backgroundColor: theme.colors.surfaceVariant }]}
                                resizeMode="cover"
                            />
                        ) : (
                            <LinearGradient
                                colors={item.type === 'pdf' ? ['#FF416C', '#FF4B2B'] : ['#4776E6', '#8E54E9']}
                                style={styles.squircleIcon}
                            >
                                <IconButton icon={item.type === 'pdf' ? "notebook-outline" : "play-circle"} iconColor="#fff" size={24} />
                            </LinearGradient>
                        )}
                        <View style={styles.textContainer}>
                            <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>{item.title}</Text>
                            <Text style={[styles.cardSub, { color: theme.colors.onSurfaceVariant }]}>{item.type?.toUpperCase()} Document • Tap to Read</Text>
                        </View>
                    </View>
                    <IconButton icon="chevron-right" iconColor={theme.colors.onSurfaceVariant} size={20} />
                </Surface>
            </TouchableOpacity>
        </Animated.View>
    );

    const renderQuestionItem = ({ item, index }) => {
        const qId = item._id || `q_${index}`;
        const userSelected = answers[qId];
        const isAnswered = userSelected !== undefined;
        const correctIdx = getCorrectIndex(item);

        return (
            <Animated.View key={qId} entering={FadeInUp.delay(index * 10).springify()}>
                <Card style={[styles.modernQCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
                    <Card.Content>
                        <View style={styles.qHeader}>
                            <View style={[styles.qIndexBox, { backgroundColor: theme.colors.primary }]}>
                                <Text style={styles.qIndexText}>{index + 1}</Text>
                            </View>
                            <Text style={[styles.modernQText, { color: theme.colors.onSurface }]}>{item.question || item.text}</Text>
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
                                    <Button mode="contained" onPress={() => handleSelectAnswer(qId, 'revealed')} style={{ borderRadius: 12 }}>
                                        Reveal Answer
                                    </Button>
                                ) : (
                                    <View style={{ backgroundColor: theme.dark ? '#064E3B' : '#ECFDF5', padding: 15, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: '#10B981' }}>
                                        <Text style={{ fontSize: 11, fontWeight: '900', color: theme.dark ? '#10B981' : '#065F46', textTransform: 'uppercase', marginBottom: 4 }}>Correct Answer</Text>
                                        <Text style={{ fontSize: 16, color: theme.dark ? '#FFF' : '#064E3B', fontWeight: '600' }}>{item.answer || item.correctAnswer || "Answer revealed in explanation below."}</Text>
                                    </View>
                                )}
                            </View>
                        ) : (
                            item.options.map((opt, optIdx) => {
                                const isCorrect = optIdx === correctIdx;
                                const isSelected = optIdx === userSelected;

                                let boxStyle = styles.modernOptBox;
                                if (isAnswered) {
                                    if (isCorrect) boxStyle = [styles.modernOptBox, styles.modernCorrectBox];
                                    else if (isSelected) boxStyle = [styles.modernOptBox, styles.modernWrongBox];
                                } else if (isSelected) {
                                    boxStyle = [styles.modernOptBox, styles.modernSelectedBox];
                                }

                                return (
                                    <TouchableOpacity
                                        key={optIdx}
                                        onPress={() => handleSelectAnswer(qId, optIdx)}
                                        disabled={isAnswered}
                                        style={[
                                            boxStyle, 
                                            { 
                                                backgroundColor: isAnswered ? boxStyle[1].backgroundColor : theme.colors.background,
                                                borderColor: isAnswered ? boxStyle[1].borderColor : theme.colors.outline 
                                            }
                                        ]}
                                    >
                                        <View style={[styles.optLetterBox, isSelected && { backgroundColor: 'rgba(255,255,255,0.3)' }, { backgroundColor: theme.colors.surfaceVariant }]}>
                                            <Text style={[styles.optLetter, isSelected && { color: '#FFF' }, { color: theme.colors.onSurfaceVariant }]}>
                                                {String.fromCharCode(65 + optIdx)}
                                            </Text>
                                        </View>
                                        <Text style={[styles.optText, isSelected && { fontWeight: '700' }, { color: theme.colors.onSurface }]}>{opt}</Text>
                                        {isAnswered && isCorrect && <IconButton icon="check-circle" iconColor="#10B981" size={18} style={{ margin: 0 }} />}
                                    </TouchableOpacity>
                                );
                            })
                        )}
                        {isAnswered && (item.explanation?.trim() || item.explanationImage) && (
                            <Animated.View entering={FadeInDown.duration(400)} style={styles.explanationContainer}>
                                <LinearGradient
                                    colors={theme.dark ? ['#1A1D27', '#12141C'] : ['#F8FAFC', '#F1F5F9']}
                                    style={styles.explanationGradient}
                                >
                                    <View style={styles.explanationHeader}>
                                        <View style={[styles.explanationIconWrapper, { backgroundColor: theme.dark ? '#3D2200' : '#FEF3C7' }]}>
                                            <IconButton icon="lightbulb-on" iconColor="#F59E0B" size={18} style={{ margin: 0 }} />
                                        </View>
                                        <Text style={[styles.explanationTitle, { color: theme.colors.onSurface }]}>Detailed Explanation</Text>
                                    </View>
                                    
                                    {item.explanation?.trim() ? (
                                        <Text style={[styles.explainText, { color: theme.colors.onSurfaceVariant }]}>{item.explanation}</Text>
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
                                                        <IconButton icon="magnify-plus-outline" iconColor="#FFF" size={16} style={{ margin: 0 }} />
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
                    </Card.Content>
                </Card>
            </Animated.View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title={chapterTitle} subtitle="Knowledge Center" showBack navigation={navigation} />

            <Surface style={[styles.glassTabBar, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={4}>
                <SegmentedButtons
                    value={selectedTab}
                    onValueChange={setSelectedTab}
                    buttons={tabs}
                    style={styles.segControl}
                    theme={{ colors: { secondaryContainer: theme.colors.primary, onSecondaryContainer: '#fff', outline: theme.colors.outline } }}
                />
            </Surface>

            {isLoading ? (
                <View style={styles.loadingArea}>
                    <ActivityIndicator color={theme.colors.primary} size="large" />
                    <Text style={styles.loadingText}>Fetching Resources...</Text>
                </View>
            ) : (
                <View style={{ flex: 1 }}>
                    {selectedTab === 'NOTES' ? (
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
                                data={materials}
                                keyExtractor={item => item._id}
                                renderItem={renderNoteItem}
                                contentContainerStyle={styles.listContainer}
                                showsVerticalScrollIndicator={false}
                                ListEmptyComponent={
                                    <View style={styles.emptyContainer}>
                                        <IconButton icon="folder-open-outline" size={80} iconColor="#CCC" />
                                        <Text style={styles.emptyTitle}>Section is Empty</Text>
                                        <Text style={styles.emptySub}>We are currently uploading new content here.</Text>
                                    </View>
                                }
                            />
                        </View>
                    ) : (
                        <Animated.View style={{ flex: 1, overflow: 'hidden' }} layout={Layout}>
                            {/* Beautiful Background Blobs */}
                            <View style={{ position: 'absolute', top: -50, right: -80, width: 300, height: 300, borderRadius: 150, backgroundColor: '#C850C0', opacity: 0.08, zIndex: -1 }} />
                            <View style={{ position: 'absolute', bottom: 100, left: -80, width: 250, height: 250, borderRadius: 125, backgroundColor: '#4158D0', opacity: 0.1, zIndex: -1 }} />
                            <View style={{ position: 'absolute', top: '35%', alignSelf: 'center', width: 200, height: 200, borderRadius: 100, backgroundColor: '#FFD700', opacity: 0.08, zIndex: -1 }} />

                            <Image
                                source={require('../../assets/logo.png')}
                                style={{ position: 'absolute', width: width * 0.6, height: width * 0.6, opacity: 0.04, alignSelf: 'center', top: '25%', zIndex: -1 }}
                                resizeMode="contain"
                            />
                            {(() => {
                                const questions =
                                    selectedTab === 'PYQ' ? pyqs.flatMap(d => d.questions) :
                                        selectedTab === 'MCQ' ? mcqs.flatMap(d => d.questions) :
                                            ncert.flatMap(d => d.questions);

                                if (questions.length === 0) {
                                    return (
                                        <View style={styles.emptyContainer}>
                                            <IconButton icon="check-decagram" size={60} iconColor="#4caf50" />
                                            <Text style={styles.emptyTitle}>All Solved! 🎉</Text>
                                            <Text style={styles.emptySub}>You have completed all questions in this section.</Text>
                                        </View>
                                    );
                                }

                                return (
                                    <View style={{ flex: 1 }}>
                                        <ScrollView contentContainerStyle={styles.listContainer}>
                                            {renderQuestionItem({ item: questions[currentIndex], index: currentIndex })}
                                        </ScrollView>

                                        <View style={[styles.navigationRow, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outline }]}>
                                            <Button
                                                mode="outlined"
                                                onPress={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                                                disabled={currentIndex === 0}
                                                style={[styles.navBtn, { borderColor: theme.colors.outline }]}
                                                textColor={theme.colors.onSurface}
                                                icon="chevron-left"
                                            >
                                                Back
                                            </Button>
                                            <Text style={[styles.navCounter, { color: theme.colors.onSurfaceVariant }]}>{currentIndex + 1} / {questions.length}</Text>
                                            <Button
                                                mode="contained"
                                                onPress={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                                                disabled={currentIndex === questions.length - 1}
                                                style={[styles.navBtn, { backgroundColor: theme.colors.primary }]}
                                                contentStyle={{ flexDirection: 'row-reverse' }}
                                                icon="chevron-right"
                                            >
                                                Next
                                            </Button>
                                        </View>
                                    </View>
                                );
                            })()}
                        </Animated.View>
                    )}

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

                </View>
            )}

            {selectedTab !== 'NOTES' && (
                <Surface style={styles.floatingBottom} elevation={4}>
                    <TouchableOpacity style={styles.finishBtnClick} onPress={handleFinishSession} disabled={isSubmitting}>
                        <LinearGradient colors={['#6366F1', '#4F46E5']} style={styles.fullFinishBtn}>
                            {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.finishText}>FINISH SESSION</Text>}
                        </LinearGradient>
                    </TouchableOpacity>
                </Surface>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },

    // Tab Navigation
    glassTabBar: {
        backgroundColor: '#FFF',
        padding: 12,
        marginHorizontal: 15,
        marginTop: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9'
    },
    segControl: { borderRadius: 15 },

    listContainer: { padding: 18, paddingBottom: 100 },

    // Modern Note Cards
    modernNoteCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        padding: 12,
        borderRadius: 20,
        marginBottom: 12,
        overflow: 'hidden'
    },
    noteIndicator: { width: 5, height: '60%', backgroundColor: '#6366F1', borderRadius: 10, position: 'absolute', left: 0 },
    cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    squircleIcon: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    textContainer: { marginLeft: 15, flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    cardSub: { fontSize: 11, color: '#64748B', marginTop: 2, fontWeight: '600' },

    // Modern Question Cards
    modernQCard: { marginBottom: 20, borderRadius: 28, backgroundColor: '#FFF', elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
    qHeader: { flexDirection: 'row', gap: 14, marginBottom: 18 },
    qIndexBox: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    qIndexText: { color: '#FFF', fontWeight: '900', fontSize: 14 },
    modernQText: { flex: 1, fontSize: 17, fontWeight: '700', color: '#1E293B', lineHeight: 24 },
    qImageWrapper: { marginVertical: 10, borderRadius: 12, overflow: 'hidden', backgroundColor: '#f9f9f9', padding: 5 },
    questionImageSmall: { width: '100%', height: 160 },

    modernOptBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 18,
        borderWidth: 2,
        borderColor: '#F1F5F9',
        marginBottom: 10,
        backgroundColor: '#F8FAFC'
    },
    modernSelectedBox: { borderColor: '#6366F1', backgroundColor: '#EEF2FF' },
    modernCorrectBox: { borderColor: '#10B981', backgroundColor: '#ECFDF5' },
    modernWrongBox: { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },

    optLetterBox: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    optLetter: { fontSize: 13, fontWeight: '900', color: '#475569' },
    optText: { fontSize: 15, color: '#334155', flex: 1 },

    // Explanation Styles
    explanationContainer: {
        marginTop: 15,
        borderRadius: 22,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#E2E8F0',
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
        width: 30,
        height: 30,
        borderRadius: 10,
        backgroundColor: '#FEF3C7',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    explanationTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#1E293B',
        letterSpacing: -0.3,
    },
    explainText: {
        fontSize: 14,
        lineHeight: 22,
        color: '#475569',
        fontWeight: '500',
    },

    // Image Section Styles
    imageSection: {
        marginTop: 15,
    },
    imageWrapper: {
        width: '100%',
        height: 200,
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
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
        fontSize: 11,
        fontWeight: '700',
        marginLeft: -4,
    },
    imageCaption: {
        marginTop: 6,
        fontSize: 10,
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

    // Footer & Actions
    modernSubBtn: { marginTop: 10, borderRadius: 20, overflow: 'hidden', elevation: 4 },
    subGradient: { paddingVertical: 15, alignItems: 'center' },
    subBtnLabel: { color: '#FFF', fontWeight: '900', letterSpacing: 1.5, fontSize: 14 },

    loadingArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 10, color: '#64748B', fontWeight: '600' },
    emptySub: { fontSize: 14, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 40, marginTop: 5 },
    navigationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderTopWidth: 1,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        marginBottom: 90, // Push above floating bottom bar
        elevation: 2
    },
    navCounter: { fontSize: 14, fontWeight: 'bold', color: '#64748B' },
    floatingBottom: { position: 'absolute', bottom: 20, left: 20, right: 20, borderRadius: 20, overflow: 'hidden' },
    finishBtnClick: { width: '100%' },
    fullFinishBtn: { paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
    finishText: { color: '#fff', fontWeight: '900', letterSpacing: 1 }
});

export default StudentMaterialsScreen;