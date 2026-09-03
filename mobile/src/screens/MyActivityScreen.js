import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Text, Surface, Avatar, ActivityIndicator, useTheme, Divider, IconButton, ProgressBar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetUserActivityQuery } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';
import { useSelector } from 'react-redux';

// Empty intentionally

const TreeBranch = ({ title, chapters, icon, color, percent }) => {
    const [expanded, setExpanded] = useState(false);
    const theme = useTheme();
    const C = theme.colors;

    const toggle = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpanded(!expanded);
    };

    return (
        <View style={[styles.branchContainer, { backgroundColor: C.card }]}>
            <TouchableOpacity activeOpacity={0.7} onPress={toggle} style={[styles.branchHeader, { borderLeftColor: color }]}>
                <View style={[styles.branchIconBox, { backgroundColor: color + '15' }]}>
                    <IconButton icon={icon} iconColor={color} size={24} />
                </View>
                <View style={styles.branchInfo}>
                    <Text style={[styles.branchTitle, { color: C.textPrimary }]}>{title}</Text>
                    <Text style={[styles.branchSubtitle, { color: C.textMuted }]}>{chapters.length} Chapters • {percent || 0}% Complete</Text>
                </View>
                <IconButton icon={expanded ? "chevron-up" : "chevron-down"} size={20} iconColor="#aaa" />
            </TouchableOpacity>

            {expanded && (
                <View style={styles.subBranchList}>
                    {chapters.map((ch, idx) => (
                        <View key={ch._id || idx} style={styles.leafItem}>
                            <View style={styles.leafConnector} />
                            <View style={styles.leafContent}>
                                <View style={styles.leafHeader}>
                                    <Text style={styles.leafTitle}>{ch.title}</Text>
                                    <Text style={styles.leafPercent}>{Math.round((ch.progress || 0) * 100)}%</Text>
                                </View>
                                <ProgressBar progress={ch.progress || 0} color={color} style={styles.leafProgress} />
                            </View>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
};

const MyActivityScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const viewingUserId = route.params?.userId;
    const { data, isLoading, refetch } = useGetUserActivityQuery(viewingUserId || undefined);
    const activityData = data?.data;
    const user = activityData?.user;
    const stats = activityData?.stats;
    const subjects = activityData?.subjectProgress || [];
    const recentActivity = activityData?.recentActivity || [];

    const formatActivityTime = (ts) => {
        if (!ts) return '';
        const d = new Date(ts);
        const now = new Date();
        const diffMs = now.getTime() - d.getTime();
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMins / 60);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${d.getMinutes() < 10 ? '0' : ''}${d.getMinutes()}`;
    };

    const isAttendanceMarkedToday = () => {
        if (!user?.attendance || !Array.isArray(user.attendance)) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return user.attendance.some(entry => {
            const entryDate = typeof entry === 'string' || entry instanceof Date ? entry : entry?.date;
            if (!entryDate) return false;
            const d = new Date(entryDate);
            d.setHours(0, 0, 0, 0);
            return d.getTime() === today.getTime();
        });
    };

    const hasMarkedToday = isAttendanceMarkedToday();

    const onRefresh = () => refetch();

    if (isLoading) return <View style={styles.center}><ActivityIndicator size="large" color="#FF7A00" /></View>;

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader
                title={viewingUserId ? "Student Activity" : "Learning Journey"}
                subtitle={user?.name}
                showBack
                navigation={navigation}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} />}
            >
                {/* Daily Goal Card */}
                <Surface style={styles.goalCard} elevation={5}>
                    <LinearGradient colors={['#1A237E', '#3949AB']} style={styles.goalGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                        <View style={styles.goalHeader}>
                            <View>
                                <Text style={styles.goalTitle}>Today's Persistence</Text>
                                <Text style={styles.goalSubtitle}>Consistency is the key to excellence</Text>
                            </View>
                            <View style={styles.streakPill}>
                                <Text style={styles.streakText}>{user?.streak || 0} 🔥</Text>
                            </View>
                        </View>

                        <View style={styles.goalStatsRow}>
                            <View style={styles.goalStatItem}>
                                <Text style={styles.goalStatValue}>{stats?.questionsSolvedToday || 0}</Text>
                                <Text style={styles.goalStatLabel}>Solved Today</Text>
                            </View>
                            <Divider style={styles.vDivider} />
                            <View style={styles.goalStatItem}>
                                <Text style={styles.goalStatValue}>{stats?.chaptersSolvedToday || 0}</Text>
                                <Text style={styles.goalStatLabel}>Chapters</Text>
                            </View>
                            <Divider style={styles.vDivider} />
                            <View style={styles.goalStatItem}>
                                <Text style={[styles.goalStatValue, { color: hasMarkedToday ? '#4CAF50' : '#FF9800' }]}>
                                    {hasMarkedToday ? 'OK' : 'PEND'}
                                </Text>
                                <Text style={styles.goalStatLabel}>Attend</Text>
                            </View>
                        </View>
                    </LinearGradient>
                </Surface>

                {/* Progress Tree Section */}
                <View style={styles.treeSection}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionLabel, { color: C.textPrimary }]}>Learning Tree</Text>
                        <Text style={[styles.sectionValue, { color: C.textMuted }]}>Across all subjects</Text>
                    </View>

                    {subjects.map(sub => (
                        <TreeBranch key={sub.id} {...sub} />
                    ))}
                </View>

                {/* Recent Activity Log Feed */}
                <View style={[styles.treeSection, { marginTop: 25 }]}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionLabel, { color: C.textPrimary }]}>Recent Activity</Text>
                        <Text style={[styles.sectionValue, { color: C.textMuted }]}>{recentActivity.length} items logged</Text>
                    </View>

                    {recentActivity.length === 0 ? (
                        <Surface style={[styles.emptyBox, { backgroundColor: C.card }]} elevation={1}>
                            <IconButton icon="clipboard-text-outline" size={32} iconColor="#aaa" />
                            <Text style={[styles.emptyText, { color: C.textMuted }]}>
                                No recent activity yet. Solve questions in Botany or any chapter to see logs here!
                            </Text>
                        </Surface>
                    ) : (
                        recentActivity.map((log, idx) => (
                            <Surface key={log._id || idx} style={[styles.activityItem, { backgroundColor: C.card }]} elevation={1}>
                                <View style={[styles.activityIconBadge, { backgroundColor: theme.dark ? '#1E293B' : '#EEF2FF' }]}>
                                    <IconButton 
                                        icon={log.action?.includes('Correct') || log.action?.includes('Solved') ? "check-circle" : "file-document-edit-outline"} 
                                        iconColor={log.action?.includes('Correct') || log.action?.includes('Solved') ? "#10B981" : "#6366F1"} 
                                        size={20} 
                                        style={{ margin: 0 }}
                                    />
                                </View>
                                <View style={styles.activityInfo}>
                                    <Text style={[styles.activityAction, { color: C.textPrimary }]}>
                                        {log.action} • <Text style={{ color: '#6366F1', fontWeight: 'bold' }}>{log.subjectName}</Text>
                                    </Text>
                                    <Text style={[styles.activityChapter, { color: C.textMuted }]} numberOfLines={1}>
                                        {log.chapterTitle}
                                    </Text>
                                </View>
                                <Text style={styles.activityTime}>{formatActivityTime(log.timestamp)}</Text>
                            </Surface>
                        ))
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    scrollContent: { padding: 20 },
    goalCard: {
        borderRadius: 24,
        overflow: 'hidden',
        marginBottom: 30,
    },
    goalGradient: {
        padding: 24,
    },
    goalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 25
    },
    goalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    goalSubtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
    streakPill: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20
    },
    streakText: { color: '#fff', fontWeight: 'bold' },
    goalStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center'
    },
    goalStatItem: { alignItems: 'center' },
    goalStatValue: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    goalStatLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, textTransform: 'uppercase', marginTop: 4 },
    vDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)' },


    treeSection: { marginTop: 10 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginBottom: 20,
        paddingHorizontal: 5
    },
    sectionLabel: { fontSize: 22, fontWeight: 'bold' },
    sectionValue: { fontSize: 12 },

    branchContainer: {
        borderRadius: 20,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        overflow: 'hidden'
    },
    branchHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderLeftWidth: 5
    },
    branchIconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15
    },
    branchInfo: { flex: 1 },
    branchTitle: { fontSize: 16, fontWeight: 'bold' },
    branchSubtitle: { fontSize: 12, marginTop: 2 },

    subBranchList: {
        paddingHorizontal: 20,
        paddingBottom: 15,
        paddingTop: 5
    },
    leafItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15
    },
    leafConnector: {
        width: 2,
        height: '100%',
        backgroundColor: '#f0f0f0',
        marginRight: 15,
        position: 'absolute',
        left: -10,
        top: -10
    },
    leafContent: { flex: 1 },
    leafHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6
    },
    leafTitle: { fontSize: 14, color: '#555', fontWeight: '500' },
    leafPercent: { fontSize: 12, color: '#999', fontWeight: 'bold' },
    leafProgress: { height: 6, borderRadius: 3 },

    // Activity Feed Item Styles
    emptyBox: {
        padding: 20,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: 4,
        lineHeight: 18,
    },
    activityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 16,
        marginBottom: 10,
    },
    activityIconBadge: {
        borderRadius: 12,
        marginRight: 12,
    },
    activityInfo: {
        flex: 1,
    },
    activityAction: {
        fontSize: 14,
        fontWeight: '700',
    },
    activityChapter: {
        fontSize: 12,
        marginTop: 2,
    },
    activityTime: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '600',
        marginLeft: 8,
    },
});

export default MyActivityScreen;
