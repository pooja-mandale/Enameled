import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, useTheme } from 'react-native-paper';
import { useGetChaptersBySubjectQuery, useCreateChapterForSubjectMutation, useDeleteChapterMutation, useUpdateChapterMutation } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';
import { confirmAction } from '../utils/alertHelper';

const ChaptersScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { subjectId, subjectName } = route.params;
    const { data, isLoading } = useGetChaptersBySubjectQuery(subjectId);
    const [createChapter, { isLoading: isCreating }] = useCreateChapterForSubjectMutation();
    const [deleteChapter] = useDeleteChapterMutation();
    const [updateChapter, { isLoading: isUpdating }] = useUpdateChapterMutation();

    const [visible, setVisible] = useState(false);
    const [editingChapterId, setEditingChapterId] = useState(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [order, setOrder] = useState('');
    const [rank, setRank] = useState('5');

    const showModal = (chapter = null) => {
        if (chapter) {
            setEditingChapterId(chapter._id); setTitle(chapter.title);
            setDescription(chapter.description || ''); setOrder(chapter.order?.toString() || '');
            setRank(chapter.rank?.toString() || '5');
        } else { setEditingChapterId(null); setTitle(''); setDescription(''); setOrder(''); setRank('5'); }
        setVisible(true);
    };
    const hideModal = () => { setVisible(false); setTitle(''); setDescription(''); setOrder(''); setRank('5'); };

    const handleSave = async () => {
        if (!title || !order) return Alert.alert('Error', 'Please fill in all required fields.');
        try {
            if (editingChapterId) {
                await updateChapter({ id: editingChapterId, title, description, order: Number(order), rank: Number(rank) }).unwrap();
                Alert.alert('Success', 'Chapter updated successfully.');
            } else {
                await createChapter({ subjectId, title, description, order: Number(order), rank: Number(rank) }).unwrap();
                Alert.alert('Success', 'Chapter created successfully.');
            }
            hideModal();
        } catch (err) { Alert.alert('Error', `Failed to ${editingChapterId ? 'update' : 'create'} chapter.`); }
    };

    const handleDelete = (id) => {
        confirmAction(
            'Delete Chapter',
            'Are you sure?',
            () => deleteChapter(id)
        );
    };

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={C.primary} />;

    const chapters = data?.data?.chapters || [];
    const sortedChapters = [...chapters].sort((a, b) => (a.order || 0) - (b.order || 0));

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title={subjectName} subtitle="Manage Chapters" showBack navigation={navigation} />

            <FlatList
                data={sortedChapters}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card
                        style={[styles.card, { backgroundColor: theme.dark ? '#1a1f2e' : '#FFFFFF', borderColor: theme.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}
                        onPress={() => navigation.navigate('AdminMaterials', { chapterId: item._id, chapterTitle: item.title })}
                        elevation={theme.dark ? 0 : 2}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
                            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: theme.dark ? 'rgba(156, 39, 176, 0.1)' : '#F3E5F5', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
                                <IconButton icon="bookmark" iconColor="#9C27B0" size={22} style={{ margin: 0 }} />
                            </View>
                            
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: theme.dark ? '#FFFFFF' : '#1A1C1E', fontSize: 16, fontWeight: '800', marginBottom: 4 }}>{item.order}. {item.title}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{ backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#F5F5F5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 8 }}>
                                        <Text style={{ color: theme.dark ? 'rgba(255,255,255,0.4)' : '#7C4DFF', fontSize: 11, fontWeight: '700' }}>RANK {item.rank || 5}</Text>
                                    </View>
                                    <Text style={{ color: theme.dark ? 'rgba(255,255,255,0.4)' : '#5E6368', fontSize: 12, fontWeight: '500' }} numberOfLines={1}>{item.description || 'No description'}</Text>
                                </View>
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <IconButton icon="pencil" iconColor="#2196F3" size={18} onPress={() => showModal(item)} style={{ margin: 0 }} />
                                <IconButton icon="trash-can-outline" iconColor="#FF5252" size={18} onPress={() => handleDelete(item._id)} style={{ margin: 0 }} />
                            </View>
                        </View>
                    </Card>
                )}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: C.textMuted }]}>No chapters yet. Add one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modal, { backgroundColor: C.card }]}>
                    <Text style={[styles.modalTitle, { color: C.textPrimary }]}>{editingChapterId ? 'Update Chapter' : 'New Chapter'}</Text>
                    <TextInput label="Chapter Title" value={title} onChangeText={setTitle} style={[styles.input, { backgroundColor: C.card }]} mode="outlined" activeOutlineColor={C.primary} />
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <TextInput label="Order" value={order} onChangeText={setOrder} keyboardType="numeric" style={[styles.input, { width: '48%', backgroundColor: C.card }]} mode="outlined" activeOutlineColor={C.primary} />
                        <TextInput label="Rank (1-10)" value={rank} onChangeText={setRank} keyboardType="numeric" style={[styles.input, { width: '48%', backgroundColor: C.card }]} mode="outlined" activeOutlineColor={C.primary} />
                    </View>
                    <TextInput label="Description" value={description} onChangeText={setDescription} style={[styles.input, { backgroundColor: C.card }]} mode="outlined" multiline activeOutlineColor={C.primary} />
                    <Button mode="contained" onPress={handleSave} loading={isCreating || isUpdating} disabled={isCreating || isUpdating} style={styles.saveButton}>
                        {editingChapterId ? 'Update Chapter' : 'Save Chapter'}
                    </Button>
                </Modal>
            </Portal>

            <FAB style={[styles.fab, { backgroundColor: C.primary }]} icon="plus" color="#FFF" onPress={() => showModal(null)} label="Add Chapter" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 14, elevation: 2, borderWidth: 1 },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 80, borderRadius: 20 },
    emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16 },
    modal: { padding: 20, margin: 20, borderRadius: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    input: { marginBottom: 15 },
    saveButton: { marginTop: 10, borderRadius: 12 }
});

export default ChaptersScreen;
