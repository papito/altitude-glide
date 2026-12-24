import { NativeTabs } from 'expo-router/native-tabs';
import { useTheme } from '@/theme';

export default function Tabs() {
  const theme = useTheme();
  return (
    <NativeTabs tintColor={theme.accent} backgroundColor={theme.page} indicatorColor={theme.raised} minimizeBehavior="onScrollDown"
      labelStyle={{ default: { color: theme.dim }, selected: { color: theme.accent } }} iconColor={{ default: theme.dim, selected: theme.accent }}>
      <NativeTabs.Trigger name="(photos)" disableScrollToTop>
        <NativeTabs.Trigger.Label>Photos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'photo.on.rectangle', selected: 'photo.fill.on.rectangle.fill' }} md="photo_library" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(explore)">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} md="grid_view" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(search)" role="search">
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
