import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, Surface, useTheme, IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { CommonActions } from '@react-navigation/native';
import BrandHeader from '../components/BrandHeader';

const TestResultScreen = ({ route, navigation }) => {
    const { score, totalMarks, percentage, testTitle } = route.params;
    const theme = useTheme();

    const getAppreciationData = (pct) => {
        if (pct >= 80) return { title: "Elite Performance!", sub: "You've mastered this subject.", color: "#28A745", icon: "trophy" };
        if (pct >= 60) return { title: "Well Done!", sub: "Great progress, keep going.", color: "#2196F3", icon: "star" };
        if (pct >= 40) return { title: "Good Effort!", sub: "You're getting there!", color: "#FF9800", icon: "thumb-up" };
        return { title: "Keep Practicing!", sub: "Mistakes are proof you're learning.", color: "#F44336", icon: "book-open-variant" };
    };

    const data = getAppreciationData(percentage);

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader
                title="Exam Result"
                subtitle={testTitle}
                showBack
                navigation={navigation}
            />
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={[styles.summaryHeader, { backgroundColor: data.color + '15' }]}>
                    <View style={styles.headerContent}>
                        <Surface style={styles.iconCircle} elevation={4}>
                            <IconButton icon={data.icon} size={60} iconColor={data.color} />
                        </Surface>
                        <Text style={[styles.appreciationText, { color: data.color }]}>{data.title}</Text>
                        <Text style={[styles.appreciationSub, { color: theme.colors.onSurfaceVariant }]}>{data.sub}</Text>
                    </View>
                </View>

                <View style={styles.content}>
                    <Surface style={[styles.mainCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
                        <Text style={[styles.testLabel, { color: theme.colors.onSurfaceVariant }]}>Results for: {testTitle}</Text>

                        <View style={styles.scoreCircleContainer}>
                            <View style={[styles.scoreRing, { borderColor: data.color + '20' }]}>
                                <Text style={[styles.percentageMain, { color: data.color }]}>{percentage.toFixed(0)}%</Text>
                                <Text style={[styles.pctLabel, { color: theme.colors.onSurfaceVariant }]}>SCORE</Text>
                            </View>
                        </View>

                        <View style={styles.statsRow}>
                            <View style={styles.statItem}>
                                <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>{score}</Text>
                                <Text style={styles.statLabel}>Obtained</Text>
                            </View>
                            <View style={styles.statDivider} />
                            <View style={styles.statItem}>
                                <Text style={[styles.statValue, { color: theme.colors.onSurface }]}>{totalMarks}</Text>
                                <Text style={styles.statLabel}>Total</Text>
                            </View>
                        </View>
                    </Surface>

                    <View style={styles.breakdownSection}>
                        <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>Performance Insight</Text>
                        <View style={styles.insightsGrid}>
                            <Surface style={[styles.insightCard, { borderLeftColor: '#28A745' }]} elevation={1}>
                                <IconButton icon="check-circle" iconColor="#28A745" size={24} />
                                <View>
                                    <Text style={styles.insightCount}>{score}</Text>
                                    <Text style={styles.insightLabel}>Correct</Text>
                                </View>
                            </Surface>
                            <Surface style={[styles.insightCard, { borderLeftColor: '#F44336' }]} elevation={1}>
                                <IconButton icon="close-octagon" iconColor="#F44336" size={24} />
                                <View>
                                    <Text style={styles.insightCount}>{totalMarks - score}</Text>
                                    <Text style={styles.insightLabel}>Needs Work</Text>
                                </View>
                            </Surface>
                        </View>
                    </View>

                    <Surface style={[styles.tipCard, { backgroundColor: data.color + '10', borderColor: data.color + '30' }]}>
                        <IconButton icon="lightbulb-on-outline" iconColor={data.color} size={24} />
                        <Text style={[styles.tipText, { color: theme.colors.onSurface }]}>
                            {percentage >= 80 ? "Perfect! Try the advance modules." : "Reviewing the wrong answers will help you bridge the gap."}
                        </Text>
                    </Surface>

                    <Button
                        mode="contained"
                        onPress={() => navigation.dispatch(CommonActions.goBack())}
                        style={[styles.finishBtn, { backgroundColor: theme.colors.primary }]}
                        labelStyle={styles.finishBtnLabel}
                    >
                        Return to Hall
                    </Button>
                </View>
                <View style={{ height: 50 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    summaryHeader: {
        paddingVertical: 40,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        alignItems: 'center',
    },
    headerContent: { alignItems: 'center' },
    closeBtn: { position: 'absolute', top: 45, right: 10 },
    iconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        elevation: 6,
    },
    appreciationText: { fontSize: 26, fontWeight: 'bold' },
    appreciationSub: { fontSize: 13, marginTop: 4 },
    content: { padding: 20 },
    mainCard: { borderRadius: 25, padding: 20, alignItems: 'center' },
    testLabel: { fontSize: 12, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', opacity: 0.6 },
    scoreCircleContainer: { marginBottom: 25 },
    scoreRing: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    percentageMain: { fontSize: 42, fontWeight: '900' },
    pctLabel: { fontSize: 10, fontWeight: 'bold', marginTop: -5, letterSpacing: 2 },
    statsRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 20 },
    statItem: { alignItems: 'center' },
    statValue: { fontSize: 22, fontWeight: 'bold' },
    statLabel: { fontSize: 11, color: '#999', marginTop: 2 },
    statDivider: { width: 1, height: 30, backgroundColor: '#f0f0f0' },

    breakdownSection: { marginTop: 30 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, marginLeft: 5 },
    insightsGrid: { flexDirection: 'row', gap: 15 },
    insightCard: { flex: 1, backgroundColor: '#fff', borderRadius: 15, padding: 12, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 4 },
    insightCount: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    insightLabel: { fontSize: 10, color: '#888' },

    tipCard: { marginTop: 25, borderRadius: 15, padding: 15, flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
    tipText: { flex: 1, fontSize: 12, lineHeight: 18, marginRight: 10 },

    finishBtn: { marginTop: 35, borderRadius: 15, paddingVertical: 5 },
    finishBtnLabel: { fontSize: 16, fontWeight: 'bold' },
});

export default TestResultScreen;

