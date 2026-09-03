/**
 * TestsScreen - Admin panel for managing mock and daily assessments.
 * Optimized for dynamic theme support and hierarchical module management.
 */
import React, { useState } from 'react';
import { View, StyleSheet, FlatList, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, RadioButton, useTheme, Surface, SegmentedButtons } from 'react-native-paper';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useGetAllTestsQuery, useCreateTestMutation, useUpdateTestMutation, useDeleteTestMutation } from '../redux/apis/testApi';
import { useGetAllSubjectsQuery, useGetChaptersBySubjectQuery } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';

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
    const [className, setClassName] = useState('');
    const [unitName, setUnitName] = useState('');
    const [unitNumber, setUnitNumber] = useState('');

    // Fetch chapters dynamically when subject is selected
    const { data: chaptersData, isLoading: loadingChapters } = useGetChaptersBySubjectQuery(selectedSubject, {
        skip: !selectedSubject
    });
    const chapters = chaptersData?.data?.chapters || [];

    // New Filtering States
    const [filterType, setFilterType] = useState('all'); // 'all', 'daily', 'mock'
    const [selectedModule, setSelectedModule] = useState(null); // null, 1..6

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
            setClassName(modOrTest.className || '');
            setUnitName(modOrTest.unitName || '');
            setUnitNumber(modOrTest.unitNumber?.toString() || '');
            setEditingTestId(modOrTest._id);
        } else if (modOrTest && typeof modOrTest === 'object') {
            // Pre-fill for hierarchical addition
            if (modOrTest.className) setClassName(modOrTest.className);
            if (modOrTest.unitName) setUnitName(modOrTest.unitName);
            if (modOrTest.unitNumber) setUnitNumber(modOrTest.unitNumber.toString());
            if (modOrTest.mockModule) setMockModule(modOrTest.mockModule.toString());
            setType('mock');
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
        setClassName('');
        setUnitName('');
        setUnitNumber('');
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
                mockModule: type === 'mock' ? Number(mockModule) : undefined,
                className: (type === 'mock' && mockModule === '6') ? className : undefined,
                unitName: (type === 'mock' && mockModule === '6') ? unitName : undefined,
                unitNumber: (type === 'mock' && mockModule === '6' && unitNumber) ? Number(unitNumber) : undefined,
                markingScheme: {
                    type: 'NEET',
                    correctMarks: 4,
                    negativeMarks: 1
                }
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

    // Get Suggestions for Class and Unit
    const existingClasses = [...new Set(tests.filter(t => t.type === 'mock').map(t => t.className).filter(Boolean))].sort();
    const existingUnits = [...new Set(tests.filter(t => t.type === 'mock' && (!className || t.className === className)).map(t => t.unitName).filter(Boolean))].sort();

    // Grouping for Mock View
    const groupedMockTests = {};
    if (filterType === 'mock' && selectedModule) {
        const moduleTests = tests.filter(t => t.type === 'mock' && t.mockModule === selectedModule);
        moduleTests.forEach(test => {
            const cls = test.className || 'General';
            const unitKey = test.unitNumber ? `Unit ${test.unitNumber}: ${test.unitName}` : (test.unitName || 'General Units');

            if (!groupedMockTests[cls]) groupedMockTests[cls] = {};
            if (!groupedMockTests[cls][unitKey]) groupedMockTests[cls][unitKey] = [];
            groupedMockTests[cls][unitKey].push(test);
        });
    }

    // Apply Filters for List View
    const filteredTests = tests.filter(test => {
        if (filterType !== 'all' && test.type !== filterType) return false;
        if (filterType === 'mock' && selectedModule !== null && test.mockModule !== selectedModule) return false;
        return true;
    });

    return (
        <Animated.View style={styles.container} layout={LinearTransition.springify()}>
            <BrandHeader title="Manage Tests" subtitle="Assessment Management" showBack navigation={navigation} />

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
                                    {[1, 2, 3, 4, 5, 6].map(num => (
                                        <TouchableOpacity
                                            key={num}
                                            style={[styles.moduleBadge, selectedModule === num && styles.activeModule]}
                                            onPress={() => setSelectedModule(num === selectedModule ? null : num)}
                                        >
                                            <View style={[styles.badgeCircle, { backgroundColor: getModuleCount(num) > 0 ? '#28A745' : '#ffa000' }]}>
                                                <Text style={styles.badgeText}>{getModuleCount(num)}</Text>
                                            </View>
                                            <Text style={styles.badgeLabel}>M{num}</Text>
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
                                <Button
                                    icon="plus"
                                    mode="contained"
                                    onPress={() => showModal(selectedModule)}
                                    compact
                                    buttonColor="#007BFF"
                                    textColor="#fff"
                                    style={{ borderRadius: 8 }}
                                >
                                    Add Normal Mock Test
                                </Button>
                            </View>
                        )}

                        {filterType === 'mock' && selectedModule === 6 && (
                            <View style={styles.hierarchyContainer}>
                                <View style={styles.hierarchyHeader}>
                                    <Text style={styles.hierarchyTitle}>Module 6 Hierarchical Addition</Text>
                                    <Button
                                        icon="layers-plus"
                                        mode="contained-tonal"
                                        labelStyle={{ fontSize: 11 }}
                                        onPress={() => showModal({ mockModule: 6 })}
                                        style={{ borderRadius: 8 }}
                                    >
                                        Add New Class
                                    </Button>
                                </View>

                                {Object.keys(groupedMockTests).map((cls, idx) => (
                                    <Animated.View
                                        key={cls}
                                        style={styles.classSection}
                                        entering={FadeInDown.delay(idx * 100).springify()}
                                        layout={LinearTransition}
                                    >
                                        <View style={styles.classHeader}>
                                            <IconButton icon="school" size={20} iconColor="#4A69BD" style={{ margin: 0 }} />
                                            <Text style={styles.classTitle}>{cls}</Text>
                                            <IconButton icon="plus" size={18} onPress={() => showModal({ mockModule: 6, className: cls })} />
                                        </View>

                                        {Object.keys(groupedMockTests[cls]).map(unt => (
                                            <Surface key={unt} style={styles.unitSurface} elevation={1}>
                                                <View style={styles.unitHeader}>
                                                    <IconButton icon="folder-outline" size={16} iconColor="#666" style={{ margin: 0 }} />
                                                    <Text style={styles.unitTitle}>{unt}</Text>
                                                    <IconButton
                                                        icon="playlist-plus"
                                                        size={22}
                                                        iconColor="#28A745"
                                                        onPress={() => {
                                                            const match = unt.match(/Unit (\d+): (.+)/);
                                                            showModal({
                                                                mockModule: 6,
                                                                className: cls,
                                                                unitNumber: match ? match[1] : '',
                                                                unitName: match ? match[2] : unt
                                                            });
                                                        }}
                                                    />
                                                </View>
                                                {groupedMockTests[cls][unt].map(test => (
                                                    <TouchableOpacity
                                                        key={test._id}
                                                        style={styles.testItem}
                                                        onPress={() => navigation.navigate('AdminQuestions', { testId: test._id, testTitle: test.title })}
                                                    >
                                                        <View style={styles.testItemContent}>
                                                            <IconButton icon="file-document-edit-outline" size={18} iconColor="#666" style={{ margin: 0 }} />
                                                            <View style={{ flex: 1 }}>
                                                                <Text style={styles.testItemTitle}>{test.title}</Text>
                                                                <Text style={styles.testItemMeta}>{test.duration}m • {test.totalMarks} Marks</Text>
                                                            </View>
                                                            <IconButton icon="pencil" size={18} onPress={() => showModal(test)} />
                                                            <IconButton icon="delete" size={18} iconColor={theme.colors.error} onPress={() => handleDelete(test._id)} />
                                                        </View>
                                                    </TouchableOpacity>
                                                ))}
                                            </Surface>
                                        ))}
                                    </Animated.View>
                                ))}
                            </View>
                        )}
                    </View>
                }
                renderItem={({ item, index }) => {
                    if (filterType === 'mock' && selectedModule === 6) return null;
                    return (
                        <Animated.View entering={FadeInDown.delay(index * 50).springify()} layout={LinearTransition}>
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
                                {item.type === 'mock' && (
                                    <Card.Content style={{ paddingTop: 0, marginTop: -10 }}>
                                        <Text style={{ fontSize: 10, color: '#666', fontStyle: 'italic' }}>
                                            {item.className || 'General'} › {item.unitName || 'Units'}
                                        </Text>
                                    </Card.Content>
                                )}
                            </Card>
                        </Animated.View>
                    );
                }}
                ListEmptyComponent={<Text style={styles.emptyText}>No tests found. Create one!</Text>}
            />

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modal, { backgroundColor: theme.dark ? '#1E293B' : '#FFFFFF' }]}>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                        <Text style={[styles.modalTitle, { color: theme.dark ? '#F8FAFC' : '#0F172A' }]}>{editingTestId ? 'Update Test' : 'New Test'}</Text>
                        <TextInput label="Test Title" value={title} onChangeText={setTitle} style={styles.input} mode="outlined" />

                        <Text style={[styles.label, { color: theme.dark ? '#F8FAFC' : '#0F172A' }]}>Test Type</Text>
                        <SegmentedButtons
                            value={type}
                            onValueChange={setType}
                            buttons={[
                                { value: 'daily', label: 'Daily' },
                                { value: 'chapter-wise', label: 'Chapter' },
                                { value: 'mock', label: 'Mock' },
                            ]}
                            style={{ marginBottom: 16 }}
                        />

                        <TextInput label="Duration (mins)" value={duration} onChangeText={setDuration} keyboardType="numeric" style={styles.input} mode="outlined" />

                        {type === 'mock' && (
                            <View style={{ marginBottom: 16 }}>
                                <Text style={[styles.label, { color: theme.dark ? '#F8FAFC' : '#0F172A' }]}>Mock Module</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row', marginTop: 6, marginBottom: 6 }}>
                                    {[1, 2, 3, 4, 5, 6].map(m => (
                                        <TouchableOpacity
                                            key={`mod-pill-${m}`}
                                            onPress={() => setMockModule(m.toString())}
                                            style={{
                                                paddingHorizontal: 16,
                                                paddingVertical: 10,
                                                borderRadius: 12,
                                                marginRight: 8,
                                                backgroundColor: mockModule === m.toString() ? theme.colors.primary : (theme.dark ? '#334155' : '#E2E8F0'),
                                            }}
                                        >
                                            <Text style={{ color: mockModule === m.toString() ? '#FFFFFF' : (theme.dark ? '#F8FAFC' : '#0F172A'), fontWeight: '700' }}>
                                                M{m}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        {type === 'mock' && mockModule === '6' && (
                            <View style={{ marginBottom: 16 }}>
                                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                                    <TextInput label="Class (e.g. 11th, 12th)" value={className} onChangeText={setClassName} style={[styles.input, { flex: 1, marginBottom: 0 }]} mode="outlined" />
                                    <TextInput label="Unit #" value={unitNumber} onChangeText={setUnitNumber} keyboardType="numeric" style={[styles.input, { width: 90, marginBottom: 0 }]} mode="outlined" />
                                </View>
                                {existingClasses.length > 0 && (
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, marginTop: 4 }}>
                                        {existingClasses.map(c => (
                                            <Button key={c} mode="outlined" compact style={{ marginRight: 8 }} onPress={() => setClassName(c)} labelStyle={{ fontSize: 11 }}>{c}</Button>
                                        ))}
                                    </ScrollView>
                                )}

                                <TextInput label="Unit Name (e.g. Mechanics)" value={unitName} onChangeText={setUnitName} style={styles.input} mode="outlined" />
                                {existingUnits.length > 0 && (
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, marginTop: 4 }}>
                                        {existingUnits.map(u => (
                                            <Button key={u} mode="outlined" compact style={{ marginRight: 8 }} onPress={() => setUnitName(u)} labelStyle={{ fontSize: 11 }}>{u}</Button>
                                        ))}
                                    </ScrollView>
                                )}
                            </View>
                        )}

                        {type !== 'mock' && (
                            <View style={styles.subjectContainer}>
                                <Text style={[styles.label, { color: theme.dark ? '#F8FAFC' : '#0F172A' }]}>Select Subject:</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                                    {subjects.map(item => (
                                        <Button
                                            key={item._id}
                                            mode={selectedSubject === item._id ? 'contained' : 'outlined'}
                                            onPress={() => setSelectedSubject(item._id)}
                                            style={styles.subjectButton}
                                            compact
                                            labelStyle={{ fontSize: 11 }}
                                        >
                                            {item.name}
                                        </Button>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        {type === 'chapter-wise' && selectedSubject && (
                            <View style={styles.subjectContainer}>
                                <Text style={[styles.label, { color: theme.dark ? '#F8FAFC' : '#0F172A' }]}>Select Category:</Text>
                                <SegmentedButtons
                                    value={category}
                                    onValueChange={setCategory}
                                    buttons={[
                                        { value: 'Regular', label: 'Reg', dense: true },
                                        { value: 'PYQ', label: 'PYQ', dense: true },
                                        { value: 'MCQ', label: 'MCQ', dense: true },
                                        { value: 'NCERT', label: 'CERT', dense: true },
                                    ]}
                                    style={{ marginBottom: 15 }}
                                />

                                <View>
                                    <Text style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>Select Chapter:</Text>
                                    {loadingChapters ? <ActivityIndicator size="small" /> : (
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectContainer}>
                                            {chapters.map(c => (
                                                <Button
                                                    key={c._id}
                                                    mode={selectedChapter === c._id ? "contained" : "outlined"}
                                                    onPress={() => setSelectedChapter(c._id)}
                                                    style={styles.subjectButton}
                                                >
                                                    {c.title}
                                                </Button>
                                            ))}
                                        </ScrollView>
                                    )}
                                </View>
                            </View>
                        )}

                        <Button mode="contained" onPress={handleSave} loading={isCreating || isUpdating} style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}>
                            {editingTestId ? 'Update Exam' : 'Save & Publish'}
                        </Button>
                    </ScrollView>
                </Modal>
            </Portal>

            {filterType !== 'mock' && (
                <FAB
                    style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                    icon="plus"
                    color="#FFF"
                    onPress={() => showModal(selectedModule)}
                    label="New Test"
                />
            )}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    listContent: { padding: 15 },
    card: { marginBottom: 15, borderRadius: 20, borderWidth: 1 },
    fab: { position: 'absolute', margin: 20, right: 0, bottom: 80, backgroundColor: '#1A1C1E', borderRadius: 20 },
    emptyText: { textAlign: 'center', marginTop: 50, fontSize: 14, fontWeight: '500' },
    modal: {
        padding: 24,
        width: '90%',
        maxWidth: 550,
        alignSelf: 'center',
        borderRadius: 24,
        maxHeight: '85%',
        elevation: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 20
    },
    modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    label: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, marginTop: 5 },
    input: { marginBottom: 15, backgroundColor: 'transparent' },
    saveButton: { marginTop: 10, borderRadius: 12, paddingVertical: 8 },
    radioGroup: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, flexWrap: 'wrap' },
    radioItem: { flexDirection: 'row', alignItems: 'center', marginRight: 15 },
    subjectContainer: { marginBottom: 15 },
    subjectButton: { marginRight: 10, marginBottom: 8 },
    summaryContainer: { padding: 15, borderRadius: 20, marginBottom: 20, elevation: 0, borderWidth: 1 },
    summaryTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 12 },
    badgeRow: { flexDirection: 'row', justifyContent: 'space-around' },
    moduleBadge: { alignItems: 'center', padding: 5 },
    badgeCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 5 },
    badgeText: { color: '#fff', fontWeight: 'bold', fontSize: 11 },
    badgeLabel: { fontSize: 10, color: '#888', fontWeight: 'bold' },
    filterBar: { flexDirection: 'row', marginBottom: 15, justifyContent: 'center', gap: 10 },
    filterChip: { borderRadius: 15, elevation: 0 },
    activeModule: { borderRadius: 12, borderWidth: 1 },
    moduleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingHorizontal: 5 },
    moduleHeaderText: { fontSize: 16, fontWeight: 'bold' },
    hierarchyContainer: { marginTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.1)', paddingTop: 15 },
    hierarchyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    hierarchyTitle: { fontSize: 14, fontWeight: 'bold', color: '#666' },
    classSection: { marginBottom: 20 },
    classHeader: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingRight: 5, marginBottom: 10 },
    classTitle: { flex: 1, fontSize: 15, fontWeight: 'bold' },
    unitSurface: { borderRadius: 15, padding: 12, marginBottom: 10, marginLeft: 10 },
    unitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', paddingBottom: 5 },
    unitTitle: { fontSize: 13, fontWeight: 'bold' },
    testItem: { marginBottom: 5 },
    testItemContent: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    testItemTitle: { fontSize: 13, fontWeight: '500' },
    testItemMeta: { fontSize: 11, color: '#999' }
});

export default TestsScreen;
