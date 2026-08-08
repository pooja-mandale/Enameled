import React, { useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl, Dimensions, Platform } from 'react-native';
import { Text, IconButton, useTheme, Surface, Badge } from 'react-native-paper';
import Animated, { FadeInDown, FadeInRight, Layout, ZoomIn } from 'react-native-reanimated';
import { useGetAllTestsQuery, useGetMyResultsQuery } from '../redux/apis/testApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const StudentTestsScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { data: testsData, isLoading: testsLoading, refetch: refetchTests } = useGetAllTestsQuery();
    const { data: resultsData, isLoading: resultsLoading, refetch: refetchResults } = useGetMyResultsQuery();
    
    const isLoading = testsLoading || resultsLoading;

    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([refetchTests(), refetchResults()]);
        setRefreshing(false);
    };

    const tests = testsData?.data?.tests || [];
    const results = resultsData?.data?.results || [];
    
    // Helper to check if a test is solved
    const isTestSolved = (testId) => results.some(r => r.test?._id === testId);

    const mockTests = [1, 2, 3, 4, 5, 6].map(modNum => tests.find(t => t.type === 'mock' && t.mockModule === modNum));
    const regularTests = tests.filter(t => t.type !== 'mock');

    const renderMockModule = (item, index) => {
        const modNum = index + 1;
        const exists = !!item;
        const isLocked = item?.isLocked;

        return (
            <Animated.View key={`mock-mod-${index}`} entering={FadeInRight.delay(index * 120).springify()}>
                <Surface style={[styles.mockCard, isLocked && styles.lockedMockCard, { backgroundColor: theme.colors.surface }]} elevation={exists ? 4 : 0}>
                    <LinearGradient
                        colors={exists ? (isLocked ? ['#636E72', '#2D3436'] : ['#4A69BD', '#1e3799']) : (theme.dark ? ['#2D3436', '#1A1A1A'] : ['#F1F2F6', '#DFE4EA'])}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        style={styles.mockVerticalBadge}
                    >
                        <Text style={styles.mockBadgeText}>MOD {modNum}</Text>
                    </LinearGradient>

                    <View style={styles.mockContent}>
                        <View style={styles.mockHeaderRow}>
                            <Text style={[styles.mockTitle, { color: exists ? C.textPrimary : C.textMuted }]} numberOfLines={1}>
                                {exists ? (isLocked ? "Premium Access" : item.title) : "Coming Soon"}
                            </Text>
                            {exists && isTestSolved(item._id) && (
                                <View style={styles.solvedBadge}>
                                    <IconButton icon="check-decagram" iconColor="#10B981" size={16} style={{ margin: 0 }} />
                                    <Text style={styles.solvedBadgeText}>SOLVED</Text>
                                </View>
                            )}
                        </View>

                        <Text style={[styles.mockMeta, { color: exists ? theme.colors.onSurfaceVariant : (theme.dark ? '#666' : '#95A5A6') }]}>
                            {exists ? `${item.duration} Mins • ${item.totalMarks} Marks` : "Stay tuned for updates"}
                        </Text>

                        <TouchableOpacity
                            disabled={!exists || (exists && !isLocked && isTestSolved(item._id))}
                            onPress={() => {
                                if (isLocked) {
                                    navigation.navigate('Subscription');
                                } else if (modNum === 6) {
                                    navigation.navigate('TestHierarchy', { modNum });
                                } else {
                                    navigation.navigate('TestInstructions', { testId: item._id, testTitle: item.title, duration: item.duration });
                                }
                            }}
                            style={[
                                styles.mockActionBtn, 
                                { backgroundColor: exists ? (isLocked ? '#F39C12' : (isTestSolved(item?._id) ? 'rgba(16,185,129,0.1)' : C.primary)) : (theme.dark ? '#1A1A1A' : '#CED6E0'), opacity: exists ? 1 : 0.6 },
                                exists && isTestSolved(item?._id) && { borderWidth: 1.5, borderColor: '#10B981', elevation: 0 }
                            ]}
                        >
                            <Text style={[styles.mockActionText, { color: exists ? (isTestSolved(item?._id) ? '#10B981' : '#fff') : C.onSurfaceDisabled }]}>
                                {exists ? (isLocked ? "Unlock Module" : (isTestSolved(item._id) ? "Activity Logged" : "Take Challenge")) : "Reserved"}
                            </Text>
                            {exists && !isTestSolved(item?._id) && <IconButton icon={isLocked ? "crown" : "arrow-right"} iconColor="#fff" size={16} style={{ margin: 0 }} />}
                            {exists && isTestSolved(item?._id) && <IconButton icon="check-circle" iconColor="#10B981" size={16} style={{ margin: 0 }} />}
                        </TouchableOpacity>
                    </View>
                </Surface>
            </Animated.View>
        );
    };

    const renderPracticeItem = ({ item, index }) => {
        const isLocked = item.isLocked;
        return (
            <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => isLocked ? navigation.navigate('Subscription') : navigation.navigate('TestInstructions', { testId: item._id, testTitle: item.title, duration: item.duration })}
                >
                    <Surface style={[styles.practiceCard, { backgroundColor: C.card }, isLocked && styles.dimmed]} elevation={2}>
                        <View style={styles.cardInfo}>
                            <LinearGradient
                                colors={isLocked ? (theme.dark ? ['#334155', '#1e293b'] : ['#F1F2F6', '#DFE4EA']) : (theme.dark ? ['#1e3a8a', '#1e40af'] : ['#E3F2FD', '#BBDEFB'])}
                                style={styles.iconSquare}
                            >
                                <IconButton icon={isLocked ? "lock" : "notebook-outline"} iconColor={isLocked ? (theme.dark ? "#94A3B8" : "#95A5A6") : (theme.dark ? "#bfdbfe" : "#4A69BD")} size={24} />
                            </LinearGradient>
                            <View style={{ flex: 1, marginLeft: 15 }}>
                                <Text style={[styles.practiceTitle, { color: C.textPrimary }]}>{item.title}</Text>
                                <View style={styles.tagRow}>
                                    <View style={[styles.typePill, { backgroundColor: theme.colors.secondaryContainer }]}>
                                        <Text style={[styles.typePillText, { color: theme.colors.onSecondaryContainer }]}>{item.type.toUpperCase()}</Text>
                                    </View>
                                    <Text style={[styles.timeText, { color: theme.colors.onSurfaceVariant }]}>{item.duration}m duration</Text>
                                </View>
                            </View>
                            {isTestSolved(item._id) ? (
                                <View style={styles.practiceSolvedIcon}>
                                    <IconButton icon="check-circle" iconColor="#10B981" size={28} />
                                    <Text style={styles.solvedTextTiny}>SOLVED</Text>
                                </View>
                            ) : (
                                <IconButton icon="play-circle" iconColor={isLocked ? theme.colors.outline : "#4A69BD"} size={32} />
                            )}
                        </View>
                    </Surface>
                </TouchableOpacity>
            </Animated.View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title="Exam Arena" subtitle="Mastery Assessments" />

            {isLoading && !refreshing ? (
                <View style={styles.center}><ActivityIndicator size="large" color="#4A69BD" /></View>
            ) : (
                <FlatList
                    data={regularTests}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.primary]} tintColor={C.primary} />}
                    ListHeaderComponent={
                        <View style={styles.headerSection}>
                            <Animated.View entering={FadeInDown.duration(800)} style={styles.sectionHeader}>
                                <View style={styles.accentLine} />
                                <View>
                                    <Text style={[styles.headerLabel, { color: C.textPrimary }]}>Curated Mock Modules</Text>
                                    <Text style={[styles.headerSub, { color: C.textSecondary }]}>Recommended for high scores</Text>
                                </View>
                            </Animated.View>

                            <View style={styles.mockScrollArea}>
                                {mockTests.map((item, index) => renderMockModule(item, index))}
                            </View>

                            {regularTests.length > 0 && (
                                <Animated.View entering={FadeInDown.delay(200)} style={styles.sectionHeader}>
                                    <View style={styles.accentLine} />
                                    <View>
                                        <Text style={[styles.headerLabel, { color: C.textPrimary }]}>Practice Quizzes</Text>
                                        <Text style={[styles.headerSub, { color: C.textSecondary }]}>Browse all topic tests</Text>
                                    </View>
                                </Animated.View>
                            )}
                        </View>
                    }
                    renderItem={renderPracticeItem}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContainer: { padding: 20, paddingBottom: 100 },
    headerSection: { marginBottom: 15 },

    // Section Headers
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    accentLine: { width: 5, height: 35, borderRadius: 3, backgroundColor: '#4A69BD', marginRight: 15 },
    headerLabel: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
    headerSub: { fontSize: 12, fontWeight: '600' },

    // Mock Module Cards
    mockScrollArea: { gap: 18 },
    mockCard: { borderRadius: 28, overflow: 'hidden', flexDirection: 'row', height: 160 },
    mockVerticalBadge: { width: 48, justifyContent: 'center', alignItems: 'center' },
    mockBadgeText: { color: '#fff', fontWeight: '900', fontSize: 11, transform: [{ rotate: '-90deg' }], width: 100, textAlign: 'center', letterSpacing: 3 },
    mockContent: { flex: 1, padding: 20, justifyContent: 'center' },
    mockHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    mockTitle: { fontSize: 19, fontWeight: '800', flex: 1, letterSpacing: -0.3 },



    mockMeta: { fontSize: 13, color: '#95A5A6', marginTop: 5, fontWeight: '500' },
    mockActionBtn: {
        marginTop: 18,
        borderRadius: 15,
        paddingLeft: 18,
        paddingRight: 8,
        height: 44,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 2
    },
    mockActionText: { color: '#fff', fontSize: 14, fontWeight: '800' },

    // Practice Item Cards
    practiceCard: { borderRadius: 24, padding: 18, marginBottom: 15 },
    cardInfo: { flexDirection: 'row', alignItems: 'center' },
    iconSquare: { width: 52, height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    practiceTitle: { fontSize: 17, fontWeight: '800', flex: 1 },
    tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
    typePill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
    typePillText: { fontWeight: '800', fontSize: 10 },
    timeText: { fontSize: 12, marginLeft: 10, fontWeight: '600' },

    dimmed: { opacity: 0.75 },
    solvedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)', paddingRight: 8, borderRadius: 8 },
    solvedBadgeText: { color: '#10B981', fontSize: 10, fontWeight: '900' },
    practiceSolvedIcon: { alignItems: 'center', justifyContent: 'center' },
    solvedTextTiny: { fontSize: 8, color: '#10B981', fontWeight: '900', marginTop: -12 },
});

export default StudentTestsScreen;