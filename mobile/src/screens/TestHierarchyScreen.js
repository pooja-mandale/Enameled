import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Dimensions, LayoutAnimation, ScrollView, Platform } from 'react-native';
import { Text, IconButton, Surface, useTheme, ActivityIndicator } from 'react-native-paper';
import { useGetMockHierarchyQuery } from '../redux/apis/testApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const TestHierarchyScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const { modNum } = route.params;
    const { data: hierarchyData, isLoading } = useGetMockHierarchyQuery(modNum);

    const [selectedClass, setSelectedClass] = useState(null);
    const [selectedUnit, setSelectedUnit] = useState(null);

    const hierarchy = hierarchyData?.data?.hierarchy || {};
    const classes = Object.keys(hierarchy).sort();
    const units = selectedClass ? Object.keys(hierarchy[selectedClass]).sort() : [];
    const unitTests = (selectedClass && selectedUnit) ? hierarchy[selectedClass][selectedUnit] : [];

    const animate = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    };

    const handleClassPress = (cls) => {
        animate();
        setSelectedClass(cls === selectedClass ? null : cls);
        setSelectedUnit(null);
    };

    const handleUnitPress = (unit) => {
        animate();
        setSelectedUnit(unit === selectedUnit ? null : unit);
    };

    if (isLoading) return (
        <View style={styles.center}><ActivityIndicator size="large" color="#4A69BD" /></View>
    );

    return (
        <View style={[styles.container, { backgroundColor: '#F0F3F7' }]}>
            <BrandHeader
                title={`Module ${modNum}`}
                subtitle="Curriculum Path"
                showBack
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* Step 1: Class Selection */}
                <View style={styles.sectionContainer}>
                    <View style={styles.stepHeader}>
                        <View style={[styles.stepDot, { backgroundColor: selectedClass ? '#2ECC71' : '#4A69BD' }]} />
                        <Text style={styles.sectionTitle}>Select Grade/Class</Text>
                    </View>
                    <View style={styles.classGrid}>
                        {classes.map(cls => (
                            <TouchableOpacity
                                key={cls}
                                activeOpacity={0.8}
                                onPress={() => handleClassPress(cls)}
                                style={styles.classTileWrapper}
                            >
                                <Surface style={[
                                    styles.classTile,
                                    selectedClass === cls && { backgroundColor: '#4A69BD', borderColor: '#4A69BD' }
                                ]} elevation={selectedClass === cls ? 4 : 1}>
                                    <Text style={[styles.classText, selectedClass === cls && { color: '#fff' }]}>
                                        {cls.includes('Class') ? cls : `Class ${cls}`}
                                    </Text>
                                    {selectedClass === cls && <IconButton icon="check-circle" iconColor="#fff" size={16} style={styles.checkIcon} />}
                                </Surface>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Step 2: Unit Selection */}
                {selectedClass && (
                    <Animated.View entering={FadeInDown.duration(400)} style={styles.sectionContainer}>
                        <View style={styles.stepHeader}>
                            <View style={[styles.stepDot, { backgroundColor: selectedUnit ? '#2ECC71' : '#4A69BD' }]} />
                            <Text style={styles.sectionTitle}>Select Unit</Text>
                        </View>
                        <View style={styles.unitContainer}>
                            {units.map((unit, index) => (
                                <TouchableOpacity
                                    key={unit}
                                    activeOpacity={0.7}
                                    onPress={() => handleUnitPress(unit)}
                                    style={[styles.unitItem, selectedUnit === unit && { backgroundColor: '#fff', borderColor: '#4A69BD', borderWidth: 1.5 }]}
                                >
                                    <View style={[styles.unitNumber, { backgroundColor: selectedUnit === unit ? '#4A69BD' : '#E8EDF2' }]}>
                                        <Text style={[styles.unitNumberText, { color: selectedUnit === unit ? '#fff' : '#4A69BD' }]}>{index + 1}</Text>
                                    </View>
                                    <Text style={[styles.unitName, selectedUnit === unit && { color: '#4A69BD' }]} numberOfLines={1}>{unit}</Text>
                                    <IconButton icon={selectedUnit === unit ? "chevron-down" : "chevron-right"} size={20} iconColor="#BDC3C7" />
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Animated.View>
                )}

                {/* Step 3: Test List */}
                {selectedUnit && (
                    <Animated.View entering={FadeInUp.duration(400)} style={styles.sectionContainer}>
                        <View style={styles.stepHeader}>
                            <View style={[styles.stepDot, { backgroundColor: '#4A69BD' }]} />
                            <Text style={styles.sectionTitle}>Available Assessments</Text>
                        </View>
                        {unitTests.map((test, idx) => (
                            <Surface key={test._id} style={styles.testCard} elevation={2}>
                                <View style={styles.testInfo}>
                                    <View style={styles.testTag}><Text style={styles.testTagText}>MOCK</Text></View>
                                    <Text style={styles.testTitle}>{test.title}</Text>
                                    <View style={styles.metaRow}>
                                        <IconButton icon="clock-outline" size={14} style={{ margin: 0 }} iconColor="#7F8C8D" />
                                        <Text style={styles.testMetaText}>{test.duration}m</Text>
                                        <View style={styles.dotSeparator} />
                                        <IconButton icon="trophy-outline" size={14} style={{ margin: 0 }} iconColor="#7F8C8D" />
                                        <Text style={styles.testMetaText}>{test.totalMarks} Marks</Text>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() => navigation.navigate('TestInstructions', { testId: test._id, testTitle: test.title, duration: test.duration })}
                                >
                                    <LinearGradient colors={['#4A69BD', '#1e3799']} style={styles.startBtn}>
                                        <Text style={styles.startBtnText}>START</Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            </Surface>
                        ))}
                    </Animated.View>
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    scrollContent: { padding: 20, paddingBottom: 60 },

    sectionContainer: { marginBottom: 25 },
    stepHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    stepDot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
    sectionTitle: { fontSize: 17, fontWeight: '800', color: '#2C3E50', letterSpacing: -0.2 },

    // Class Tiles
    classGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
    classTileWrapper: { width: '33.33%', padding: 5 },
    classTile: {
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E8EDF2',
        position: 'relative'
    },
    classText: { fontSize: 13, fontWeight: '700', color: '#7F8C8D' },
    checkIcon: { position: 'absolute', right: -10, top: -10 },

    // Unit Items
    unitContainer: { gap: 10 },
    unitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 10,
        paddingLeft: 12,
        elevation: 1,
        borderWidth: 1,
        borderColor: 'transparent'
    },
    unitNumber: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    unitNumberText: { fontSize: 14, fontWeight: '800' },
    unitName: { flex: 1, fontSize: 15, fontWeight: '600', color: '#34495E' },

    // Test Cards
    testCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center'
    },
    testInfo: { flex: 1 },
    testTag: { backgroundColor: '#F1F2F6', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, marginBottom: 6 },
    testTagText: { fontSize: 9, fontWeight: '800', color: '#95A5A6' },
    testTitle: { fontSize: 16, fontWeight: '800', color: '#2C3E50', marginBottom: 4 },
    metaRow: { flexDirection: 'row', alignItems: 'center', marginLeft: -8 },
    testMetaText: { fontSize: 12, color: '#7F8C8D', fontWeight: '600' },
    dotSeparator: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#DCDDE1', marginHorizontal: 8 },

    startBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
    startBtnText: { color: '#fff', fontWeight: '900', fontSize: 12, letterSpacing: 0.5 }
});

export default TestHierarchyScreen;