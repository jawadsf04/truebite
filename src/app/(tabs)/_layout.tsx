import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { C } from '@/lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const tab = (title: string, icon: IconName, iconActive: IconName) => ({
  title,
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={focused ? iconActive : icon} size={24} color={color as string} />
  ),
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.rose,
        tabBarInactiveTintColor: C.textMuted,
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      <Tabs.Screen name="index" options={tab('Today', 'sunny-outline', 'sunny')} />
      <Tabs.Screen name="log" options={tab('Log meal', 'add-circle-outline', 'add-circle')} />
      <Tabs.Screen name="activity" options={tab('Body', 'fitness-outline', 'fitness')} />
      <Tabs.Screen name="supplements" options={tab('Supplements', 'medkit-outline', 'medkit')} />
      <Tabs.Screen name="profile" options={tab('Me', 'person-circle-outline', 'person-circle')} />
    </Tabs>
  );
}
