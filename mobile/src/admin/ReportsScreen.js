import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, Card, IconButton, ActivityIndicator, DataTable, List, Divider, Surface } from 'react-native-paper';
import { useGetSystemStatsQuery } from '../redux/apis/userApi';
import { LinearGradient } from 'expo-linear-gradient';

const ReportsScreen = ({ navigation }) => {
    const { data, isLoading, refetch } = useGetSystemStatsQuery();
    const [refreshing, setRefreshing] = useState(false);
    const stats = data?.data?.stats;

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    if (isLoading && !refreshing) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#007BFF" />;

    const StatCard = ({ label, value, icon, color, subtitle }) => (
        <Card style={styles.card}>
            <View style={styles.cardContent}>
                <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
                    <IconButton icon={icon} iconColor={color} size={28} />
                </View>
                <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.statValue, { color }]}>{value}</Text>
                    <Text style={styles.statLabel}>{label}</Text>
                    {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
                </View>
            </View>
        </Card>
    );

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <Text style={styles.headerTitle}>System Reports</Text>
            </LinearGradient>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#007BFF']} />}
            >
                {/* 1. Executive Summary Grid */}
                <Text style={styles.sectionTitle}>Executive Summary</Text>
                <View style={styles.grid}>
                    <StatCard label="Total Students" value={stats?.totalStudents || 0} icon="account-group" color="#1A237E" />
                    <StatCard label="Paid Students" value={stats?.paidStudents || 0} icon="star-circle" color="#FFD700" />
                    <StatCard label="Total Revenue" value={`₹${stats?.totalRevenue?.toLocaleString() || 0}`} icon="currency-inr" color="#28A745" subtitle={`MTD: ₹${stats?.monthlyRevenue?.toLocaleString() || 0}`} />
                    <StatCard label="Recent Growth" value={stats?.newStudentsLast7Days || 0} icon="trending-up" color="#03A9F4" subtitle="New (Last 7 Days)" />
                </View>

                {/* 2. Performance Breakdown */}
                <Surface style={styles.surface} elevation={2}>
                    <View style={styles.surfaceHeader}>
                        <IconButton icon="chart-bar" iconColor="#007BFF" />
                        <Text style={styles.surfaceTitle}>Subject Performance</Text>
                    </View>
                    <DataTable>
                        <DataTable.Header>
                            <DataTable.Title>Subject</DataTable.Title>
                            <DataTable.Title numeric>Avg. Score</DataTable.Title>
                        </DataTable.Header>

                        {stats?.performanceBySubject?.map((item, index) => (
                            <DataTable.Row key={index}>
                                <DataTable.Cell>{item.name}</DataTable.Cell>
                                <DataTable.Cell numeric>
                                    <Text style={{ fontWeight: 'bold', color: parseFloat(item.average) > 70 ? '#28A745' : '#FF9800' }}>
                                        {item.average}%
                                    </Text>
                                </DataTable.Cell>
                            </DataTable.Row>
                        ))}
                        {(!stats?.performanceBySubject || stats.performanceBySubject.length === 0) && (
                            <Text style={styles.emptyText}>No performance data available</Text>
                        )}
                    </DataTable>
                </Surface>

                {/* 3. Recent Activity Feed */}
                <Surface style={[styles.surface, { marginBottom: 30 }]} elevation={2}>
                    <View style={styles.surfaceHeader}>
                        <IconButton icon="history" iconColor="#007BFF" />
                        <Text style={styles.surfaceTitle}>Recent Test Attempts</Text>
                    </View>
                    {stats?.recentActivity?.map((activity, index) => (
                        <View key={activity._id}>
                            <List.Item
                                title={`${activity.studentName} - ${activity.testTitle}`}
                                description={`Scored ${activity.percentage}% (${activity.score} marks) • ${new Date(activity.time).toLocaleDateString()}`}
                                left={props => <List.Icon {...props} icon="clipboard-check-outline" color="#FF3B30" />}
                            />
                            {index < stats.recentActivity.length - 1 && <Divider />}
                        </View>
                    ))}
                    {(!stats?.recentActivity || stats.recentActivity.length === 0) && (
                        <Text style={styles.emptyText}>No recent activity</Text>
                    )}
                </Surface>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginLeft: 10 },
    content: { padding: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#007BFF', marginBottom: 15, marginLeft: 5 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
    card: { width: '48%', marginBottom: 15, borderRadius: 15, elevation: 3, backgroundColor: '#fff' },
    cardContent: { padding: 15, alignItems: 'center' },
    iconBox: { padding: 5, borderRadius: 25, marginBottom: 10 },
    statValue: { fontSize: 22, fontWeight: 'bold' },
    statLabel: { fontSize: 12, color: '#666', marginTop: 2 },
    statSubtitle: { fontSize: 10, color: '#999', marginTop: 2 },
    surface: { backgroundColor: '#fff', borderRadius: 15, padding: 10, marginTop: 20, overflow: 'hidden' },
    surfaceHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', margin: -10, marginBottom: 5, padding: 5 },
    surfaceTitle: { fontSize: 16, fontWeight: 'bold', color: '#007BFF' },
    emptyText: { textAlign: 'center', padding: 20, color: '#999' }
});

export default ReportsScreen;

