import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#38bdf8',
        headerStyle: { backgroundColor: '#0f172a' },
        headerShadowVisible: false,
        headerTintColor: '#f8fafc',
        tabBarStyle: { backgroundColor: '#0f172a', borderTopColor: '#1e293b' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Моё хранилище',
          tabBarLabel: 'Файлы',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'folder-open' : 'folder-open-outline'} color={color as string} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: 'О сервисе',
          tabBarLabel: 'Тариф и VPS',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'cloud-done' : 'cloud-done-outline'} color={color as string} size={24} />
          ),
        }}
      />
    </Tabs>
  );
}
