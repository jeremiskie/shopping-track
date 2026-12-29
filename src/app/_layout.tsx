import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { BasketProvider } from '@/context/basket-context';
import { NotesProvider } from '@/context/notes-context';
import { initializeBasketDatabase } from '@/database/basket-database';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName="shopping-track.db" onInit={initializeBasketDatabase}>
        <BasketProvider>
          <NotesProvider>
            <AnimatedSplashOverlay />
            <AppTabs />
          </NotesProvider>
        </BasketProvider>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
