import React, { useState, useMemo, useEffect } from 'react';
import { View, StyleSheet, FlatList, Linking, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { Text, Card, IconButton, Searchbar, useTheme } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';
import { useGetAllChaptersQuery } from '../redux/apis/contentApi';
import { getServerUrl } from '../utils/config';

const ResourcesScreen = () => {
    const theme = useTheme();
    const [searchQuery, setSearchQuery] = useState('');

    // Fetching data
    const { data, isLoading, isError, refetch } = useGetAllChaptersQuery(undefined, {
        refetchOnFocus: true,
        refetchOnMountOrArgChange: true,
        pollingInterval: 0, // Optional: set to e.g. 30000 for auto-refresh every 30s
    });

    // Pull-to-refresh state
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const filteredResources = useMemo(() => {
        // Log data to console to see what the API is actually returning


        if (!data?.data?.chapters) return [];

        const allMaterials = data.data.chapters.flatMap(chapter =>
            (chapter.materials || []).map(m => ({
                ...m,
                chapterName: chapter.title,
                isLocked: chapter.isLocked
            }))
        );

        return allMaterials.filter(item =>
            item.title?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [data, searchQuery]);

    const handleOpenLink = (item) => {
        let url = item.url;
        if (!url) return;

        // 1. Resolve relative path (new uploads)
        if (url.startsWith('/')) {
            url = `${getServerUrl()}${url}`;
        }
        // 2. Fix legacy localhost URLs on Android (old uploads)
        else if (url.includes('localhost') && Platform.OS === 'android') {
            url = url.replace('localhost', '10.0.2.2');
        }

        Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
    };

    const FileIcon = ({ type, isLocked }) => {
        if (isLocked) {
            return (
                <View style={[styles.iconBox, { backgroundColor: '#FFF9C4' }]}>
                    <IconButton icon="lock" iconColor="#FFD700" size={24} />
                </View>
            );
        }

        let colors, icon;
        switch (type?.toLowerCase()) {
            case 'pdf':
                colors = ['#FF3B30', '#D32F2F'];
                icon = 'file-pdf-box';
                break;
            case 'video':
                colors = ['#448AFF', '#2979FF'];
                icon = 'play-circle';
                break;
            default:
                colors = ['#00BFA5', '#00796B'];
                icon = 'link-variant';
        }

        return (
            <LinearGradient colors={colors} style={styles.iconBox} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <IconButton icon={icon} iconColor="#fff" size={24} />
            </LinearGradient>
        );
    };

    const renderItem = ({ item }) => (
        <Card
            style={[styles.card, item.isLocked && { opacity: 0.9, backgroundColor: theme.dark ? '#1A1A1A' : '#F9F9F9' }]}
            onPress={() => {
                if (item.isLocked) {
                    navigation.navigate('Subscription');
                } else {
                    handleOpenLink(item);
                }
            }}
            elevation={item.isLocked ? 1 : 2}
        >
            <Card.Title
                title={item.title}
                titleStyle={{ fontSize: 16, fontWeight: 'bold', color: theme.colors.onSurface }}
                subtitle={`${item.type?.toUpperCase() || 'FILE'} • ${item.chapterName}`}
                subtitleStyle={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}
                left={(props) => <FileIcon type={item.type} isLocked={item.isLocked} />}
                right={(props) => !item.isLocked ? (
                    <IconButton {...props} icon="chevron-right" iconColor={theme.colors.onSurfaceVariant} />
                ) : (
                    <IconButton {...props} icon="crown" iconColor="#FFD700" />
                )}
            />
        </Card>
    );

    if (isLoading && !refreshing) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#007BFF" />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader
                title="Resources Library"
                subtitle={`${filteredResources.length} Documents`}
            />

            <Searchbar
                placeholder="Search resources..."
                onChangeText={setSearchQuery}
                value={searchQuery}
                style={[styles.searchBar, { backgroundColor: theme.colors.elevation.level2 }]}
                inputStyle={{ color: theme.colors.onSurface }}
                iconColor={theme.colors.onSurfaceVariant}
                placeholderTextColor={theme.colors.onSurfaceVariant}
            />

            <FlatList
                data={filteredResources}
                keyExtractor={(item) => item._id || Math.random().toString()}
                contentContainerStyle={styles.listContent}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[theme.colors.primary]} // Android
                        tintColor={theme.colors.primary} // iOS
                        progressBackgroundColor={theme.colors.surface}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <IconButton icon="file-search-outline" size={80} iconColor={theme.colors.onSurfaceDisabled || '#ccc'} />
                        <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                            {isError ? "Error loading resources. Pull to retry." : "No resources found."}
                        </Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 }, // Removed fixed bg
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 20, paddingTop: 50, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    listContent: { padding: 20, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 16, elevation: 3, overflow: 'hidden' },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    searchBar: { margin: 20, marginBottom: 0, borderRadius: 10 },
    emptyContainer: { alignItems: 'center', marginTop: 50 },
    emptyText: { textAlign: 'center', fontSize: 16 } // Removed fixed color
});

export default ResourcesScreen;
