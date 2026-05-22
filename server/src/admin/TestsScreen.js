import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, RadioButton, useTheme } from 'react-native-paper';
import { useGetAllTestsQuery, useCreateTestMutation, useUpdateTestMutation, useDeleteTestMutation } from '../redux/apis/testApi';
import { useGetAllSubjectsQuery, useGetChaptersBySubjectQuery } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';

const TestsScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data: testsData, isLoading, refetch } = useGetAllTestsQuery();
    const { data: subjectsData } = useGetAllSubjectsQuery();
    const [createTest, { isLoading: isCreating }] = useCreateTestMutation();
    const [updateTest, { isLoading: isUpdating }] = useUpdateTestMutation();
    const [deleteTest] = useDeleteTestMutation();

    const [refreshing, setRefreshing] = useState(false);
    const [visible, setVisible] = useState(false);
    const [title, setTitle] = useState('');
    const [type, setType] = useState('daily');
    const [duration, setDuration] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [mockModule, setMockModule] = useState('1');
    const [category, setCategory] = useState('Regular');
    const [selectedChapter, setSelectedChapter] = useState('');
    const [editingTestId, setEditingTestId] = useState(null);

    // Fetch chapters dynamically when subject is selected
    const { data: chaptersData, isLoading: loadingChapters } = useGetChaptersBySubjectQuery(selectedSubject, {
        skip: !selectedSubject
    });
    const chapters = chaptersData?.data?.chapters || [];

    // New Filtering States
    const [filterType, setFilterType] = useState('all'); // 'all', 'daily', 'mock'
    const [selectedModule, setSelectedModule] = useState(null); // null, 1, 2, 3

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const showModal = (modOrTest = null) => {
        if (typeof modOrTest === 'number') {
            setMockModule(modOrTest.toString());
            setType('mock');
        } else if (modOrTest && modOrTest._id) {
            // It's a test object for editing
            setTitle(modOrTest.title);
            setType(modOrTest.type);
            setDuration(modOrTest.duration.toString());
            setSelectedSubject(modOrTest.subject?._id || '');
            setCategory(modOrTest.category || 'Regular');
            setSelectedChapter(modOrTest.chapter?._id || '');
            setMockModule(modOrTest.mockModule?.toString() || '1');
            setEditingTestId(modOrTest._id);
        }
        setVisible(true);
    };

    const hideModal = () => {
        setVisible(false);
        setTitle('');
        setType('daily');
        setDuration('');
        setSelectedSubject('');
        setCategory('Regular');
        setSelectedChapter('');
        setMockModule('1');
        setEditingTestId(null);
    };

    const handleSave = async () => {
        if (!title || !duration || (type !== 'mock' && !selectedSubject)) {
            Alert.alert("Error", "Please fill all fields");
            return;
        }

        try {
            const testData = {
                title,
                type,
                duration: Number(duration),
                subject: selectedSubject || undefined,
                chapter: selectedChapter || undefined,
                category,
                mockModule: type === 'mock' ? Number(mockModule) : undefined
            };

            if (editingTestId) {
                await updateTest({ id: editingTestId, ...testData }).unwrap();
                Alert.alert("Success", "Test updated successfully!");
            } else {
                await createTest(testData).unwrap();
                Alert.alert("Success", "Test created successfully!");
            }
            hideModal();
        } catch (err) {
            console.error("Failed to save test", err);
            Alert.alert("Error", `Failed to ${editingTestId ? 'update' : 'create'} test.`);
        }
    };

    const handleDelete = (id) => {
        Alert.alert("Delete Test", "Are you sure? This will delete all questions in it.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => deleteTest(id) }
        ]);
    };

    if (isLoading && !refreshing) return <ActivityIndicator style={{ flex: 1 }} size="large" color={theme.colors.primary} />;

    const tests = testsData?.data?.tests || [];
    const subjects = subjectsData?.data?.subjects || [];

    const getModuleCount = (modNum) => tests.filter(t => t.type === 'mock' && t.mockModule === modNum).length;

    // Apply Filters
    const filteredTests = tests.filter(test => {
        if (filterType !== 'all' && test.type !== filterType) return false;
        if (filterType === 'mock' && selectedModule !== null && test.mockModule !== selectedModule) return false;
        return true;
    });

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <Text style={styles.headerTitle}>Manage Tests</Text>
            </LinearGradient>

            <FlatList
                data={filteredTests}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#007BFF']} />
                }
                ListHeaderComponent={
                    <View>
                        {/* Filter Bar */}
                        <View style={styles.filterBar}>
                            {['all', 'daily', 'mock'].map(t => (
                                <Button
                                    key={t}
                                    mode={filterType === t ? 'contained' : 'outlined'}
                                    onPress={() => {
                                        setFilterType(t);
                                        setSelectedModule(null);
                                    }}
                                    style={styles.filterChip}
                                    compact
                                >
                                    {t.toUpperCase()}
                                </Button>
                            ))}
                        </View>

                        {filterType === 'mock' && (
                            <View style={styles.summaryContainer}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                    <Text style={styles.summaryTitle}>Mock Module Management</Text>
                                    {selectedModule && (
                                        <Button compact mode="text" onPress={() => setSelectedModule(null)}>Show All Mock</Button>
                                    )}
                                </View>
                                <View style={styles.badgeRow}>
                                    {[1, 2, 3].map(num => (
                                        <TouchableOpacity
                                            key={num}
                                            style={[styles.moduleBadge, selectedModule === num && styles.activeModule]}
                                            onPress={() => setSelectedModule(num === selectedModule ? null : num)}
                                        >
                                            <View style={[styles.badgeCircle, { backgroundColor: getModuleCount(num) > 0 ? '#28A745' : '#ffa000' }]}>
                                                <Text style={styles.badgeText}>{getModuleCount(num)}</Text>
                                            </View>
                                            <Text style={styles.badgeLabel}>Module {num}</Text>
                                            {selectedModule === num && (
                                                <IconButton icon="plus-circle" size={16} iconColor="#007BFF" style={{ margin: 0, marginTop: 5 }} onPress={() => showModal(num)} />
                                            )}
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        {filterType === 'mock' && selectedModule && (
                            <View style={styles.moduleHeader}>
                                <Text style={styles.moduleHeaderText}>Module {selectedModule} Tests</Text>
                                <Button icon="plus" mode="outlined" onPress={() => showModal(selectedModule)} compact>
                                    Add Test
                                </Button>
                            </View>
                        )}
                    </View>
                }
                renderItem={({ item }) => (
                    <Card style={styles.card} onPress={() => navigation.navigate('AdminQuestions', { testId: item._id, testTitle: item.title })}>
                        <Card.Title
                            title={item.title}
                            subtitle={`${item.type.toUpperCase()}${item.type === 'mock' ? ` (M${item.mockModule})` : ` (${item.category || 'Regular'})`} • ${item.duration}m • ${item.totalMarks} Marks`}
                            left={(props) => <IconButton {...props} icon={item.category === 'PYQ' ? 'trophy' : item.category === 'NCERT' ? 'book-open-variant' : 'clipboard-text'} iconColor={theme.colors.primary} />}
                            right={(props) => (
                                <View style={{ flexDirection: 'row' }}>
                                    <IconButton {...props} icon="pencil" iconColor={theme.colors.primary} onPress={() => showModal(item)} />
                                    <IconButton {...props} icon="delete" iconColor={theme.colors.error} onPress={() => handleDelete(item._id)} />
                                </View>
                            )}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No tests found. Create one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modal}>
                    <Text style={styles.modalTitle}>{editingTestId ? 'Update Test' : 'New Test'}</Text>
                    <TextInput label="Test Title" value={title} onChangeText={setTitle} style={styles.input} mode="outlined" />

                    <View style={styles.radioGroup}>
                        <Text style={styles.label}>Type:</Text>
                        <RadioButton.Group onValueChange={newValue => setType(newValue)} value={type}>
                            <View style={styles.radioItem}><RadioButton value="daily" /><Text>Daily</Text></View>
                            <View style={styles.radioItem}><RadioButton value="chapter-wise" /><Text>Chapter</Text></View>
                            <View style={styles.radioItem}><RadioButton value="mock" /><Text>Mock</Text></View>
                        </RadioButton.Group>
                    </View>

                    <TextInput label="Duration (mins)" value={duration} onChangeText={setDuration} keyboardType="numeric" style={styles.input} mode="outlined" />

                    {type === 'mock' && (
                        <View style={styles.radioGroup}>
                            <Text style={styles.label}>Module:</Text>
                            <RadioButton.Group onValueChange={newValue => setMockModule(newValue)} value={mockModule}>
                                <View style={styles.radioItem}><RadioButton value="1" /><Text>M1</Text></View>
                                <View style={styles.radioItem}><RadioButton value="2" /><Text>M2</Text></View>
                                <View style={styles.radioItem}><RadioButton value="3" /><Text>M3</Text></View>
                            </RadioButton.Group>
                        </View>
                    )}

                    {type !== 'mock' && (
                        <View style={styles.subjectContainer}>
                            <Text style={styles.label}>Select Subject:</Text>
                            <FlatList
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                data={subjects}
                                keyExtractor={item => item._id}
                                renderItem={({ item }) => (
                                    <Button
                                        mode={selectedSubject === item._id ? 'contained' : 'outlined'}
                                        onPress={() => setSelectedSubject(item._id)}
                                        style={styles.subjectButton}
                                        compact
                                    >
                                        {item.name}
                                    </Button>
                                )}
                            />
                        </View>
                    )}

                    {type === 'chapter-wise' && selectedSubject && (
                        <View style={styles.subjectContainer}>
                            <Text style={styles.label}>Select Category:</Text>
                            <View style={styles.radioGroup}>
                                <RadioButton.Group onValueChange={newValue => setCategory(newValue)} value={category}>
                                    <View style={styles.radioItem}><RadioButton value="Regular" /><Text>Regular</Text></View>
                                    <View style={styles.radioItem}><RadioButton value="PYQ" /><Text>PYQ</Text></View>
                                    <View style={styles.radioItem}><RadioButton value="MCQ" /><Text>MCQ</Text></View>
                                    <View style={styles.radioItem}><RadioButton value="NCERT" /><Text>NCERT</Text></View>
                                </RadioButton.Group>
                            </View>
                            <Text style={styles.label}>Select Chapter:</Text>
                            {loadingChapters ? (
                                <ActivityIndicator size="small" color={theme.colors.primary} />
                            ) : (
                                <FlatList
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    data={chapters}
                                    keyExtractor={item => item._id}
                                    renderItem={({ item }) => (
                                        <Button
                                            mode={selectedChapter === item._id ? 'contained' : 'outlined'}
                                            onPress={() => setSelectedChapter(item._id)}
                                            style={styles.subjectButton}
                                            compact
                                        >
                                            {item.title}
                                        </Button>
                                    )}
                                />
                            )}
                        </View>
                    )}

                    <Button
                        mode="contained"
                        onPress={handleSave}
                        loading={isCreating || isUpdating}
                        disabled={isCreating || isUpdating}
                        style={styles.saveButton}
                    >
                        {editingTestId ? 'Update Test' : 'Save Test'}
                    </Button>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" onPress={() => showModal(selectedModule)} label="New Test" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginLeft: 10 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 3, backgroundColor: '#fff' },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: '#007BFF' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 15 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#007BFF' },
    label: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, color: '#666', marginTop: 5 },
    input: { marginBottom: 15, backgroundColor: '#fff' },
    saveButton: { marginTop: 10, backgroundColor: '#007BFF' },
    radioGroup: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, flexWrap: 'wrap' },
    radioItem: { flexDirection: 'row', alignItems: 'center', marginRight: 15 },
    subjectContainer: { marginBottom: 15 },
    subjectButton: { marginRight: 10, marginBottom: 8 },
    summaryContainer: { backgroundColor: '#fff', padding: 15, borderRadius: 15, marginBottom: 20, elevation: 2 },
    summaryTitle: { fontSize: 16, fontWeight: 'bold', color: '#007BFF', marginBottom: 12 },
    badgeRow: { flexDirection: 'row', justifyContent: 'space-around' },
    moduleBadge: { alignItems: 'center' },
    badgeCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 5 },
    badgeText: { color: '#fff', fontWeight: 'bold' },
    badgeLabel: { fontSize: 12, color: '#666' },
    filterBar: { flexDirection: 'row', marginBottom: 15, justifyContent: 'center' },
    filterChip: { marginHorizontal: 5, borderRadius: 20 },
    activeModule: { borderBottomWidth: 2, borderBottomColor: '#007BFF', paddingBottom: 5 },
    moduleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingHorizontal: 5 },
    moduleHeaderText: { fontSize: 18, fontWeight: 'bold', color: '#333' }
});

export default TestsScreen;

