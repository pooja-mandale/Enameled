import React from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { Text, Surface, IconButton, ActivityIndicator, useTheme, Card, Chip } from 'react-native-paper';
import { useGetAllBlogsQuery } from '../redux/apis/contentApi';
import BrandHeader from '../components/BrandHeader';
import { LinearGradient } from 'expo-linear-gradient';

const BlogScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data: blogData, isLoading, refetch, isFetching } = useGetAllBlogsQuery();
    const blogs = blogData?.data?.blogs || [];

    const onRefresh = () => {
        refetch();
    };

    const renderBlogItem = ({ item }) => (
        <Card style={styles.blogCard} elevation={2} onPress={() => {}}>
            <Image 
                source={item.image ? { uri: item.image } : { uri: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80' }} 
                style={styles.blogImage} 
            />
            <View style={styles.blogContent}>
                <View style={styles.categoryRow}>
                    <Chip style={[styles.categoryChip, { backgroundColor: '#007BFF15' }]} textStyle={{ color: '#007BFF', fontSize: 10 }}>{item.category}</Chip>
                    {item.isPremium && (
                        <Chip icon="crown" style={styles.premiumChip} textStyle={{ color: '#FFD700', fontSize: 10 }}>PREMIUM</Chip>
                    )}
                </View>
                <Text style={styles.blogTitle}>{item.title}</Text>
                <Text style={styles.blogExcerpt} numberOfLines={2}>
                    {item.content.replace(/<[^>]*>?/gm, '').substring(0, 100)}...
                </Text>
                <View style={styles.blogFooter}>
                    <Text style={styles.blogAuthor}>By {item.author}</Text>
                    <Text style={styles.blogDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                </View>
            </View>
        </Card>
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader 
                title="Blogs" 
                hideBrand={true}
                showBack={true} 
                navigation={navigation}
            />
            
            <View style={styles.content}>
                {isLoading ? (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="large" color="#007BFF" />
                        <Text style={styles.loadingText}>Fetching latest stories...</Text>
                    </View>
                ) : (
                    <FlatList
                        data={blogs}
                        renderItem={renderBlogItem}
                        keyExtractor={(item) => item._id}
                        contentContainerStyle={styles.listContainer}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl refreshing={isFetching} onRefresh={onRefresh} colors={['#007BFF']} />
                        }
                        ListEmptyComponent={
                            <View style={styles.emptyBox}>
                                <IconButton icon="post-outline" size={60} iconColor="#CCC" />
                                <Text style={styles.emptyText}>No blogs available yet.</Text>
                                <Text style={styles.emptySubText}>Check back later for motivational stories!</Text>
                            </View>
                        }
                    />
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { flex: 1 },
    listContainer: { padding: 15, paddingBottom: 100 },
    blogCard: {
        marginBottom: 20,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#fff',
    },
    blogImage: {
        width: '100%',
        height: 180,
    },
    blogContent: {
        padding: 15,
    },
    categoryRow: {
        flexDirection: 'row',
        marginBottom: 10,
        alignItems: 'center',
    },
    categoryChip: {
        height: 24,
        marginRight: 8,
    },
    premiumChip: {
        height: 24,
        backgroundColor: '#000',
    },
    blogTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 8,
    },
    blogExcerpt: {
        fontSize: 13,
        color: '#666',
        lineHeight: 18,
        marginBottom: 12,
    },
    blogFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    blogAuthor: {
        fontSize: 11,
        color: '#999',
        fontWeight: '600',
    },
    blogDate: {
        fontSize: 11,
        color: '#999',
    },
    loadingBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        color: '#666',
    },
    emptyBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#666',
    },
    emptySubText: {
        fontSize: 14,
        color: '#999',
        marginTop: 5,
    }
});

export default BlogScreen;
