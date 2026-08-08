import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, TouchableOpacity } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, useTheme } from 'react-native-paper';
import { useGetAllSubjectsQuery, useCreateSubjectMutation, useUpdateSubjectMutation, useDeleteSubjectMutation } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';
import { confirmAction } from '../utils/alertHelper';

const SubjectsScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;

    const { data, isLoading } = useGetAllSubjectsQuery();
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
            setIsEditMode(true); setEditId(subject._id);
            setName(subject.name); setDescription(subject.description || '');
        } else {
            setIsEditMode(false); setEditId(null); setName(''); setDescription('');
        }
        setVisible(true);
    };
    const hideModal = () => { setVisible(false); setIsEditMode(false); setEditId(null); setName(''); setDescription(''); };

    const handleSubmit = async () => {
        if (!name) return Alert.alert('Error', 'Subject name is required');
        try {
            if (isEditMode) { await updateSubject({ id: editId, name, description }).unwrap(); }
            else { await createSubject({ name, description }).unwrap(); }
            hideModal();
        } catch { Alert.alert('Error', 'Operation failed. Name might not be unique.'); }
    };

    const handleDelete = (id) => {
        confirmAction(
            'Delete Subject',
            'Are you sure? This will delete all chapters under it.',
            () => deleteSubject(id)
        );
    };

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={C.primary} />;

    const subjects = data?.data?.subjects || [];

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title="Subjects & Chapters" subtitle="Curriculum Management" showBack navigation={navigation} />

            <FlatList
                data={subjects}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card
                        style={[styles.card, { backgroundColor: theme.dark ? '#1a1f2e' : '#FFFFFF', borderColor: theme.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}
                        onPress={() => navigation.navigate('AdminChapters', { subjectId: item._id, subjectName: item.name })}
                        elevation={theme.dark ? 0 : 2}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
                            <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: theme.dark ? 'rgba(33, 150, 243, 0.1)' : '#E3F2FD', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
                                <IconButton icon="book-open-page-variant" iconColor="#2196F3" size={24} style={{ margin: 0 }} />
                            </View>
                            
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: theme.dark ? '#FFFFFF' : '#1A1C1E', fontSize: 17, fontWeight: '800', marginBottom: 4 }}>{item.name}</Text>
                                <Text style={{ color: theme.dark ? 'rgba(255,255,255,0.5)' : '#5E6368', fontSize: 13, fontWeight: '500' }} numberOfLines={1}>{item.description || 'No description provided'}</Text>
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <IconButton icon="pencil" iconColor="#4CAF50" size={20} onPress={() => showModal(item)} style={{ margin: 0 }} />
                                <IconButton icon="trash-can-outline" iconColor="#FF5252" size={20} onPress={() => handleDelete(item._id)} style={{ margin: 0 }} />
                            </View>
                        </View>
                    </Card>
                )}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: C.textMuted }]}>No subjects found. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modal, { backgroundColor: C.card }]}>
                    <Text style={[styles.modalTitle, { color: C.textPrimary }]}>{isEditMode ? 'Edit Subject' : 'New Subject'}</Text>
                    <TextInput label="Subject Name" value={name} onChangeText={setName} style={[styles.input, { backgroundColor: C.card }]} mode="outlined" activeOutlineColor={C.primary} />
                    <TextInput label="Description" value={description} onChangeText={setDescription} style={[styles.input, { backgroundColor: C.card }]} mode="outlined" multiline activeOutlineColor={C.primary} />
                    <Button mode="contained" onPress={handleSubmit} loading={isCreating || isUpdating} disabled={isCreating || isUpdating} style={styles.saveButton}>
                        {isEditMode ? 'Update' : 'Save'}
                    </Button>
                </Modal>
            </Portal>

            <FAB style={[styles.fab, { backgroundColor: C.primary }]} icon="plus" color="#FFF" onPress={() => showModal(null)} label="Add Subject" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    listContent: { padding: 15, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 20, elevation: 1, borderWidth: 1 },
    fab: { position: 'absolute', margin: 20, right: 0, bottom: 80, borderRadius: 20 },
    emptyText: { textAlign: 'center', marginTop: 50, fontSize: 14, fontWeight: '500' },
    modal: { padding: 25, margin: 20, borderRadius: 25 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    input: { marginBottom: 15 },
    saveButton: { marginTop: 10, borderRadius: 12, paddingVertical: 8 }
});

export default SubjectsScreen;
