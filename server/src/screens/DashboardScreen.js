import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, TouchableOpacity, ActivityIndicator, Image, Dimensions, Animated, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconButton, useTheme, Surface, ProgressBar } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { useGetAllSubjectsQuery } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';
import Sidebar from '../components/Sidebar';

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
    const theme = useTheme();
    const user = useSelector((state) => state.auth?.user);
    const { data: subjectsData, isLoading, refetch } = useGetAllSubjectsQuery();
    const subjects = subjectsData?.data?.subjects || [];
    const [refreshing, setRefreshing] = useState(false);
    const [isSidebarVisible, setIsSidebarVisible] = useState(false);

    // Calculate days to exam (Target: May 1st, 2026)
    const targetDate = new Date('2026-05-01');
    const today = new Date();
    const diffTime = Math.max(0, targetDate - today);
    const daysToExam = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    // Slider Logic
    const [activeIndex, setActiveIndex] = useState(0);
    const flatListRef = useRef(null);
    const scrollX = useRef(new Animated.Value(0)).current;

    const bannerItems = [
        { id: '1', title: 'New Mock Test Out!', desc: 'Module 3 is now live. Test your skills.', color: ['#007BFF', '#0056b3'], icon: 'trophy-outline', screen: 'Tests' },
        { id: '2', title: 'Go Premium today!', desc: 'Unlock all 50+ chapters and mock series.', color: ['#FF7A00', '#FF5500'], icon: 'crown', screen: 'Subscription' },
        { id: '3', title: 'Daily Practice Questions', desc: 'Maintain your streak and earn badges.', color: ['#28A745', '#218838'], icon: 'fire', screen: 'Attendance' },
    ];

    useEffect(() => {
        let interval = setInterval(() => {
            let nextIndex = activeIndex === bannerItems.length - 1 ? 0 : activeIndex + 1;
            setActiveIndex(nextIndex);
            flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
        }, 4000);
        return () => clearInterval(interval);
    }, [activeIndex]);

    const renderBanner = ({ item }) => (
        <Surface style={styles.bannerContainer}>
            <LinearGradient colors={item.color} style={styles.bannerGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <View style={styles.bannerContent}>
                    <View style={styles.bannerTextContainer}>
                        <Text style={styles.bannerTitle}>{item.title}</Text>
                        <Text style={styles.bannerDesc}>{item.desc}</Text>
                        <TouchableOpacity
                            style={styles.bannerButton}
                            onPress={() => item.screen && navigation.navigate(item.screen)}
                        >
                            <Text style={[styles.bannerButtonText, { color: item.color[0] }]}>Explore Now</Text>
                        </TouchableOpacity>
                    </View>
                    <IconButton icon={item.icon} iconColor="rgba(255,255,255,0.3)" size={80} style={styles.bannerIcon} />
                </View>
            </LinearGradient>
        </Surface>
    );

    const onScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: false }
    );

    return (
        <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
            <Sidebar
                visible={isSidebarVisible}
                onClose={() => setIsSidebarVisible(false)}
            />
            <BrandHeader
                title="Dashboard"
                subtitle="Learn Smart, Grow Fast"
                onMenuPress={() => setIsSidebarVisible(true)}
                streak={user?.streak}
                examDays={daysToExam}
                rightIcon="account-circle"
                onRightPress={() => navigation.navigate('Profile')}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />}
            >
                {/* Streak Display & Daily Challenge */}
                <View style={styles.streakCard}>
                    <LinearGradient colors={['#FF7A00', '#FFB300']} style={styles.streakGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                        <View style={styles.streakContent}>
                            <View>
                                <Text style={styles.streakTitle}>Daily Streak</Text>
                                <Text style={styles.streakValue}>{user?.streak || 0} Days 🔥</Text>
                            </View>
                            <TouchableOpacity
                                style={styles.challengeButton}
                                onPress={() => navigation.navigate('Attendance')}
                            >
                                <Text style={styles.challengeButtonText}>Solve Questions</Text>
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>
                </View>

                {/* Banner Slider */}
                <View style={styles.sliderSection}>
                    <FlatList
                        ref={flatListRef}
                        data={bannerItems}
                        renderItem={renderBanner}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={(item) => item.id}
                        onScroll={onScroll}
                        scrollEventThrottle={16}
                    />
                    <View style={styles.pagination}>
                        {bannerItems.map((_, i) => (
                            <View key={`banner-dot-${i}`} style={[styles.dot, { opacity: activeIndex === i ? 1 : 0.3 }]} />
                        ))}
                    </View>
                </View>

                {/* Subject Wise Coverage */}
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>Subject Wise Coverage</Text>
                    <TouchableOpacity>
                        <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>See All</Text>
                    </TouchableOpacity>
                </View>

                {isLoading ? (
                    <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 20 }} />
                ) : (
                    <View style={styles.subjectsGrid}>
                        {subjects.map((item, index) => {
                            const progress = (item.completedChapters || 0) / (item.chapterCount || 1);
                            const subjectKey = `dashboard-subject-${item._id || index}-${index}`;
                            return (
                                <TouchableOpacity
                                    key={subjectKey}
                                    style={[styles.subjectCard, { backgroundColor: theme.colors.surface }]}
                                    onPress={() => navigation.navigate('StudentVolumes', { subjectId: item._id, subjectName: item.name, subjectDescription: item.description })}
                                    activeOpacity={0.7}
                                >
                                    <View style={[styles.subjectIconBox, { backgroundColor: '#007BFF15' }]}>
                                        <IconButton icon="book-open-page-variant" iconColor="#007BFF" size={28} />
                                    </View>
                                    <Text style={[styles.subjectName, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.name}</Text>
                                    {item.description ? (
                                        <Text style={styles.subjectDesc} numberOfLines={2}>
                                            {item.description}
                                        </Text>
                                    ) : null}

                                    <View style={styles.progressSection}>
                                        {ProgressBar ? (
                                            <ProgressBar progress={progress} color={theme.colors.primary} style={styles.subjectProgress} />
                                        ) : (
                                            <View style={[styles.subjectProgress, { backgroundColor: theme.colors.primary + '20' }]} />
                                        )}
                                        <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
                                    </View>

                                    <View style={styles.cardFooter}>
                                        <Text style={styles.lessonCount}>{item.chapterCount || 0} Chapters</Text>
                                        <IconButton icon="arrow-right-circle" iconColor={theme.colors.primary} size={20} style={{ margin: 0 }} />
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingBottom: 15,
        paddingHorizontal: 20,
        backgroundColor: '#fff',
        elevation: 2,
    },
    logoRow: { flexDirection: 'row', alignItems: 'center' },
    logo: { width: 40, height: 40, borderRadius: 10 },
    logoText: { fontSize: 20, fontWeight: 'bold' },
    sloganText: { fontSize: 10, color: '#999', marginTop: -2 },
    headerIcons: { flexDirection: 'row', alignItems: 'center' },
    profileIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
        backgroundColor: '#fff'
    },
    sliderSection: { marginTop: 15 },
    bannerContainer: { width: width, paddingHorizontal: 20 },
    bannerGradient: { borderRadius: 25, height: 180, overflow: 'hidden' },
    bannerContent: { padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    bannerTextContainer: { flex: 1, zIndex: 1 },
    bannerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    bannerDesc: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 5, marginBottom: 15 },
    bannerButton: { backgroundColor: '#fff', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, alignSelf: 'flex-start' },
    bannerButtonText: { color: '#007BFF', fontWeight: 'bold', fontSize: 12 },
    bannerIcon: { position: 'absolute', right: -20, bottom: -20 },
    pagination: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#007BFF', marginHorizontal: 4 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 25, paddingHorizontal: 20 },
    sectionTitle: { fontSize: 20, fontWeight: 'bold' },
    subjectsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 15, marginTop: 15, justifyContent: 'space-between' },
    subjectCard: {
        width: '47%',
        borderRadius: 25,
        padding: 15,
        marginBottom: 15,
        elevation: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    subjectIconBox: {
        width: 50,
        height: 50,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    subjectName: { fontSize: 16, fontWeight: 'bold' },
    subjectDesc: { fontSize: 11, color: '#888', marginTop: 2 },
    progressSection: { marginTop: 10, marginBottom: 5 },
    subjectProgress: { height: 6, borderRadius: 3, backgroundColor: '#eee' },
    progressPercent: { fontSize: 10, color: '#888', marginTop: 4, textAlign: 'right', fontWeight: 'bold' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15 },
    lessonCount: { fontSize: 10, color: '#007BFF', fontWeight: 'bold' },
    streakCard: { marginHorizontal: 20, marginTop: 15, borderRadius: 20, overflow: 'hidden', elevation: 5 },
    streakGradient: { padding: 20 },
    streakContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    streakTitle: { color: '#fff', fontSize: 14, fontWeight: '500' },
    streakValue: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
    challengeButton: { backgroundColor: '#fff', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 15 },
    challengeButtonText: { color: '#FF7A00', fontWeight: 'bold', fontSize: 12 },
});

export default DashboardScreen;
