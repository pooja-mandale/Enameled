import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Linking, Alert } from 'react-native';
import { Text, Card, IconButton, ActivityIndicator, useTheme, Button, Chip, Portal, Modal, Divider } from 'react-native-paper';
import { useGetAllInquiriesQuery, useDeleteInquiryMutation } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';
import { LinearGradient } from 'expo-linear-gradient';

const AdminContactScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data, isLoading, refetch } = useGetAllInquiriesQuery();
    const [deleteInquiry] = useDeleteInquiryMutation();

    const [selectedInquiry, setSelectedInquiry] = useState(null);
    const [visible, setVisible] = useState(false);

    const inquiries = data?.data?.contacts || [];

    const handleDelete = (id) => {
        Alert.alert("Delete Inquiry", "Are you sure you want to delete this inquiry?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                    try {
                        await deleteInquiry(id).unwrap();
                    } catch (err) {
                        Alert.alert("Error", "Failed to delete inquiry.");
                    }
                }
            }
        ]);
    };

    const handleReply = (email, subject) => {
        Linking.openURL(`mailto:${email}?subject=Re: ${subject}`);
    };

    const showDetail = (inquiry) => {
        setSelectedInquiry(inquiry);
        setVisible(true);
    };

    const hideDetail = () => setVisible(false);

    const renderItem = ({ item }) => (
        <Card style={styles.card} onPress={() => showDetail(item)}>
            <Card.Content>
                <View style={styles.cardHeader}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Chip
                        selectedColor={item.status === 'pending' ? '#FFC107' : '#4CAF50'}
                        style={styles.chip}
                    >
                        {item.status.toUpperCase()}
                    </Chip>
                </View>
                <Text style={styles.subject} numberOfLines={1}>{item.subject}</Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>

                <View style={styles.actions}>
                    <IconButton icon="email-outline" iconColor="#007BFF" onPress={() => handleReply(item.email, item.subject)} />
                    <IconButton icon="delete-outline" iconColor="#FF3B30" onPress={() => handleDelete(item._id)} />
                </View>
            </Card.Content>
        </Card>
    );

    if (isLoading) {
        return (
            <View style={styles.loading}>
                <ActivityIndicator size="large" color="#007BFF" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <BrandHeader title="Contact Inquiries" subtitle="Manage student requests" showBack navigation={navigation} />

            <FlatList
                data={inquiries}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                onRefresh={refetch}
                refreshing={isLoading}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <IconButton icon="message-off-outline" size={60} iconColor="#ccc" />
                        <Text style={styles.emptyText}>No contact inquiries found.</Text>
                    </View>
                }
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideDetail} contentContainerStyle={styles.modal}>
                    {selectedInquiry && (
                        <View>
                            <Text style={styles.modalTitle}>Inquiry Detail</Text>
                            <Divider style={styles.divider} />

                            <Text style={styles.label}>Student Name</Text>
                            <Text style={styles.value}>{selectedInquiry.name}</Text>

                            <Text style={styles.label}>Email</Text>
                            <Text style={styles.value}>{selectedInquiry.email}</Text>

                            {selectedInquiry.phoneNumber && (
                                <>
                                    <Text style={styles.label}>Phone Number</Text>
                                    <Text style={styles.value}>{selectedInquiry.phoneNumber}</Text>
                                </>
                            )}

                            <Text style={styles.label}>Subject</Text>
                            <Text style={styles.value}>{selectedInquiry.subject}</Text>

                            <Text style={styles.label}>Message</Text>
                            <View style={styles.messageBox}>
                                <Text style={styles.messageText}>{selectedInquiry.message}</Text>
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
                                <Button mode="outlined" onPress={hideDetail}>Close</Button>
                            </View>
                        </View>
                    )}
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    list: { padding: 15 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
    name: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    subject: { fontSize: 14, color: '#666', marginBottom: 5 },
    date: { fontSize: 12, color: '#999' },
    chip: { height: 25 },
    actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 5 },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
    emptyText: { fontSize: 16, color: '#999' },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#007BFF' },
    divider: { marginBottom: 15 },
    label: { fontSize: 12, color: '#999', marginTop: 10 },
    value: { fontSize: 15, color: '#333', fontWeight: '500' },
    messageBox: { backgroundColor: '#f9f9f9', padding: 10, borderRadius: 8, marginTop: 5, maxHeight: 200 },
    messageText: { fontSize: 14, color: '#444', lineHeight: 20 },
    modalActions: { marginTop: 20, gap: 10 },
    replyBtn: { backgroundColor: '#007BFF' }
});

export default AdminContactScreen;
