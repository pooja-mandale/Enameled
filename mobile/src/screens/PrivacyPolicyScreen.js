import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text, Surface, useTheme, Divider, IconButton } from 'react-native-paper';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const PrivacyPolicyScreen = ({ navigation }) => {
    const theme = useTheme();

    const PolicySection = ({ title, content, icon, index }) => (
        <Animated.View
            entering={FadeInDown.delay(index * 100).springify()}
            style={styles.section}
        >
            <View style={styles.titleRow}>
                <View style={[styles.iconBox, { backgroundColor: theme.colors.primary + '15' }]}>
                    <IconButton icon={icon} iconColor={theme.colors.primary} size={20} style={{ margin: 0 }} />
                </View>
                <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>{title}</Text>
            </View>
            <Text style={[styles.sectionContent, { color: theme.colors.textSecondary }]}>{content}</Text>
            {index < 6 && <Divider style={[styles.divider, { backgroundColor: theme.colors.divider }]} />}
        </Animated.View>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader
                title="Privacy Policy"
                subtitle="Data Governance & Terms"
                showBack
                navigation={navigation}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
            >
                <Surface style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={2}>
                    <PolicySection
                        index={0}
                        icon="information-outline"
                        title="1. Introduction"
                        content="Welcome to Enamel App. We value your privacy and are committed to protecting your personal data. This policy explains how we collect and safeguard your information."
                    />

                    <PolicySection
                        index={1}
                        icon="database-outline"
                        title="2. Information We Collect"
                        content="We collect data you provide directly: name, email, and preferences. We also track learning progress and app usage to optimize your experience."
                    />

                    <PolicySection
                        index={2}
                        icon="shield-check-outline"
                        title="3. Usage & Purpose"
                        content="Data is used to maintain services, personalize learning paths, track progress, and communicate vital app updates or promotional offers."
                    />

                    <PolicySection
                        index={3}
                        icon="lock-outline"
                        title="4. Data Security"
                        content="We implement high-level technical measures to protect your data. While we strive for perfection, please note no digital storage is 100% secure."
                    />

                    <PolicySection
                        index={4}
                        icon="account-group-outline"
                        title="5. Third-Party Services"
                        content="We partner with trusted providers like Cloudinary (storage) and Razorpay (payments). They are legally bound to protect your data."
                    />

                    <PolicySection
                        index={5}
                        icon="account-key-outline"
                        title="6. Your Rights"
                        content="You may access, update, or delete your info via settings. Contact support@enamel.app to exercise your 'right to be forgotten'."
                    />

                    <PolicySection
                        index={6}
                        icon="update"
                        title="7. Policy Updates"
                        content="We may update this policy periodically. We will notify you of significant changes via app notifications or the 'Last Updated' date below."
                    />

                    <View style={styles.footer}>
                        <Divider style={[styles.footerDivider, { backgroundColor: theme.colors.outline }]} />
                        <Text style={[styles.footerText, { color: theme.colors.textMuted }]}>Last Updated: Feb 20, 2026</Text>
                        <Text style={[styles.footerTextBold, { color: theme.colors.textSecondary }]}>support@enamel.app</Text>
                    </View>
                </Surface>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 18 },
    card: {
        padding: 24,
        borderRadius: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
    },
    section: {
        marginBottom: 24,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        marginLeft: -10,
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    sectionContent: {
        fontSize: 14,
        lineHeight: 24,
        textAlign: 'left',
    },
    divider: {
        marginTop: 20,
    },
    footer: {
        marginTop: 10,
        alignItems: 'center',
    },
    footerDivider: {
        width: '40%',
        marginBottom: 20,
        height: 1.5,
    },
    footerText: {
        fontSize: 12,
        fontWeight: '500',
    },
    footerTextBold: {
        fontSize: 13,
        fontWeight: '700',
        marginTop: 4,
    },
});

export default PrivacyPolicyScreen;