import { View, Text, StyleSheet } from 'react-native';

export default function AboutScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>PocketVault Cloud</Text>
        <Text style={styles.subtitle}>Персональное облако для учебы и печати</Text>
        <Text style={styles.item}>• Сервер: VPS 213.165.57.146 (Ubuntu + Node.js)</Text>
        <Text style={styles.item}>• Домен API: https://baglvovl.ru</Text>
        <Text style={styles.item}>• Тариф: Student Pro (5 ГБ + QR-печать)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16, justifyContent: 'center' },
  card: { backgroundColor: '#1e293b', padding: 20, borderRadius: 16, gap: 10 },
  title: { color: '#38bdf8', fontSize: 22, fontWeight: '700' },
  subtitle: { color: '#94a3b8', fontSize: 14, marginBottom: 8 },
  item: { color: '#f8fafc', fontSize: 14 },
});
