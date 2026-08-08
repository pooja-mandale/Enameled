import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Linking, Alert } from 'react-native';
import { Text, Card, IconButton, ActivityIndicator, useTheme, Button, Chip, Portal, Modal, Divider } from 'react-native-paper';
import { useGetAllInquiriesQuery, useDeleteInquiryMutation } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { confirmAction, showAlert } from '../utils/alertHelper';

const AdminContactScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data, isLoading, refetch } = useGetAllInquiriesQuery();
    const [deleteInquiry] = useDeleteInquiryMutation();

    const [selectedInquiry, setSelectedInquiry] = useState(null);
    const [visible, setVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await refetch().unwrap();
        } catch (error) {
        } finally {
            setRefreshing(false);
        }
    };

    const inquiries = data?.data?.contacts || [];

    const handleDelete = (id) => {
        confirmAction(
            "Delete Inquiry",
            "Are you sure you want to delete this inquiry?",
            async () => {
                try {
                    await deleteInquiry(id).unwrap();
                } catch (err) {
                    showAlert("Error", "Failed to delete inquiry.");
                }
            }
        );
    };

    const handleReply = (email, subject) => {
        Linking.openURL(`mailto:${email}?subject=Re: ${subject}`);
    };

    const showDetail = (inquiry) => {
        setSelectedInquiry(inquiry);
        setVisible(true);
    };

    const hideDetail = () => setVisible(false);

    const renderItem = ({ item, index }) => (
        <Animated.View entering={FadeInDown.delay(index * 100).springify()} layout={LinearTransition}>
            <Card 
                style={[styles.card, { 
                    backgroundColor: theme.dark ? '#1A1F2E' : '#FFFFFF', 
                    borderColor: theme.dark ? 'rgba(255,255,255,0.1)' : '#DCE5EE' 
                }]} 
                onPress={() => showDetail(item)}
            >
                <Card.Content>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.name, { color: theme.dark ? '#FFF' : '#333' }]}>{item.name}</Text>
                        <Chip
                            selectedColor={item.status === 'pending' ? '#FFC107' : '#4CAF50'}
                            style={[styles.chip, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#f0f0f0' }]}
                            textStyle={{ fontSize: 10 }}
                        >
                            {item.status.toUpperCase()}
                        </Chip>
                    </View>
                    <Text style={[styles.subject, { color: theme.dark ? 'rgba(255,255,255,0.6)' : '#666' }]} numberOfLines={1}>{item.subject}</Text>
                    <Text style={[styles.date, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#999' }]}>{new Date(item.createdAt).toLocaleDateString()}</Text>

                    <View style={styles.actions}>
                        <IconButton icon="email-outline" iconColor={theme.colors.primary} onPress={() => handleReply(item.email, item.subject)} />
                        <IconButton icon="delete-outline" iconColor="#FF3B30" onPress={() => handleDelete(item._id)} />
                    </View>
                </Card.Content>
            </Card>
        </Animated.View>
    );

    if (isLoading) {
        return (
            <View style={[styles.loading, { backgroundColor: theme.dark ? '#131722' : '#f5f6fa' }]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    return (
        <Animated.View style={[styles.container, { backgroundColor: theme.dark ? '#131722' : '#f5f6fa' }]} layout={LinearTransition.springify()}>
            <BrandHeader title="Contact Inquiries" subtitle="Manage student requests" showBack navigation={navigation} />

            <FlatList
                data={inquiries}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                onRefresh={onRefresh}
                refreshing={refreshing}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <IconButton icon="message-off-outline" size={60} iconColor={theme.dark ? '#333' : '#ccc'} />
                        <Text style={[styles.emptyText, { color: theme.dark ? 'rgba(255,255,255,0.3)' : '#999' }]}>No contact inquiries found.</Text>
                    </View>
                }
            />

            <Portal>
                <Modal 
                    visible={visible} 
                    onDismiss={hideDetail} 
                    contentContainerStyle={[styles.modal, { backgroundColor: theme.dark ? '#1A1F2E' : 'white' }]}
                >
                    {selectedInquiry && (
                        <View>
                            <Text style={[styles.modalTitle, { color: theme.colors.primary }]}>Inquiry Detail</Text>
                            <Divider style={[styles.divider, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.1)' : '#eee' }]} />

                            <Text style={[styles.label, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#999' }]}>Student Name</Text>
                            <Text style={[styles.value, { color: theme.dark ? '#FFF' : '#333' }]}>{selectedInquiry.name}</Text>

                            <Text style={[styles.label, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#999' }]}>Email</Text>
                            <Text style={[styles.value, { color: theme.dark ? '#FFF' : '#333' }]}>{selectedInquiry.email}</Text>

                            {selectedInquiry.phoneNumber && (
                                <>
                                    <Text style={[styles.label, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#999' }]}>Phone Number</Text>
                                    <Text style={[styles.value, { color: theme.dark ? '#FFF' : '#333' }]}>{selectedInquiry.phoneNumber}</Text>
                                </>
                            )}

                            <Text style={[styles.label, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#999' }]}>Subject</Text>
                            <Text style={[styles.value, { color: theme.dark ? '#FFF' : '#333' }]}>{selectedInquiry.subject}</Text>

                            <Text style={[styles.label, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#999' }]}>Message</Text>
                            <View style={[styles.messageBox, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#f9f9f9' }]}>
                                <Text style={[styles.messageText, { color: theme.dark ? 'rgba(255,255,255,0.7)' : '#444' }]}>{selectedInquiry.message}</Text>
                            </View>

                            <View style={styles.modalActions}>
                                <Button
                                    mode="contained"
                                    style={styles.replyBtn}
                                    icon="email"
                                    onPress={() => handleReply(selectedInquiry.email, selectedInquiry.subject)}
                                >
                                    Reply via Email
                                </Button>
                                <Button mode="outlined" onPress={hideDetail} textColor={theme.dark ? '#FFF' : theme.colors.primary}>Close</Button>
                            </View>
                        </View>
                    )}
                </Modal>
            </Portal>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { padding: 15 },
    card: { marginBottom: 15, borderRadius: 12, borderWidth: 1 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
    name: { fontSize: 16, fontWeight: 'bold' },
    subject: { fontSize: 14, marginBottom: 5 },
    date: { fontSize: 12 },
    chip: { height: 25 },
    actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 5 },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
    emptyText: { fontSize: 16 },
    modal: { padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    divider: { marginBottom: 15 },
    label: { fontSize: 12, marginTop: 10 },
    value: { fontSize: 15, fontWeight: '500' },
    messageBox: { padding: 10, borderRadius: 8, marginTop: 5, maxHeight: 200 },
    messageText: { fontSize: 14, lineHeight: 20 },
    modalActions: { marginTop: 20, gap: 10 },
    replyBtn: { backgroundColor: '#007BFF' }
});

export default AdminContactScreen;
