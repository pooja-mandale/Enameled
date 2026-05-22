import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Text, Card, IconButton, Searchbar, useTheme, Avatar, Chip, Divider } from 'react-native-paper';
import { useGetAllUsersQuery } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

const AdminAttendanceScreen = ({ navigation }) => {
    const theme = useTheme();
    const { data, isLoading, refetch } = useGetAllUsersQuery();
    const users = data?.data?.users || [];

    const [searchQuery, setSearchQuery] = useState('');

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
    ).sort((a, b) => (b.streak || 0) - (a.streak || 0));

    const renderItem = ({ item }) => {
        const lastPresent = item.lastAttendanceDate ? new Date(item.lastAttendanceDate) : null;
        const isPresentToday = lastPresent && lastPresent.toDateString() === new Date().toDateString();

        return (
            <Card style={styles.card}>
                <Card.Content>
                    <View style={styles.userRow}>
                        <Avatar.Text size={45} label={item.name.substring(0, 2).toUpperCase()} style={styles.avatar} />
                        <View style={styles.userInfo}>
                            <Text style={styles.userName}>{item.name}</Text>
                            <Text style={styles.userEmail}>{item.email}</Text>
                        </View>
                        <View style={styles.streakInfo}>
                            <Text style={styles.streakValue}>{item.streak || 0} 🔥</Text>
                            <Chip
                                selectedColor={isPresentToday ? '#4CAF50' : '#FF9800'}
                                style={styles.statusChip}
                                textStyle={{ fontSize: 10 }}
                            >
                                {isPresentToday ? 'PRESENT' : 'ABSENT'}
                            </Chip>
                        </View>
                    </View>

                    <Divider style={styles.divider} />

                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Total Days</Text>
                            <Text style={styles.statValue}>{item.attendanceHistory?.length || 0}</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Last Active</Text>
                            <Text style={styles.statValue}>{lastPresent ? lastPresent.toLocaleDateString() : 'Never'}</Text>
                        </View>
                        <IconButton
                            icon="chevron-right"
                            iconColor={theme.colors.primary}
                            onPress={() => { }} // Could link to detail view
                        />
                    </View>
                </Card.Content>
            </Card>
        );
    };

    return (
        <View style={styles.container}>
            <BrandHeader title="Attendance & Streaks" subtitle="Monitor student daily activity" showBack navigation={navigation} />

            <View style={styles.searchContainer}>
                <Searchbar
                    placeholder="Search students..."
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchBar}
                    inputStyle={{ fontSize: 14 }}
                />
            </View>

            <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                refreshing={isLoading}
                onRefresh={refetch}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No students found.</Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa' },
    searchContainer: { padding: 15, backgroundColor: '#fff' },
    searchBar: { elevation: 0, backgroundColor: '#f1f3f5', borderRadius: 10, height: 45 },
    list: { padding: 15 },
    card: { marginBottom: 15, borderRadius: 15, elevation: 2 },
    userRow: { flexDirection: 'row', alignItems: 'center' },
    avatar: { backgroundColor: '#007BFF' },
    userInfo: { flex: 1, marginLeft: 15 },
    userName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    userEmail: { fontSize: 12, color: '#666' },
    streakInfo: { alignItems: 'flex-end' },
    streakValue: { fontSize: 18, fontWeight: 'bold', color: '#FF5F6D' },
    statusChip: { height: 22, marginTop: 4 },
    divider: { marginVertical: 12 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    statItem: { alignItems: 'flex-start' },
    statLabel: { fontSize: 10, color: '#999', textTransform: 'uppercase' },
    statValue: { fontSize: 13, fontWeight: '600', color: '#444' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
    emptyText: { color: '#999', fontSize: 16 }
});

export default AdminAttendanceScreen;
