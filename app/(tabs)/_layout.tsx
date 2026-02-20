import { Tabs } from "expo-router";
import { BarChart3, Home, Plus, Play, TrendingUp, Settings, Store } from "lucide-react-native";
import React, { memo } from "react";

import { useTheme } from "../../contexts/theme-context";

const TabIcon = memo(({ color, name }: { color: string; name: "home" | "library" | "marketplace" | "create-card" | "review" | "stats" | "settings" }) => {
  if (name === "library") {
    return <BarChart3 color={color} size={22} />;
  }
  if (name === "marketplace") {
    return <Store color={color} size={22} />;
  }
  if (name === "create-card") {
    return <Plus color={color} size={22} />;
  }
  if (name === "review") {
    return <Play color={color} size={22} />;
  }
  if (name === "stats") {
    return <TrendingUp color={color} size={22} />;
  }
  if (name === "settings") {
    return <Settings color={color} size={22} />;
  }

  return <Home color={color} size={22} />;
});

TabIcon.displayName = "TabIcon";

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        tabBarInactiveTintColor: colors.tabIconDefault,
        headerShown: true,
        tabBarStyle: {
          borderTopColor: colors.border,
          backgroundColor: colors.card,
        },
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTitleStyle: {
          fontWeight: "700" as const,
          color: colors.text,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "PreMa",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="home" />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="library" />,
        }}
      />
      <Tabs.Screen
        name="marketplace"
        options={{
          title: "Marketplace",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="marketplace" />,
        }}
      />
      <Tabs.Screen
        name="create-card"
        options={{
          title: "Create",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="create-card" />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: "Review",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="review" />,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Stats",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="stats" />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => <TabIcon color={color} name="settings" />,
        }}
      />
    </Tabs>
  );
}
