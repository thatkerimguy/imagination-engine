// Legacy route: Visual DNA now lives in Book Studio › Look. Kept so deep links keep working.
import { Redirect, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';

export default function VisualDnaRoute(): ReactNode {
  const { novelId } = useLocalSearchParams<{ novelId: string }>();
  return <Redirect href={`/novel/${novelId}/settings?tab=look`} />;
}
