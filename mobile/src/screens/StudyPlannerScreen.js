import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions, Pressable } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text, Surface, IconButton, useTheme, Badge, Snackbar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { FadeInDown, ZoomIn, useSharedValue, useAnimatedStyle, withSpring, withTiming, FadeInUp } from 'react-native-reanimated';
import { useGetRoadmapQuery, useCreatePlannerTaskMutation, useDeletePlannerTaskMutation } from '../redux/apis/plannerApi';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const InteractiveStrategyCard = ({ item, index, isLast, onAccept, onDelete }) => {
    const theme = useTheme();
    const isDarkMode = theme.dark;
    const scale = useSharedValue(1);
    const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

    // Priority color mapping
    const getPriorityColor = (p) => {
        if (p === 1) return '#EF4444'; // High Priority Red
        if (p <= 3) return '#F59E0B';  // Medium Priority Amber
        return '#6366F1';              // Standard Priority Indigo
    };

    const priorityColor = getPriorityColor(item.priority || index + 1);
    const isAccepted = item.isAccepted;

    const cardBg = isDarkMode ? '#1E293B' : theme.colors.surface;
    const cardBorder = isAccepted 
        ? '#10B981' 
        : (isDarkMode ? '#334155' : 'rgba(226, 232, 240, 0.8)');

    return (
        <Animated.View
            entering={FadeInDown.delay(index * 90).springify().damping(14)}
            style={styles.roadmapRow}
        >
            {/* Professional Timeline Sidebar */}
            <View style={styles.timelineLeft}>
                <Surface 
                    style={[
                        styles.stepIndicator, 
                        { 
                            borderColor: isAccepted ? '#10B981' : (isDarkMode ? '#475569' : '#CBD5E1'), 
                            backgroundColor: isAccepted 
                                ? (isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5') 
                                : (isDarkMode ? '#0F172A' : '#F8FAFC') 
                        }
                    ]} 
                    elevation={isAccepted ? 3 : 1}
                >
                    {isAccepted ? (
                        <MaterialCommunityIcons name="check" size={16} color="#10B981" />
                    ) : (
                        <Text style={[styles.stepText, { color: isDarkMode ? '#CBD5E1' : '#475569' }]}>{index + 1}</Text>
                    )}
                </Surface>
                {!isLast && (
                    <View style={[
                        styles.verticalLine, 
                        { backgroundColor: isAccepted ? '#10B981' : (isDarkMode ? '#334155' : '#E2E8F0') }
                    ]} />
                )}
            </View>

            {/* Strategy Card */}
            <Pressable
                onPressIn={() => (scale.value = withSpring(0.985))}
                onPressOut={() => (scale.value = withSpring(1))}
                onPress={() => onAccept(item)}
                style={{ flex: 1 }}
            >
                <Animated.View style={[styles.strategyCard, animatedStyle]}>
                    <Surface 
                        style={[
                            styles.cardInner, 
                            isAccepted && styles.acceptedBorder, 
                            { backgroundColor: cardBg, borderColor: cardBorder }
                        ]} 
                        elevation={isDarkMode ? 3 : 2}
                    >
                        {/* Header Badges */}
                        <View style={styles.cardHeader}>
                            <View style={[styles.priorityTag, { backgroundColor: `${priorityColor}18` }]}>
                                <View style={[styles.statusDot, { backgroundColor: priorityColor }]} />
                                <Text style={[styles.priorityText, { color: priorityColor }]}>
                                    PRIORITY {item.priority || index + 1}
                                </Text>
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                {isAccepted && (
                                    <View style={styles.syncBadge}>
                                        <MaterialCommunityIcons name="shield-check" size={13} color="#fff" />
                                        <Text style={styles.syncText}>ACTIVE</Text>
                                    </View>
                                )}
                                <IconButton 
                                    icon="close-circle-outline" 
                                    size={20} 
                                    iconColor={isDarkMode ? '#F87171' : '#EF4444'} 
                                    onPress={() => onDelete(item)}
                                    style={{ margin: 0 }}
                                />
                            </View>
                        </View>

                        {/* Title */}
                        <Text style={[styles.roadmapTaskTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>
                            {item.title}
                        </Text>

                        {/* Meta Pills (Subject & Chapter) */}
                        <View style={styles.metaContainer}>
                            <View style={[styles.subjectChip, { backgroundColor: isDarkMode ? 'rgba(99, 102, 241, 0.15)' : '#EEF2FF' }]}>
                                <MaterialCommunityIcons name="compass" size={12} color="#6366F1" />
                                <Text style={styles.subjectLabel}>{item.subject?.name || 'CORE STRATEGY'}</Text>
                            </View>

                            {item.chapter && (
                                <View style={[styles.chapterPill, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}>
                                    <MaterialCommunityIcons name="bookmark-outline" size={12} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                                    <Text style={[styles.chapterLabel, { color: isDarkMode ? '#CBD5E1' : '#475569' }]} numberOfLines={1}>
                                        {item.chapter.title}
                                    </Text>
                                </View>
                            )}
                        </View>

                        {/* Pro Note / Instructions */}
                        {item.note && (
                            <View style={[
                                styles.proNoteBox, 
                                { 
                                    backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC', 
                                    borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                                    borderLeftColor: '#6366F1'
                                }
                            ]}>
                                <MaterialCommunityIcons name="lightbulb-outline" size={16} color="#6366F1" style={{ marginTop: 1 }} />
                                <Text style={[styles.proNoteText, { color: isDarkMode ? '#94A3B8' : '#475569' }]} numberOfLines={3}>
                                    {item.note}
                                </Text>
                            </View>
                        )}

                        {/* Footer Action Buttons */}
                        <View style={styles.cardFooter}>
                            <View style={styles.buttonRow}>
                                {isAccepted ? (
                                    <TouchableOpacity 
                                        onPress={() => onAccept(item)}
                                        style={{ flex: 1 }}
                                        activeOpacity={0.88}
                                    >
                                        <LinearGradient
                                            colors={['#10B981', '#059669']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            style={styles.jumpBtnGradient}
                                        >
                                            <MaterialCommunityIcons name="lightning-bolt" size={18} color="#fff" />
                                            <Text style={styles.jumpBtnText}>OPEN CONTENT</Text>
                                            <MaterialCommunityIcons name="chevron-right" size={18} color="#fff" />
                                        </LinearGradient>
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity 
                                        onPress={() => onAccept(item)}
                                        style={{ flex: 1 }}
                                        activeOpacity={0.88}
                                    >
                                        <LinearGradient
                                            colors={['#4F46E5', '#2563EB']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            style={styles.adoptBtnGradient}
                                        >
                                            <MaterialCommunityIcons name="plus-circle" size={18} color="#fff" />
                                            <Text style={styles.adoptBtnText}>ADOPT GOAL</Text>
                                        </LinearGradient>
                                    </TouchableOpacity>
                                )}

                                <TouchableOpacity 
                                    onPress={() => onDelete(item)}
                                    style={[
                                        styles.dismissActionBtn, 
                                        { 
                                            borderColor: isDarkMode ? '#334155' : '#E2E8F0', 
                                            backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.05)' 
                                        }
                                    ]}
                                    activeOpacity={0.7}
                                >
                                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={isDarkMode ? '#F87171' : '#EF4444'} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Surface>
                </Animated.View>
            </Pressable>
        </Animated.View>
    );
};

const StudyPlannerScreen = ({ navigation }) => {
    const theme = useTheme();
    const isDarkMode = theme.dark;
    const { data: roadmapData, isLoading, refetch } = useGetRoadmapQuery();
    const [createTask] = useCreatePlannerTaskMutation();
    const [deleteTask] = useDeletePlannerTaskMutation();
    const [snackbarVisible, setSnackbarVisible] = useState(false);
    const [localDismissedIds, setLocalDismissedIds] = useState([]);

    // Load dismissed IDs from local storage on mount
    useEffect(() => {
        const loadDismissed = async () => {
            try {
                const saved = await AsyncStorage.getItem('dismissed_roadmap_ids');
                if (saved) setLocalDismissedIds(JSON.parse(saved));
            } catch (e) { }
        };
        loadDismissed();
    }, []);

    const rawTasks = roadmapData?.data?.tasks || roadmapData?.tasks || (Array.isArray(roadmapData?.data) ? roadmapData.data : []);

    // Deduplicate tasks by merging template goals with user-adopted goals
    const processRoadmapTasks = () => {
        const map = new Map();

        rawTasks.forEach(task => {
            // Check if this task or its parent template is locally dismissed
            const isDismissed = localDismissedIds.includes(task._id) || 
                               (task.originalTaskId && localDismissedIds.includes(task.originalTaskId));

            if (isDismissed) return;

            // Unique key by title + subject/chapter OR originalTaskId
            const subjectKey = task.subject?._id || task.subject || '';
            const chapterKey = task.chapter?._id || task.chapter || '';
            const key = task.originalTaskId 
                ? task.originalTaskId 
                : `${task.title?.trim()}_${subjectKey}_${chapterKey}`;

            if (!map.has(key)) {
                map.set(key, { ...task });
            } else {
                const existing = map.get(key);
                // Prefer the accepted/adopted state & details
                const isAccepted = existing.isAccepted || task.isAccepted || !!task.originalTaskId || !!existing.originalTaskId;
                const activeId = task.originalTaskId ? task._id : existing._id;
                const origId = task.originalTaskId || existing.originalTaskId || (task._id !== activeId ? task._id : existing._id);

                map.set(key, {
                    ...existing,
                    ...task,
                    _id: activeId,
                    originalTaskId: origId,
                    isAccepted: isAccepted
                });
            }
        });

        return Array.from(map.values());
    };

    const roadmapTasks = processRoadmapTasks();
    const activeCount = roadmapTasks.filter(t => t.isAccepted).length;

    const navigateToContent = (item) => {
        if (item.chapter?._id) {
            navigation.navigate('ChapterContent', { 
                chapterId: item.chapter._id, 
                chapterTitle: item.chapter.title 
            });
        } else if (item.subject?._id) {
            navigation.navigate('StudentChapters', { 
                subjectId: item.subject._id, 
                subjectName: item.subject.name 
            });
        }
    };

    const handleAcceptGoal = (item) => {
        if (item.isAccepted) {
            // If already synced, just navigate directly every time
            return navigateToContent(item);
        }

        Alert.alert(
            "Sync Strategy",
            "Integrate this expert goal into your daily schedule?",
            [
                { text: "Dismiss", style: 'cancel' },
                {
                    text: "Sync Now",
                    onPress: async () => {
                        try {
                            await createTask({
                                title: item.title,
                                date: new Date(),
                                subject: item.subject?._id || item.subject,
                                chapter: item.chapter?._id || item.chapter,
                                priority: item.priority,
                                note: item.note,
                                originalTaskId: item._id // Link back for adoption tracking
                            }).unwrap();
                            
                            // 1. Refetch roadmap to show "ACTIVE" badge immediately
                            refetch();

                            // 2. Direct Navigation
                            navigateToContent(item);
                        } catch (e) {
                            Alert.alert("Sync Failed", "Check your internet connection.");
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteStrategy = (item) => {
        Alert.alert(
            "Dismiss Strategy",
            "This will remove this strategy from your planner permanently. Continue?",
            [
                { text: "Cancel", style: 'cancel' },
                {
                    text: "Dismiss",
                    style: 'destructive',
                    onPress: async () => {
                        // 1. Instantly hide both _id and originalTaskId locally
                        const idsToDismiss = [item._id, item.originalTaskId].filter(Boolean);
                        const newDismissed = Array.from(new Set([...localDismissedIds, ...idsToDismiss]));
                        setLocalDismissedIds(newDismissed);
                        await AsyncStorage.setItem('dismissed_roadmap_ids', JSON.stringify(newDismissed));

                        try {
                            // 2. Inform backend to delete task and original task
                            await deleteTask(item._id).unwrap();
                            if (item.originalTaskId && item.originalTaskId !== item._id) {
                                await deleteTask(item.originalTaskId).unwrap().catch(() => {});
                            }
                            setSnackbarVisible(true);
                            refetch();
                        } catch (e) {
                            // Backend failed? Doesn't matter, we already hid it locally!
                        }
                    }
                }
            ]
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title="Expert Roadmap" subtitle="Intelligence-Driven Path" />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {/* AI Insights Header Card */}
                <Animated.View entering={FadeInDown.duration(700)} style={styles.headerCardWrapper}>
                    <LinearGradient 
                        colors={isDarkMode ? ['#1E1B4B', '#312E81', '#1E293B'] : ['#4F46E5', '#3B82F6', '#2563EB']} 
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.headerGradient}
                    >
                        <View style={styles.headerContent}>
                            <Surface style={styles.aiIconBadge} elevation={6}>
                                <LinearGradient colors={['#818CF8', '#4F46E5']} style={styles.iconGradient}>
                                    <MaterialCommunityIcons name="rocket-launch-outline" color="#fff" size={24} />
                                </LinearGradient>
                            </Surface>
                            <View style={{ flex: 1 }}>
                                <View style={styles.headerTitleRow}>
                                    <Text style={styles.headerTitle}>Strategic Insights</Text>
                                    <View style={styles.activePill}>
                                        <Text style={styles.activePillText}>{activeCount} Active</Text>
                                    </View>
                                </View>
                                <Text style={styles.headerDesc}>
                                    Your personal path is dynamically curated based on exam weightage & density.
                                </Text>
                            </View>
                        </View>
                    </LinearGradient>
                </Animated.View>

                {isLoading ? (
                    <View style={styles.loaderBox}>
                        <ActivityIndicator size="large" color="#6366F1" />
                        <Text style={[styles.loadingText, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                            Curating your personalized roadmap...
                        </Text>
                    </View>
                ) : roadmapTasks.length === 0 ? (
                    <Animated.View entering={ZoomIn.duration(500)} style={styles.emptyContainer}>
                        <Surface style={[styles.emptyCard, { backgroundColor: isDarkMode ? '#1E293B' : '#fff' }]} elevation={2}>
                            <MaterialCommunityIcons name="check-decagram-outline" size={56} color="#10B981" />
                            <Text style={[styles.emptyTitle, { color: isDarkMode ? '#F8FAFC' : '#0F172A' }]}>
                                All Strategies Handled! 🎉
                            </Text>
                            <Text style={[styles.emptySubtitle, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                                You have adopted or cleared all recommended milestones for today.
                            </Text>
                            <TouchableOpacity onPress={refetch} style={styles.refreshBtn}>
                                <LinearGradient colors={['#4F46E5', '#2563EB']} style={styles.refreshBtnGradient}>
                                    <MaterialCommunityIcons name="refresh" size={18} color="#fff" />
                                    <Text style={styles.refreshBtnText}>Check Updates</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </Surface>
                    </Animated.View>
                ) : (
                    <View style={styles.roadmapList}>
                        {roadmapTasks.map((item, index) => (
                            <InteractiveStrategyCard
                                key={item._id || index}
                                item={item}
                                index={index}
                                isLast={index === roadmapTasks.length - 1}
                                onAccept={handleAcceptGoal}
                                onDelete={handleDeleteStrategy}
                            />
                        ))}
                    </View>
                )}
            </ScrollView>

            <Snackbar
                visible={snackbarVisible}
                onDismiss={() => setSnackbarVisible(false)}
                duration={3000}
                style={{ backgroundColor: isDarkMode ? '#334155' : '#1E293B', borderRadius: 14 }}
                action={{
                    label: 'OK',
                    textColor: '#60A5FA',
                    onPress: () => setSnackbarVisible(false),
                }}
            >
                Strategy dismissed from your planner.
            </Snackbar>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingBottom: 100 },

    // Header
    headerCardWrapper: { paddingHorizontal: 20, paddingTop: 15, paddingBottom: 20 },
    headerGradient: { 
        borderRadius: 24, 
        padding: 18,
        elevation: 8,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 12
    },
    headerContent: { flexDirection: 'row', alignItems: 'center' },
    aiIconBadge: { borderRadius: 16, marginRight: 14, overflow: 'hidden' },
    iconGradient: { width: 46, height: 46, justifyContent: 'center', alignItems: 'center' },
    headerTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 0.3 },
    activePill: { backgroundColor: 'rgba(255, 255, 255, 0.2)', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10 },
    activePillText: { color: '#fff', fontSize: 10, fontWeight: '800' },
    headerDesc: { color: 'rgba(255, 255, 255, 0.85)', fontSize: 12, marginTop: 4, lineHeight: 17 },

    // Timeline
    roadmapList: { paddingHorizontal: 20 },
    roadmapRow: { flexDirection: 'row' },
    timelineLeft: { width: 40, alignItems: 'center' },
    stepIndicator: {
        width: 32, height: 32, borderRadius: 12,
        borderWidth: 2,
        justifyContent: 'center', alignItems: 'center',
        marginTop: 4, zIndex: 2
    },
    stepText: { fontSize: 12, fontWeight: '800' },
    verticalLine: { width: 2.5, flex: 1, marginVertical: 4, borderRadius: 2 },

    // Card
    strategyCard: { flex: 1, marginLeft: 12, marginBottom: 22 },
    cardInner: {
        borderRadius: 20, padding: 18,
        borderWidth: 1.5,
    },
    acceptedBorder: { borderLeftWidth: 5 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },

    priorityTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
    priorityText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

    syncBadge: { backgroundColor: '#10B981', borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, gap: 4 },
    syncText: { color: '#fff', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },

    roadmapTaskTitle: { fontSize: 17, fontWeight: '800', lineHeight: 23 },
    metaContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' },
    subjectChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, gap: 5 },
    subjectLabel: { fontSize: 10, fontWeight: '800', color: '#6366F1', textTransform: 'uppercase', letterSpacing: 0.3 },
    chapterPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, flex: 1, gap: 4 },
    chapterLabel: { fontSize: 11, fontWeight: '600' },

    proNoteBox: { 
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginTop: 14, 
        padding: 12, 
        borderRadius: 12, 
        borderWidth: 1,
        borderLeftWidth: 3
    },
    proNoteText: { flex: 1, fontSize: 12, lineHeight: 18, fontStyle: 'italic' },

    cardFooter: { marginTop: 16 },
    buttonRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    dismissActionBtn: { 
        width: 44, 
        height: 44, 
        borderRadius: 14, 
        borderWidth: 1, 
        alignItems: 'center', 
        justifyContent: 'center',
    },
    adoptBtnGradient: {
        height: 44,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
        elevation: 4,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    adoptBtnText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 1,
    },
    jumpBtnGradient: {
        height: 44,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 16,
        elevation: 4,
        shadowColor: '#10B981',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
    },
    jumpBtnText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 1,
    },

    // Loader & Empty state
    loaderBox: { alignItems: 'center', justifyContent: 'center', marginTop: 80, gap: 12 },
    loadingText: { fontSize: 13, fontWeight: '600' },
    emptyContainer: { paddingHorizontal: 20, marginTop: 30 },
    emptyCard: { borderRadius: 24, padding: 30, alignItems: 'center', justifyContent: 'center' },
    emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 15, textAlign: 'center' },
    emptySubtitle: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 20, paddingHorizontal: 10 },
    refreshBtn: { marginTop: 20 },
    refreshBtnGradient: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
    refreshBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' }
});

export default StudyPlannerScreen;