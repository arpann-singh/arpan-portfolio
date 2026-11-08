import React from 'react';
import { Stack } from 'expo-router';

export default function PortfolioStackLayout(): React.JSX.Element {
  return <Stack screenOptions={{ headerShown: false }} />;
}
