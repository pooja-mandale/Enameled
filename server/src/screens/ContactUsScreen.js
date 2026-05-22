import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, TextInput, Button, useTheme, Card, Snackbar } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { useContactUsMutation } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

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
            Alert.alert("Error", "Please fill in all fields.");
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
            setTimeout(() => {
                navigation.goBack();
            }, 2000);
        } catch (err) {
            Alert.alert("Error", err.data?.message || "Failed to send message. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title="Contact Us" subtitle="We're here to help" showBack navigation={navigation} />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.infoText}>
                            Have a question or feedback? Send us a message and our team will get back to you as soon as possible.
                        </Text>

                        <TextInput
                            label="Name"
                            value={user?.name || ''}
                            disabled
                            mode="outlined"
                            style={styles.input}
                        />

                        <TextInput
                            label="Email"
                            value={user?.email || ''}
                            disabled
                            mode="outlined"
                            style={styles.input}
                        />

                        <TextInput
                            label="Subject"
                            value={subject}
                            onChangeText={setSubject}
                            mode="outlined"
                            placeholder="What is this about?"
                            style={styles.input}
                        />

                        <TextInput
                            label="Message"
                            value={message}
                            onChangeText={setMessage}
                            mode="outlined"
                            multiline
                            numberOfLines={6}
                            placeholder="Type your message here..."
                            style={styles.input}
                        />

                        <Button
                            mode="contained"
                            onPress={handleSubmit}
                            loading={loading}
                            disabled={loading}
                            style={styles.button}
                        >
                            Send Message
                        </Button>
                    </Card.Content>
                </Card>
            </ScrollView>

            <Snackbar
                visible={snackbarVisible}
                onDismiss={() => setSnackbarVisible(false)}
                duration={3000}
                style={styles.snackbar}
            >
                Message sent successfully!
            </Snackbar>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20 },
    card: { elevation: 4, borderRadius: 15 },
    infoText: { fontSize: 14, color: '#666', marginBottom: 20, textAlign: 'center' },
    input: { marginBottom: 15 },
    button: { marginTop: 10, height: 50, justifyContent: 'center', borderRadius: 10 },
    snackbar: { backgroundColor: '#4CAF50' }
});

export default ContactUsScreen;
