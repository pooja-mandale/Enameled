import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert, Platform } from 'react-native';
import { Text, Surface, IconButton, useTheme, FAB, Portal, Modal, Button, TextInput, ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetRoadmapQuery, useCreatePlannerTaskMutation, useDeletePlannerTaskMutation, useUpdatePlannerTaskMutation } from '../redux/apis/plannerApi';
import { useGetAllSubjectsQuery, useGetChaptersBySubjectQuery } from '../redux/apis/contentApi';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BrandHeader from '../components/BrandHeader';
import { confirmAction } from '../utils/alertHelper';

const ChapterSelector = ({ subjectId, selectedChapter, onSelect }) => {
    const { data: chaptersData, isLoading } = useGetChaptersBySubjectQuery(subjectId);
    const chapters = chaptersData?.data?.chapters || [];

    if (isLoading) return <ActivityIndicator size="small" style={{ marginVertical: 10 }} />;

    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {chapters.map((ch, index) => (
                <TouchableOpacity
                    key={`admin-planner-chapter-${ch._id || index}-${index}`}
                    style={[styles.chip, selectedChapter === ch._id && { backgroundColor: '#FF7A00' }]}
                    onPress={() => onSelect(ch._id)}
                >
                    <Text style={[styles.chipText, selectedChapter === ch._id && { color: '#fff' }]}>{ch.title}</Text>
                </TouchableOpacity>
            ))}
        </ScrollView>
    );
};

