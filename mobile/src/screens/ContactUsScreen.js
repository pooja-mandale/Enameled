import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Dimensions } from 'react-native';
import { Text, TextInput, Button, useTheme, Card, Snackbar, IconButton } from 'react-native-paper';
import { useSelector } from 'react-redux';
import Animated, { FadeInUp, FadeInDown, Layout } from 'react-native-reanimated';
import { useContactUsMutation } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

const { width } = Dimensions.get('window');

const ContactUsScreen = ({ navigation }) => {
    const theme = useTheme();
    const user = useSelector((state) => state.auth?.user);
    const [sendContact] = useContactUsMutation();

    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [snackbarVisible, setSnackbarVisible] = useState(false);

    const handleSubmit = async () => {
        if (!subject || !message) {
            Alert.alert("Required", "Please tell us what's on your mind.");
            return;
        }

        setLoading(true);
        try {
            await sendContact({
                name: user?.name,
                email: user?.email,
                phoneNumber: user?.phoneNumber,
                subject,
                message
            }).unwrap();

            setSnackbarVisible(true);
            setSubject('');
            setMessage('');
            setTimeout(() => navigation.goBack(), 2500);
        } catch (err) {
            Alert.alert("Error", err.data?.message || "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title="Contact Us" subtitle="We're here to help" showBack navigation={navigation} />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Header Illustration Icon */}
                <Animated.View entering={FadeInDown.delay(200)} style={styles.iconHeader}>
                    <IconButton
                        icon="chat-processing-outline"
                        size={60}
                        iconColor={theme.colors.primary}
                        style={[styles.headerIcon, { backgroundColor: theme.colors.surface }]}
                    />
                    <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Send a Message</Text>
                    <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                        Have a question? Our team usually responds within 24 hours.
                    </Text>
                </Animated.View>

                <Animated.View entering={FadeInUp.delay(400)} layout={Layout.springify()}>
                    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} mode="elevated">
                        <Card.Content style={styles.cardContent}>

                            <TextInput
                                label="From"
                                value={`${user?.name || 'Guest'} (${user?.email || 'No Email'})`}
                                disabled
                                mode="outlined"
                                left={<TextInput.Icon icon="account-circle-outline" />}
                                style={[styles.input, { backgroundColor: theme.colors.surface }]}
                                outlineStyle={styles.disabledOutline}
                            />

                            <TextInput
                                label="Subject"
                                value={subject}
                                onChangeText={setSubject}
                                mode="outlined"
                                placeholder="e.g., App Feedback, Technical Issue"
                                left={<TextInput.Icon icon="tag-outline" />}
                                style={[styles.input, { backgroundColor: theme.colors.surface }]}
                                activeOutlineColor={theme.colors.primary}
                                outlineStyle={styles.inputOutline}
                            />

                            <TextInput
                                label="Your Message"
                                value={message}
                                onChangeText={setMessage}
                                mode="outlined"
                                multiline
                                numberOfLines={6}
                                placeholder="Describe your inquiry in detail..."
                                left={<TextInput.Icon icon="pencil-outline" />}
                                style={[styles.input, styles.textArea, { backgroundColor: theme.colors.surface }]}
                                activeOutlineColor={theme.colors.primary}
                                outlineStyle={styles.inputOutline}
                            />

                            <Button
                                mode="contained"
                                onPress={handleSubmit}
                                loading={loading}
                                disabled={loading}
                                contentStyle={styles.buttonInner}
                                style={styles.button}
                                labelStyle={styles.buttonLabel}
                                icon="send-outline"
                            >
                                Submit Request
                            </Button>
                        </Card.Content>
                    </Card>
                </Animated.View>

                {/* Direct Contact Footer */}
                <Animated.View entering={FadeInUp.delay(600)} style={styles.footer}>
                    <Text style={[styles.footerText, { color: theme.colors.textMuted }]}>Or email us directly at</Text>
                    <Text style={[styles.emailLink, { color: theme.colors.primary }]}>
                        enameledtech.01@gmail.com
                    </Text>
                </Animated.View>
            </ScrollView>

            <Snackbar
                visible={snackbarVisible}
                onDismiss={() => setSnackbarVisible(false)}
                duration={3000}
                style={[styles.snackbar, { backgroundColor: theme.colors.primary }]}
                action={{
                    label: 'DONE',
                    onPress: () => navigation.goBack(),
                    textColor: '#fff'
                }}
            >
                🚀 Message sent successfully!
            </Snackbar>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 40 },

    // Header Style
    iconHeader: { alignItems: 'center', marginBottom: 25 },
    headerIcon: { elevation: 2, marginBottom: 10 },
    title: { fontSize: 22, fontWeight: 'bold' },
    subtitle: { fontSize: 14, textAlign: 'center', paddingHorizontal: 30, marginTop: 5 },

    // Card Style
    card: { borderRadius: 24, elevation: 5, overflow: 'hidden' },
    cardContent: { paddingVertical: 10 },
    input: { marginBottom: 18 },
    inputOutline: { borderRadius: 12 },
    disabledOutline: { borderRadius: 12, borderStyle: 'dashed' },
    textArea: { minHeight: 120 },

    // Button Style
    button: { marginTop: 10, borderRadius: 15, elevation: 2 },
    buttonInner: { height: 56, flexDirection: 'row-reverse' },
    buttonLabel: { fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },

    // Footer
    footer: { marginTop: 30, alignItems: 'center' },
    footerText: { fontSize: 13 },
    emailLink: { fontWeight: 'bold', fontSize: 15, marginTop: 4 },

    snackbar: { borderRadius: 10, marginBottom: 20 }
});

export default ContactUsScreen;