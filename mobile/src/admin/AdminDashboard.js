import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Switch, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconButton, useTheme, Surface } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGetSystemStatsQuery } from '../redux/apis/userApi';
import { useDispatch, useSelector } from 'react-redux';
import { logout, setTheme } from '../redux/slices/authSlice';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const AdminDashboard = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const dispatch = useDispatch();
    const darkMode = useSelector((state) => state.auth?.darkMode);
    const [refreshing, setRefreshing] = useState(false);
    const { data, isLoading, refetch } = useGetSystemStatsQuery();
    const statsData = data?.data?.stats;

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try { await refetch().unwrap(); } catch (e) { }
        finally { setRefreshing(false); }
    }, [refetch]);

    const stats = [
        { label: 'Total Students', count: statsData?.totalStudents || '0', icon: 'account-group', color: '#007BFF' },
        { label: 'Active Subjects', count: statsData?.totalSubjects || '0', icon: 'book-open-variant', color: '#FF3B30' },
        { label: 'Paid Users', count: statsData?.paidStudents || '0', icon: 'credit-card-check', color: '#28A745' },
    ];

    const handleLogout = () => {
        Alert.alert('Logout', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Logout', style: 'destructive', onPress: () => dispatch(logout()) },
        ]);
    };

    const insets = useSafeAreaInsets();

    // Grid cards configuration
    const gridCards = [
        { label: 'Subjects & Chapters', icon: 'book-multiple', iconColor: '#007BFF', iconBg: darkMode ? '#1A2E4A' : '#EBF5FF', route: 'AdminSubjects' },
        { label: 'Manage Tests', icon: 'text-box-check', iconColor: '#28A745', iconBg: darkMode ? '#1A3A28' : '#EDFFF2', route: 'AdminTests' },
        { label: 'Manage Users', icon: 'account-cog', iconColor: '#8E2DE2', iconBg: darkMode ? '#2A1A40' : '#F5EEFF', route: 'AdminUsers' },
        { label: 'System Reports', icon: 'finance', iconColor: '#f85032', iconBg: darkMode ? '#3A1C18' : '#FFF1EE', route: 'AdminReports' },
        { label: 'Roadmap Builder', icon: 'map-marker-path', iconColor: '#FF7A00', iconBg: darkMode ? '#3A2A10' : '#FFF8EC', route: 'AdminPlanner' },
        { label: 'Customer Support', icon: 'comment-question', iconColor: '#00BCD4', iconBg: darkMode ? '#0A2E35' : '#E6FAFE', route: 'AdminInquiries' },
        { label: 'Streaks & Logs', icon: 'trending-up', iconColor: '#FF5252', iconBg: darkMode ? '#3A1818' : '#FFEEEE', route: 'AdminAttendance' },
        { label: 'Daily Curations', icon: 'calendar-outline', iconColor: '#4CAF50', iconBg: darkMode ? '#183A1E' : '#EDFFF1', route: 'AdminDailyQuestions' },
        { label: 'Chill Corner', icon: 'emoticon-outline', iconColor: '#9C27B0', iconBg: darkMode ? '#2D1A35' : '#F3E5F5', route: 'AdminMemes' },
        { label: 'Home Carousel', icon: 'view-carousel', iconColor: '#E91E63', iconBg: darkMode ? '#3A1820' : '#FCE4EC', route: 'AdminCarousel' },
        { label: 'Profile & Security', icon: 'shield-account', iconColor: '#f39c12', iconBg: darkMode ? '#3A2E10' : '#FFF9EB', route: 'Profile' },
    ];

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader
                title="System Administrator"
                subtitle="Executive Control"
                rightIcon="logout"
                onRightPress={handleLogout}
                hideMenu={true}
            />

            <ScrollView
                style={styles.scrollView}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[C.primary]}
                        tintColor={C.primary}
                    />
                }
            >
                {/* Top Actions Row */}
                <View style={styles.topActionsRow}>
                    <View style={[styles.badgeContainer, { backgroundColor: C.card }]}>
                        <IconButton icon="shield-check" iconColor="#FFD700" size={16} style={{ margin: 0 }} />
                        <Text style={[styles.badgeText, { color: C.textSecondary }]}>SECURE ACCESS</Text>
                    </View>
                    <View style={styles.themeSwitchContainer}>
                        <IconButton
                            icon={darkMode ? 'weather-night' : 'weather-sunny'}
                            iconColor={darkMode ? '#FFD700' : '#94A3B8'}
                            size={20}
                        />
                        <Switch
                            value={darkMode}
                            onValueChange={(val) => dispatch(setTheme(val))}
                            trackColor={{ false: C.border, true: '#4158D0' }}
                            thumbColor={darkMode ? '#C850C0' : '#fff'}
                        />
                    </View>
                </View>

                {/* Stats Row */}
                <View style={styles.statsContainer}>
                    {stats.map((item, index) => (
                        <Surface
                            key={`stat-${index}`}
                            style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border }]}
                            elevation={2}
                        >
                            <View style={[styles.statIconBox, { backgroundColor: item.color + '18' }]}>
                                <IconButton icon={item.icon} iconColor={item.color} size={22} style={{ margin: 0 }} />
                            </View>
                            <Text style={[styles.statCount, { color: C.textPrimary }]}>
                                {isLoading && !refreshing ? '...' : item.count}
                            </Text>
                            <Text style={[styles.statLabel, { color: C.textMuted }]}>{item.label}</Text>
                        </Surface>
                    ))}
                </View>

                {/* Management Console */}
                <View style={styles.contentSection}>
                    <View style={styles.sectionHeader}>
                        <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Management Console</Text>
                        <View style={styles.accentLine} />
                    </View>

                    <View style={styles.gridContainer}>
                        {gridCards.map((card) => (
                            <Pressable
                                key={card.route}
                                style={styles.gridItem}
                                onPress={() => navigation.navigate(card.route)}
                                android_ripple={{ color: 'transparent' }}
                            >
                                <Surface
                                    style={[
                                        styles.minimalGridCard,
                                        {
                                            backgroundColor: C.card,
                                            borderColor: C.border,
                                        }
                                    ]}
                                    elevation={darkMode ? 1 : 2}
                                >
                                    <View style={[styles.iconCircle, { backgroundColor: card.iconBg }]}>
                                        <IconButton icon={card.icon} iconColor={card.iconColor} size={28} />
                                    </View>
                                    <Text style={[styles.gridText, { color: C.textPrimary }]}>{card.label}</Text>
                                </Surface>
                            </Pressable>
                        ))}
                    </View>

                    <View style={{ height: 100 }} />
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },

    topActionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginTop: 15,
        marginBottom: 5,
    },
    badgeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingRight: 14,
        borderRadius: 14,
        elevation: 1,
    },
    badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
    themeSwitchContainer: { flexDirection: 'row', alignItems: 'center' },

    scrollView: { flex: 1 },

    // Stats
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        marginTop: 12,
    },
    statCard: {
        flex: 1,
        marginHorizontal: 5,
        padding: 14,
        borderRadius: 22,
        alignItems: 'flex-start',
        borderWidth: 1,
    },
    statIconBox: {
        width: 38,
        height: 38,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    statCount: { fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
    statLabel: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase', marginTop: 3, letterSpacing: 0.5 },

    // Content section
    contentSection: { padding: 15, marginTop: 10 },
    sectionHeader: { marginBottom: 20, paddingHorizontal: 5 },
    sectionTitle: { fontSize: 18, fontWeight: '900', letterSpacing: 0.3 },
    accentLine: { height: 3, width: 28, backgroundColor: '#FF7A00', borderRadius: 2, marginTop: 5 },

    // Grid
    gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    gridItem: { width: '48%', marginBottom: 14, borderRadius: 24 },
    minimalGridCard: {
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        height: 148,
        borderRadius: 26,
        borderWidth: 1,
    },
    iconCircle: {
        borderRadius: 20,
        width: 62,
        height: 62,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    gridText: { fontSize: 13, fontWeight: '800', textAlign: 'center', letterSpacing: 0.2 },
});

export default AdminDashboard;
