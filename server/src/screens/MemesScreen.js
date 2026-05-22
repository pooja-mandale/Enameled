import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    FlatList,
    Image,
    StyleSheet,
    Dimensions,
    ActivityIndicator,
    RefreshControl,
    TouchableOpacity,
    Animated,
    Platform,
    Share
} from 'react-native';
import { Text, IconButton, useTheme } from 'react-native-paper';
import {
    useGetMemesQuery, useLikeMemeMutation
} from '../redux/apis/memeApi';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { height, width } = Dimensions.get('window');

const MemesScreen = () => {
    const theme = useTheme();
    const [page, setPage] = useState(1);
    const [likedMemes, setLikedMemes] = useState(new Set());
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const { data, isLoading, isFetching, refetch } = useGetMemesQuery({ page, refresh: false });
    const [likeMeme] = useLikeMemeMutation();

    const memes = data?.data?.memes || [];

    // Prefetch images when data changes
    useEffect(() => {
        if (memes.length > 0) {
            // Prefetch next few images
            const nextBatch = memes.slice(-10);
            nextBatch.forEach(item => {
                Image.prefetch(item.imageUrl).catch(err => console.log('Prefetch failed', err));
            });
        }
    }, [memes]);

    const handleLike = (memeId) => {
        // Animate heart
        Animated.sequence([
            Animated.timing(scaleAnim, {
                toValue: 1.3,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
            }),
        ]).start();

        // Toggle like
        const newLiked = new Set(likedMemes);
        if (newLiked.has(memeId)) {
            newLiked.delete(memeId);
        } else {
            newLiked.add(memeId);
            likeMeme(memeId);
        }
        setLikedMemes(newLiked);
    };

    const handleShare = async (imageUrl, title) => {
        try {
            const result = await Share.share({
                message: `${title}\n\nCheck out this meme: ${imageUrl}\n\nShared from Arkansas RazTech App!`,
                url: imageUrl, // iOS only
            });
        } catch (error) {
            console.error('Share error:', error);
        }
    };

    const renderMeme = React.useCallback(({ item }) => (
        <View style={styles.memeContainer}>
            <Image
                source={{ uri: item.imageUrl }}
                style={styles.memeImage}
                resizeMode="contain"
            />

            {/* Overlay with meme info */}
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.8)']}
                style={styles.overlay}
            >
                <View style={styles.memeInfo}>
                    <Text style={styles.memeTitle} numberOfLines={2}>
                        {item.title}
                    </Text>
                    <Text style={styles.memeAuthor}>
                        Posted by u/{item.subreddit} • {item.upvotes >= 1000 ? (item.upvotes / 1000).toFixed(1) + 'k' : item.upvotes} upvotes
                    </Text>
                </View>

                {/* Action buttons */}
                <View style={styles.actions}>
                    <TouchableOpacity
                        onPress={() => handleLike(item.id)}
                        style={styles.actionButton}
                        activeOpacity={0.7}
                    >
                        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                            <IconButton
                                icon={likedMemes.has(item.id) ? "heart" : "heart-outline"}
                                iconColor={likedMemes.has(item.id) ? "#ff4444" : "#fff"}
                                size={32}
                            />
                        </Animated.View>
                        <Text style={styles.actionText}>
                            {likedMemes.has(item.id) ? (item.upvotes + 1) : item.upvotes}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => handleShare(item.imageUrl, item.title)}
                        style={styles.actionButton}
                        activeOpacity={0.7}
                    >
                        <IconButton icon="share-variant" iconColor="#fff" size={32} />
                        <Text style={styles.actionText}>Share</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        </View>
    ), [likedMemes, scaleAnim]);

    if (isLoading && page === 1) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={{ color: '#fff', marginTop: 16 }}> Loading memes... </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <FlatList
                data={memes}
                renderItem={renderMeme}
                keyExtractor={(item, index) => `${item.id}-${index}`} // Ensure uniqueness
                pagingEnabled
                showsVerticalScrollIndicator={false}
                snapToInterval={height}
                snapToAlignment="start"
                decelerationRate="fast"

                // Optimized Props
                windowSize={5}
                initialNumToRender={3}
                maxToRenderPerBatch={3}
                removeClippedSubviews={Platform.OS === 'android'}
                onScrollToIndexFailed={() => { }}

                refreshControl={
                    <RefreshControl
                        refreshing={isFetching && page === 1}
                        onRefresh={() => {
                            setPage(1);
                            refetch();
                        }}
                        tintColor="#fff"
                    />
                }
                onEndReached={() => {
                    if (data?.data?.hasMore && !isFetching) {
                        setPage(prev => prev + 1);
                    }
                }}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                    isFetching && page > 1 ? (
                        <View style={styles.footer}>
                            <ActivityIndicator size="small" color="#fff" />
                        </View>
                    ) : null
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    memeContainer: {
        width,
        height,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
    },
    memeImage: {
        width: '100%',
        height: '100%',
    },
    overlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: 40,
    },
    memeInfo: {
        marginBottom: 16,
    },
    memeTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    memeAuthor: {
        color: '#ccc',
        fontSize: 14,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    actionButton: {
        alignItems: 'center',
    },
    actionText: {
        color: '#fff',
        fontSize: 12,
        marginTop: -8,
    },
    footer: {
        height: 100,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default MemesScreen;
