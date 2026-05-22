import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Text, Card, IconButton, useTheme, Surface } from 'react-native-paper';
import { useGetVolumesBySubjectQuery } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';

const StudentVolumesScreen = ({ route, navigation }) => {
    const { subjectId, subjectName, subjectDescription } = route.params;
    const { data, isLoading, refetch } = useGetVolumesBySubjectQuery(subjectId);
    const theme = useTheme();
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    if (isLoading && !refreshing) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#1A237E" />;

    const volumes = data?.data?.volumes || [];

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader
                title={subjectName}
                subtitle="Select Part/Volume"
                showBack
                navigation={navigation}
            />

            {subjectDescription && (
                <View style={styles.descContainer}>
                    <Text style={[styles.subjectFullDesc, { color: theme.colors.onSurfaceVariant }]}>
                        {subjectDescription}
                    </Text>
                </View>
            )}

            <FlatList
                data={volumes}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ padding: 20 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />}
                renderItem={({ item }) => (
                    <Card
                        style={[styles.card, { backgroundColor: theme.colors.surface }]}
                        onPress={() => navigation.navigate('StudentChapters', { volumeId: item._id, volumeName: item.name, subjectName })}
                    >
                        <Card.Title
                            title={item.name}
                            subtitle={item.description}
                            left={(props) => <IconButton {...props} icon="layers-outline" iconColor={theme.colors.primary} />}
                            right={(props) => <IconButton {...props} icon="chevron-right" iconColor={theme.colors.onSurfaceVariant} />}
                            titleStyle={{ color: theme.colors.onSurface }}
                            subtitleStyle={{ color: theme.colors.onSurfaceVariant }}
                        />
                    </Card>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>No volumes available for this subject yet.</Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2 },
    emptyContainer: { alignItems: 'center', marginTop: 50 },
    emptyText: { textAlign: 'center', fontSize: 16 },
    descContainer: {
        marginHorizontal: 25,
        marginTop: 15,
        marginBottom: 5,
    },
    subjectFullDesc: {
        fontSize: 14,
        lineHeight: 22,
        color: '#666',
    }
});

export default StudentVolumesScreen;
