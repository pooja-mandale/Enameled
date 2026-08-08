import React from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Text, IconButton, Button, useTheme, Surface } from 'react-native-paper';
import { useGetAllTestsQuery } from '../redux/apis/testApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const StudentTestsScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data: testsData, isLoading } = useGetAllTestsQuery();

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={theme.colors.primary} />;

    const tests = testsData?.data?.tests || [];
    const mockTests = [1, 2, 3, 4, 5, 6].map(modNum => tests.find(t => t.type === 'mock' && t.mockModule === modNum));
    const regularTests = tests.filter(t => t.type !== 'mock');

    const renderMockModule = (item, index) => {
        const modNum = index + 1;
        const exists = !!item;
        const isLocked = item?.isLocked;

        return (
            <Surface style={[styles.mockCard, { backgroundColor: theme.dark ? '#1E1E1E' : '#fff' }, isLocked && styles.lockedMockCard]} elevation={exists ? 4 : 1}>
                <LinearGradient
                    colors={exists ? (isLocked ? ['#9e9e9e', '#757575'] : ['#FF7A00', '#FF3B30']) : ['#e0e0e0', '#bdbdbd']}
                    style={styles.mockBadge}
                >
                    <Text style={styles.mockBadgeText}>MODULE {modNum}</Text>
                </LinearGradient>
                <View style={styles.mockContent}>
                    <View style={styles.mockTextRow}>
                        <Text style={[styles.mockTitle, { color: theme.colors.onSurface }]} numberOfLines={1}>
                            {(exists && !isLocked) ? item.title : (isLocked ? "Premium Module" : "Unpublished Module")}
                        </Text>
                        {(exists && !isLocked) && (
                            <View style={styles.liveIndicator}>
                                <View style={styles.liveDot} />
                                <Text style={styles.liveText}>LIVE</Text>
                            </View>
                        )}
                        {isLocked && <IconButton icon="crown" iconColor="#FF7A00" size={18} style={{ margin: 0 }} />}
                    </View>
                    <Text style={[styles.mockSubtitle, { color: theme.colors.onSurfaceVariant }]}>
                        {exists ? (isLocked ? "Upgrade to access full mock series" : `${item.duration}m • ${item.totalMarks} Marks • Mock Exam`) : "Available in the next update"}
                    </Text>
                    <TouchableOpacity
                        disabled={!exists}
                        onPress={() => {
                            if (isLocked) {
                                navigation.navigate('Subscription');
                            } else {
                                navigation.navigate('TestMode', { testId: item._id, testTitle: item.title, duration: item.duration });
                            }
                        }}
                        style={[styles.mockBtn, { backgroundColor: exists ? (isLocked ? '#444' : theme.colors.primary) : '#eee' }]}
                    >
                        <Text style={[styles.mockBtnText, { color: exists ? '#fff' : '#999' }]}>
                            {exists ? (isLocked ? "Unlock Now" : "Start Assessment") : "Locked"}
                        </Text>
                        {(exists && !isLocked) ? <IconButton icon="chevron-right" iconColor="#fff" size={16} style={{ margin: 0 }} /> : (isLocked ? <IconButton icon="lock" iconColor="#fff" size={16} style={{ margin: 0 }} /> : null)}
                    </TouchableOpacity>
                </View>
            </Surface>
        );
    };

    const renderItem = ({ item }) => {
        const isLocked = item.isLocked;
        return (
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                    if (isLocked) {
                        navigation.navigate('Subscription');
                    } else {
                        navigation.navigate('TestMode', { testId: item._id, testTitle: item.title, duration: item.duration });
                    }
                }}
            >
                <Surface style={[styles.card, { backgroundColor: theme.dark ? '#1E1E1E' : '#fff' }, isLocked && styles.lockedItem]} elevation={3}>
                    {isLocked && (
                        <View style={styles.lockOverlay}>
                            <IconButton icon="lock" iconColor="#fff" size={30} />
                        </View>
                    )}
                    <View style={styles.cardAccent} />
                    <View style={styles.cardHeader}>
                        <View style={[styles.iconContainer, { backgroundColor: theme.colors.primary + '15' }]}>
                            <IconButton icon={isLocked ? "crown" : "book-education-outline"} iconColor={isLocked ? "#FF7A00" : theme.colors.primary} size={26} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 15 }}>
                            <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.title}</Text>
                            <View style={styles.tagRow}>
                                <View style={[styles.typeTag, { backgroundColor: theme.colors.secondaryContainer }]}>
                                    <Text style={[styles.typeTagText, { color: theme.colors.onSecondaryContainer }]}>{item.type.toUpperCase()}</Text>
                                </View>
                                <Text style={[styles.timeInfo, { color: theme.colors.onSurfaceVariant }]}>• {item.duration} Minutes</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.cardFooter}>
                        <View style={styles.statBox}>
                            <IconButton icon="star-outline" size={16} iconColor={theme.colors.primary} style={{ margin: 0 }} />
                            <Text style={[styles.statText, { color: theme.colors.onSurface }]}>{item.totalMarks} Marks</Text>
                        </View>
                        <View style={styles.actionPrompt}>
                            <Text style={{ color: isLocked ? "#FF7A00" : theme.colors.primary, fontWeight: 'bold', fontSize: 13 }}>{isLocked ? "UPGRADE" : "Practice Now"}</Text>
                            <IconButton icon={isLocked ? "chevron-right" : "arrow-right"} size={18} iconColor={isLocked ? "#FF7A00" : theme.colors.primary} />
                        </View>
                    </View>
                </Surface>
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader
                title="Examination Center"
                subtitle="Assessment Hub"
            />

            <FlatList
                data={regularTests}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 100 }}
                ListHeaderComponent={
                    <View style={styles.mainContent}>
                        <View style={styles.sectionHeader}>
                            <View style={styles.sectionLine} />
                            <Text style={[styles.sectionHeading, { color: theme.colors.onSurface }]}>Mock Test Modules</Text>
                        </View>

                        <View style={styles.mockList}>
                            {mockTests.map((item, index) => (
                                <View key={index}>
                                    {renderMockModule(item, index)}
                                </View>
                            ))}
                        </View>

                        {regularTests.length > 0 && (
                            <View style={[styles.sectionHeader, { marginTop: 25 }]}>
                                <View style={styles.sectionLine} />
                                <Text style={[styles.sectionHeading, { color: theme.colors.onSurface }]}>Available Practices</Text>
                            </View>
                        )}
                    </View>
                }
                renderItem={renderItem}
                ListEmptyComponent={
                    regularTests.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <IconButton icon="clipboard-text-off-outline" size={60} iconColor={theme.colors.outline} />
                            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>No practice tests available yet.</Text>
                        </View>
                    ) : null
                }
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    topHeader: { elevation: 8, zIndex: 10 },
    headerGradient: { paddingTop: 60, paddingBottom: 30, paddingHorizontal: 25, borderBottomLeftRadius: 35, borderBottomRightRadius: 35 },
    headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { color: '#fff', fontSize: 26, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 4 },

    mainContent: { marginBottom: 15 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, paddingLeft: 5 },
    sectionLine: { width: 4, height: 18, backgroundColor: '#FF3B30', borderRadius: 2, marginRight: 10 },
    sectionHeading: { fontSize: 18, fontWeight: 'bold' },

    mockList: { gap: 15 },
    mockCard: { borderRadius: 22, overflow: 'hidden', flexDirection: 'row', height: 130 },
    mockBadge: { width: 45, justifyContent: 'center', alignItems: 'center' },
    mockBadgeText: { color: '#fff', fontWeight: 'bold', fontSize: 10, transform: [{ rotate: '-90deg' }], width: 100, textAlign: 'center', letterSpacing: 1 },
    mockContent: { flex: 1, padding: 15, paddingLeft: 20, justifyContent: 'center' },
    mockTextRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    mockTitle: { fontSize: 18, fontWeight: 'bold', flex: 1 },
    liveIndicator: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF3B3015', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FF3B30', marginRight: 4 },
    liveText: { color: '#FF3B30', fontSize: 8, fontWeight: 'bold' },
    mockSubtitle: { fontSize: 11, marginTop: 4, letterSpacing: 0.2 },
    mockBtn: { marginTop: 12, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center' },
    mockBtnText: { fontSize: 13, fontWeight: 'bold' },
    lockedMockCard: { opacity: 0.8 },
    lockedItem: { opacity: 0.6 },
    lockOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.1)', zIndex: 5, justifyContent: 'center', alignItems: 'center' },

    card: { marginBottom: 15, borderRadius: 22, overflow: 'hidden' },
    cardAccent: { height: 4, width: '100%', backgroundColor: '#FF3B3010' },
    cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 15, paddingBottom: 5 },
    iconContainer: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    cardTitle: { fontSize: 17, fontWeight: 'bold' },
    tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    typeTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    typeTagText: { fontSize: 9, fontWeight: 'bold' },
    timeInfo: { fontSize: 11, marginLeft: 8 },

    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, borderTopWidth: 1, borderTopColor: '#f0f0f0', marginTop: 10 },
    statBox: { flexDirection: 'row', alignItems: 'center' },
    statText: { fontSize: 12, fontWeight: '600', marginLeft: -4 },
    actionPrompt: { flexDirection: 'row', alignItems: 'center' },

    emptyContainer: { alignItems: 'center', marginTop: 60, opacity: 0.6 },
    emptyText: { marginTop: 10, fontSize: 15 },
});

export default StudentTestsScreen;

