import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, TextInput,
  ActivityIndicator, Modal, Alert, Platform, Linking
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';

const API_URL = 'https://vault.baglvovl.ru:8443';
const API_KEY = 'BaglvovlSecret2026';

type FileItem = {
  id: string;
  name: string;
  size: number;
  category: 'docs' | 'projects' | 'photos' | 'other';
  createdAt: string;
};

const CATEGORIES = [
  { key: 'all', label: 'Все' },
  { key: 'docs', label: 'Документы' },
  { key: 'projects', label: 'Проекты' },
  { key: 'photos', label: 'Фото' },
];

export default function StorageScreen() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [usedBytes, setUsedBytes] = useState(0);
  const [quotaBytes, setQuotaBytes] = useState(5 * 1024 * 1024 * 1024);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const [shareModal, setShareModal] = useState<{ visible: boolean; url: string; fileName: string }>({
    visible: false,
    url: '',
    fileName: '',
  });

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Б';
    const k = 1024;
    const sizes = ['Б', 'КБ', 'МБ', 'ГБ'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/files`, {
        headers: { 'x-api-key': API_KEY },
      });
      const data = await res.json();
      if (data.files) {
        setFiles(data.files);
        setUsedBytes(data.usedBytes || 0);
        setQuotaBytes(data.quotaBytes || 5 * 1024 * 1024 * 1024);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const handleUpload = async () => {
    try {
      let blob: Blob | null = null;
      let fileName = '';

      if (Platform.OS === 'web') {
        const picked: File | null = await new Promise((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.onchange = () => resolve(input.files?.[0] || null);
          input.click();
        });
        if (!picked) return;
        blob = picked;
        fileName = picked.name;
      } else {
        const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
        if (result.canceled || !result.assets?.length) return;
        const res = await fetch(result.assets[0].uri);
        blob = await res.blob();
        fileName = result.assets[0].name;
      }

      setUploading(true);
      const res = await fetch(`${API_URL}/api/upload-raw`, {
        method: 'POST',
        headers: {
          'x-api-key': API_KEY,
          'x-file-name': encodeURIComponent(fileName),
          'Content-Type': 'application/octet-stream',
        },
        body: blob,
      });

      if (res.ok) {
        await fetchFiles();
      } else {
        Alert.alert('Ошибка сервера', `Код: ${res.status}`);
      }
    } catch (e: any) {
      console.error('Upload exception:', e);
      Alert.alert('Ошибка', String(e?.message || e));
    } finally {
      setUploading(false);
    }
  };
  const handleDownload = (item: FileItem) => {
    const downloadUrl = `${API_URL}/api/download/${item.id}?key=${API_KEY}`;
    Linking.openURL(downloadUrl);
  };

  const handleDelete = async (item: FileItem) => {
    try {
      await fetch(`${API_URL}/api/files/${item.id}`, {
        method: 'DELETE',
        headers: { 'x-api-key': API_KEY },
      });
      fetchFiles();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreatePrintLink = async (item: FileItem) => {
    try {
      const res = await fetch(`${API_URL}/api/share/${item.id}`, {
        method: 'POST',
        headers: {
          'x-api-key': API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ oneTime: false, expiresInMinutes: 60 }),
      });
      const data = await res.json();
      if (data.url) {
        setShareModal({
          visible: true,
          url: data.url,
          fileName: item.name,
        });
      }
    } catch (e) {
      Alert.alert('Ошибка', 'Не удалось создать ссылку для печати');
    }
  };

  const filteredFiles = files.filter((f) => {
    const matchesCat = activeCategory === 'all' || f.category === activeCategory;
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getFileIcon = (cat: string) => {
    switch (cat) {
      case 'docs': return 'document-text';
      case 'projects': return 'code-slash';
      case 'photos': return 'image';
      default: return 'document';
    }
  };

  const usagePercent = Math.min(100, (usedBytes / quotaBytes) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.quotaCard}>
        <View style={styles.quotaHeader}>
          <Text style={styles.quotaTitle}>VPS Хранилище (vault.baglvovl.ru)</Text>
          <Text style={styles.quotaValue}>{formatSize(usedBytes)} / {formatSize(quotaBytes)}</Text>
        </View>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${Math.max(usagePercent, 2)}%` }]} />
        </View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#94a3b8" />
        <TextInput
          style={styles.searchInput}
          placeholder="Поиск файлов и проектов..."
          placeholderTextColor="#64748b"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow}>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat.key}
            style={[styles.filterChip, activeCategory === cat.key && styles.filterChipActive]}
            onPress={() => setActiveCategory(cat.key)}
          >
            <Text style={[styles.filterText, activeCategory === cat.key && styles.filterTextActive]}>
              {cat.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#38bdf8" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredFiles}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="cloud-upload-outline" size={48} color="#475569" />
              <Text style={styles.emptyText}>Пока нет файлов. Нажмите «+» чтобы загрузить</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.fileCard}>
              <View style={styles.fileIconBox}>
                <Ionicons name={getFileIcon(item.category) as any} size={24} color="#38bdf8" />
              </View>
              <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.fileMeta}>
                  {formatSize(item.size)} • {new Date(item.createdAt).toLocaleDateString('ru-RU')}
                </Text>
              </View>
              <View style={styles.actions}>
                <Pressable style={styles.actionBtn} onPress={() => handleCreatePrintLink(item)}>
                  <Ionicons name="qr-code-outline" size={20} color="#fbbf24" />
                </Pressable>
                <Pressable style={styles.actionBtn} onPress={() => handleDownload(item)}>
                  <Ionicons name="download-outline" size={20} color="#38bdf8" />
                </Pressable>
                <Pressable style={styles.actionBtn} onPress={() => handleDelete(item)}>
                  <Ionicons name="trash-outline" size={20} color="#f87171" />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Pressable style={styles.fab} onPress={handleUpload} disabled={uploading}>
        {uploading ? (
          <ActivityIndicator color="#0f172a" />
        ) : (
          <Ionicons name="add" size={32} color="#0f172a" />
        )}
      </Pressable>

      <Modal visible={shareModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Быстрая печать / Доступ</Text>
            <Text style={styles.modalSub} numberOfLines={1}>{shareModal.fileName}</Text>

            <View style={styles.qrWrapper}>
              {shareModal.url ? <QRCode value={shareModal.url} size={180} /> : null}
            </View>

            <Text style={styles.linkText} selectable>{shareModal.url}</Text>
            <Text style={styles.hintText}>
              Откройте ссылку или отсканируйте QR на любом ПК — файл скачается сразу без входа в аккаунт (действует 60 мин).
            </Text>

            <Pressable
              style={styles.closeBtn}
              onPress={() => setShareModal({ ...shareModal, visible: false })}
            >
              <Text style={styles.closeBtnText}>Закрыть</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  quotaCard: { backgroundColor: '#1e293b', padding: 14, borderRadius: 14, marginBottom: 12 },
  quotaHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  quotaTitle: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
  quotaValue: { color: '#38bdf8', fontSize: 13, fontWeight: '700' },
  progressBg: { height: 6, backgroundColor: '#334155', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#38bdf8', borderRadius: 3 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b',
    borderRadius: 12, paddingHorizontal: 12, height: 44, marginBottom: 12, gap: 8
  },
  searchInput: { flex: 1, color: '#f8fafc', fontSize: 15 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterChip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#1e293b' },
  filterChipActive: { backgroundColor: '#38bdf8' },
  filterText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  filterTextActive: { color: '#0f172a' },
  fileCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b',
    padding: 12, borderRadius: 12, marginBottom: 10
  },
  fileIconBox: {
    width: 42, height: 42, borderRadius: 10, backgroundColor: '#0f172a',
    justifyContent: 'center', alignItems: 'center', marginRight: 12
  },
  fileInfo: { flex: 1 },
  fileName: { color: '#f8fafc', fontSize: 15, fontWeight: '600', marginBottom: 3 },
  fileMeta: { color: '#64748b', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 6 },
  actionBtn: { padding: 8, backgroundColor: '#0f172a', borderRadius: 8 },
  emptyBox: { alignItems: 'center', marginTop: 60, gap: 10 },
  emptyText: { color: '#64748b', fontSize: 14, textAlign: 'center' },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 60, height: 60,
    borderRadius: 30, backgroundColor: '#38bdf8', justifyContent: 'center',
    alignItems: 'center', elevation: 5
  },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: 20
  },
  modalCard: {
    width: '100%', maxWidth: 360, backgroundColor: '#1e293b', borderRadius: 20,
    padding: 22, alignItems: 'center'
  },
  modalTitle: { color: '#f8fafc', fontSize: 18, fontWeight: '700', marginBottom: 4 },
  modalSub: { color: '#94a3b8', fontSize: 13, marginBottom: 18 },
  qrWrapper: { padding: 14, backgroundColor: '#fff', borderRadius: 14, marginBottom: 14 },
  linkText: { color: '#38bdf8', fontSize: 13, fontWeight: '600', marginBottom: 10, textAlign: 'center' },
  hintText: { color: '#94a3b8', fontSize: 12, textAlign: 'center', marginBottom: 18, lineHeight: 17 },
  closeBtn: { backgroundColor: '#38bdf8', paddingVertical: 10, paddingHorizontal: 28, borderRadius: 10 },
  closeBtnText: { color: '#0f172a', fontWeight: '700', fontSize: 15 }
});
