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
    const scale = useSharedValue(1);
    const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

    const priorityColor = item.priority <= 3 ? '#F59E0B' : '#6366F1';
    const isAccepted = item.isAccepted;

    return (
        <Animated.View
            entering={FadeInDown.delay(index * 100).springify()}
            style={styles.roadmapRow}
        >
            {/* Professional Timeline Sidebar */}
            <View style={styles.timelineLeft}>
                <View style={[styles.stepIndicator, { borderColor: isAccepted ? '#10B981' : theme.colors.outline, backgroundColor: theme.colors.surface }]}>
                    <Text style={[styles.stepText, { color: isAccepted ? '#10B981' : theme.colors.onSurfaceVariant }]}>{index + 1}</Text>
                </View>
                {!isLast && <View style={[styles.verticalLine, { backgroundColor: theme.colors.outline }]} />}
            </View>

            {/* Strategy Card */}
            <Pressable
                onPressIn={() => (scale.value = withSpring(0.98))}
                onPressOut={() => (scale.value = withSpring(1))}
                onPress={() => onAccept(item)}
                style={{ flex: 1 }}
            >
                <Animated.View style={[styles.strategyCard, animatedStyle]}>
                    <Surface style={[styles.cardInner, isAccepted && styles.acceptedBorder, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]} elevation={1}>
                        <View style={styles.cardHeader}>
                            <View style={[styles.priorityTag, { backgroundColor: `${priorityColor}15` }]}>
                                <View style={[styles.statusDot, { backgroundColor: priorityColor }]} />
                                <Text style={[styles.priorityText, { color: priorityColor }]}>
                                    PRIORITY {item.priority || index + 1}
                                </Text>
                            </View>
                            {isAccepted && (
                                <View style={styles.syncBadge}>
                                    <IconButton icon="check-all" size={12} iconColor="#fff" style={{ margin: 0 }} />
                                    <Text style={styles.syncText}>ACTIVE</Text>
                                </View>
                            )}
                            <IconButton 
                                icon="close-circle-outline" 
                                size={22} 
                                iconColor={theme.colors.error} 
                                onPress={() => onDelete(item)}
                                style={{ margin: 0, marginTop: -5, marginRight: -8 }}
                            />
                        </View>

                        <Text style={[styles.roadmapTaskTitle, { color: theme.colors.onSurface }]}>{item.title}</Text>

                        <View style={styles.metaContainer}>
                            <Text style={styles.subjectLabel}>{item.subject?.name || 'CORE STRATEGY'}</Text>
                            {item.chapter && (
                                <View style={[styles.chapterPill, { backgroundColor: theme.colors.surfaceVariant }]}>
                                    <IconButton icon="bookmark-outline" size={14} iconColor={theme.colors.onSurfaceVariant} style={{ margin: 0 }} />
                                    <Text style={[styles.chapterLabel, { color: theme.colors.onSurfaceVariant }]} numberOfLines={1}>{item.chapter.title}</Text>
                                </View>
                            )}
                        </View>

                        {item.note && (
                            <View style={[styles.proNoteBox, { backgroundColor: theme.colors.background, borderColor: theme.colors.outline }]}>
                                <Text style={[styles.proNoteText, { color: theme.colors.onSurfaceVariant }]} numberOfLines={3}>{item.note}</Text>
                            </View>
                        )}

                        <View style={styles.cardFooter}>
                            <View style={styles.buttonRow}>
                                {isAccepted ? (
                                    <TouchableOpacity 
                                        onPress={() => onAccept(item)}
                                        style={{ flex: 2.5 }}
                                    >
                                        <LinearGradient
                                            colors={['#6366F1', '#4F46E5']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            style={styles.jumpBtnGradient}
                                        >
                                            <MaterialCommunityIcons name="lightning-bolt" size={20} color="#fff" />
                                            <Text style={styles.jumpBtnText}>GO TO CONTENT</Text>
                                        </LinearGradient>
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity 
                                        onPress={() => onAccept(item)}
                                        style={[styles.footerBtn, styles.btnActive, { flex: 2 }]}
                                    >
                                        <LinearGradient
                                            colors={['#1E293B', '#0F172A']}
                                            style={[styles.footerBtn, { width: '100%' }]}
                                        >
                                            <Text style={styles.footerBtnText}>Adopt Goal</Text>
                                            <MaterialCommunityIcons name="plus-circle-outline" size={18} color="#fff" style={{ marginLeft: 8 }} />
                                        </LinearGradient>
                                    </TouchableOpacity>
                                )}

                                <TouchableOpacity 
                                    onPress={() => onDelete(item)}
                                    style={[styles.dismissActionBtn, { borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant + '40' }]}
                                >
                                    <MaterialCommunityIcons name="close" size={20} color={theme.colors.error} />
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

    const rawTasks = roadmapData?.data?.tasks || [];
    // Force-filter out ANY task that has been dismissed locally
    const roadmapTasks = rawTasks.filter(item => !localDismissedIds.includes(item._id));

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
                                subject: item.subject?._id,
                                chapter: item.chapter?._id,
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
                        // 1. Instantly hide locally
                        const newDismissed = [...localDismissedIds, item._id];
                        setLocalDismissedIds(newDismissed);
                        await AsyncStorage.setItem('dismissed_roadmap_ids', JSON.stringify(newDismissed));

                        try {
                            // 2. Try to inform backend
                            await deleteTask(item._id).unwrap();
                            setSnackbarVisible(true);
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
                {/* Modern AI Insights Header */}
                <Animated.View entering={FadeInDown.duration(800)} style={styles.headerCardWrapper}>
                    <LinearGradient colors={['#1E293B', '#334155']} style={styles.headerGradient}>
                        <View style={styles.headerContent}>
                            <Surface style={[styles.aiIconBadge, { backgroundColor: theme.colors.surface }]} elevation={4}>
                                <IconButton icon="auto-fix" iconColor="#6366F1" size={24} />
                            </Surface>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.headerTitle}>Strategic Insights</Text>
                                <Text style={styles.headerDesc}>
                                    Your path is curated based on exam density and cognitive load.
                                </Text>
                            </View>
                        </View>
                    </LinearGradient>
                </Animated.View>

                {isLoading ? (
                    <ActivityIndicator size="large" color="#6366F1" style={{ marginTop: 100 }} />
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
                style={{ backgroundColor: '#1E293B', borderRadius: 12 }}
                action={{
                    label: 'OK',
                    onPress: () => setSnackbarVisible(false),
                }}
            >
                Plan deleted successfully.
            </Snackbar>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingBottom: 100 },

    // Header
    headerCardWrapper: { padding: 20 },
    headerGradient: { borderRadius: 28, padding: 20 },
    headerContent: { flexDirection: 'row', alignItems: 'center' },
    aiIconBadge: { borderRadius: 16, marginRight: 15 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
    headerDesc: { color: '#94A3B8', fontSize: 12, marginTop: 4, lineHeight: 18 },

    // Timeline
    roadmapList: { paddingHorizontal: 20 },
    roadmapRow: { flexDirection: 'row' },
    timelineLeft: { width: 45, alignItems: 'center' },
    stepIndicator: {
        width: 32, height: 32, borderRadius: 12,
        borderWidth: 2,
        justifyContent: 'center', alignItems: 'center',
        marginTop: 5, zIndex: 2
    },
    stepText: { fontSize: 12, fontWeight: '800' },
    verticalLine: { width: 2, marginVertical: 5 },

    // Card
    strategyCard: { flex: 1, marginLeft: 10, marginBottom: 25 },
    cardInner: {
        borderRadius: 24, padding: 20,
        borderWidth: 1,
    },
    acceptedBorder: { borderColor: '#10B981', borderLeftWidth: 5 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },

    priorityTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
    statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
    priorityText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

    syncBadge: { backgroundColor: '#10B981', borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
    syncText: { color: '#fff', fontSize: 9, fontWeight: '900' },

    roadmapTaskTitle: { fontSize: 18, fontWeight: '800', lineHeight: 24 },
    metaContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 10 },
    subjectLabel: { fontSize: 10, fontWeight: '700', color: '#6366F1', textTransform: 'uppercase' },
    chapterPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingRight: 10, flex: 1 },
    chapterLabel: { fontSize: 11, fontWeight: '600' },

    proNoteBox: { marginTop: 15, padding: 12, borderRadius: 12, borderStyle: 'dashed', borderWidth: 1 },
    proNoteText: { fontSize: 12, fontStyle: 'italic', lineHeight: 18 },

    cardFooter: { marginTop: 20 },
    buttonRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    dismissActionBtn: { 
        width: 48, 
        height: 48, 
        borderRadius: 16, 
        borderWidth: 1, 
        alignItems: 'center', 
        justifyContent: 'center',
    },
    dismissActionText: { fontSize: 13, fontWeight: '700' },
    footerBtn: {
        height: 48, borderRadius: 16, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden'
    },
    btnActive: { backgroundColor: '#1E293B' },
    btnDisabled: { backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#DCFCE7' },
    footerBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
    jumpBtnGradient: {
        flex: 1,
        height: 48,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 15,
        elevation: 6,
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
    },
    jumpBtnText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '900',
        letterSpacing: 1.2,
    }
});

export default StudyPlannerScreen;