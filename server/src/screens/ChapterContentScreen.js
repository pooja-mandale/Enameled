import React, { useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Dimensions } from 'react-native';
import { Text, Card, IconButton, useTheme, SegmentedButtons } from 'react-native-paper';
import { useGetMaterialsByChapterQuery } from '../redux/apis/contentApi';
import { useGetAllTestsQuery } from '../redux/apis/testApi';
import { useGetPYQsQuery, useGetMCQsQuery } from '../redux/apis/questionApi';
import BrandHeader from '../components/BrandHeader';
import { getServerUrl } from '../utils/config';

const { width } = Dimensions.get('window');

const SectionCard = ({ id, label, icon, color, active, onPress }) => (
    <TouchableOpacity
        onPress={() => onPress(id)}
        style={[
            styles.sectionCard,
            { backgroundColor: active ? color : '#fff', borderColor: active ? color : '#e0e0e0' }
        ]}
    >
        <IconButton icon={icon} iconColor={active ? '#fff' : color} size={28} style={{ margin: 0 }} />
        <Text style={[styles.sectionLabel, { color: active ? '#fff' : '#444' }]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
);

const ChapterContentScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const { chapterId, chapterTitle } = route.params;
    const [section, setSection] = useState('NOTES');

    // Fetch Materials (for NOTES)
    const { data: materialsData, isLoading: loadingMaterials } = useGetMaterialsByChapterQuery(chapterId);

    // Fetch Tests based on category
    const { data: testsData, isLoading: loadingTests } = useGetAllTestsQuery({
        chapterId,
        category: section === 'NOTES' ? null : section
    }, {
        skip: section === 'NOTES' || section === 'NCERT'
    });

    // Fetch PYQs and MCQs
    const { data: pyqsData, isLoading: loadingPYQs } = useGetPYQsQuery(chapterId, {
        skip: section !== 'PYQ'
    });
    const { data: mcqsData, isLoading: loadingMCQs } = useGetMCQsQuery(chapterId, {
        skip: section !== 'MCQ'
    });

    const materials = materialsData?.data?.materials || [];
    const tests = testsData?.data?.tests || [];
    const pyqs = pyqsData?.data?.pyqs || [];
    const mcqs = mcqsData?.data?.mcqs || [];

    // Filter materials by category matching the section ID
    const sectionMaterials = materials.filter(m => m.category === section);

    // Combine materials, tests, and question sets into a single array
    const combinedContent = [
        ...sectionMaterials.map(m => ({ ...m, displayType: 'material' })),
        ...tests.map(t => ({ ...t, displayType: 'test' })),
        ...(section === 'PYQ' ? pyqs.map(p => ({ ...p, displayType: 'pyq' })) : []),
        ...(section === 'MCQ' ? mcqs.map(m => ({ ...m, displayType: 'mcq' })) : [])
    ];

    const sections = [
        { id: 'NOTES', label: 'Notes', icon: 'file-pdf-box', color: '#FF3B30' },
        { id: 'PYQ', label: 'PYQ', icon: 'trophy-outline', color: '#FFC107' },
        { id: 'MCQ', label: 'MCQ', icon: 'help-circle-outline', color: '#2196F3' },
        { id: 'NCERT', label: 'NCERT Line', icon: 'book-open-variant', color: '#4CAF50' },
    ];

    const renderContent = () => {
        const primaryColor = theme?.colors?.primary || '#007BFF';

        if (loadingMaterials ||
            (section === 'PYQ' && loadingPYQs) ||
            (section === 'MCQ' && loadingMCQs) ||
            (section !== 'NOTES' && section !== 'NCERT' && section !== 'PYQ' && section !== 'MCQ' && loadingTests)) {
            return <ActivityIndicator size="large" color={primaryColor} style={{ marginTop: 20 }} />;
        }

        return (
            <FlatList
                data={combinedContent}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ paddingBottom: 20 }}
                renderItem={({ item }) => {
                    const isTest = item.displayType === 'test';
                    const activeColor = sections.find(s => s.id === section)?.color || primaryColor;

                    if (isTest) {
                        return (
                            <Card style={styles.card} onPress={() => navigation.navigate('TestMode', { testId: item._id, testTitle: item.title, duration: item.duration })}>
                                <Card.Title
                                    title={item.title}
                                    subtitle={`${item.duration} mins | ${item.totalMarks} marks`}
                                    left={(props) => <IconButton {...props} icon="clipboard-text-outline" iconColor={activeColor} />}
                                    right={(props) => <IconButton {...props} icon="play-circle" iconColor={activeColor} />}
                                />
                            </Card>
                        );
                    }

                    if (item.displayType === 'pyq' || item.displayType === 'mcq') {
                        const icon = item.displayType === 'pyq' ? 'trophy' : 'help-circle';
                        return (
                            <Card style={styles.card} onPress={() => navigation.navigate('QuestionViewer', {
                                title: item.title,
                                questions: item.questions,
                                type: item.displayType.toUpperCase()
                            })}>
                                <Card.Title
                                    title={item.title}
                                    subtitle={`${item.questions?.length || 0} Questions`}
                                    left={(props) => <IconButton {...props} icon={icon} iconColor={activeColor} />}
                                    right={(props) => <IconButton {...props} icon="chevron-right" />}
                                />
                            </Card>
                        );
                    }

                    return (
                        <Card style={styles.card} onPress={() => {
                            let url = item.url.startsWith('/') ? `${getServerUrl()}${item.url}` : item.url;
                            navigation.navigate('StudyMaterialViewer', { url, title: item.title });
                        }}>
                            <Card.Title
                                title={item.title}
                                subtitle={item.type.toUpperCase()}
                                left={(props) => (
                                    <IconButton
                                        {...props}
                                        icon={item.type === 'pdf' ? 'file-pdf-box' : 'play-circle'}
                                        iconColor={item.type === 'pdf' ? '#FF3B30' : '#448AFF'}
                                    />
                                )}
                                right={(props) => <IconButton {...props} icon="chevron-right" />}
                            />
                        </Card>
                    );
                }}
                ListEmptyComponent={<Text style={styles.emptyText}>No content available in this section yet.</Text>}
            />
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: '#f8f9fa' }]}>
            <BrandHeader title={chapterTitle} subtitle="Chapter Content" showBack />

            <View style={styles.sectionContainer}>
                {sections.map(s => (
                    <SectionCard
                        key={s.id}
                        {...s}
                        active={section === s.id}
                        onPress={setSection}
                    />
                ))}
            </View>

            <View style={{ flex: 1, paddingHorizontal: 15 }}>
                {renderContent()}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    sectionContainer: {
        flexDirection: 'row',
        padding: 15,
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25,
        elevation: 4,
        marginBottom: 10
    },
    sectionCard: {
        width: (width - 60) / 4,
        alignItems: 'center',
        paddingVertical: 12,
        borderRadius: 15,
        borderWidth: 1,
        elevation: 2
    },
    sectionLabel: { fontSize: 10, fontWeight: 'bold', marginTop: 4, textAlign: 'center' },
    card: { marginBottom: 12, borderRadius: 16, elevation: 3, backgroundColor: '#fff', overflow: 'hidden' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#888', fontSize: 14, fontStyle: 'italic' }
});

export default ChapterContentScreen;
