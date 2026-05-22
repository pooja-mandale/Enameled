import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Text, Card, IconButton } from 'react-native-paper';
import { useGetChaptersByVolumeQuery } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const StudentChaptersScreen = ({ route, navigation }) => {
    const { volumeId, volumeName, subjectName } = route.params;
    const { data, isLoading, refetch } = useGetChaptersByVolumeQuery(volumeId);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    if (isLoading && !refreshing) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#1A237E" />;

    const chapters = data?.data?.chapters || [];

    return (
        <View style={styles.container}>
            <BrandHeader
                title={volumeName}
                subtitle={`${subjectName} - Chapters`}
                showBack
                navigation={navigation}
            />

            <FlatList
                data={chapters}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ padding: 20 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1A237E']} />}
                renderItem={({ item }) => (
                    <Card
                        style={[styles.card, item.isLocked && styles.lockedCard]}
                        onPress={() => {
                            if (item.isLocked) {
                                navigation.navigate('Subscription');
                            } else {
                                navigation.navigate('ChapterContent', { chapterId: item._id, chapterTitle: item.title });
                            }
                        }}
                    >
                        <Card.Title
                            title={`${item.order}. ${item.title}`}
                            subtitle={item.description}
                            left={(props) => (
                                <IconButton
                                    {...props}
                                    icon={item.isLocked ? "lock-outline" : "bookmark-outline"}
                                    iconColor={item.isLocked ? "#F44336" : "#1A237E"}
                                />
                            )}
                            right={(props) => <IconButton {...props} icon={item.isLocked ? "crown" : "chevron-right"} iconColor={item.isLocked ? "#FFD700" : undefined} />}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No chapters available yet.</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2, backgroundColor: '#fff' },
    lockedCard: { opacity: 0.7, backgroundColor: '#f0f0f0' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
});

export default StudentChaptersScreen;
