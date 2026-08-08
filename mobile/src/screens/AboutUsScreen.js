import React from 'react';
import { View, StyleSheet, ScrollView, Image, Dimensions } from 'react-native';
import { Text, Surface, useTheme, IconButton, Card } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader'; // Ensure this path is correct

const { width } = Dimensions.get('window');

const AboutUsScreen = ({ navigation }) => {
    const theme = useTheme();

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            {/* Header */}
            <BrandHeader
                title="About Us"
                subtitle="Our Vision & Mission"
                showBack
                navigation={navigation}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
            >
                {/* Hero Section */}
                <View style={styles.heroSection}>
                    <Surface style={[styles.logoContainer, { backgroundColor: theme.colors.surface }]} elevation={4}>
                        <Image
                            source={require('../../assets/icon.png')}
                            style={styles.logo}
                        />
                    </Surface>
                    <Text style={[styles.appName, { color: theme.colors.primary }]}>Enamel App</Text>
                    <Text style={[styles.tagline, { color: theme.colors.textSecondary }]}>
                        Learn Smart • Grow Fast • Achieve More
                    </Text>
                </View>

                {/* Vision Card */}
                <Surface style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={1}>
                    <LinearGradient
                        colors={['#6a11cb', '#2575fc']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.cardHeader}
                    >
                        <IconButton icon="eye-outline" iconColor="#fff" size={24} />
                        <Text style={styles.cardTitle}>Our Vision</Text>
                    </LinearGradient>
                    <View style={styles.cardBody}>
                        <Text style={[styles.text, { color: theme.colors.textPrimary }]}>
                            To democratize education by providing high-quality, accessible, and affordable
                            learning resources to every student, empowering them to achieve their academic goals.
                        </Text>
                    </View>
                </Surface>

                {/* Mission Card */}
                <Surface style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={1}>
                    <LinearGradient
                        colors={['#00b09b', '#96c93d']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.cardHeader}
                    >
                        <IconButton icon="rocket-launch-outline" iconColor="#fff" size={24} />
                        <Text style={styles.cardTitle}>Our Mission</Text>
                    </LinearGradient>
                    <View style={styles.cardBody}>
                        <Text style={[styles.text, { color: theme.colors.textPrimary }]}>
                            We strive to create an engaging learning ecosystem. Through comprehensive
                            study materials and real-time analytics, we make learning personalized and effective.
                        </Text>
                    </View>
                </Surface>

                {/* Contact Section */}
                <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>Get in Touch</Text>

                <View style={styles.contactGrid}>
                    <ContactItem icon="email-outline" label="enameledtech.01@gmail.com" theme={theme} />
                    <ContactItem icon="phone-outline" label="+91 98765 43210" theme={theme} />
                    <ContactItem icon="map-marker-outline" label="Pune, Maharashtra, India" theme={theme} />
                </View>

                {/* Developer Credit Footer */}
                <View style={styles.devFooter}>
                    <Text style={[styles.devText, { color: theme.colors.textSecondary }]}>
                        Product of
                    </Text>
                    <Text style={[styles.devName, { color: theme.colors.primary, marginBottom: 10 }]}>
                        Enamel
                    </Text>
                    <Text style={[styles.devText, { color: theme.colors.textSecondary }]}>
                        Developed and designed with ❤️ by
                    </Text>
                    <Text style={[styles.devName, { color: theme.colors.primary }]}>
                        Pooja Mandale
                    </Text>
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
};

// Helper Component for Contact Rows
const ContactItem = ({ icon, label, theme }) => (
    <Surface style={[styles.contactRow, { borderColor: theme.colors.outline, backgroundColor: theme.colors.surface }]} elevation={0}>
        <IconButton icon={icon} size={22} iconColor={theme.colors.primary} style={styles.contactIcon} />
        <Text style={[styles.contactText, { color: theme.colors.textPrimary }]}>{label}</Text>
    </Surface>
);

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 20 },

    // Hero Styles
    heroSection: { alignItems: 'center', marginVertical: 30 },
    logoContainer: { borderRadius: 25 },
    logo: { width: 110, height: 110, borderRadius: 25 },
    appName: { fontSize: 32, fontWeight: '900', marginTop: 15, letterSpacing: 1 },
    tagline: { fontSize: 14, fontWeight: '600', marginTop: 4 },

    // Card Styles
    card: { borderRadius: 20, marginBottom: 20, overflow: 'hidden' },
    cardHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 10 },
    cardTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
    cardBody: { padding: 20 },
    text: { fontSize: 15, lineHeight: 24, textAlign: 'justify' },

    // Contact Section
    sectionTitle: { fontSize: 22, fontWeight: 'bold', marginTop: 10, marginBottom: 15, paddingLeft: 5 },
    contactGrid: { gap: 10 },
    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 15,
        paddingRight: 20,
        borderWidth: 1,
    },
    contactIcon: { margin: 0 },
    contactText: { fontSize: 15, fontWeight: '500' },

    // Developer Credit
    devFooter: {
        marginTop: 40,
        alignItems: 'center',
        paddingVertical: 20,
    },
    devText: {
        fontSize: 13,
        fontWeight: '500',
    },
    devName: {
        fontSize: 16,
        fontWeight: '800',
        marginTop: 4,
        letterSpacing: 0.5,
    },
});

export default AboutUsScreen;