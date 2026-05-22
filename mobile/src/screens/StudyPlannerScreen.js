import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert, Animated } from 'react-native';
import { Text, Surface, IconButton, useTheme, FAB, Portal, Modal, Button, TextInput, SegmentedButtons, ActivityIndicator, Checkbox } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useGetPlannerTasksQuery, useCreatePlannerTaskMutation, useUpdatePlannerTaskMutation, useDeletePlannerTaskMutation } from '../redux/apis/plannerApi';
import { useGetAllSubjectsQuery, useGetChaptersByVolumeQuery } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';

// Native Helpers to replace date-fns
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
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    return new Date(d.setDate(diff));
};

const isSameDay = (d1, d2) => {
    return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
};

const StudyPlannerScreen = () => {
    const theme = useTheme();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [modalVisible, setModalVisible] = useState(false);

    // Fade animation for list
    const fadeAnim = useRef(new Animated.Value(0)).current;

    // Form State
    const [taskTitle, setTaskTitle] = useState('');
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [editingTaskId, setEditingTaskId] = useState(null);

    // API Calls
    const { data: tasksData, isLoading: isLoadingTasks } = useGetPlannerTasksQuery(formatDate(selectedDate));
    const { data: subjectsData } = useGetAllSubjectsQuery();
    const [createTask, { isLoading: isCreating }] = useCreatePlannerTaskMutation();
    const [updateTask, { isLoading: isUpdating }] = useUpdatePlannerTaskMutation();
    const [deleteTask] = useDeletePlannerTaskMutation();

    const tasks = tasksData?.data?.tasks || [];
    const subjects = subjectsData?.data?.subjects || [];

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();
    }, [tasksData]);

    // Calendar Strip Logic
    const startDate = startOfWeek(new Date(), { weekStartsOn: 1 });
    const dates = Array.from({ length: 14 }).map((_, i) => addDays(startDate, i));

    const handleSaveTask = async () => {
        if (!taskTitle || !selectedSubject) {
            Alert.alert("Error", "Please fill in all required fields");
            return;
        }

        try {
            if (editingTaskId) {
                await updateTask({
                    id: editingTaskId,
                    title: taskTitle,
                    subject: selectedSubject,
                    chapter: selectedChapter
                }).unwrap();
            } else {
                await createTask({
                    title: taskTitle,
                    date: selectedDate,
                    subject: selectedSubject,
                    chapter: selectedChapter
                }).unwrap();
            }

            closeModal();
        } catch (err) {
            Alert.alert("Error", `Failed to ${editingTaskId ? 'update' : 'create'} task`);
        }
    };

    const openEditModal = (task) => {
        setTaskTitle(task.title);
        setSelectedSubject(task.subject?._id);
        setSelectedChapter(task.chapter?._id);
        setEditingTaskId(task._id);
        setModalVisible(true);
    };

    const closeModal = () => {
        setModalVisible(false);
        setTaskTitle('');
        setSelectedSubject(null);
        setSelectedChapter(null);
        setEditingTaskId(null);
    };

    const toggleComplete = async (task) => {
        try {
            await updateTask({ id: task._id, isCompleted: !task.isCompleted }).unwrap();
        } catch (err) {
            Alert.alert("Error", "Failed to update task");
        }
    };

    const handleDelete = (id) => {
        Alert.alert(
            "Delete Task",
            "Are you sure you want to delete this task?",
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
                    isSelected && { backgroundColor: '#007BFF', elevation: 5 },
                    isToday && !isSelected && { borderColor: '#007BFF', borderWidth: 1 }
                ]}
            >
                <Text style={[styles.dayName, isSelected && { color: 'rgba(255,255,255,0.7)' }]}>{dayName}</Text>
                <Text style={[styles.dayNumber, isSelected && { color: '#fff' }]}>{dayNumber}</Text>
                {isToday && <View style={[styles.todayDot, isSelected && { backgroundColor: '#fff' }]} />}
            </TouchableOpacity>
        );
    };

    const renderTask = ({ item }) => {
        const isAdminSuggestion = item.type === 'admin' || item.isAdminSuggestion; // Read-only admin task
        const isAdoptedTask = !!item.originalTaskId; // Personal task linked to admin task
        const showBadge = isAdminSuggestion || isAdoptedTask;

        return (
            <Surface style={[styles.taskCard, showBadge && { borderLeftWidth: 4, borderLeftColor: '#6200EE' }]} elevation={2}>
                <LinearGradient
                    colors={item.isCompleted ? ['#f8f9fa', '#f8f9fa'] : ['#ffffff', '#fcfcfc']}
                    style={styles.taskGradient}
                >
                    <Checkbox.Android
                        status={item.isCompleted ? 'checked' : 'unchecked'}
                        onPress={() => {
                            if (isAdminSuggestion && !item.isCompleted) {
                                // If admin task is NOT completed, clicking it should probably "adopt" it or just mark it?
                                // For now, let's treat it as a normal toggle, but backend will need to handle "creating" the personal copy if it doesn't exist.
                                // Actually, my controller logic handles fetching. 
                                // But `updateTask` only updates an EXISTING task.
                                // If this is an "isAdminSuggestion" (from controller), it has an _id.
                                // If I call updateTask(id, isCompleted: true), it will try to update the ADMIN task? NO!
                                // API Check: updateTask calls `findOneAndUpdate({ _id: req.params.id, user: req.user.id })`.
                                // So it will FAIL if I try to update the admin task directly.

                                // SOLUTION: 
                                // I need a "Student clone" method.
                                // Or, simpler for now: interacting with an admin task opens a prompt "Add to my plan?"
                                Alert.alert(
                                    "Accept Assignment",
                                    "This is a teacher-assigned task. Add it to your personal progress?",
                                    [
                                        { text: "Cancel", style: 'cancel' },
                                        {
                                            text: "Add & Complete",
                                            onPress: async () => {
                                                // Create a personal copy
                                                try {
                                                    await createTask({
                                                        title: item.title,
                                                        date: item.date,
                                                        subject: item.subject?._id,
                                                        chapter: item.chapter?._id,
                                                        isGlobal: false,
                                                        isCompleted: true, // Mark as done immediately? or just add?
                                                        originalTaskId: item._id
                                                    }).unwrap();
                                                } catch (e) {
                                                    console.error(e);
                                                    Alert.alert("Error", "Could not add task.");
                                                }
                                            }
                                        }
                                    ]
                                );
                            } else {
                                toggleComplete(item);
                            }
                        }}
                        color="#28A745"
                        uncheckedColor={isAdminSuggestion ? "#6200EE" : "#ccc"}
                    />
                    <TouchableOpacity
                        style={styles.taskTextContainer}
                        onPress={() => !isAdminSuggestion && openEditModal(item)}
                        activeOpacity={0.7}
                        disabled={isAdminSuggestion}
                    >
                        {showBadge && (
                            <Text style={{ fontSize: 10, color: '#6200EE', fontWeight: 'bold', marginBottom: 2 }}>TEACHER ASSIGNED</Text>
                        )}
                        <Text style={[styles.taskTitle, item.isCompleted && styles.completedText]}>{item.title}</Text>
                        <View style={styles.tagRow}>
                            <View style={[styles.subjectTag, { backgroundColor: theme.colors.primary + '15' }]}>
                                <Text style={[styles.tagText, { color: theme.colors.primary }]}>{item.subject?.name}</Text>
                            </View>
                            {item.chapter && (
                                <Text style={styles.chapterSubtitle}>• {item.chapter.title}</Text>
                            )}
                        </View>
                    </TouchableOpacity>

                    {!isAdminSuggestion && (
                        <View style={styles.actionButtons}>
                            <IconButton
                                icon="pencil-outline"
                                iconColor={theme.colors.primary}
                                size={20}
                                onPress={() => openEditModal(item)}
                                style={styles.actionBtn}
                            />
                            <IconButton
                                icon="trash-can-outline"
                                iconColor="#FF3B30"
                                size={20}
                                onPress={() => handleDelete(item._id)}
                                style={styles.actionBtn}
                            />
                        </View>
                    )}
                </LinearGradient>
            </Surface>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: '#F8F9FE' }]}>
            <BrandHeader
                title="Study Planner"
                subtitle="Your path to success"
            />

            <View style={styles.summarySection}>
                <Surface style={styles.summaryCard} elevation={2}>
                    <LinearGradient colors={['#28A745', '#007BFF']} style={styles.summaryGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                        <View style={styles.summaryContent}>
                            <View>
                                <Text style={styles.summaryTitle}>Weekly Progress</Text>
                                <Text style={styles.summarySubtitle}>Keep pushing your limits!</Text>
                            </View>
                            <View style={styles.progressCircle}>
                                <Text style={styles.progressText}>{tasks.filter(t => t.isCompleted).length}/{tasks.length}</Text>
                                <Text style={styles.progressLabel}>TASKS</Text>
                            </View>
                        </View>
                    </LinearGradient>
                </Surface>
            </View>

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
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{tasks.length} {tasks.length === 1 ? 'TASK' : 'TASKS'}</Text>
                    </View>
                </View>

                {isLoadingTasks ? (
                    <View style={styles.loaderContainer}>
                        <ActivityIndicator size="large" color="#007BFF" />
                        <Text style={styles.loaderText}>Loading your schedule...</Text>
                    </View>
                ) : (
                    <Animated.FlatList
                        data={tasks}
                        renderItem={renderTask}
                        keyExtractor={(item) => item._id}
                        contentContainerStyle={styles.taskList}
                        style={{ opacity: fadeAnim }}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <IconButton icon="calendar-heart" size={80} iconColor="#E0E0E0" />
                                <Text style={styles.emptyTitle}>Nothing scheduled yet</Text>
                                <Text style={styles.emptySubtitle}>A clear day is a great chance to plan ahead!</Text>
                            </View>
                        }
                    />
                )}
            </View>

            <FAB
                style={[styles.fab, { backgroundColor: '#007BFF' }]}
                icon="calendar-plus"
                onPress={() => { closeModal(); setModalVisible(true); }}
                color="#fff"
                label="NEW TASK"
                extended={tasks.length === 0}
            />

            <Portal>
                <Modal
                    visible={modalVisible}
                    onDismiss={closeModal}
                    contentContainerStyle={[styles.modalContent, { backgroundColor: '#fff' }]}
                >
                    <Text style={styles.modalTitle}>{editingTaskId ? 'Update Study Goal' : 'New Study Goal'}</Text>

                    <TextInput
                        label="Task Title (e.g., Practice Calculus)"
                        value={taskTitle}
                        onChangeText={setTaskTitle}
                        mode="outlined"
                        style={styles.input}
                        outlineColor="#eee"
                        activeOutlineColor="#007BFF"
                    />

                    <Text style={styles.label}>Choose Subject</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                        {subjects.map((sub, index) => (
                            <TouchableOpacity
                                key={`planner-subject-${sub._id || index}-${index}`}
                                style={[styles.chip, selectedSubject === sub._id && { backgroundColor: '#007BFF' }]}
                                onPress={() => setSelectedSubject(sub._id)}
                            >
                                <Text style={[styles.chipText, selectedSubject === sub._id && { color: '#fff' }]}>{sub.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    <View style={styles.modalActions}>
                        <Button mode="text" onPress={closeModal} textColor="#FF3B30">Cancel</Button>
                        <Button
                            mode="contained"
                            onPress={handleSaveTask}
                            loading={isCreating || isUpdating}
                            style={styles.modalBtn}
                            buttonColor="#007BFF"
                        >
                            {editingTaskId ? 'Save Changes' : 'Confirm'}
                        </Button>
                    </View>
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    summarySection: { padding: 20, marginTop: 15, zIndex: 11 },
    summaryCard: { borderRadius: 25, overflow: 'hidden' },
    summaryGradient: { padding: 20 },
    summaryContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    summaryTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    summarySubtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
    progressCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
    progressText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    progressLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 8, fontWeight: 'bold' },
    calendarContainer: { marginTop: 0 },
    dateList: { paddingHorizontal: 20, paddingBottom: 10 },
    dateItem: { width: 65, height: 85, borderRadius: 20, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginHorizontal: 6, elevation: 4 },
    dayName: { fontSize: 11, color: '#999', fontWeight: 'bold' },
    dayNumber: { fontSize: 22, fontWeight: 'bold', marginTop: 4, color: '#333' },
    todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#007BFF', marginTop: 4 },
    tasksSection: { flex: 1, padding: 25 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    sectionTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    badge: { backgroundColor: '#E3F2FD', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginLeft: 12 },
    badgeText: { color: '#007BFF', fontSize: 10, fontWeight: 'bold' },
    taskList: { paddingBottom: 100 },
    taskCard: { backgroundColor: '#fff', borderRadius: 20, marginBottom: 15, overflow: 'hidden' },
    taskGradient: { flexDirection: 'row', alignItems: 'center', padding: 15 },
    taskTextContainer: { flex: 1, marginLeft: 10 },
    taskTitle: { fontSize: 17, fontWeight: '700', color: '#333' },
    tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
    subjectTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    tagText: { fontSize: 11, fontWeight: 'bold' },
    chapterSubtitle: { fontSize: 12, color: '#888', marginLeft: 8 },
    completedText: { textDecorationLine: 'line-through', color: '#aaa' },
    actionButtons: { flexDirection: 'row' },
    actionBtn: { margin: 0 },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },
    loaderText: { marginTop: 15, color: '#666', fontSize: 14 },
    emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 40 },
    emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#444', marginTop: 10 },
    emptySubtitle: { color: '#999', textAlign: 'center', marginTop: 8, lineHeight: 20 },
    emptyBtn: { marginTop: 25, borderRadius: 12 },
    fab: { position: 'absolute', right: 25, bottom: 25, borderRadius: 20, elevation: 6 },
    modalContent: { margin: 25, padding: 30, borderRadius: 30 },
    modalTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 25, color: '#333' },
    input: { marginBottom: 20, backgroundColor: '#fff' },
    label: { fontSize: 15, fontWeight: '700', color: '#444', marginBottom: 15 },
    chipScroll: { marginBottom: 30 },
    chip: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 15, backgroundColor: '#F0F2F5', marginRight: 12 },
    chipText: { fontSize: 14, fontWeight: '600', color: '#666' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
    modalBtn: { marginLeft: 15, borderRadius: 12, paddingHorizontal: 20 }
});

export default StudyPlannerScreen;

