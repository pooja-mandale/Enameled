import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, TouchableOpacity } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator } from 'react-native-paper';
import { useGetAllSubjectsQuery, useCreateSubjectMutation, useUpdateSubjectMutation, useDeleteSubjectMutation } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';

const SubjectsScreen = ({ navigation }) => {
    const { data, isLoading, error } = useGetAllSubjectsQuery();
    const [createSubject, { isLoading: isCreating }] = useCreateSubjectMutation();
    const [updateSubject, { isLoading: isUpdating }] = useUpdateSubjectMutation();
    const [deleteSubject] = useDeleteSubjectMutation();

    const [visible, setVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');

    const showModal = (subject = null) => {
        if (subject) {
            setIsEditMode(true);
            setEditId(subject._id);
            setName(subject.name);
            setDescription(subject.description || '');
        } else {
            setIsEditMode(false);
            setEditId(null);
            setName('');
            setDescription('');
        }
        setVisible(true);
    };

    const hideModal = () => {
        setVisible(false);
        setIsEditMode(false);
        setEditId(null);
        setName('');
        setDescription('');
    };

    const handleSubmit = async () => {
        if (!name) {
            Alert.alert("Error", "Subject name is required");
            return;
        }

        try {
            if (isEditMode) {
                await updateSubject({ id: editId, name, description }).unwrap();
                Alert.alert("Success", "Subject updated!");
            } else {
                await createSubject({ name, description }).unwrap();
                Alert.alert("Success", "Subject created!");
            }
            hideModal();
        } catch (err) {
            console.error("Operation failed", err);
            Alert.alert("Error", "Operation failed. Name might be unique.");
        }
    };

    const handleDelete = (id) => {
        Alert.alert("Delete Subject", "Are you sure? This will delete all chapters under it.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => deleteSubject(id) }
        ]);
    };

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#007BFF" />;

    const subjects = data?.data?.subjects || [];

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <Text style={styles.headerTitle}>Manage Subjects</Text>
            </LinearGradient>

            <FlatList
                data={subjects}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card style={styles.card} onPress={() => navigation.navigate('AdminVolumes', { subjectId: item._id, subjectName: item.name })}>
                        <Card.Title
                            title={item.name}
                            subtitle={item.description || "No description"}
                            left={(props) => <IconButton {...props} icon="book-open-page-variant" color="#007BFF" />}
                            right={(props) => (
                                <View style={{ flexDirection: 'row' }}>
                                    <IconButton {...props} icon="pencil" iconColor="#28A745" onPress={() => showModal(item)} />
                                    <IconButton {...props} icon="delete" iconColor="#FF3B30" onPress={() => handleDelete(item._id)} />
                                </View>
                            )}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No subjects found. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modal}>
                    <Text style={styles.modalTitle}>{isEditMode ? 'Edit Subject' : 'New Subject'}</Text>
                    <TextInput label="Subject Name" value={name} onChangeText={setName} style={styles.input} mode="outlined" />
                    <TextInput label="Description" value={description} onChangeText={setDescription} style={styles.input} mode="outlined" multiline />
                    <Button mode="contained" onPress={handleSubmit} loading={isCreating || isUpdating} disabled={isCreating || isUpdating} style={styles.saveButton}>
                        {isEditMode ? 'Update' : 'Save'}
                    </Button>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" onPress={() => showModal(null)} label="Add Subject" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginLeft: 10 },
    listContent: { padding: 20, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 3, backgroundColor: '#fff' },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#007BFF' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#007BFF' },
    input: { marginBottom: 15, backgroundColor: '#fff' },
    saveButton: { marginTop: 10, backgroundColor: '#007BFF' }
});

export default SubjectsScreen;

