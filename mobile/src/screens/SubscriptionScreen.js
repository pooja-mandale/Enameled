import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Dimensions, Platform } from 'react-native';
import { Text, Button, Surface, IconButton, useTheme, Card, Portal, Modal, Divider } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useDispatch, useSelector } from 'react-redux';
import { setCredentials } from '../redux/slices/authSlice';
import { store } from '../redux/store';
import { useCreateOrderMutation, useVerifyPaymentMutation } from '../redux/apis/paymentApi';
import { contentApi } from '../redux/apis/contentApi';
import { useGetUserActivityQuery } from '../redux/apis/userApi';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, FadeInUp, ZoomIn, Layout } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const SubscriptionScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const dispatch = useDispatch();
    const authUser = useSelector((state) => state.auth?.user);
    
    const { data: activityData, isLoading: activityLoading } = useGetUserActivityQuery(undefined, {
        refetchOnMountOrArgChange: true
    });

    const user = activityData?.data?.user || authUser;
    const isPremium = user?.isPaid === true;

    const handleGoBack = () => {
        if (navigation && navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate('MainTabs');
        }
    };

    const [createOrder, { isLoading: isOrdering }] = useCreateOrderMutation();
    const [verifyPayment, { isLoading: isVerifying }] = useVerifyPaymentMutation();

    const [selectedPlan, setSelectedPlan] = useState(null);
    const [methodModalVisible, setMethodModalVisible] = useState(false);
    const [successVisible, setSuccessVisible] = useState(false);

    const plans = [
        { 
            id: '1_month', 
            name: 'Monthly Explorer', 
            duration: '1 Month', 
            price: 149, 
            originalPrice: 249, 
            icon: 'calendar-month', 
            desc: 'Flexible monthly access' 
        },
        { 
            id: '3_months', 
            name: 'Quarterly Pass', 
            duration: '3 Months', 
            price: 349, 
            originalPrice: 499, 
            icon: 'calendar-range', 
            popular: true, 
            desc: 'Best for consistent prep',
            savings: '₹150 off'
        },
        { 
            id: '6_months', 
            name: 'Strategic Semester', 
            duration: '6 Months', 
            price: 699, 
            originalPrice: 999, 
            icon: 'calendar-clock', 
            desc: 'Master the entire syllabus',
            savings: '₹300 off'
        },
        { 
            id: '1_year', 
            name: 'Ultimate Scholar', 
            duration: '1 Year', 
            price: 1199, 
            originalPrice: 1999, 
            icon: 'shield-crown', 
            desc: 'Maximum value & results',
            savings: '₹800 off'
        },
    ];

    const handlePurchase = async (method) => {
        try {
            if (!selectedPlan) return;
            setMethodModalVisible(false);

            const order = await createOrder({
                planId: selectedPlan.id,
                amount: selectedPlan.price,
                duration: selectedPlan.duration
            }).unwrap();

            Alert.alert(
                `Pay with ${method}`,
                `Complete payment for order: ${order.data.orderId}`,
                [
                    { text: "Cancel", style: 'cancel' },
                    {
                        text: "Confirm Success",
                        onPress: async () => {
                            const result = await verifyPayment({
                                orderId: order.data.orderId,
                                paymentMethod: method,
                                planId: selectedPlan.id
                            }).unwrap();

                            const token = store.getState().auth.token;
                            dispatch(setCredentials({
                                user: result.data.user,
                                token: token
                            }));

                            dispatch(contentApi.util.invalidateTags(['Subject', 'Chapter', 'Material']));
                            setSuccessVisible(true);

                            setTimeout(() => {
                                setSuccessVisible(false);
                                navigation.goBack();
                            }, 3000);
                        }
                    }
                ]
            );
        } catch (err) {
            Alert.alert("Error", "Failed to initiate payment. Please try again.");
        }
    };

    const benefits = [
        { title: 'Full Access', desc: 'Complete access to all chapters', icon: 'lock-open' },
        { title: '45k+ MCQs', desc: 'Extensive MCQs & Complete PYQs', icon: 'database' },
        { title: 'Premium Notes', desc: 'Digital notes with quality diagrams', icon: 'file-document-edit' },
        { title: 'Test Series', desc: 'Chapter-wise & Custom Unit Tests', icon: 'clipboard-list' },
        { title: '24/7 Support', desc: 'Dedicated support and counseling', icon: 'headset' },
        { title: 'Target NEET', desc: 'Practice Smart. Revise Fast.', icon: 'target' },
    ];

    if (isPremium) {
        return (
            <View style={[styles.premiumMain, { backgroundColor: C.background }]}>
                <StatusBar style={theme.dark ? "light" : "dark"} />
                <LinearGradient colors={theme.dark ? ['#0F172A', '#1E293B'] : ['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
                
                {/* Visual Flair */}
                <View style={[styles.glowCircle, { top: -100, right: -50, backgroundColor: '#FFD700' }]} />
                <View style={[styles.glowCircle, { bottom: -100, left: -50, backgroundColor: '#4F46E5' }]} />

                <View style={styles.transparentHeader}>
                    <TouchableOpacity onPress={handleGoBack} style={[styles.headerBtn, { backgroundColor: C.surface }]}>
                        <IconButton icon="arrow-left" iconColor={C.textPrimary} size={24} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitleDark, { color: C.textPrimary }]}>MY SUBSCRIPTION</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <Animated.View entering={ZoomIn.duration(800)} style={styles.premiumBadgeContainer}>
                        <Surface style={styles.platinumSurface} elevation={10}>
                            <LinearGradient colors={['#FFDF00', '#D4AF37', '#B8860B']} style={styles.platinumGradient}>
                                <IconButton icon="crown" iconColor="#FFF" size={60} />
                            </LinearGradient>
                        </Surface>
                        <Text style={styles.activeLabel}>PLATINUM ACTIVE</Text>
                    </Animated.View>

                    <Animated.View entering={FadeInDown.delay(200)} style={[styles.thankYouCard, { backgroundColor: C.surface }]}>
                        <Text style={[styles.thankYouTitle, { color: C.textPrimary }]}>Welcome to the VIP Club! 🎉</Text>
                        <Text style={[styles.thankYouSubtitle, { color: C.textSecondary }]}>
                            Your learning journey is now powered by premium tools. Unlimited access is fully unlocked.
                        </Text>
                    </Animated.View>

                    <Animated.View entering={FadeInDown.delay(400)} style={styles.perksList}>
                        <Text style={[styles.perksHeader, { color: C.textMuted }]}>YOUR ACTIVE PERKS</Text>
                        {benefits.map((perk, i) => (
                            <Surface key={i} style={[styles.perkItem, { backgroundColor: C.surface }]} elevation={1}>
                                <View style={[styles.perkIconBox, { backgroundColor: theme.dark ? '#2D2D1A' : '#FFFAE6' }]}>
                                    <IconButton icon={perk.icon} iconColor="#D4AF37" size={20} />
                                </View>
                                <View>
                                    <Text style={[styles.perkTitle, { color: C.textPrimary }]}>{perk.title}</Text>
                                    <Text style={[styles.perkDesc, { color: C.textSecondary }]}>{perk.desc}</Text>
                                </View>
                                <IconButton icon="check-circle" iconColor="#22C55E" size={20} style={{ marginLeft: 'auto' }} />
                            </Surface>
                        ))}
                    </Animated.View>

                    <Button 
                        mode="contained" 
                        onPress={handleGoBack} 
                        style={styles.continueBtn}
                        contentStyle={{ height: 55 }}
                        labelStyle={{ fontWeight: '900', fontSize: 16 }}
                    >
                        CONTINUE LEARNING
                    </Button>
                    <View style={{ height: 50 }} />
                </ScrollView>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <StatusBar style={theme.dark ? "light" : "dark"} />
            <LinearGradient colors={theme.dark ? ['#0F172A', '#1E293B'] : ['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
            
            <View style={styles.topHeader}>
                <TouchableOpacity onPress={handleGoBack} style={[styles.headerBtnLight, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }]}>
                    <IconButton icon="close" iconColor={theme.dark ? "#FFF" : C.textPrimary} size={24} />
                </TouchableOpacity>
                <Text style={[styles.headerTitleLight, { color: theme.dark ? '#FFF' : C.textPrimary }]}>PREMIUM</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Hero Section */}
                <Animated.View entering={FadeInUp.duration(800).springify()} style={styles.hero}>
                    <Surface style={styles.crownIconOverlay} elevation={20}>
                        <LinearGradient colors={['#FACC15', '#EAB308']} style={styles.heroCrownGradient}>
                            <IconButton icon="crown" iconColor="#FFF" size={50} />
                        </LinearGradient>
                    </Surface>
                    <Text style={[styles.heroTitle, { color: theme.dark ? '#FFF' : C.textPrimary }]}>Level Up Your Prep</Text>
                    <Text style={[styles.heroSubtitle, { color: theme.dark ? '#94A3B8' : C.textSecondary }]}>Unlock all features and study without limits</Text>
                </Animated.View>

                {/* Benefits Glassmorphism */}
                <View style={styles.benefitsRow}>
                    {benefits.map((item, i) => (
                        <Animated.View key={i} entering={FadeInDown.delay(300 + i * 100)} style={styles.benefitMiniCard}>
                            <IconButton icon={item.icon} iconColor="#EAB308" size={24} style={{ margin: 0 }} />
                            <Text style={[styles.benefitMiniTitle, { color: theme.dark ? '#FFF' : C.textPrimary }]}>{item.title}</Text>
                        </Animated.View>
                    ))}
                </View>

                {/* Plans Selection */}
                <View style={styles.planSection}>
                    <Text style={[styles.sectionHeading, { color: theme.dark ? '#FFF' : C.textPrimary }]}>Choose Your Success Path</Text>
                    
                    <View style={[styles.noteBox, { backgroundColor: theme.dark ? 'rgba(234, 179, 8, 0.1)' : '#FEFCE8', borderColor: theme.dark ? 'rgba(234, 179, 8, 0.2)' : '#FEF08A' }]}>
                        <IconButton icon="information-variant" size={18} iconColor="#EAB308" style={{ margin: 0 }} />
                        <Text style={[styles.noteText, { color: theme.dark ? '#EAB308' : '#854D0E' }]}>Note: Apk premium will be on monthly basis</Text>
                    </View>
                    {plans.map((item, index) => {
                        const isSelected = selectedPlan?.id === item.id;
                        return (
                            <Animated.View 
                                key={item.id} 
                                entering={FadeInDown.delay(500 + index * 100)} 
                                layout={Layout.springify()}
                                style={styles.planCardWrapper}
                            >
                                <TouchableOpacity
                                    activeOpacity={0.9}
                                    onPress={() => setSelectedPlan(item)}
                                    style={[
                                        styles.planCard,
                                        { backgroundColor: theme.dark ? 'rgba(51, 65, 85, 0.4)' : '#FFF', borderColor: theme.dark ? 'rgba(255, 255, 255, 0.05)' : '#E2E8F0' },
                                        isSelected && styles.selectedPlanCard
                                    ]}
                                >
                                    {item.popular && (
                                        <LinearGradient colors={['#FF9800', '#F57C00']} style={styles.popularTag}>
                                            <Text style={styles.popularText}>POPULAR CHOICE</Text>
                                        </LinearGradient>
                                    )}
                                    
                                    <View style={[styles.planIconWrapper, { backgroundColor: theme.dark ? 'rgba(255, 255, 255, 0.05)' : '#F8FAFC' }]}>
                                        <IconButton 
                                            icon={item.icon} 
                                            iconColor={isSelected ? "#FFF" : "#EAB308"} 
                                            size={28} 
                                        />
                                    </View>

                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.planNameLabel, { color: theme.dark ? '#E2E8F0' : C.textPrimary }, isSelected && { color: '#FFF' }]}>{item.name}</Text>
                                        <Text style={[styles.planPeriodLabel, { color: theme.dark ? '#94A3B8' : C.textSecondary }, isSelected && { color: '#CBD5E1' }]}>{item.duration} Access</Text>
                                        {item.savings && <Text style={styles.savingsLabel}>{item.savings}</Text>}
                                    </View>

                                    <View style={{ alignItems: 'flex-end' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                                            <Text style={[styles.currLabel, isSelected && { color: '#FFF' }]}>₹</Text>
                                            <Text style={[styles.mainPriceLabel, { color: theme.dark ? '#FFF' : C.textPrimary }, isSelected && { color: '#FFF' }]}>{item.price}</Text>
                                        </View>
                                        <Text style={[styles.oldPriceLabel, { color: theme.dark ? '#64748B' : C.textMuted }, isSelected && { color: 'rgba(255,255,255,0.6)' }]}>₹{item.originalPrice}</Text>
                                    </View>
                                </TouchableOpacity>
                            </Animated.View>
                        );
                    })}
                </View>

                {/* Features Deep Dive */}
                <Surface style={[styles.deepDive, { backgroundColor: theme.dark ? 'rgba(255, 255, 255, 0.03)' : C.surfaceVariant }]} elevation={0}>
                    <Text style={[styles.diveTitle, { color: theme.dark ? '#94A3B8' : C.textSecondary }]}>Why Students Love Platinum</Text>
                    <View style={styles.diveGrid}>
                        <View style={styles.diveItem}>
                            <IconButton icon="rocket-outline" iconColor="#EAB308" size={30} />
                            <Text style={[styles.diveLabel, { color: theme.dark ? '#FFF' : C.textPrimary }]}>2x Score Boost</Text>
                        </View>
                        <Divider style={[styles.vDivider, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.1)' : C.outlineVariant }]} />
                        <View style={styles.diveItem}>
                            <IconButton icon="infinity" iconColor="#EAB308" size={30} />
                            <Text style={[styles.diveLabel, { color: theme.dark ? '#FFF' : C.textPrimary }]}>No Restrictions</Text>
                        </View>
                        <Divider style={[styles.vDivider, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.1)' : C.outlineVariant }]} />
                        <View style={styles.diveItem}>
                            <IconButton icon="account-tie-voice" iconColor="#EAB308" size={30} />
                            <Text style={[styles.diveLabel, { color: theme.dark ? '#FFF' : C.textPrimary }]}>Priority Help</Text>
                        </View>
                    </View>
                </Surface>

                <View style={{ height: 120 }} />
                <BrandHeader invisible />
            </ScrollView>

            {/* Sticky Buy Button */}
            <View style={[styles.footerAction, { backgroundColor: theme.dark ? '#1E293B' : C.surface, borderTopColor: theme.dark ? 'rgba(255,255,255,0.1)' : C.outlineVariant }]}>
                <TouchableOpacity
                    onPress={() => {
                        if (!selectedPlan) {
                            Alert.alert("Select a Plan", "Please choose a subscription plan to get started.");
                            return;
                        }
                        setMethodModalVisible(true);
                    }}
                    disabled={isOrdering || isVerifying}
                    activeOpacity={0.9}
                >
                    <LinearGradient
                        colors={['#007BFF', '#0056b3']}
                        style={styles.stickyBtn}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        {isOrdering || isVerifying ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={[styles.stickyBtnLabel, { color: '#FFF' }]}>ACTIVATE SELECTION</Text>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
                <Text style={[styles.secureText, { color: C.textMuted }]}>🔒 All payments are safe & encrypted</Text>
            </View>

            {/* Payment Methods Modal */}
            <Portal>
                <Modal visible={methodModalVisible} onDismiss={() => setMethodModalVisible(false)} contentContainerStyle={[styles.paymentModal, { backgroundColor: C.surface }]}>
                    <Text style={[styles.payModalTitle, { color: C.textPrimary }]}>Complete Payment</Text>
                    <View style={styles.payOptionList}>
                        {[
                            { id: 'gpay', name: 'Google Pay', icon: 'google', color: '#4285F4' },
                            { id: 'phonepe', name: 'PhonePe', icon: 'phone', color: '#5f259f' },
                            { id: 'paytm', name: 'Paytm', icon: 'wallet', color: '#00BAF2' },
                            { id: 'card', name: 'Card / NetBanking', icon: 'credit-card', color: theme.dark ? '#CCC' : '#333' }
                        ].map((m) => (
                            <TouchableOpacity key={m.id} style={[styles.payMethodBtn, { backgroundColor: theme.dark ? '#242837' : '#F8FAFC' }]} onPress={() => handlePurchase(m.name)}>
                                <Surface style={[styles.payMethodIcon, { backgroundColor: m.color+'15' }]} elevation={0}>
                                    <IconButton icon={m.icon} iconColor={m.color} size={24} />
                                </Surface>
                                <Text style={[styles.payMethodName, { color: C.textPrimary }]}>{m.name}</Text>
                                <IconButton icon="chevron-right" iconColor={C.textMuted} size={20} />
                            </TouchableOpacity>
                        ))}
                    </View>
                </Modal>

                <Modal visible={successVisible} dismissable={false} contentContainerStyle={styles.successModal}>
                    <LinearGradient colors={['#10B981', '#059669']} style={styles.successGradiator}>
                        <Animated.View entering={ZoomIn.duration(500)}>
                            <Surface style={styles.successHalo} elevation={10}>
                                <IconButton icon="check-decagram" iconColor="#FFF" size={100} />
                            </Surface>
                        </Animated.View>
                        <Text style={styles.congratsText}>Subscription Active!</Text>
                        <Text style={styles.congratsSub}>Welcome to Enamaled Platinum Scholar. Enjoy your elite tools.</Text>
                        <ActivityIndicator color="#FFF" style={{ marginTop: 40 }} />
                    </LinearGradient>
                </Modal>
            </Portal>
        </View>
    );
};

const BrandHeader = ({ invisible }) => invisible ? null : null; // Fallback or utility

const styles = StyleSheet.create({
    container: { flex: 1 },
    topHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 15,
        zIndex: 10,
    },
    headerBtnLight: { borderRadius: 12 },
    headerTitleLight: { fontWeight: '900', letterSpacing: 2, fontSize: 16 },

    hero: { alignItems: 'center', marginTop: 30, paddingHorizontal: 40 },
    crownIconOverlay: { width: 100, height: 100, borderRadius: 50, overflow: 'hidden', marginBottom: 20 },
    heroCrownGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    heroTitle: { fontSize: 28, fontWeight: '900', textAlign: 'center' },
    heroSubtitle: { fontSize: 15, textAlign: 'center', marginTop: 10, lineHeight: 22 },

    benefitsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        marginTop: 30,
        paddingHorizontal: 10,
        gap: 15
    },
    benefitMiniCard: { alignItems: 'center', width: width / 3.8 },
    benefitMiniTitle: { fontSize: 10, fontWeight: '700', marginTop: 5, textAlign: 'center' },

    planSection: { marginTop: 40, paddingHorizontal: 20 },
    sectionHeading: { fontSize: 18, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
    noteBox: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        paddingVertical: 8, 
        paddingHorizontal: 12, 
        borderRadius: 12, 
        marginBottom: 20,
        borderWidth: 1,
    },
    noteText: { fontSize: 12, fontWeight: '700', flex: 1 },
    planCardWrapper: { marginBottom: 16 },
    planCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
    },
    selectedPlanCard: {
        backgroundColor: '#4F46E5',
        borderColor: '#818CF8',
        borderWidth: 2,
    },
    popularTag: {
        position: 'absolute',
        top: -10,
        right: 20,
        paddingHorizontal: 10,
        paddingVertical: 2,
        borderRadius: 8,
        zIndex: 10,
    },
    popularText: { color: '#FFF', fontSize: 9, fontWeight: '900' },
    planIconWrapper: {
        width: 54,
        height: 54,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    planNameLabel: { fontSize: 16, fontWeight: '800' },
    planPeriodLabel: { fontSize: 12, marginTop: 2 },
    savingsLabel: { color: '#10B981', fontSize: 10, fontWeight: '900', marginTop: 4 },
    currLabel: { color: '#EAB308', fontSize: 14, fontWeight: '800', marginRight: 2, marginTop: 4 },
    mainPriceLabel: { fontSize: 24, fontWeight: '900' },
    oldPriceLabel: { fontSize: 12, textDecorationLine: 'line-through', fontWeight: '700' },

    deepDive: {
        margin: 20,
        padding: 24,
        borderRadius: 30,
        alignItems: 'center',
    },
    diveTitle: { fontSize: 14, fontWeight: '800', marginBottom: 20 },
    diveGrid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' },
    diveItem: { alignItems: 'center', flex: 1 },
    diveLabel: { fontSize: 11, fontWeight: '700', marginTop: 5 },
    vDivider: { width: 1, height: 40 },

    footerAction: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
        borderTopWidth: 1,
        zIndex: 100,
    },
    stickyBtn: {
        height: 60,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 10,
    },
    stickyBtnLabel: { fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
    secureText: { textAlign: 'center', fontSize: 10, marginTop: 10, fontWeight: '600' },

    // Modals
    paymentModal: { margin: 20, padding: 30, borderRadius: 36 },
    payModalTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center', marginBottom: 30 },
    payOptionList: { gap: 15 },
    payMethodBtn: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 20 },
    payMethodIcon: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    payMethodName: { flex: 1, fontSize: 16, fontWeight: '800', marginLeft: 15 },

    successModal: { flex: 1, margin: 0 },
    successGradiator: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    successHalo: { width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 40 },
    congratsText: { color: '#FFF', fontSize: 32, fontWeight: '900', textAlign: 'center' },
    congratsSub: { color: 'rgba(255,255,255,0.9)', fontSize: 18, textAlign: 'center', marginTop: 20, lineHeight: 28 },

    // Premium Active Styles
    premiumMain: { flex: 1 },
    glowCircle: { position: 'absolute', width: 250, height: 250, borderRadius: 125, opacity: 0.1 },
    transparentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingTop: 44, zIndex: 10 },
    headerBtn: { elevation: 2, borderRadius: 12 },
    headerTitleDark: { fontWeight: '900', fontSize: 14 },
    scrollContent: { paddingHorizontal: 24, paddingTop: 40 },
    premiumBadgeContainer: { alignItems: 'center', marginBottom: 30 },
    platinumSurface: { borderRadius: 60, padding: 5 },
    platinumGradient: { width: 120, height: 120, borderRadius: 60, justifyContent: 'center', alignItems: 'center' },
    activeLabel: { fontWeight: '900', fontSize: 18, color: '#D4AF37', marginTop: 20, letterSpacing: 2 },
    thankYouCard: { padding: 24, borderRadius: 24, marginBottom: 30, elevation: 2 },
    thankYouTitle: { fontSize: 20, fontWeight: '900' },
    thankYouSubtitle: { fontSize: 14, marginTop: 10, lineHeight: 22 },
    perksList: { gap: 12, marginBottom: 40 },
    perksHeader: { fontWeight: '900', fontSize: 12, letterSpacing: 1, marginBottom: 5 },
    perkItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16 },
    perkIconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    perkTitle: { fontWeight: '800', fontSize: 15 },
    perkDesc: { fontSize: 12, marginTop: 1 },
    continueBtn: { borderRadius: 18, elevation: 8, shadowColor: '#3B82F6', marginBottom: 40 },
});

export default SubscriptionScreen;
