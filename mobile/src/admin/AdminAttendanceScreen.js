import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Platform } from 'react-native';
import { Text, Card, IconButton, Searchbar, useTheme, Avatar, Chip, Divider } from 'react-native-paper';
import { useGetAllUsersQuery } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

// Memoized User Item for performance
const UserItem = React.memo(({ item, C, now, onDetails }) => {
    const lastPresentRaw = item.lastAttendanceDate ? new Date(item.lastAttendanceDate) : null;
    const lastPresent = (lastPresentRaw && lastPresentRaw > now) ? now : lastPresentRaw;
    const isPresentToday = lastPresent && lastPresent.toDateString() === now.toDateString();

    const calculateRealStreak = () => {
        if (!lastPresent) return 0;
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const last = new Date(lastPresent.getFullYear(), lastPresent.getMonth(), lastPresent.getDate());
        const diffDays = Math.floor((today - last) / (1000 * 60 * 60 * 24));
        if (diffDays > 1) return 0;
        return item.streak || 0;
    };

    const formatLastActive = (date) => {
        if (!date) return 'Never';
        if (date.toDateString() === now.toDateString()) return 'Today';
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
        return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    return (
        <Card style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
            <Card.Content>
                <View style={styles.userRow}>
                    <Avatar.Text
                        size={45}
                        label={(item.name || 'U').substring(0, 2).toUpperCase()}
                        style={{ backgroundColor: C.iconBg }}
                    />
                    <View style={styles.userInfo}>
                        <Text style={[styles.userName, { color: C.textPrimary }]}>{item.name}</Text>
                        <Text style={[styles.userEmail, { color: C.textMuted }]} numberOfLines={1}>{item.email}</Text>
                    </View>
                    <View style={styles.streakInfo}>
                        <Text style={styles.streakValue}>{calculateRealStreak()} 🔥</Text>
                        <Chip
                            selectedColor={isPresentToday ? '#4CAF50' : '#FF9800'}
                            style={[styles.statusChip, { backgroundColor: isPresentToday ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 152, 0, 0.1)' }]}
                            textStyle={{ fontSize: 10, fontWeight: '900' }}
                        >
                            {isPresentToday ? 'PRESENT' : 'ABSENT'}
                        </Chip>
                    </View>
                </View>
                <Divider style={[styles.divider, { backgroundColor: C.divider }]} />
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: C.textMuted }]}>Total Days</Text>
                        <Text style={[styles.statValue, { color: C.textPrimary }]}>{item.attendanceHistory?.length || 0}</Text>
                    </View>
                    <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: C.textMuted }]}>Last Active</Text>
                        <Text style={[styles.statValue, { color: C.textPrimary }]}>{formatLastActive(lastPresent)}</Text>
                    </View>
                    <IconButton
                        icon="account-details"
                        iconColor={C.primary}
                        onPress={() => onDetails(item._id)}
                    />
                </View>
            </Card.Content>
        </Card>
    );
});

const AdminAttendanceScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { data, isLoading, refetch } = useGetAllUsersQuery();
    const users = data?.data?.users || [];
    const [searchQuery, setSearchQuery] = useState('');
    const now = React.useMemo(() => new Date(), []);

    const filteredUsers = React.useMemo(() => {
        return users.filter(u =>
            u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.email.toLowerCase().includes(searchQuery.toLowerCase())
        ).sort((a, b) => (b.streak || 0) - (a.streak || 0));
    }, [users, searchQuery]);

    const renderItem = React.useCallback(({ item }) => (
        <UserItem 
            item={item} 
            C={C} 
            now={now} 
            onDetails={(userId) => navigation.navigate('MyActivity', { userId })} 
        />
    ), [C, now, navigation]);

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title="Streaks & Logs" subtitle="System Usage Overview" showBack navigation={navigation} />

            <View style={[styles.searchContainer, { backgroundColor: C.background }]}>
                <Searchbar
                    placeholder="Search students..."
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={[styles.searchBar, { backgroundColor: C.card, borderColor: C.border }]}
                    inputStyle={{ fontSize: 14, color: C.textPrimary }}
                    iconColor={C.textMuted}
                    placeholderTextColor={C.textMuted}
                />
            </View>

            <FlatList
                data={filteredUsers}
                keyExtractor={(item, index) => item._id ? `${item._id}-${index}` : `user-${index}`}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                refreshing={isLoading}
                onRefresh={refetch}
                // Performance optimizations
                initialNumToRender={10}
                maxToRenderPerBatch={10}
                windowSize={5}
                removeClippedSubviews={Platform.OS === 'android'}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={[styles.emptyText, { color: C.textMuted }]}>No students found.</Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    searchContainer: { padding: 15 },
    searchBar: { elevation: 0, borderRadius: 15, height: 45, borderWidth: 1 },
    list: { paddingHorizontal: 15, paddingBottom: 30 },
    card: { marginBottom: 15, borderRadius: 24, elevation: 1, borderWidth: 1 },
    userRow: { flexDirection: 'row', alignItems: 'center' },
    userInfo: { flex: 1, marginLeft: 15 },
    userName: { fontSize: 16, fontWeight: 'bold' },
    userEmail: { fontSize: 11, marginTop: 1 },
    streakInfo: { alignItems: 'flex-end' },
    streakValue: { fontSize: 16, fontWeight: 'bold', color: '#FF7A00' },
    statusChip: { height: 22, marginTop: 4, borderRadius: 8 },
    divider: { marginVertical: 12 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    statItem: { alignItems: 'flex-start' },
    statLabel: { fontSize: 9, textTransform: 'uppercase', fontWeight: 'bold' },
    statValue: { fontSize: 13, fontWeight: 'bold' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
    emptyText: { fontSize: 14, fontWeight: '500' }
});

export default AdminAttendanceScreen;
