import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Card, IconButton, ActivityIndicator, DataTable, List, Divider, Surface, useTheme } from 'react-native-paper';
import { useGetSystemStatsQuery } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

const ReportsScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { data, isLoading, refetch } = useGetSystemStatsQuery();
    const [refreshing, setRefreshing] = useState(false);
    const stats = data?.data?.stats;

    const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };

    if (isLoading && !refreshing) return <ActivityIndicator style={{ flex: 1 }} size="large" color={C.primary} />;

    const StatCard = ({ label, value, icon, color, subtitle }) => (
        <Card style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={styles.cardContent}>
                <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
                    <IconButton icon={icon} iconColor={color} size={28} />
                </View>
                <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statValue, { color }]}>{value}</Text>
                    <Text style={[styles.statLabel, { color: C.textMuted }]}>{label}</Text>
                    {subtitle && <Text style={[styles.statSubtitle, { color: C.textMuted }]}>{subtitle}</Text>}
                </View>
            </View>
        </Card>
    );

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title="System Reports" subtitle="Performance Analytics" showBack navigation={navigation} />

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.primary]} tintColor={C.primary} />}
            >
                <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Executive Summary</Text>
                <View style={styles.grid}>
                    <StatCard label="Total Students" value={stats?.totalStudents || 0} icon="account-group" color="#1A237E" />
                    <StatCard label="Paid Students" value={stats?.paidStudents || 0} icon="star-circle" color="#FFD700" />
                    <StatCard label="Total Revenue" value={`₹${stats?.totalRevenue?.toLocaleString() || 0}`} icon="currency-inr" color="#28A745" subtitle={`MTD: ₹${stats?.monthlyRevenue?.toLocaleString() || 0}`} />
                    <StatCard label="Recent Growth" value={stats?.newStudentsLast7Days || 0} icon="trending-up" color="#03A9F4" subtitle="New (Last 7 Days)" />
                </View>

                {/* Subject Performance */}
                <Surface style={[styles.surface, { backgroundColor: C.card, borderColor: C.border }]} elevation={2}>
                    <View style={styles.surfaceHeader}>
                        <IconButton icon="chart-bar" iconColor={C.primary} />
                        <Text style={[styles.surfaceTitle, { color: C.textPrimary }]}>Subject Performance</Text>
                    </View>
                    <DataTable>
                        <DataTable.Header>
                            <DataTable.Title textStyle={{ color: C.textSecondary }}>Subject</DataTable.Title>
                            <DataTable.Title numeric textStyle={{ color: C.textSecondary }}>Avg. Score</DataTable.Title>
                        </DataTable.Header>
                        {stats?.performanceBySubject?.map((item, index) => (
                            <DataTable.Row key={index} style={{ borderTopColor: C.divider }}>
                                <DataTable.Cell textStyle={{ color: C.textPrimary }}>{item.name}</DataTable.Cell>
                                <DataTable.Cell numeric>
                                    <Text style={{ fontWeight: 'bold', color: parseFloat(item.average) > 70 ? '#28A745' : '#FF9800' }}>
                                        {item.average}%
                                    </Text>
                                </DataTable.Cell>
                            </DataTable.Row>
                        ))}
                        {(!stats?.performanceBySubject || stats.performanceBySubject.length === 0) && (
                            <Text style={[styles.emptyText, { color: C.textMuted }]}>No performance data available</Text>
                        )}
                    </DataTable>
                </Surface>

                {/* Recent Activity */}
                <Surface style={[styles.surface, { backgroundColor: C.card, borderColor: C.border, marginBottom: 30 }]} elevation={2}>
                    <View style={styles.surfaceHeader}>
                        <IconButton icon="format-list-bulleted-type" iconColor={C.primary} />
                        <Text style={[styles.surfaceTitle, { color: C.textPrimary }]}>Recent Admin Activity</Text>
                    </View>
                    {stats?.recentAdminActivity?.map((activity, index) => {
                        let iconName = 'pencil', iconColor = C.primary;
                        if (activity.action === 'Created') { iconName = 'plus-circle'; iconColor = '#28A745'; }
                        else if (activity.action === 'Deleted') { iconName = 'delete-circle'; iconColor = '#FF3B30'; }
                        else if (activity.action === 'Uploaded') { iconName = 'cloud-upload'; iconColor = '#9C27B0'; }
                        return (
                            <View key={activity._id || index}>
                                <List.Item
                                    title={`${activity.action} ${activity.entityType}`}
                                    titleStyle={{ color: C.textPrimary }}
                                    description={`${activity.entityName} • ${new Date(activity.time).toLocaleString()}`}
                                    descriptionStyle={{ color: C.textSecondary }}
                                    left={props => <List.Icon {...props} icon={iconName} color={iconColor} />}
                                />
                                {index < stats.recentAdminActivity.length - 1 && <Divider style={{ backgroundColor: C.divider }} />}
                            </View>
                        );
                    })}
                    {(!stats?.recentAdminActivity || stats.recentAdminActivity.length === 0) && (
                        <Text style={[styles.emptyText, { color: C.textMuted }]}>No recent admin activity</Text>
                    )}
                </Surface>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 15 },
    sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 15, marginLeft: 5, letterSpacing: 0.5 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
    card: { width: '48%', marginBottom: 15, borderRadius: 24, elevation: 1, borderWidth: 1 },
    cardContent: { padding: 15, alignItems: 'center' },
    iconBox: { padding: 5, borderRadius: 20, marginBottom: 10 },
    statValue: { fontSize: 22, fontWeight: 'bold', letterSpacing: -0.5 },
    statLabel: { fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase', marginTop: 2 },
    statSubtitle: { fontSize: 9, marginTop: 2 },
    surface: { borderRadius: 28, padding: 15, marginTop: 20, elevation: 1, borderWidth: 1, overflow: 'hidden' },
    surfaceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    surfaceTitle: { fontSize: 15, fontWeight: 'bold' },
    emptyText: { textAlign: 'center', padding: 20, fontSize: 12 }
});

export default ReportsScreen;
