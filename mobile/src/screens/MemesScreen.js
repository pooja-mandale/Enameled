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
    Share,
    TouchableWithoutFeedback,
    Pressable
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, IconButton, useTheme } from 'react-native-paper';
import {
    useGetMemesQuery, useLikeMemeMutation, useMarkMemeAsSeenMutation
} from '../redux/apis/memeApi';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';

const { height, width } = Dimensions.get('window');

const ImageMeme = ({ uri, isGif, style }) => {
    return (
        <View style={style}>
            <Image
                source={{ uri }}
                style={StyleSheet.absoluteFill}
                resizeMode="contain"
            />
            {isGif && (
                <View style={styles.gifBadge}>
                    <Text style={styles.gifBadgeText}>GIF</Text>
                </View>
            )}
        </View>
    );
};

const MemesScreen = () => {
    const theme = useTheme();
    const [page, setPage] = useState(1);
    const [likedMemes, setLikedMemes] = useState(new Set());
    const [activeIndex, setActiveIndex] = useState(0);
    const [pausedMemes, setPausedMemes] = useState(new Set());
    const [showHeart, setShowHeart] = useState(false);
    const heartScale = useRef(new Animated.Value(0)).current;
    const isFocused = useIsFocused();
    const insets = useSafeAreaInsets();
    const TAB_BAR_HEIGHT = 65 + (insets.bottom > 0 ? insets.bottom - 10 : 15);
    const screenHeight = height - (insets.top || 0) - TAB_BAR_HEIGHT; 
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const lastTap = useRef(0);
    const tapTimer = useRef(null);

    const onViewableItemsChanged = useRef(({ viewableItems }) => {
        if (viewableItems.length > 0) {
            const index = viewableItems[0].index;
            setActiveIndex(index);
            
            // Mark as seen
            const currentMeme = memes[index];
            if (currentMeme) {
                markAsSeen(currentMeme.id || currentMeme._id);
            }
        }
    }).current;

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 50
    }).current;

    const { data, isLoading, isFetching, refetch } = useGetMemesQuery({ page, refresh: false });
    const [likeMeme] = useLikeMemeMutation();
    const [markMemeAsSeen] = useMarkMemeAsSeenMutation();

    const memes = data?.data?.memes || [];

    // Sync likedMemes with API data
    useEffect(() => {
        if (data?.data?.memes) {
            const likedFromApi = new Set();
            data.data.memes.forEach(m => {
                if (m.isLiked) likedFromApi.add(m.id || m._id);
            });
            setLikedMemes(prev => {
                const combined = new Set(prev);
                likedFromApi.forEach(id => combined.add(id));
                return combined;
            });
        }
    }, [data]);

    const markAsSeen = async (memeId) => {
        if (!memeId) return;
        console.log('Frontend: Marking as seen:', memeId);
        try {
            await markMemeAsSeen(memeId).unwrap();
        } catch (error) {
            console.error('Error marking meme as seen:', error);
        }
    };

    // Prefetch images when data changes
    useEffect(() => {
        if (memes.length > 0) {
            // Prefetch next few images
            const nextBatch = memes.slice(-10);
            nextBatch.forEach(item => {
                Image.prefetch(item.imageUrl).catch(err => { });
            });
        }
    }, [memes]);

    const animateHeartOverlay = () => {
        setShowHeart(true);
        Animated.sequence([
            Animated.spring(heartScale, {
                toValue: 1.5,
                useNativeDriver: true,
                friction: 3,
            }),
            Animated.timing(heartScale, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            })
        ]).start(() => setShowHeart(false));
    };

    const handleLike = (memeId) => {
        // Animate small heart icon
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
                message: `${title}\n\nCheck out this meme: ${imageUrl}\n\nShared from Enamel App!`,
                url: imageUrl, // iOS only
            });
        } catch (error) {
        }
    };

    const renderMeme = React.useCallback(({ item, index }) => {
        const id = item.id || item._id;
        const isVideo = item.type === 'video' || 
                        item.imageUrl?.toLowerCase().endsWith('.mp4') || 
                        item.imageUrl?.toLowerCase().endsWith('.mov') ||
                        item.videoUrl || 
                        item.hlsUrl;
        
        const isActive = activeIndex === index;
        const isPaused = pausedMemes.has(id);

        const handleTap = () => {
            const now = Date.now();
            const DOUBLE_PRESS_DELAY = 300;

            if (lastTap.current && (now - lastTap.current) < DOUBLE_PRESS_DELAY) {
                // --- DOUBLE TAP ---
                handleLike(id);
                animateHeartOverlay();
                lastTap.current = 0;
                
                // Clear any pending single tap
                if (tapTimer.current) {
                    clearTimeout(tapTimer.current);
                    tapTimer.current = null;
                }
            } else {
                // --- SINGLE TAP (No longer pauses for GIFs) ---
                lastTap.current = now;
            }
        };

        return (
            <Pressable onPress={handleTap} style={[styles.memeContainer, { height: screenHeight }]}>
                <ImageMeme
                    uri={item.imageUrl || item.url}
                    isGif={item.type === 'gif' || (item.imageUrl || item.url)?.toLowerCase().endsWith('.gif')}
                    style={styles.memeImage}
                />

                {showHeart && isActive && (
                    <View style={styles.heartOverlay} pointerEvents="none">
                        <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                            <IconButton icon="heart" iconColor="#ff4444" size={100} />
                        </Animated.View>
                    </View>
                )}

                {/* Overlay with meme info */}
                <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.8)']}
                    style={styles.overlay}
                    pointerEvents="none"
                >
                    <View style={styles.memeInfo}>
                        <Text style={styles.memeTitle} numberOfLines={2}>
                            {item.title}
                        </Text>
                        <Text style={styles.memeAuthor}>
                            {item.subreddit ? `u/${item.subreddit}` : 'Community Member'} • {item.upvotes >= 1000 ? (item.upvotes / 1000).toFixed(1) + 'k' : (item.upvotes || 0)} upvotes
                        </Text>
                    </View>

                </LinearGradient>

                {/* Side action buttons (TikTok style) */}
                <View style={styles.sideActions}>
                    <TouchableOpacity
                        onPress={(e) => {
                            e.stopPropagation();
                            handleLike(id);
                        }}
                        style={styles.sideActionButton}
                    >
                        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                            <IconButton
                                icon={likedMemes.has(id) ? "heart" : "heart-outline"}
                                iconColor={likedMemes.has(id) ? "#ff4444" : "#fff"}
                                size={32}
                                style={{ margin: 0 }}
                            />
                        </Animated.View>
                        <Text style={styles.sideActionText}>
                            {likedMemes.has(id) ? 'Liked' : (item.upvotes || 0)}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={(e) => {
                            e.stopPropagation();
                            handleShare(item.imageUrl || item.url, item.title);
                        }}
                        style={styles.sideActionButton}
                    >
                        <IconButton 
                            icon="share-variant" 
                            iconColor="#fff" 
                            size={32} 
                            style={{ margin: 0 }}
                        />
                        <Text style={styles.sideActionText}>Share</Text>
                    </TouchableOpacity>
                </View>
            </Pressable>
        );
    }, [likedMemes, scaleAnim, activeIndex, screenHeight, pausedMemes, showHeart]);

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
                extraData={[likedMemes, pausedMemes, showHeart, activeIndex]}
                keyExtractor={(item, index) => `${item.id || item._id}-${index}`}
                pagingEnabled
                showsVerticalScrollIndicator={false}
                snapToInterval={screenHeight}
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
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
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
        paddingBottom: 20,
        zIndex: 100,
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
    gifBadge: {
        position: 'absolute',
        top: 20,
        right: 20,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    gifBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    pauseIndicator: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    sideActions: {
        position: 'absolute',
        right: 10,
        bottom: 100,
        alignItems: 'center',
        zIndex: 200,
    },
    sideActionButton: {
        alignItems: 'center',
        marginBottom: 20,
    },
    sideActionText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10,
        marginTop: -5,
    },
    loaderContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
    heartOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 200,
    },
});

export default MemesScreen;
