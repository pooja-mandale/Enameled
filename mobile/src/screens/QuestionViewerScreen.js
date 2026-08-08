import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Dimensions, Image, Modal } from 'react-native';
import { Text, Card, IconButton, useTheme, Divider, Button, Surface, Badge } from 'react-native-paper';
import Animated, { FadeIn, FadeInDown, FadeInUp, Layout, ZoomIn } from 'react-native-reanimated';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const QuestionViewerScreen = ({ route, navigation }) => {
    const { title, questions, type } = route.params;
    const theme = useTheme();
    const C = theme.colors;
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [selectedImage, setSelectedImage] = useState(null);

    const handleOptionSelect = (qIdx, selectedOpt, correctOpt) => {
        if (selectedAnswers[qIdx]) return;
        setSelectedAnswers({
            ...selectedAnswers,
            [qIdx]: { selected: selectedOpt, isCorrect: selectedOpt === correctOpt }
        });
    };

    const renderOptions = (options, correctAnswer, qIdx) => {
        const userAnswer = selectedAnswers[qIdx];

        return options.map((opt, index) => {
            const letter = String.fromCharCode(65 + index);
            const isSelected = userAnswer?.selected === letter;
            const isCorrect = letter === correctAnswer || opt === correctAnswer;

            let borderColor = C.outline;
            let bg = C.surface;
            let textColor = C.onSurface;

            if (userAnswer) {
                if (isCorrect) {
                    bg = theme.dark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5'; 
                    borderColor = '#10B981'; 
                    textColor = theme.dark ? '#34D399' : '#065F46';
                } else if (isSelected) {
                    bg = theme.dark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2'; 
                    borderColor = '#EF4444'; 
                    textColor = theme.dark ? '#F87171' : '#991B1B';
                }
            } else if (isSelected) {
                borderColor = C.primary; 
                bg = theme.dark ? 'rgba(0, 123, 255, 0.15)' : '#F0F7FF';
            }

            return (
                <TouchableOpacity
                    key={index}
                    activeOpacity={0.7}
                    style={[styles.optContainer, { backgroundColor: bg, borderColor, borderWidth: isSelected || (userAnswer && isCorrect) ? 2 : 1.5 }]}
                    onPress={() => handleOptionSelect(qIdx, letter, correctAnswer)}
                    disabled={!!userAnswer}
                >
                    <View style={[styles.letterBadge, { backgroundColor: isSelected || (userAnswer && isCorrect) ? borderColor : C.surfaceVariant }]}>
                        <Text style={[styles.letterText, { color: isSelected || (userAnswer && isCorrect) ? '#FFF' : C.onSurfaceVariant }]}>{letter}</Text>
                    </View>
                    <Text style={[styles.optText, { color: textColor, fontWeight: isSelected ? '700' : '500' }]}>{opt}</Text>
                    {userAnswer && isCorrect && <IconButton icon="check-circle" size={20} iconColor="#10B981" style={{ margin: 0 }} />}
                    {userAnswer && isSelected && !isCorrect && <IconButton icon="close-circle" size={20} iconColor="#EF4444" style={{ margin: 0 }} />}
                </TouchableOpacity>
            );
        });
    };

    const resolveImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    const renderQuestion = ({ item, index }) => {
        const qId = item._id || `q_${index}`;
        const userAnswer = selectedAnswers[qId];
        const isAnswered = !!userAnswer;
        const isMCQ = type === 'MCQ' || type === 'PYQ' || (item.options && item.options.length > 0);

        return (
            <Animated.View key={qId} entering={FadeInDown.delay(index * 50).springify()}>
                <Surface style={[styles.qCard, { backgroundColor: C.surface }]} elevation={2}>
                    <View style={styles.qHeader}>
                        <View style={styles.qMeta}>
                            <Badge style={{ backgroundColor: C.primary, color: '#FFF' }} size={24}>{index + 1}</Badge>
                            {item.year && (
                                <View style={[styles.yearPill, { backgroundColor: C.surfaceVariant }]}>
                                    <Text style={[styles.yearText, { color: C.onSurfaceVariant }]}>{item.year}</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    <Text style={[styles.qText, { color: C.onSurface }]}>{item.question || item.text}</Text>

                    {(item.questionImage || item.image) && (
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => setSelectedImage(resolveImageUrl(item.questionImage || item.image))}
                        >
                            <Image
                                source={{ uri: resolveImageUrl(item.questionImage || item.image) }}
                                style={[styles.qImage, { backgroundColor: C.surfaceVariant }]}
                                resizeMode="contain"
                            />
                        </TouchableOpacity>
                    )}
                    <Divider style={[styles.div, { backgroundColor: C.outline }]} />

                    {isMCQ ? (
                        <View style={styles.optList}>{renderOptions(item.options, item.correctAnswer, qId)}</View>
                    ) : (
                        <View>
                            {!isAnswered ? (
                                <Button mode="contained" onPress={() => handleOptionSelect(qId, 'revealed', 'revealed')} style={styles.revealBtn}>
                                    Reveal Answer
                                </Button>
                            ) : (
                                <Animated.View entering={FadeIn} style={[styles.ansBox, theme.dark && { backgroundColor: 'rgba(34, 197, 94, 0.1)' }]}>
                                    <Text style={styles.ansLabel}>Correct Answer</Text>
                                    <Text style={[styles.ansText, theme.dark && { color: '#4ADE80' }]}>{item.answer || item.correctAnswer}</Text>
                                </Animated.View>
                            )}
                        </View>
                    )}

                    {isAnswered && (item.explanation?.trim() || item.explanationImage) && (
                        <Animated.View entering={FadeInUp.duration(400)} style={[styles.explanationContainer, { borderColor: C.outline }]}>
                            <LinearGradient
                                colors={theme.dark ? [C.surfaceVariant, C.surface] : ['#F8FAFC', '#F1F5F9']}
                                style={styles.explanationGradient}
                            >
                                <View style={styles.explanationHeader}>
                                    <View style={[styles.explanationIconWrapper, { backgroundColor: theme.dark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7' }]}>
                                        <IconButton icon="lightbulb-on" iconColor="#F59E0B" size={18} style={{ margin: 0 }} />
                                    </View>
                                    <Text style={[styles.explanationTitle, { color: C.onSurface }]}>Detailed Explanation</Text>
                                </View>

                                {item.explanation?.trim() ? (
                                    <Text style={[styles.explanationText, { color: C.onSurfaceVariant }]}>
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
                </Surface>
            </Animated.View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]} pointerEvents="none">
                <Image
                    source={require('../../assets/logo.png')}
                    style={{ width: Dimensions.get('window').width * 0.85, height: Dimensions.get('window').width * 0.85, opacity: 0.18, marginTop: -50 }}
                    resizeMode="contain"
                />
            </View>
            <BrandHeader
                title={title}
                subtitle={`${type} Master Set • ${questions.length} Concepts`}
                showBack
                navigation={navigation}
            />

            <FlatList
                data={questions}
                keyExtractor={(_, idx) => idx.toString()}
                renderItem={renderQuestion}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <IconButton icon="book-search-outline" size={80} iconColor={C.onSurfaceVariant} />
                        <Text style={[styles.emptyText, { color: C.onSurfaceVariant }]}>Updating content bank...</Text>
                    </View>
                }
            />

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
                        <Animated.View entering={ZoomIn} style={[styles.modalContent, { backgroundColor: C.surface }]}>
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
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    list: { padding: 18, paddingBottom: 40 },
    qCard: { marginBottom: 20, borderRadius: 24, padding: 18, overflow: 'hidden' },
    qHeader: { marginBottom: 12 },
    qMeta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    qNum: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
    yearPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, elevation: 1 },
    yearText: { fontSize: 10, fontWeight: '800' },
    qText: { fontSize: 17, fontWeight: '700', lineHeight: 26, marginBottom: 5 },
    qImage: { width: '100%', height: 180, borderRadius: 12, marginVertical: 10 },
    div: { marginVertical: 15, opacity: 0.5 },
    optList: { gap: 10 },
    optContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16 },
    letterBadge: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    letterText: { fontSize: 14, fontWeight: '900' },
    optText: { fontSize: 15, flex: 1 },
    revealBtn: { marginTop: 10, borderRadius: 12, paddingVertical: 4 },
    ansBox: { marginTop: 10, padding: 15, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: '#22C55E' },
    ansLabel: { fontSize: 11, fontWeight: '900', color: '#15803D', textTransform: 'uppercase', marginBottom: 4 },
    ansText: { fontSize: 16, color: '#166534', fontWeight: '600' },

    // Explanation Styles
    explanationContainer: {
        marginTop: 20,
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
        width: 30,
        height: 30,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    explanationTitle: {
        fontSize: 15,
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
        marginTop: 15,
    },
    imageWrapper: {
        width: '100%',
        height: 200,
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1,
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
        backgroundColor: 'rgba(0,0,0,0.3)',
    },

    empty: { flex: 1, alignItems: 'center', marginTop: 100 },
    emptyText: { fontSize: 16, fontWeight: '600' }
});

export default QuestionViewerScreen;