import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, StatusBar, Dimensions } from 'react-native';
import { Text, Button, Surface, IconButton, useTheme, Card, Portal, Modal, List } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useDispatch } from 'react-redux';
import BrandHeader from '../components/BrandHeader';
import { setCredentials } from '../redux/slices/authSlice';
import { store } from '../redux/store';
import { useCreateOrderMutation, useVerifyPaymentMutation } from '../redux/apis/paymentApi';
import { contentApi } from '../redux/apis/contentApi';

const SubscriptionScreen = ({ navigation }) => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const [createOrder, { isLoading: isOrdering }] = useCreateOrderMutation();
    const [verifyPayment, { isLoading: isVerifying }] = useVerifyPaymentMutation();

    const [methodModalVisible, setMethodModalVisible] = useState(false);
    const [successVisible, setSuccessVisible] = useState(false);
    const [selectedMethod, setSelectedMethod] = useState(null);

    const handlePurchase = async (method) => {
        try {
            setSelectedMethod(method);
            setMethodModalVisible(false);

            const order = await createOrder().unwrap();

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
                                paymentMethod: method
                            }).unwrap();

                            // Immediately update Redux state
                            const token = store.getState().auth.token;
                            dispatch(setCredentials({
                                user: result.data.user,
                                token: token
                            }));

                            // Manually invalidate content cache to unlock chapters immediately
                            dispatch(contentApi.util.invalidateTags(['Subject', 'Volume', 'Chapter', 'Material']));

                            // Show Success Screen
                            setSuccessVisible(true);

                            // Auto navigate after 3 seconds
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

    const paymentMethods = [
        { id: 'gpay', name: 'Google Pay', icon: 'google', color: '#4285F4' },
        { id: 'phonepe', name: 'PhonePe', icon: 'phone', color: '#5f259f' },
        { id: 'paytm', name: 'Paytm', icon: 'wallet', color: '#00BAF2' },
        { id: 'card', name: 'Card / NetBanking', icon: 'credit-card', color: '#333' },
    ];

    const features = [
        "Full Access to all 50+ Chapters",
        "Infinite Question Series Practice",
        "Complete Mock Exam Modules",
        "Detailed performance analytics",
        "Offline Notes & Resources",
        "Priority Support & Doubt Solving"
    ];

    return (
        <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
            <StatusBar style="light" />
            <ScrollView style={styles.container} showsVerticalScrollIndicator={false} bounces={false}>
                <View style={styles.headerContainer}>
                    <LinearGradient
                        colors={['#007BFF', '#0056b3']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.headerGradient}
                    >
                        {/* Custom Header for Immersive Experience */}
                        <View style={styles.customHeader}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                                <IconButton icon="arrow-left" iconColor="#fff" size={24} />
                            </TouchableOpacity>
                            <Text style={styles.screenTitle}>Premium Access</Text>
                            <View style={{ width: 40 }} />
                        </View>

                        <View style={styles.headerContent}>
                            <Surface style={styles.crownCircle} elevation={10}>
                                <LinearGradient
                                    colors={['#fff', '#f0f0f0']}
                                    style={styles.crownGradient}
                                >
                                    <IconButton icon="crown" iconColor="#FFD700" size={40} />
                                </LinearGradient>
                            </Surface>
                            <Text style={styles.headerTitle}>Unlock Excellence</Text>
                            <Text style={styles.headerSubtitle}>Get the complete learning potential</Text>
                        </View>
                    </LinearGradient>
                </View>

                <View style={styles.content}>
                    <Surface style={styles.platinumCard} elevation={8}>
                        <LinearGradient
                            colors={['#ffffff', '#fdfdfd']}
                            style={styles.cardInternal}
                        >
                            <View style={styles.badgeContainer}>
                                <Surface style={styles.badgeSurface} elevation={4}>
                                    <LinearGradient
                                        colors={['#FF7A00', '#FFB300']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.bestValueBadge}
                                    >
                                        <IconButton icon="star" iconColor="#fff" size={10} style={{ margin: 0, marginRight: 4, height: 10, width: 10 }} />
                                        <Text style={styles.bestValueText}>MOST POPULAR</Text>
                                    </LinearGradient>
                                </Surface>
                            </View>

                            <View style={styles.planHeader}>
                                <Text style={styles.planName}>PLATINUM PASS</Text>
                                <Text style={styles.planTagline}>One-time payment, lifetime access</Text>
                            </View>

                            <View style={styles.priceContainer}>
                                <Text style={styles.currencySymbol}>₹</Text>
                                <Text style={styles.mainPrice}>499</Text>
                                <View style={styles.originalPriceContainer}>
                                    <Text style={styles.originalPrice}>₹999</Text>
                                    <View style={styles.strikethrough} />
                                </View>
                            </View>

                            <View style={styles.divider} />

                            <View style={styles.featureGrid}>
                                {features.map((feature, index) => (
                                    <View key={index} style={styles.featureItem}>
                                        <View style={styles.checkIconBox}>
                                            <IconButton icon="check" iconColor="#fff" size={12} style={{ margin: 0 }} />
                                        </View>
                                        <Text style={styles.featureText}>{feature}</Text>
                                    </View>
                                ))}
                            </View>

                            <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => setMethodModalVisible(true)}
                                disabled={isOrdering || isVerifying}
                            >
                                <LinearGradient
                                    colors={['#007BFF', '#0056b3']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.premiumBtn}
                                >
                                    {isOrdering || isVerifying ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <>
                                            <Text style={styles.premiumBtnLabel}>UPGRADE NOW</Text>
                                            <IconButton icon="arrow-right" iconColor="#fff" size={20} style={{ margin: 0, marginLeft: 5 }} />
                                        </>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>

                            <View style={styles.guaranteeRow}>
                                <IconButton icon="shield-check" iconColor="#28A745" size={16} style={{ margin: 0 }} />
                                <Text style={styles.guaranteeText}>100% Safe & Secure Payment</Text>
                            </View>
                        </LinearGradient>
                    </Surface>

                    <Surface style={styles.infoSurface} elevation={0}>
                        <View style={styles.infoIconBox}>
                            <IconButton icon="trending-up" iconColor="#fff" size={24} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.infoTitle}>Why go Premium?</Text>
                            <Text style={styles.infoDesc}>Students who upgrade see a 40% improvement in mock test scores on average.</Text>
                        </View>
                    </Surface>
                </View>
                <View style={{ height: 100 }} />
            </ScrollView>

            <Portal>
                <Modal
                    visible={methodModalVisible}
                    onDismiss={() => setMethodModalVisible(false)}
                    contentContainerStyle={styles.modernModal}
                >
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Choose Payment Method</Text>
                        <Text style={styles.modalAmount}>Amount: ₹499</Text>
                    </View>

                    <View style={styles.methodsContainer}>
                        {paymentMethods.map((method) => (
                            <TouchableOpacity
                                key={method.id}
                                style={styles.methodButton}
                                onPress={() => handlePurchase(method.name)}
                                activeOpacity={0.7}
                            >
                                <Surface style={[styles.methodIconBox, { backgroundColor: method.color + '15' }]} elevation={0}>
                                    <IconButton icon={method.icon} iconColor={method.color} size={24} />
                                </Surface>
                                <Text style={styles.methodButtonText}>{method.name}</Text>
                                <IconButton icon="chevron-right" iconColor="#CCC" size={20} />
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Button
                        mode="text"
                        onPress={() => setMethodModalVisible(false)}
                        textColor={theme.colors.error}
                        style={{ marginTop: 10 }}
                    >
                        Dismiss
                    </Button>
                </Modal>

                <Modal
                    visible={successVisible}
                    dismissable={false}
                    contentContainerStyle={styles.fullSuccessModal}
                >
                    <LinearGradient
                        colors={['#28A745', '#007BFF']}
                        style={styles.successGradient}
                    >
                        <View style={styles.successIconCircle}>
                            <IconButton icon="check-bold" iconColor="#fff" size={80} />
                        </View>
                        <Text style={styles.successTitle}>Welcome to Platinum!</Text>
                        <Text style={styles.successSubtitle}>Your account has been upgraded successfully.</Text>
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator color="#fff" size="small" />
                            <Text style={styles.redirectingText}>Taking you back in a moment...</Text>
                        </View>
                    </LinearGradient>
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerContainer: {
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        overflow: 'hidden',
    },
    headerGradient: {
        paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 10 : 40,
        paddingBottom: 70,
        alignItems: 'center',
    },
    customHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 20,
    },
    screenTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    headerContent: { alignItems: 'center', paddingHorizontal: 30 },
    crownCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        backgroundColor: 'transparent',
    },
    crownGradient: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFD700',
    },
    headerTitle: { color: '#fff', fontSize: 28, fontWeight: 'bold', textAlign: 'center', letterSpacing: 0.5 },
    headerSubtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 15, textAlign: 'center', marginTop: 5 },
    content: { paddingHorizontal: 20, marginTop: -50 },
    platinumCard: {
        borderRadius: 25,
        backgroundColor: '#fff',
        marginBottom: 20,
        // Elevation needs backgroundColor to cast shadow
    },
    cardInternal: {
        padding: 25,
        paddingTop: 35, // Add padding top to clearer content 
        borderRadius: 25,
    },
    badgeContainer: {
        position: 'absolute',
        top: -16,
        alignSelf: 'center',
        zIndex: 100,
    },
    badgeSurface: {
        borderRadius: 20,
        elevation: 6,
        backgroundColor: 'transparent',
    },
    bestValueBadge: {
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#fff',
    },
    bestValueText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
    planHeader: { alignItems: 'center', marginBottom: 15 },
    planName: { fontSize: 22, fontWeight: 'bold', color: '#1a1a1a', letterSpacing: 0.5 },
    planTagline: { fontSize: 13, color: '#666', marginTop: 2 },
    priceContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', marginVertical: 10 },
    currencySymbol: { fontSize: 24, fontWeight: 'bold', color: '#007BFF', marginTop: 8, marginRight: 2 },
    mainPrice: { fontSize: 56, fontWeight: 'bold', color: '#007BFF', lineHeight: 65 },
    originalPriceContainer: { marginLeft: 10, marginTop: 15 },
    originalPrice: { fontSize: 16, color: '#999', fontWeight: 'bold' },
    strikethrough: { height: 1, backgroundColor: '#999', width: '100%', position: 'absolute', top: 10 },
    divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 20 },
    featureGrid: { marginVertical: 10 },
    featureItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    checkIconBox: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#28A745',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    featureText: { fontSize: 14, color: '#444', fontWeight: '500', flex: 1 },
    premiumBtn: {
        borderRadius: 15,
        marginTop: 15,
        height: 55,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
    },
    premiumBtnLabel: { fontSize: 16, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },
    guaranteeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 15 },
    guaranteeText: { fontSize: 12, color: '#666', marginLeft: 5 },
    infoSurface: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f1f8ff',
        padding: 15,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: 'rgba(0, 123, 255, 0.1)',
    },
    infoIconBox: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#007BFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    infoTitle: { fontSize: 15, fontWeight: 'bold', color: '#004085' },
    infoDesc: { fontSize: 12, color: '#555', marginTop: 2, lineHeight: 18 },
    modernModal: { backgroundColor: '#fff', margin: 20, padding: 30, borderRadius: 30 },
    modalHeader: { alignItems: 'center', marginBottom: 25 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#333' },
    modalAmount: { fontSize: 16, color: '#007BFF', fontWeight: 'bold', marginTop: 5 },
    methodsContainer: { gap: 12 },
    methodButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 20,
        backgroundColor: '#f8f9fa',
        borderWidth: 1,
        borderColor: '#eee',
    },
    methodIconBox: { width: 50, height: 50, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
    methodButtonText: { flex: 1, fontSize: 16, fontWeight: 'bold', color: '#444', marginLeft: 15 },
    fullSuccessModal: { flex: 1, margin: 0, padding: 0 },
    successGradient: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    successIconCircle: {
        width: 150,
        height: 150,
        borderRadius: 75,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        borderWidth: 2,
        borderColor: '#fff',
    },
    successTitle: { color: '#fff', fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
    successSubtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 18, textAlign: 'center', marginTop: 15, lineHeight: 26 },
    loadingContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 50 },
    redirectingText: { color: '#fff', marginLeft: 12, fontSize: 14, opacity: 0.8 },
});

export default SubscriptionScreen;

