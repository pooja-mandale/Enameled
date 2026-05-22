import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Switch, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconButton, Card, useTheme } from 'react-native-paper';
import { useGetSystemStatsQuery } from '../redux/apis/userApi';
import { useDispatch, useSelector } from 'react-redux';
import { logout, setTheme } from '../redux/slices/authSlice';

const { width } = Dimensions.get('window');

const AdminDashboard = ({ navigation }) => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const darkMode = useSelector((state) => state.auth?.darkMode);

    // 1. Local state for refreshing indicator
    const [refreshing, setRefreshing] = useState(false);

    // Fetch Dynamic Stats
    const { data, isLoading, refetch } = useGetSystemStatsQuery();
    const statsData = data?.data?.stats;

    // 2. Handle the pull-to-refresh action
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetch().unwrap(); // Force a fresh network request
        } catch (error) {
            console.error("Refresh failed:", error);
        } finally {
            setRefreshing(false);
        }
    }, [refetch]);

    const stats = [
        { label: 'Total Students', count: statsData?.totalStudents || '0', icon: 'account-group', color: '#007BFF' },
        { label: 'Active Subjects', count: statsData?.totalSubjects || '0', icon: 'book-open-variant', color: '#FF3B30' },
        { label: 'Paid Users', count: statsData?.paidStudents || '0', icon: 'credit-card-check', color: '#28A745' },
    ];

    const handleLogout = () => {
        Alert.alert("Logout", "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Logout",
                style: 'destructive',
                onPress: () => {
                    dispatch(logout());
                    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                }
            }
        ]);
    };

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: theme.colors.background }]}
            // 3. Attach RefreshControl to ScrollView
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    colors={[theme.colors.primary, '#FF3B30']} // Android colors
                    tintColor={darkMode ? "#fff" : "#007BFF"} // iOS color
                />
            }
        >
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <View style={styles.headerTop}>
                    <View style={styles.headerContent}>
                        <Text style={styles.welcomeText}>Admin Panel</Text>
                        <Text style={styles.subText}>System Overview</Text>
                    </View>
                    <View style={styles.headerActions}>
                        <View style={styles.themeToggleContainer}>
                            <IconButton
                                icon={darkMode ? "weather-sunny" : "weather-night"}
                                iconColor="white"
                                size={18}
                                style={{ margin: 0 }}
                            />
                            <Switch
                                value={darkMode}
                                onValueChange={(val) => dispatch(setTheme(val))}
                                trackColor={{ false: "rgba(255,255,255,0.3)", true: "#28A745" }}
                                thumbColor={darkMode ? "#fff" : "#f4f3f4"}
                                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                            />
                        </View>
                        <IconButton icon="logout" iconColor="white" size={22} onPress={handleLogout} />
                    </View>
                </View>
            </LinearGradient>

            <View style={styles.statsContainer}>
                {stats.map((item, index) => (
                    <Card key={index} style={[styles.statCard, { backgroundColor: theme.colors.surface }]} elevation={4}>
                        <View style={[styles.statIconContainer, { backgroundColor: item.color + '15' }]}>
                            <IconButton icon={item.icon} iconColor={item.color} size={22} style={{ margin: 0 }} />
                        </View>
                        <Text style={[styles.statCount, { color: theme.colors.onSurface }]}>
                            {isLoading && !refreshing ? '...' : item.count}
                        </Text>
                        <Text style={styles.statLabel} numberOfLines={1}>{item.label}</Text>
                    </Card>
                ))}
            </View>

            <View style={styles.sectionContainer}>
                <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>Manage System</Text>

                <View style={styles.gridContainer}>
                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminSubjects')}>
                        <LinearGradient colors={['#6a11cb', '#2575fc']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="book-open-page-variant" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Subjects & Chapters</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminTests')}>
                        <LinearGradient colors={['#11998e', '#38ef7d']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="clipboard-list" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Manage Tests</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminUsers')}>
                        <LinearGradient colors={['#4568DC', '#B06AB3']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="account-group" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Manage Users</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminReports')}>
                        <LinearGradient colors={['#EB3349', '#F45C43']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="chart-bar" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>System Reports</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminPlanner')}>
                        <LinearGradient colors={['#FF9966', '#FF5E62']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="calendar-month" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Study Planner</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminInquiries')}>
                        <LinearGradient colors={['#00C9FF', '#92FE9D']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="message-text" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Contact Inquiries</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminAttendance')}>
                        <LinearGradient colors={['#FF5F6D', '#FFC371']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="fire" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Attendance & Streaks</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.gridItem} onPress={() => navigation.navigate('AdminDailyQuestions')}>
                        <LinearGradient colors={['#0093E9', '#80D0C7']} style={styles.gridGradient}>
                            <View style={styles.iconCircle}>
                                <IconButton icon="calendar-check" iconColor="#fff" size={28} />
                            </View>
                            <Text style={styles.gridText}>Daily Practice Questions</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
                <View style={{ height: 100 }} />
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingTop: 60,
        paddingBottom: 45,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 35,
        borderBottomRightRadius: 35,
        elevation: 8,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    headerContent: {
        flex: 1,
    },
    welcomeText: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 0.5,
    },
    subText: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 2,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: -5,
    },
    themeToggleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 25,
        paddingLeft: 2,
        paddingRight: 8,
        marginRight: 10,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        marginTop: -30,
    },
    statCard: {
        flex: 1,
        marginHorizontal: 5,
        paddingVertical: 18,
        alignItems: 'center',
        borderRadius: 20,
        elevation: 5,
        backgroundColor: '#fff',
    },
    statIconContainer: {
        padding: 8,
        borderRadius: 15,
        marginBottom: 8,
    },
    statCount: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 2,
    },
    statLabel: {
        fontSize: 10,
        color: '#999',
        marginTop: 2,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        textAlign: 'center',
        fontWeight: '600',
    },
    sectionContainer: {
        padding: 20,
        marginTop: 15,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
        letterSpacing: 0.8,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    gridItem: {
        width: '48%',
        marginBottom: 15,
        borderRadius: 25,
        overflow: 'hidden',
        elevation: 6,
    },
    gridGradient: {
        padding: 15,
        alignItems: 'center',
        justifyContent: 'center',
        height: 150,
    },
    iconCircle: {
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderRadius: 30,
        width: 60,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    gridText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: 'bold',
        textAlign: 'center',
        letterSpacing: 0.5,
    },
});

export default AdminDashboard;

