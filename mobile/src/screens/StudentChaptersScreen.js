import React from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Dimensions, Pressable } from 'react-native';
import { Text, Surface, IconButton, useTheme } from 'react-native-paper';
import Animated, {
    FadeInDown,
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withTiming
} from 'react-native-reanimated';
import { useGetChaptersBySubjectQuery } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const InteractiveChapterCard = ({ item, index, navigation }) => {
    const isLocked = item.isLocked;
    const chapterNum = index + 1;
    const displayNum = chapterNum < 10 ? `0${chapterNum}` : `${chapterNum}`;

    const scale = useSharedValue(1);
    const elevation = useSharedValue(3);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.95);
        elevation.value = withTiming(8);
    };

    const handlePressOut = () => {
        scale.value = withSpring(1);
        elevation.value = withTiming(3);
    };

    return (
        <Animated.View
            entering={FadeInDown.delay(index * 100).springify()}
            style={[styles.cardContainer, animatedStyle]}
        >
            <Pressable
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={() => isLocked ? navigation.navigate('Subscription') : navigation.navigate('ChapterContent', { chapterId: item._id, chapterTitle: item.title })}
            >
                <Surface style={[styles.chapterCard, isLocked && styles.lockedCard]} elevation={elevation.value}>
                    <LinearGradient
                        // NEW COLOR PALETTE: Deep Violet to Electric Purple for Active, Slate to Navy for Locked
                        colors={isLocked ? ['#1E293B', '#0F172A'] : ['#4158D0', '#C850C0']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.cardGradient}
                    >
                        {/* Abstract Background Decoration */}
                        <View style={[styles.decoCircle, { top: -20, right: -20, width: 100, height: 100, opacity: isLocked ? 0.05 : 0.2 }]} />
                        <View style={[styles.decoCircle, { bottom: -30, left: -10, width: 80, height: 80, opacity: isLocked ? 0.03 : 0.1 }]} />

                        <View style={styles.headerRow}>
                            <View style={[styles.indexBadge, { backgroundColor: isLocked ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.2)' }]}>
                                <Text style={styles.indexText}>{displayNum}</Text>
                            </View>
                            {isLocked ? (
                                <Surface style={styles.premiumLockBadge} elevation={4}>
                                    <IconButton icon="crown" iconColor="#FACC15" size={14} style={styles.noMargin} />
                                    <Text style={styles.premiumLockText}>PLATINUM</Text>
                                </Surface>
                            ) : (
                                <View style={styles.activeIndicator}>
                                    <View style={styles.dot} />
                                    <Text style={styles.activeText}>READY</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.body}>
                            <View style={styles.info}>
                                <Text style={[styles.title, { color: isLocked ? '#E2E8F0' : '#FFF' }]} numberOfLines={1}>{item.title}</Text>
                                <Text style={[styles.desc, { color: isLocked ? '#94A3B8' : 'rgba(255,255,255,0.8)' }]} numberOfLines={2}>
                                    {isLocked ? "Unlock this premium content to boost your preparation with expert notes and practice sets." : (item.description || "Deep dive into advanced concepts and practical applications.")}
                                </Text>
                            </View>
                            <View style={[styles.arrowCircle, { backgroundColor: isLocked ? 'rgba(255,255,255,0.1)' : '#FFF' }]}>
                                <IconButton icon={isLocked ? "lock" : "chevron-right"} iconColor={isLocked ? "#FACC15" : "#4158D0"} size={22} />
                            </View>
                        </View>

                        <View style={[styles.footer, { borderTopColor: isLocked ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)' }]}>
                            <View style={styles.statPill}>
                                <IconButton icon="book-open-variant" size={16} iconColor={isLocked ? "#94A3B8" : "#FFF"} style={styles.noMargin} />
                                <Text style={[styles.statValue, { color: isLocked ? "#94A3B8" : "#FFF" }]}>{item.materialCount || 0} Lessons</Text>
                            </View>
                            <View style={[styles.statPill, { backgroundColor: isLocked ? 'transparent' : 'rgba(255,255,255,0.1)' }]}>
                                <IconButton icon="timer-outline" size={16} iconColor={isLocked ? "#94A3B8" : "#FFF"} style={styles.noMargin} />
                                <Text style={[styles.statValue, { color: isLocked ? "#94A3B8" : "#FFF" }]}>{item.testCount || 0} Quizzes</Text>
                            </View>
                        </View>
                    </LinearGradient>
                </Surface>
            </Pressable>
        </Animated.View>
    );
};

const StudentChaptersScreen = ({ route, navigation }) => {
    const { subjectId, subjectName } = route.params;
    const { data, isLoading, refetch } = useGetChaptersBySubjectQuery(subjectId);
    const [refreshing, setRefreshing] = React.useState(false);
    const theme = useTheme();
    const C = theme.colors;

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const chapters = data?.data?.chapters || [];
    const sortedChapters = [...chapters].sort((a, b) => (a.order || 0) - (b.order || 0));

    return (
        <View style={[styles.mainContainer, { backgroundColor: C.background }]}>
            <BrandHeader title={subjectName} subtitle="Learning Path" showBack navigation={navigation} />

            {isLoading && !refreshing ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={C.primary} />
                    <Text style={[styles.loadingText, { color: C.primary }]}>Loading Chapters...</Text>
                </View>
            ) : (
                <FlatList
                    data={sortedChapters}
                    keyExtractor={(item) => item._id}
                    renderItem={({ item, index }) => <InteractiveChapterCard item={item} index={index} navigation={navigation} />}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    mainContainer: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 10, fontWeight: '700', color: '#4158D0' },
    list: { padding: 20, paddingBottom: 40 },
    cardContainer: { marginBottom: 20 },
    chapterCard: { borderRadius: 24, overflow: 'hidden' },
    cardGradient: { padding: 20, position: 'relative' },

    // Decorations
    decoCircle: { position: 'absolute', backgroundColor: '#FFF', borderRadius: 100 },

    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    indexBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
    indexText: { color: '#FFF', fontWeight: '900', fontSize: 12 },

    premiumLockBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,193,7,0.1)', paddingRight: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,193,7,0.3)' },
    premiumLockText: { fontSize: 10, fontWeight: '900', color: '#FACC15', letterSpacing: 0.5 },

    activeIndicator: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80', marginRight: 6 },
    activeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },

    body: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    info: { flex: 1, marginRight: 10 },
    title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
    desc: { fontSize: 13, marginTop: 4, lineHeight: 18 },

    arrowCircle: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', elevation: 4 },

    footer: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 15, gap: 10 },
    statPill: { flexDirection: 'row', alignItems: 'center', paddingRight: 10, borderRadius: 10 },
    statValue: { fontSize: 11, fontWeight: '700' },
    noMargin: { margin: 0 },
});

export default StudentChaptersScreen;