const AdminPlannerScreen = ({ navigation }) => {
    const theme = useTheme();
    const [modalVisible, setModalVisible] = useState(false);

    // Form State
    const [taskTitle, setTaskTitle] = useState('');
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [priority, setPriority] = useState('1');
    const [note, setNote] = useState('');
    const [editingTaskId, setEditingTaskId] = useState(null);

    // API Calls
    const { data: roadmapData, isLoading: isLoadingRoadmap, refetch } = useGetRoadmapQuery();
    const { data: subjectsData } = useGetAllSubjectsQuery();
    const [createTask, { isLoading: isCreating }] = useCreatePlannerTaskMutation();
    const [updateTask, { isLoading: isUpdating }] = useUpdatePlannerTaskMutation();
    const [deleteTask] = useDeletePlannerTaskMutation();

    const tasks = roadmapData?.data?.tasks || [];
    const subjects = subjectsData?.data?.subjects || [];

    const insets = useSafeAreaInsets();

    const handleSaveTask = async () => {
        if (!taskTitle || !selectedSubject) {
            Alert.alert("Error", "Please fill in all required fields");
            return;
        }

        try {
            const taskPayload = {
                title: taskTitle,
                date: new Date(), // Using today's date for storage, sequence is controlled by priority
                subject: selectedSubject,
                chapter: selectedChapter,
                priority: Number(priority),
                note,
                isGlobal: true
            };
            // ... (rest of handleSaveTask)

            if (editingTaskId) {
                await updateTask({ id: editingTaskId, ...taskPayload }).unwrap();
                Alert.alert("Success", "Roadmap item updated.");
            } else {
                await createTask(taskPayload).unwrap();
                Alert.alert("Success", "Strategic task added to roadmap.");
            }

            closeModal();
            refetch();
        } catch (err) {
            Alert.alert("Error", `Failed to ${editingTaskId ? 'update' : 'create'} task`);
        }
    };

    const openEditModal = (task) => {
        setTaskTitle(task.title);
        setSelectedSubject(task.subject?._id);
        setSelectedChapter(task.chapter?._id);
        setPriority(String(task.priority || '1'));
        setNote(task.note || '');
        setEditingTaskId(task._id);
        setModalVisible(true);
    };

    const closeModal = () => {
        setModalVisible(false);
        setTaskTitle('');
        setSelectedSubject(null);
        setSelectedChapter(null);
        setPriority('1');
        setNote('');
        setEditingTaskId(null);
    };

    const handleDelete = (id) => {
        confirmAction(
            "Remove Step",
            "Are you sure you want to remove this strategic step from the roadmap?",
            async () => {
                await deleteTask(id).unwrap();
                refetch();
            }
        );
    };

    const renderTask = ({ item, index }) => (
        <Surface style={styles.taskCard} elevation={2}>
            <View style={styles.sequenceBadge}>
                <Text style={styles.sequenceNumber}>{index + 1}</Text>
            </View>
            <View style={styles.taskContent}>
                <View style={styles.headerRow}>
                    <Text style={styles.taskTitle}>{item.title}</Text>
                    <View style={styles.actionIcons}>
                        <IconButton
                            icon="pencil-outline"
                            iconColor={theme.colors.primary}
                            size={20}
                            onPress={() => openEditModal(item)}
                        />
                        <IconButton
                            icon="trash-can-outline"
                            iconColor="#FF3B30"
                            size={20}
                            onPress={() => handleDelete(item._id)}
                        />
                    </View>
                </View>

                <View style={styles.tagRow}>
                    <View style={[styles.subjectTag, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#F0F4F8' }]}>
                        <Text style={[styles.tagText, { color: theme.dark ? '#fff' : '#444' }]}>{item.subject?.name}</Text>
                    </View>
                    {item.chapter ? (
                        <Text style={[styles.chapterSubtitle, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#888' }]}>• {item.chapter.title}</Text>
                    ) : null}
                </View>

                {item.note ? (
                    <View style={[styles.noteBox, { backgroundColor: theme.dark ? 'rgba(111, 66, 193, 0.1)' : '#F8F5FF' }]}>
                        <Text style={[styles.noteText, { color: theme.dark ? 'rgba(255,255,255,0.6)' : '#555' }]}>{item.note}</Text>
                    </View>
                ) : null}

                <View style={[styles.footerRow, { borderTopColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#F0F4F8' }]}>
                    <View style={styles.priorityBox}>
                        <IconButton icon="chart-line" size={14} iconColor={theme.dark ? 'rgba(255,255,255,0.3)' : '#888'} style={{ margin: 0 }} />
                        <Text style={[styles.rankText, { color: theme.dark ? 'rgba(255,255,255,0.3)' : '#888' }]}>Priority {item.priority || 1}</Text>
                    </View>
                    <View style={[styles.adoptionBadge, { backgroundColor: theme.dark ? 'rgba(40, 167, 69, 0.1)' : '#E8F5E9' }]}>
                        <IconButton icon="account-check" size={16} iconColor="#28A745" style={{ margin: 0 }} />
                        <Text style={[styles.adoptionText, { color: '#2E7D32' }]}>{item.adoptionCount || 0} ADOPTIONS</Text>
                    </View>
                </View>
            </View>
        </Surface>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.dark ? '#131722' : '#EBF1F8' }]}>
            <BrandHeader
                title="Roadmap Builder"
                subtitle="Expert Strategy"
                showBack
                navigation={navigation}
            />

            <View style={styles.roadmapHeading}>
                <LinearGradient 
                    colors={theme.dark ? ['#1A1F2E', '#1A1F2E'] : ['#F0F2F5', '#E5E9F2']} 
                    style={[styles.tipGradient, { borderColor: theme.dark ? 'rgba(255,255,255,0.05)' : '#DCE5EE' }]} 
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                >
                    <IconButton icon="lightbulb-on" iconColor={theme.dark ? '#FFD700' : '#1A1C1E'} size={20} />
                    <Text style={[styles.tipText, { color: theme.dark ? 'rgba(255,255,255,0.7)' : '#444' }]}>Design the sequential path students will follow in their Expert Guide.</Text>
                </LinearGradient>
            </View>

            <View style={styles.tasksSection}>
                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: theme.dark ? '#FFF' : '#1A1C1E' }]}>Strategic steps</Text>
                    <View style={[styles.countBadge, { backgroundColor: theme.dark ? '#1A1F2E' : '#FFF', borderColor: theme.dark ? 'rgba(255,255,255,0.1)' : '#DCE5EE' }]}>
                        <Text style={styles.countText}>{tasks.length} STEPS</Text>
                    </View>
                </View>

                {isLoadingRoadmap ? (
                    <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
                ) : (
                    <FlatList
                        data={tasks}
                        renderItem={renderTask}
                        keyExtractor={(item, index) => item._id ? `${item._id}-${index}` : `task-${index}`}
                        contentContainerStyle={styles.taskList}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <IconButton icon="map-marker-path" size={80} iconColor={theme.dark ? '#333' : '#E0E0E0'} />
                                <Text style={[styles.emptyTitle, { color: theme.dark ? '#FFF' : '#1A1C1E' }]}>Your Roadmap is Empty</Text>
                                <Text style={[styles.emptySubtitle, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#888' }]}>Start adding strategic steps to guide your students through the syllabus.</Text>
                                <Button mode="contained" onPress={() => setModalVisible(true)} style={styles.emptyBtn}>Create First Step</Button>
                            </View>
                        }
                    />
                )}
            </View>

            <FAB
                style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                icon="plus"
                onPress={() => { closeModal(); setModalVisible(true); }}
                color="#fff"
                label="ADD STEP"
            />

            <Portal>
                <Modal
                    visible={modalVisible}
                    onDismiss={closeModal}
                    contentContainerStyle={[styles.modalContent, { backgroundColor: theme.dark ? '#1A1F2E' : '#FFF' }]}
                >
                    <Text style={[styles.modalTitle, { color: theme.dark ? '#FFF' : '#1A1C1E' }]}>{editingTaskId ? 'Edit Step' : 'New Roadmap Step'}</Text>
                    <Text style={[styles.modalSubtitle, { color: theme.dark ? 'rgba(255,255,255,0.4)' : '#888' }]}>This task will be part of the global sequential plan.</Text>

                    <TextInput
                        label="Task Title (e.g., Week 1: Basic Algebra)"
                        value={taskTitle}
                        onChangeText={setTaskTitle}
                        mode="outlined"
                        style={styles.input}
                    />

                    <Text style={[styles.label, { color: theme.dark ? '#FFF' : '#1A1C1E' }]}>Subject Focus</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                        {subjects.map((sub, index) => (
                            <TouchableOpacity
                                key={`roadmap-subject-${sub._id || index}-${index}`}
                                style={[styles.chip, { backgroundColor: selectedSubject === sub._id ? theme.colors.primary : (theme.dark ? '#252B3B' : '#F0F2F5') }]}
                                onPress={() => {
                                    setSelectedSubject(sub._id);
                                    setSelectedChapter(null);
                                }}
                            >
                                <Text style={[styles.chipText, { color: selectedSubject === sub._id ? '#fff' : (theme.dark ? 'rgba(255,255,255,0.6)' : '#444') }]}>{sub.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {selectedSubject ? (
                        <>
                            <Text style={[styles.label, { color: theme.dark ? '#FFF' : '#1A1C1E' }]}>Specific Chapter (Optional)</Text>
                            <ChapterSelector subjectId={selectedSubject} selectedChapter={selectedChapter} onSelect={setSelectedChapter} />
                        </>
                    ) : null}

                    <View style={{ flexDirection: 'row', gap: 15, alignItems: 'center', marginBottom: 20 }}>
                        <TextInput
                            label="Sequence Rank"
                            value={priority}
                            onChangeText={setPriority}
                            mode="outlined"
                            style={{ flex: 1, backgroundColor: 'transparent' }}
                            keyboardType="numeric"
                            placeholder="e.g. 1"
                        />
                        <Text style={{ flex: 2, fontSize: 12, color: theme.dark ? 'rgba(255,255,255,0.3)' : '#888' }}>Lower number = first in list.</Text>
                    </View>

                    <TextInput
                        label="Strategic Note for Students"
                        value={note}
                        onChangeText={setNote}
                        mode="outlined"
                        multiline
                        numberOfLines={3}
                        style={styles.input}
                        placeholder="e.g. Finish this in 2 days, then move to chapter 2."
                    />

                    <View style={styles.modalActions}>
                        <Button mode="text" onPress={closeModal} textColor={theme.dark ? 'rgba(255,255,255,0.4)' : 'gray'}>Cancel</Button>
                        <Button
                            mode="contained"
                            onPress={handleSaveTask}
                            loading={isCreating || isUpdating}
                            style={styles.modalBtn}
                        >
                            {editingTaskId ? 'Update Step' : 'Add to Roadmap'}
                        </Button>
                    </View>
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    customHeader: {
        paddingHorizontal: 15,
        paddingBottom: 12,
        borderBottomWidth: 1.5,
        borderBottomColor: '#DCE5EE',
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backBtn: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitleContainer: {
        alignItems: 'center',
    },
    welcomeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#6E7A8A',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    adminName: {
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: -2,
    },
    roadmapHeading: { padding: 15, paddingBottom: 0 },
    tipGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
    },
    tipText: { fontSize: 13, flex: 1, fontWeight: '500', lineHeight: 18 },
    tasksSection: { flex: 1, paddingHorizontal: 15 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, paddingHorizontal: 5 },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 },
    countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginLeft: 12, borderWidth: 1 },
    countText: { color: '#FF7A00', fontSize: 11, fontWeight: '900' },
    taskList: { paddingBottom: 100 },
    taskCard: { borderRadius: 24, marginBottom: 15, flexDirection: 'row', overflow: 'hidden', borderWidth: 1 },
    sequenceBadge: { width: 50, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1 },
    sequenceNumber: { fontSize: 20, fontWeight: 'bold', color: '#6E7A8A' },
    taskContent: { flex: 1, padding: 16 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    taskTitle: { fontSize: 16, fontWeight: 'bold', flex: 1 },
    actionIcons: { flexDirection: 'row', marginTop: -5 },
    tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    subjectTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    tagText: { fontSize: 10, fontWeight: 'bold' },
    chapterSubtitle: { fontSize: 11, marginLeft: 8 },
    noteBox: { padding: 12, borderRadius: 12, marginTop: 12, borderLeftWidth: 3, borderLeftColor: '#6F42C1' },
    noteText: { fontSize: 12, fontStyle: 'italic', lineHeight: 18 },
    footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
    priorityBox: { flexDirection: 'row', alignItems: 'center' },
    rankText: { fontSize: 10, fontWeight: 'bold' },
    adoptionBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 12 },
    adoptionText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
    emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 30 },
    emptyTitle: { fontSize: 20, fontWeight: 'bold', marginTop: 15 },
    emptySubtitle: { textAlign: 'center', marginTop: 8, lineHeight: 22, fontSize: 14 },
    emptyBtn: { marginTop: 25, borderRadius: 15, paddingHorizontal: 20, backgroundColor: '#1A1C1E' },
    fab: { position: 'absolute', right: 25, bottom: 25, borderRadius: 20, elevation: 4 },
    modalContent: { margin: 20, padding: 30, borderRadius: 30 },
    modalTitle: { fontSize: 22, fontWeight: 'bold' },
    modalSubtitle: { fontSize: 13, marginBottom: 25, marginTop: 5 },
    input: { marginBottom: 20, backgroundColor: 'transparent' },
    label: { fontSize: 14, fontWeight: 'bold', marginBottom: 12 },
    chipScroll: { marginBottom: 25 },
    chip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 15, marginRight: 12 },
    chipText: { fontSize: 13, fontWeight: 'bold' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 15 },
    modalBtn: { marginLeft: 15, borderRadius: 12 },
});

export default AdminPlannerScreen;
