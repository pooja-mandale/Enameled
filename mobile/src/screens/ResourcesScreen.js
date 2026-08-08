import React, { useState, useMemo, useEffect } from 'react';
import { View, StyleSheet, FlatList, Linking, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { Text, Card, IconButton, Searchbar, useTheme } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHeader from '../components/BrandHeader';
import { useGetAllChaptersQuery } from '../redux/apis/contentApi';
import { getServerUrl } from '../utils/config';

const ResourcesScreen = ({ navigation }) => {
    const theme = useTheme();
    const [searchQuery, setSearchQuery] = useState('');

    // Fetching data
    const { data, isLoading, isError, refetch } = useGetAllChaptersQuery(undefined, {
        refetchOnFocus: true,
        refetchOnMountOrArgChange: true,
    });

    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const filteredResources = useMemo(() => {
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

        if (url.startsWith('/')) {
            url = `${getServerUrl()}${url}`;
        } else if (url.includes('localhost') && Platform.OS === 'android') {
            url = url.replace('localhost', '10.0.2.2');
        }

        const encodedUrl = encodeURI(url);
        const isPdf = item.type?.toLowerCase() === 'pdf' || encodedUrl.toLowerCase().endsWith('.pdf');

        if (isPdf) {
            navigation.navigate('StudyMaterialViewer', { url: encodedUrl, title: item.title });
        } else {
            Linking.openURL(encodedUrl).catch(err => { });
        }
    };

    const FileIcon = ({ type, isLocked }) => {
        if (isLocked) {
            return (
                <View style={[styles.iconBox, { backgroundColor: '#FFF8E1' }]}>
                    <IconButton icon="crown" iconColor="#FFD700" size={24} />
                </View>
            );
        }

        let colors, icon;
        switch (type?.toLowerCase()) {
            case 'pdf':
                colors = ['#4A69BD', '#1e3799'];
                icon = 'book-open-variant';
                break;
            case 'video':
                colors = ['#38ada9', '#079992'];
                icon = 'play-circle-outline';
                break;
            default:
                colors = ['#6a89cc', '#4a69bd'];
                icon = 'link-variant';
        }

        return (
            <LinearGradient colors={colors} style={styles.iconBox} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <IconButton icon={icon} iconColor="#fff" size={24} />
            </LinearGradient>
        );
    };

    const renderItem = ({ item }) => (
        <Surface
            style={[styles.card, item.isLocked && styles.lockedCard]}
            elevation={item.isLocked ? 1 : 2}
        >
            <TouchableOpacity
                onPress={() => item.isLocked ? navigation.navigate('Subscription') : handleOpenLink(item)}
                style={styles.cardInternal}
                activeOpacity={0.7}
            >
                <FileIcon type={item.type} isLocked={item.isLocked} />
                <View style={styles.textColumn}>
                    <Text style={[styles.resourceTitle, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.resourceSubtitle}>{`${item.type?.toUpperCase() || 'FILE'} • ${item.chapterName}`}</Text>
                </View>
                {!item.isLocked ? (
                    <IconButton icon="chevron-right" iconColor="#ccc" size={20} />
                ) : (
                    <Text style={styles.premiumLabel}>GO PRO</Text>
                )}
            </TouchableOpacity>
        </Surface>
    );

    if (isLoading && !refreshing) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4A69BD" />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: '#F8FAFC' }]}>
            <BrandHeader
                title="Resources Hub"
                subtitle={`${filteredResources.length} Materials Available`}
                colors={['#4A69BD', '#1e3799']}
            />

            <Searchbar
                placeholder="Find a topic or file..."
                onChangeText={setSearchQuery}
                value={searchQuery}
                style={styles.searchBar}
                inputStyle={{ fontSize: 15 }}
                iconColor="#4A69BD"
                placeholderTextColor="#94A3B8"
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
                        colors={['#4A69BD']}
                        tintColor="#4A69BD"
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <IconButton icon="file-search-outline" size={80} iconColor="#E2E8F0" />
                        <Text style={styles.emptyText}>
                            {isError ? "Error loading library. Pull to retry." : "Nothing matched your search."}
                        </Text>
                    </View>
                }
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContent: { padding: 20, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 20, overflow: 'hidden', backgroundColor: '#fff' },
    cardInternal: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
    },
    iconBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    textColumn: {
        flex: 1,
        marginLeft: 15,
    },
    resourceTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    resourceSubtitle: {
        fontSize: 12,
        color: '#64748B',
    },
    searchBar: {
        margin: 20,
        marginBottom: 5,
        borderRadius: 15,
        backgroundColor: '#fff',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
    },
    premiumLabel: {
        fontSize: 11,
        fontWeight: '900',
        color: '#FFB300',
        backgroundColor: '#FFF8E1',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    lockedCard: {
        opacity: 0.9,
    },
    emptyContainer: { alignItems: 'center', marginTop: 80, paddingHorizontal: 40 },
    emptyText: { textAlign: 'center', fontSize: 16, color: '#94A3B8', marginTop: 10, lineHeight: 22 }
});

export default ResourcesScreen;
