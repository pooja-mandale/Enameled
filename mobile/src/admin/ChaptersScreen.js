import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator } from 'react-native-paper';
import { useGetChaptersByVolumeQuery, useCreateChapterForVolumeMutation, useDeleteChapterMutation } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';

const ChaptersScreen = ({ route, navigation }) => {
    const { volumeId, volumeName, subjectName } = route.params;
    const { data, isLoading, error } = useGetChaptersByVolumeQuery(volumeId);
    const [createChapter, { isLoading: isCreating }] = useCreateChapterForVolumeMutation();
    const [deleteChapter] = useDeleteChapterMutation();

    const [visible, setVisible] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [order, setOrder] = useState('');

    const showModal = () => setVisible(true);
    const hideModal = () => {
        setVisible(false);
        setTitle('');
        setDescription('');
        setOrder('');
    };

    const handleCreate = async () => {
        try {
            await createChapter({ volumeId, title, description, order: Number(order) }).unwrap();
            hideModal();
        } catch (err) {
            console.error("Failed to create chapter", err);
            Alert.alert("Error", "Failed to create chapter.");
        }
    };

    const handleDelete = (id) => {
        Alert.alert("Delete Chapter", "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => deleteChapter(id) }
        ]);
    };

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#007BFF" />;

    const chapters = data?.data?.chapters || [];

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <View>
                    <Text style={styles.headerTitle}>{volumeName}</Text>
                    <Text style={styles.headerSubtitle}>{subjectName} - Manage Chapters</Text>
                </View>
            </LinearGradient>

            <FlatList
                data={chapters}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card style={styles.card} onPress={() => navigation.navigate('AdminMaterials', { chapterId: item._id, chapterTitle: item.title })}>
                        <Card.Title
                            title={`${item.order}. ${item.title}`}
                            subtitle={item.description || "No description"}
                            left={(props) => <IconButton {...props} icon="bookmark" color="#FF3B30" />}
                            right={(props) => (
                                <IconButton {...props} icon="delete" iconColor="#777" onPress={() => handleDelete(item._id)} />
                            )}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No chapters yet. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modal}>
                    <Text style={styles.modalTitle}>New Chapter</Text>
                    <TextInput label="Chapter Title" value={title} onChangeText={setTitle} style={styles.input} mode="outlined" />
                    <TextInput label="Order (Number)" value={order} onChangeText={setOrder} keyboardType="numeric" style={styles.input} mode="outlined" />
                    <TextInput label="Description" value={description} onChangeText={setDescription} style={styles.input} mode="outlined" multiline />
                    <Button mode="contained" onPress={handleCreate} loading={isCreating} disabled={isCreating} style={styles.saveButton}>
                        Save Chapter
                    </Button>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" onPress={showModal} label="Add Chapter" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2, backgroundColor: '#fff' },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#FF3B30' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#007BFF' },
    input: { marginBottom: 15, backgroundColor: '#fff' },
    saveButton: { marginTop: 10, backgroundColor: '#FF3B30' }
});

export default ChaptersScreen;

