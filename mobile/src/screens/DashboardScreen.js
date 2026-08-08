import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, ScrollView, FlatList,
    TouchableOpacity, ActivityIndicator, Dimensions, RefreshControl, Image, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconButton, useTheme, Surface, ProgressBar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { useGetAllSubjectsQuery, useGetCarouselsQuery } from '../redux/apis/contentApi';
import { useGetUserActivityQuery, useUpdateFcmTokenMutation, useTriggerStreakReminderMutation } from '../redux/apis/userApi';
import { setupNotifications } from '../utils/notificationHelper';
import { useGetRoadmapQuery } from '../redux/apis/plannerApi';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const user = useSelector((state) => state.auth?.user);

    const { data: subjectsData, isLoading, refetch: refetchSubjects } = useGetAllSubjectsQuery();
    const { data: carouselApiData, refetch: refetchCarousels } = useGetCarouselsQuery();
    const { data: activityData, refetch: refetchActivity } = useGetUserActivityQuery();
    const freshUser = activityData?.data?.user;
    const isPaid = freshUser?.isPaid ?? user?.isPaid;

    const { data: roadmapData, refetch: refetchRoadmap } = useGetRoadmapQuery();

    const subjects = subjectsData?.data?.subjects || [];
    const stats = activityData?.data || {};
    const [refreshing, setRefreshing] = useState(false);
    const [activeSlide, setActiveSlide] = useState(0);
    const flatListRef = useRef(null);
    const dispatch = useDispatch();
    const [updateFcmToken] = useUpdateFcmTokenMutation();
    const [triggerStreakReminder] = useTriggerStreakReminderMutation();
    const [streakModalVisible, setStreakModalVisible] = useState(false);

    const defaultCarousel = [
        {
            id: 'streak',
            title: 'Daily Streak',
            value: `${stats.user?.streak ?? user?.streak ?? 0} Days`,
            subtitle: 'Solve 10 Qs daily! 🔥',
            buttonText: 'View History',
            colors: ['#FF5F6D', '#FFC371'],
            icon: 'fire-circle',
            target: 'Attendance',
            buttonTarget: 'MyActivity',
        },
        {
            id: 'mock',
            title: 'Mock Arena',
            value: 'Practice Exams',
            subtitle: 'Challenge your knowledge.',
            buttonText: 'Take Test',
            colors: ['#2193b0', '#6dd5ed'],
            icon: 'medal-outline',
            target: 'Tests',
            buttonTarget: 'Tests',
        },
        {
            id: 'planner',
            title: 'Study Planner',
            value: 'Your Roadmap',
            subtitle: 'Track your syllabus progress.',
            buttonText: 'View Planner',
            colors: ['#11998e', '#38ef7d'],
            icon: 'calendar-check',
            target: 'Planner',
            buttonTarget: 'StudyPlanner',
        },
        {
            id: 'chill',
            title: 'Need a Break?',
            value: 'Chill Corner',
            subtitle: 'Fresh memes just for you! 😎',
            buttonText: 'See Memes',
            colors: ['#8E2DE2', '#4A00E0'],
            icon: 'coffee',
            target: 'Memes',
            buttonTarget: 'Memes',
        },
        {
            id: 'premium',
            title: isPaid ? 'Premium Active' : 'Unlock More',
            value: 'Scholar Plus',
            subtitle: isPaid ? 'Unlimited access unlocked 🚀' : 'Get 50+ chapters now 🚀',
            buttonText: isPaid ? 'View Status' : 'Upgrade',
            colors: isPaid ? ['#10B981', '#059669'] : ['#FACC15', '#EAB308'],
            icon: 'crown',
            target: 'Subscription',
            buttonTarget: 'Subscription',
        }
    ];

    const apiCarousels = carouselApiData?.data?.carousels?.map(c => ({
        id: c._id,
        title: c.title,
        value: c.subtitle || '', // Using subtitle as value for consistency in layout
        subtitle: '', // or vice-versa
        buttonText: c.buttonText || 'View More',
        colors: c.colors || ['#6200ee', '#3700b3'],
        icon: null, // Custom icons are replaced by images
        image: c.image,
        target: c.target,
        buttonTarget: c.target,
        api: true
    })) || [];

    const carouselData = [...apiCarousels, ...defaultCarousel];

    const resolveImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    useEffect(() => {
        let timer;
        if (carouselData.length > 0) {
            timer = setInterval(() => {
                let nextSlide = activeSlide + 1;
                if (nextSlide >= carouselData.length) {
                    nextSlide = 0;
                }
                if (flatListRef.current) {
                    flatListRef.current.scrollToOffset({
                        offset: nextSlide * width,
                        animated: true,
                    });
                    setActiveSlide(nextSlide);
                }
            }, 3000); // 3 seconds interval
        }
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [activeSlide, carouselData.length]);

    // Notification Sync & Streak Popup
    useEffect(() => {
        const initNotifications = async () => {
            try {
                const fcmToken = await setupNotifications();
                if (fcmToken) {
                    await updateFcmToken({ fcmToken }).unwrap();
                    // triggerStreakReminder().unwrap(); // Backend will handle frequency
                }
            } catch (err) {
                console.log('Dashboard Notif Sync Error:', err);
            }
        };

        if (user) {
            initNotifications();
            
            // Streak Reward/Motivation - Check if they haven't completed today's practice
            const currentStreak = stats.user?.streak ?? user?.streak;
            const hasCompletedToday = stats.user?.dailyPracticeDone; // Assuming this field exists in your activity data
            
            if (currentStreak >= 0 && !hasCompletedToday) {
                // Delay slightly for better UX after login
                setTimeout(() => {
                    setStreakModalVisible(true);
                }, 1500);
            }
        }
    }, []); // Run once on mount

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([refetchSubjects(), refetchActivity(), refetchRoadmap?.(), refetchCarousels()]);
        setRefreshing(false);
    };

    const renderCarouselItem = ({ item, index }) => (
        <Animated.View entering={FadeInRight.delay(index * 200)} style={{ width, alignItems: 'center' }}>
            <TouchableOpacity
                activeOpacity={0.9}
                style={styles.carouselSlide}
                onPress={() => {
                    if (item.target === 'Attendance') navigation.navigate('Attendance');
                    else if (item.target === 'MyActivity') navigation.navigate('MyActivity');
                    else if (item.target === 'Subscription') navigation.navigate('Subscription');
                    else if (item.target === 'Memes') navigation.navigate('Memes');
                    else if (item.target === 'StudyPlanner') navigation.navigate('StudyPlanner');
                    else if (item.target === 'Tests') navigation.navigate('MainTabs', { screen: 'Tests' });
                    else if (item.api) navigation.navigate(item.target);
                    else navigation.navigate('MainTabs', { screen: item.target });
                }}
            >
                <LinearGradient colors={item.colors} style={styles.slideGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    {item.image && (
                        <Image source={{ uri: resolveImageUrl(item.image) }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
                    )}
                    {/* Dark overlay specifically if image exists, for readability */}
                    {item.image && (
                        <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />
                    )}

                    <View style={styles.slideContent}>
                        <View style={{ flex: 1, justifyContent: 'space-between' }}>
                            <View>
                                <Text style={styles.slideTitle}>{item.title}</Text>
                                <Text style={styles.slideValue} numberOfLines={2}>{item.value}</Text>
                                {item.subtitle ? <Text style={styles.slideSubtitle}>{item.subtitle}</Text> : null}
                            </View>
                            <TouchableOpacity
                                style={styles.slideButton}
                                onPress={() => {
                                    if (item.buttonTarget === 'Attendance') navigation.navigate('Attendance');
                                    else if (item.buttonTarget === 'MyActivity') navigation.navigate('MyActivity');
                                    else if (item.buttonTarget === 'Subscription') navigation.navigate('Subscription');
                                    else if (item.buttonTarget === 'Memes') navigation.navigate('Memes');
                                    else if (item.buttonTarget === 'StudyPlanner') navigation.navigate('StudyPlanner');
                                    else if (item.buttonTarget === 'Tests') navigation.navigate('MainTabs', { screen: 'Tests' });
                                    else if (item.api) navigation.navigate(item.buttonTarget);
                                    else navigation.navigate('MainTabs', { screen: item.buttonTarget });
                                }}
                            >
                                <Text style={[styles.slideButtonText, { color: isPaid && item.id === 'premium' ? item.colors[0] : '#000' }]}>{item.buttonText}</Text>
                                <IconButton icon="arrow-right" size={16} iconColor={isPaid && item.id === 'premium' ? item.colors[0] : '#000'} style={{ margin: 0 }} />
                            </TouchableOpacity>
                        </View>
                    </View>
                    {item.icon && <IconButton icon={item.icon} size={120} iconColor="rgba(255,255,255,0.15)" style={styles.bgIcon} />}
                </LinearGradient>
            </TouchableOpacity>
        </Animated.View>
    );

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <StatusBar style={C.statusBar === 'light-content' ? 'light' : 'dark'} />
            <BrandHeader
                title={`Hi, ${user?.name?.split(' ')[0] || 'Student'}`}
                subtitle="Ready for today's goals?"
                streak={stats.user?.streak ?? user?.streak}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* Section Header */}
                <View style={[styles.sectionHeader, { marginTop: 10, marginBottom: -10 }]}>
                    <Text style={[styles.sectionTitle, { color: C.textPrimary, fontSize: 18 }]}>Featured for You</Text>
                </View>

                {/* Carousel */}
                <View style={styles.carouselWrapper}>
                    <FlatList
                        ref={flatListRef}
                        data={carouselData}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onMomentumScrollEnd={(e) => setActiveSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
                        onScrollBeginDrag={() => { /* User interaction stops auto-scroll temporarily, handled by intervals if complex, but the interval will continue after 3s */ }}
                        renderItem={renderCarouselItem}
                        keyExtractor={(item) => item.id}
                    />
                    <View style={styles.dotContainer}>
                        {carouselData.map((_, i) => (
                            <View key={i} style={[styles.dot, { backgroundColor: C.border }, activeSlide === i && [styles.activeDot, { backgroundColor: C.primary }]]} />
                        ))}
                    </View>
                </View>

                {/* Upgrade Banner for Unpaid Users */}
                {!isPaid && (
                    <Animated.View entering={FadeInDown.delay(400)} style={styles.upgradeBannerWrapper}>
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => navigation.navigate('Subscription')}
                        >
                            <LinearGradient
                                colors={['#4F46E5', '#7C3AED']}
                                style={styles.upgradeBanner}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                            >
                                <Surface style={styles.upgradeIconBox} elevation={4}>
                                    <IconButton icon="crown" iconColor="#FACC15" size={24} />
                                </Surface>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.upgradeTitle}>GO PLATINUM</Text>
                                    <Text style={styles.upgradeSubtitle}>Unlock all 50+ chapters & materials</Text>
                                </View>
                                <View style={styles.upgradeBadge}>
                                    <Text style={styles.upgradeBadgeText}>UPGRADE</Text>
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {/* Section Header */}
                <View style={styles.sectionHeader}>
                    <View>
                        <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Subject Wise Coverage</Text>
                    </View>
                </View>

                {/* Subject Grid */}
                <View style={styles.grid}>
                    {isLoading ? (
                        <ActivityIndicator style={{ marginTop: 50 }} color={C.primary} />
                    ) : (
                        subjects.map((item, index) => (
                            <Animated.View
                                key={item._id}
                                entering={FadeInDown.delay(index * 100).springify()}
                                style={styles.gridItem}
                            >
                                <TouchableOpacity
                                    activeOpacity={0.9}
                                    onPress={() => navigation.navigate('StudentChapters', { subjectId: item._id, subjectName: item.name })}
                                >
                                    <Surface style={[styles.subjectCard, { backgroundColor: C.card }]} elevation={2}>
                                        <View style={[styles.iconBox, { backgroundColor: C.iconBg }]}>
                                            <IconButton icon="book-open-variant" iconColor={C.primary} size={24} />
                                        </View>
                                        <Text style={[styles.subjectTitle, { color: C.textPrimary }]} numberOfLines={1}>
                                            {item.name}
                                        </Text>
                                        <Text style={[styles.subjectMeta, { color: C.textMuted }]}>
                                            {item.chapterCount || 0} Chapters
                                        </Text>
                                        <View style={styles.progressContainer}>
                                            <ProgressBar
                                                progress={(item.completedChapters || 0) / (item.chapterCount || 1)}
                                                color={C.primary}
                                                style={[styles.progressBar, { backgroundColor: C.border }]}
                                            />
                                            <Text style={[styles.progressText, { color: C.textSecondary }]}>
                                                {Math.round(((item.completedChapters || 0) / (item.chapterCount || 1)) * 100)}%
                                            </Text>
                                        </View>
                                    </Surface>
                                </TouchableOpacity>
                            </Animated.View>
                        ))
                    )}
                </View>
            </ScrollView>

            {/* Premium Streak Motivation Modal */}
            {streakModalVisible && (
                <View style={styles.modalOverlay}>
                    <Animated.View entering={FadeInDown.springify()} style={[styles.modalContent, { backgroundColor: C.surface }]}>
                        <LinearGradient colors={['#FF5F6D', '#FFC371']} style={styles.modalHeader}>
                            <MaterialCommunityIcons name="fire" size={60} color="#fff" />
                        </LinearGradient>
                        
                        <View style={styles.modalBody}>
                            <Text style={[styles.modalTitle, { color: C.onSurface }]}>Don't Break Your Streak!</Text>
                            <Text style={[styles.modalStreakCount, { color: '#FF5F6D' }]}>
                                {stats.user?.streak ?? user?.streak ?? 0} Days 🔥
                            </Text>
                            <Text style={[styles.modalMessage, { color: C.onSurfaceVariant }]}>
                                You're doing great! Solve your 10 Daily Questions now to maintain your peak performance and keep your streak alive.
                            </Text>
                            
                            <TouchableOpacity 
                                style={[styles.modalActionBtn, { backgroundColor: C.primary }]}
                                onPress={() => {
                                    setStreakModalVisible(false);
                                    navigation.navigate('Attendance');
                                }}
                            >
                                <Text style={styles.modalActionBtnText}>START DAILY QUESTIONS</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity 
                                style={styles.modalCloseBtn}
                                onPress={() => setStreakModalVisible(false)}
                            >
                                <Text style={[styles.modalCloseBtnText, { color: C.onSurfaceVariant }]}>Maybe Later</Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },

    // Carousel
    carouselWrapper: { marginTop: 20 },
    carouselSlide: { width: width - 40, borderRadius: 24, overflow: 'hidden', height: 180 },
    slideGradient: { flex: 1, padding: 25 },
    slideContent: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 2 },
    slideTitle: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
    slideValue: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 2 },
    slideSubtitle: { color: '#fff', opacity: 0.9, fontSize: 14, marginTop: 4 },
    slideButton: {
        backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8,
        borderRadius: 12, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    },
    slideButtonText: { fontWeight: '800', fontSize: 13 },
    slideImage: { width: 100, height: 100, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.2)' },
    bgIcon: { position: 'absolute', right: -30, bottom: -30 },

    dotContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 15 },
    dot: { width: 6, height: 6, borderRadius: 3, marginHorizontal: 4 },
    activeDot: { width: 20, borderRadius: 3 },

    // Section header
    sectionHeader: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'flex-end', marginTop: 32, paddingHorizontal: 20,
    },
    sectionTitle: { fontSize: 22, fontWeight: '900' },
    sectionSub: { fontSize: 13, marginTop: 2 },


    // Grid
    grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, justifyContent: 'space-between' },
    gridItem: { width: '48%', marginBottom: 14 },
    subjectCard: { borderRadius: 22, padding: 16, alignItems: 'flex-start' },
    iconBox: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    subjectTitle: { fontSize: 15, fontWeight: '800' },
    subjectMeta: { fontSize: 12, marginTop: 2, fontWeight: '600' },
    progressContainer: { width: '100%', marginTop: 14 },
    progressBar: { height: 6, borderRadius: 3 },
    progressText: { fontSize: 10, fontWeight: '800', textAlign: 'right', marginTop: 4 },
    // Upgrade Banner
    upgradeBannerWrapper: { paddingHorizontal: 20, marginTop: 20 },
    upgradeBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 20,
        elevation: 8,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    upgradeIconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    upgradeTitle: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 1 },
    upgradeSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2, fontWeight: '600' },
    upgradeBadge: {
        backgroundColor: '#FACC15',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    upgradeBadgeText: { color: '#000', fontWeight: '900', fontSize: 10 },

    // Custom Modal Styles
    modalOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    modalContent: {
        width: width * 0.85,
        borderRadius: 30,
        overflow: 'hidden',
        elevation: 20,
    },
    modalHeader: {
        height: 140,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBody: {
        padding: 24,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '900',
        textAlign: 'center',
    },
    modalStreakCount: {
        fontSize: 28,
        fontWeight: '900',
        marginVertical: 10,
    },
    modalMessage: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 25,
        fontWeight: '500',
    },
    modalActionBtn: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 15,
        alignItems: 'center',
        marginBottom: 12,
    },
    modalActionBtnText: {
        color: '#fff',
        fontWeight: '900',
        fontSize: 14,
        letterSpacing: 0.5,
    },
    modalCloseBtn: {
        paddingVertical: 10,
    },
    modalCloseBtnText: {
        fontSize: 13,
        fontWeight: '700',
    }
});

export default DashboardScreen;