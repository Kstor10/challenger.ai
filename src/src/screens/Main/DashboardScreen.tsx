import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Text, Card, Button } from 'react-native-elements';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { Challenge } from '../../types';

const DashboardScreen = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [dailyChallenges, setDailyChallenges] = useState<Challenge[]>([]);
  const user = useSelector((state: RootState) => state.auth.user);

  const loadDailyChallenges = async () => {
    // Aquí implementaremos la carga de desafíos desde Supabase
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDailyChallenges();
    setRefreshing(false);
  };

  useEffect(() => {
    loadDailyChallenges();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text h4>{`¡Hola, ${user?.username || 'Usuario'}!`}</Text>
          <Text style={styles.subtitle}>
            Aquí están tus desafíos para hoy
          </Text>
        </View>

        <Card containerStyle={styles.statsCard}>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user?.stats?.currentStreak || 0}</Text>
              <Text style={styles.statLabel}>Racha</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user?.stats?.totalPoints || 0}</Text>
              <Text style={styles.statLabel}>Puntos</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user?.stats?.chcBalance || 0}</Text>
              <Text style={styles.statLabel}>CHC</Text>
            </View>
          </View>
        </Card>

        <View style={styles.section}>
          <Text h4 style={styles.sectionTitle}>
            Desafíos Diarios
          </Text>
          {dailyChallenges.map((challenge) => (
            <Card key={challenge.id} containerStyle={styles.challengeCard}>
              <Card.Title>{challenge.title}</Card.Title>
              <Card.Divider />
              <Text style={styles.challengeDescription}>
                {challenge.description}
              </Text>
              <View style={styles.challengeFooter}>
                <Text style={styles.reward}>
                  {`+${challenge.points} pts • +${challenge.chcReward} CHC`}
                </Text>
                <Button
                  title="Completar"
                  type="outline"
                  size="sm"
                />
              </View>
            </Card>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
  },
  header: {
    padding: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  statsCard: {
    margin: 15,
    borderRadius: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  section: {
    padding: 15,
  },
  sectionTitle: {
    marginBottom: 15,
  },
  challengeCard: {
    borderRadius: 10,
    marginBottom: 15,
  },
  challengeDescription: {
    marginBottom: 15,
    color: '#666',
  },
  challengeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reward: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default DashboardScreen; 