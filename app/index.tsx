import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Loading } from '@/components/ui/kit';

/** Guests see the public landing page; signed-in users go straight to the app. */
export default function Index() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  return <Redirect href={session ? '/(tabs)' : '/landing'} />;
}
