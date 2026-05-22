import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator } from 'react-native-paper';
import { useGetVolumesBySubjectQuery, useCreateVolumeMutation, useDeleteVolumeMutation, useUpdateVolumeMutation } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';

const AdminVolumesScreen = ({ route, navigation }) => {
    const { subjectId, subjectName } = route.params || {};
    if (!subjectId) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>Error: No subject selected</Text>
                <Button onPress={() => navigation.goBack()}>Go Back</Button>
            </View>
        );
    }
    const { data, isLoading, refetch } = useGetVolumesBySubjectQuery(subjectId);
    const [createVolume, { isLoading: isCreating }] = useCreateVolumeMutation();
    const [updateVolume, { isLoading: isUpdating }] = useUpdateVolumeMutation();
    const [deleteVolume] = useDeleteVolumeMutation();

    const [visible, setVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [order, setOrder] = useState('');

    const showModal = (volume = null) => {
        if (volume) {
            setIsEditMode(true);
            setEditId(volume._id);
            setName(volume.name);
            setDescription(volume.description || '');
            setOrder(volume.order?.toString() || '0');
        } else {
            setIsEditMode(false);
            setEditId(null);
            setName('');
            setDescription('');
            setOrder('0');
        }
        setVisible(true);
    };

    const hideModal = () => {
        setVisible(false);
        setIsEditMode(false);
        setEditId(null);
        setName('');
        setDescription('');
        setOrder('');
    };

    const handleSubmit = async () => {
        if (!name) {
            Alert.alert("Error", "Volume name is required");
            return;
        }

        try {
            if (isEditMode) {
                await updateVolume({ id: editId, name, description, order: Number(order) }).unwrap();
                Alert.alert("Success", "Volume updated!");
            } else {
                await createVolume({ subject: subjectId, name, description, order: Number(order) }).unwrap();
                Alert.alert("Success", "Volume created!");
            }
            hideModal();
        } catch (err) {
            console.error("Operation failed", err);
            Alert.alert("Error", "Operation failed.");
        }
    };

    const handleDelete = (id) => {
        Alert.alert("Delete Volume", "Are you sure? This will affect chapters in it.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => deleteVolume(id) }
        ]);
    };

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#007BFF" />;

    const volumes = data?.data?.volumes || [];

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <View>
                    <Text style={styles.headerTitle}>{subjectName}</Text>
                    <Text style={styles.headerSubtitle}>Manage Volumes/Parts</Text>
                </View>
            </LinearGradient>

            <FlatList
                data={volumes}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card style={styles.card} onPress={() => navigation.navigate('AdminChapters', { volumeId: item._id, volumeName: item.name, subjectName })}>
                        <Card.Title
                            title={item.name}
                            subtitle={item.description || "No description"}
                            left={(props) => <IconButton {...props} icon="layers-outline" color="#007BFF" />}
                            right={(props) => (
                                <View style={{ flexDirection: 'row' }}>
                                    <IconButton {...props} icon="pencil" iconColor="#28A745" onPress={() => showModal(item)} />
                                    <IconButton {...props} icon="delete" iconColor="#FF3B30" onPress={() => handleDelete(item._id)} />
                                </View>
                            )}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No volumes yet. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modal}>
                    <Text style={styles.modalTitle}>{isEditMode ? 'Edit Volume' : 'New Volume'}</Text>
                    <TextInput label="Volume Name (e.g. Part 1)" value={name} onChangeText={setName} style={styles.input} mode="outlined" />
                    <TextInput label="Order (Number)" value={order} onChangeText={setOrder} keyboardType="numeric" style={styles.input} mode="outlined" />
                    <TextInput label="Description" value={description} onChangeText={setDescription} style={styles.input} mode="outlined" multiline />
                    <Button mode="contained" onPress={handleSubmit} loading={isCreating || isUpdating} disabled={isCreating || isUpdating} style={styles.saveButton}>
                        {isEditMode ? 'Update' : 'Save'}
                    </Button>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" onPress={() => showModal(null)} label="Add Volume" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    listContent: { padding: 20, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 3, backgroundColor: '#fff' },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#007BFF' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#007BFF' },
    input: { marginBottom: 15, backgroundColor: '#fff' },
    saveButton: { marginTop: 10, backgroundColor: '#007BFF' }
});

export default AdminVolumesScreen;

