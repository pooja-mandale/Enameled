import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert } from 'react-native';
import { Text, Surface, IconButton, useTheme, FAB, Portal, Modal, Button, TextInput, ActivityIndicator, Checkbox } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetPlannerTasksQuery, useCreatePlannerTaskMutation, useDeletePlannerTaskMutation } from '../redux/apis/plannerApi';
import { useGetAllSubjectsQuery } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';

const formatDate = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

const startOfWeek = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
};

const isSameDay = (d1, d2) => {
    return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
};

const AdminPlannerScreen = ({ navigation }) => {
    const theme = useTheme();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [modalVisible, setModalVisible] = useState(false);

    // Form State
    const [taskTitle, setTaskTitle] = useState('');
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);

    // API Calls
    const { data: tasksData, isLoading: isLoadingTasks } = useGetPlannerTasksQuery(formatDate(selectedDate));
    const { data: subjectsData } = useGetAllSubjectsQuery();
    const [createTask, { isLoading: isCreating }] = useCreatePlannerTaskMutation();
    const [deleteTask] = useDeletePlannerTaskMutation();

    // Filter only Admin tasks for this view?
    // The API returns both, but as an Admin, I probably only want to see tasks *I* created (GLOBAL ones).
    // Or maybe just show all and tag them.
    const tasks = tasksData?.data?.tasks?.filter(t => t.type === 'admin') || [];
    const subjects = subjectsData?.data?.subjects || [];

    // Calendar Strip Logic
    const startDate = startOfWeek(new Date(), { weekStartsOn: 1 });
    const dates = Array.from({ length: 14 }).map((_, i) => addDays(startDate, i));

    const handleSaveTask = async () => {
        if (!taskTitle || !selectedSubject) {
            Alert.alert("Error", "Please fill in all required fields");
            return;
        }

        try {
            await createTask({
                title: taskTitle,
                date: selectedDate,
                subject: selectedSubject,
                chapter: selectedChapter,
                isGlobal: true // Critical for Admin tasks
            }).unwrap();

            closeModal();
            Alert.alert("Success", "Global task assigned to all students.");
        } catch (err) {
            Alert.alert("Error", "Failed to create task");
            console.error(err);
        }
    };

    const closeModal = () => {
        setModalVisible(false);
        setTaskTitle('');
        setSelectedSubject(null);
        setSelectedChapter(null);
    };

    const handleDelete = (id) => {
        Alert.alert(
            "Delete Assignment",
            "This will remove the assignment for all students. Continue?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", onPress: () => deleteTask(id), style: "destructive" }
            ]
        );
    };

    const renderDateItem = ({ item }) => {
        const isSelected = isSameDay(item, selectedDate);
        const dayName = item.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
        const dayNumber = item.getDate();
        const isToday = isSameDay(item, new Date());

        return (
            <TouchableOpacity
                onPress={() => setSelectedDate(item)}
                style={[
                    styles.dateItem,
                    isSelected && { backgroundColor: theme.colors.primary, elevation: 5 },
                    isToday && !isSelected && { borderColor: theme.colors.primary, borderWidth: 1 }
                ]}
            >
                <Text style={[styles.dayName, isSelected && { color: 'rgba(255,255,255,0.7)' }]}>{dayName}</Text>
                <Text style={[styles.dayNumber, isSelected && { color: '#fff' }]}>{dayNumber}</Text>
            </TouchableOpacity>
        );
    };

    const renderTask = ({ item }) => (
        <Surface style={styles.taskCard} elevation={2}>
            <View style={styles.taskContent}>
                <View style={styles.headerRow}>
                    <View style={styles.badgeContainer}>
                        <Text style={styles.badgeText}>GLOBAL ASSIGNMENT</Text>
                    </View>
                    <IconButton
                        icon="trash-can-outline"
                        iconColor="#FF3B30"
                        size={20}
                        onPress={() => handleDelete(item._id)}
                    />
                </View>

                <Text style={styles.taskTitle}>{item.title}</Text>

                <View style={styles.tagRow}>
                    <View style={[styles.subjectTag, { backgroundColor: theme.colors.primary + '15' }]}>
                        <Text style={[styles.tagText, { color: theme.colors.primary }]}>{item.subject?.name}</Text>
                    </View>
                    {item.chapter && (
                        <Text style={styles.chapterSubtitle}>• {item.chapter.title}</Text>
                    )}
                </View>
            </View>
        </Surface>
    );

    return (
        <View style={[styles.container, { backgroundColor: '#F5F6FA' }]}>
            <BrandHeader
                title="Class Planner"
                subtitle="Assign tasks to all students"
                showBack
            />

            <View style={styles.calendarContainer}>
                <FlatList
                    data={dates}
                    renderItem={renderDateItem}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.toString()}
                    contentContainerStyle={styles.dateList}
                />
            </View>

            <View style={styles.tasksSection}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                        {isSameDay(selectedDate, new Date()) ? 'Today' : selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Text>
                    <View style={styles.countBadge}>
                        <Text style={styles.countText}>{tasks.length} Assigned</Text>
                    </View>
                </View>

                {isLoadingTasks ? (
                    <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 20 }} />
                ) : (
                    <FlatList
                        data={tasks}
                        renderItem={renderTask}
                        keyExtractor={(item) => item._id}
                        contentContainerStyle={styles.taskList}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <IconButton icon="notebook-check-outline" size={60} iconColor="#ccc" />
                                <Text style={styles.emptyTitle}>No assignments yet</Text>
                                <Text style={styles.emptySubtitle}>Tap + to assign a task for this day</Text>
                            </View>
                        }
                    />
                )}
            </View>

            <FAB
                style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                icon="plus"
                onPress={() => setModalVisible(true)}
                color="#fff"
                label="ASSIGN TASK"
            />

            <Portal>
                <Modal
                    visible={modalVisible}
                    onDismiss={closeModal}
                    contentContainerStyle={styles.modalContent}
                >
                    <Text style={styles.modalTitle}>New Global Assignment</Text>
                    <Text style={styles.modalSubtitle}>This will appear on every student's planner.</Text>

                    <TextInput
                        label="Task Title"
                        value={taskTitle}
                        onChangeText={setTaskTitle}
                        mode="outlined"
                        style={styles.input}
                    />

                    <Text style={styles.label}>Select Subject</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                        {subjects.map((sub, index) => (
                            <TouchableOpacity
                                key={`admin-planner-subject-${sub._id || index}-${index}`}
                                style={[styles.chip, selectedSubject === sub._id && { backgroundColor: theme.colors.primary }]}
                                onPress={() => setSelectedSubject(sub._id)}
                            >
                                <Text style={[styles.chipText, selectedSubject === sub._id && { color: '#fff' }]}>{sub.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    <View style={styles.modalActions}>
                        <Button mode="text" onPress={closeModal} textColor="gray">Cancel</Button>
                        <Button
                            mode="contained"
                            onPress={handleSaveTask}
                            loading={isCreating}
                            style={styles.modalBtn}
                        >
                            Assign Plan
                        </Button>
                    </View>
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    calendarContainer: { marginTop: 10 },
    dateList: { paddingHorizontal: 20, paddingBottom: 10 },
    dateItem: { width: 60, height: 80, borderRadius: 16, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginHorizontal: 5, elevation: 3 },
    dayName: { fontSize: 10, color: '#999', fontWeight: 'bold' },
    dayNumber: { fontSize: 20, fontWeight: 'bold', marginTop: 4, color: '#333' },
    tasksSection: { flex: 1, padding: 20 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    countBadge: { backgroundColor: '#E3F2FD', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginLeft: 10 },
    countText: { color: '#007BFF', fontSize: 10, fontWeight: 'bold' },
    taskList: { paddingBottom: 80 },
    taskCard: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, overflow: 'hidden' },
    taskContent: { padding: 16 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 5 },
    badgeContainer: { backgroundColor: '#6200EE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    badgeText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
    taskTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
    tagRow: { flexDirection: 'row', alignItems: 'center' },
    subjectTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
    tagText: { fontSize: 11, fontWeight: 'bold' },
    chapterSubtitle: { fontSize: 12, color: '#888', marginLeft: 8 },
    emptyContainer: { alignItems: 'center', marginTop: 40 },
    emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#666', marginTop: 10 },
    emptySubtitle: { color: '#999', marginTop: 5 },
    fab: { position: 'absolute', right: 20, bottom: 20, borderRadius: 28 },
    modalContent: { backgroundColor: '#fff', margin: 20, padding: 25, borderRadius: 20 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
    modalSubtitle: { fontSize: 12, color: '#666', marginBottom: 20 },
    input: { marginBottom: 20, backgroundColor: '#fff' },
    label: { fontSize: 14, fontWeight: 'bold', color: '#555', marginBottom: 10 },
    chipScroll: { marginBottom: 25 },
    chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f0f0f0', marginRight: 10 },
    chipText: { fontSize: 13, color: '#555' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
    modalBtn: { marginLeft: 10 }
});

export default AdminPlannerScreen;
