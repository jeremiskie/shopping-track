import { router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabBarProps = NonNullable<ComponentProps<typeof Tabs>['tabBar']>;
type TabBarInputProps = Parameters<TabBarProps>[0];
type CustomTabBarProps = Pick<TabBarInputProps, 'state' | 'descriptors'>;

export function CustomTabBar({ state, descriptors }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const visibleRoutes = state.routes.filter((route) => route.name !== 'explore');

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true)
    );
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false)
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  if (keyboardVisible) return null;

  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {visibleRoutes.map((route) => {
        const routeIndex = state.routes.findIndex((item) => item.key === route.key);
        const focused = state.index === routeIndex;
        const { options } = descriptors[route.key];

        const onPress = () => {
          if (!focused) {
            const href =
              route.name === 'index' ? '/' : route.name === 'notes' ? '/notes' : '/my-basket';
            router.navigate(href);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            onPress={onPress}
            style={({ pressed }) => [
              styles.tabButton,
              focused && styles.tabButtonActive,
              pressed && styles.tabButtonPressed,
            ]}>
            <Text style={[styles.tabIcon, focused && styles.tabIconActive]}>
              {route.name === 'my-basket' ? '▤' : route.name === 'notes' ? '✎' : '⌂'}
            </Text>
            <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
              {typeof options.title === 'string' ? options.title : 'Home'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs
      tabBar={({ state, descriptors }) => (
        <CustomTabBar state={state} descriptors={descriptors} />
      )}
      screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="my-basket" options={{ title: 'My Basket' }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes' }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopColor: '#DCE9E1',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  tabButton: {
    alignItems: 'center',
    borderRadius: 14,
    minWidth: 92,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  tabButtonActive: {
    backgroundColor: '#E9F7EE',
  },
  tabButtonPressed: {
    opacity: 0.7,
  },
  tabIcon: {
    color: '#668075',
    fontSize: 20,
  },
  tabIconActive: {
    color: '#2E7D50',
  },
  tabLabel: {
    color: '#668075',
    fontSize: 12,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: '#2E7D50',
  },
});
