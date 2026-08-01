import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabase } from './src/lib/supabase';
import SplashScreen from './src/screens/SplashScreen';
import AuthScreen from './src/screens/AuthScreen';
import TabNavigator from './src/navigation/TabNavigator';
import Toast from './src/components/Toast';
import { AppStateProvider } from './src/context/AppStateContext';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);     // 앱 시작 3초 스플래시
  const [showLoginSplash, setShowLoginSplash] = useState(false); // 로그인 후 스플래시
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [customerName, setCustomerName] = useState('');

  // 로그인 후 스플래시 3초 타이머
  useEffect(() => {
    if (!showLoginSplash) return;
    const t = setTimeout(() => setShowLoginSplash(false), 3000);
    return () => clearTimeout(t);
  }, [showLoginSplash]);

  useEffect(() => {
    const splashTimer = setTimeout(() => setShowSplash(false), 3000);

    // 앱 시작 시 기존 세션 확인 + 이름 로드
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session?.user?.id) {
        const name =
          session.user.user_metadata?.first_name ||
          session.user.user_metadata?.name;
        if (name) {
          setCustomerName(name);
        } else {
          const { data } = await supabase
            .from('customers')
            .select('first_name, name')
            .eq('id', session.user.id)
            .single();
          setCustomerName(data?.first_name || data?.name || '');
        }
      }
      setAuthLoading(false);
    });

    // 세션 변경 감지 (로그아웃 등)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) {
        setCustomerName('');
        setShowLoginSplash(false);
      }
    });

    return () => {
      clearTimeout(splashTimer);
      subscription.unsubscribe();
    };
  }, []);

  // AuthScreen에서 로그인 성공 시 호출 → 이름 저장 + 스플래시 표시
  function handleLoginSuccess(name) {
    setCustomerName(name);
    setShowLoginSplash(true);
  }

  // 1. 앱 시작 스플래시 (authLoading 포함)
  if (showSplash || authLoading) {
    return (
      <>
        <SplashScreen name={customerName} />
        <StatusBar style="light" />
      </>
    );
  }

  // 2. 로그인 직후 스플래시
  if (showLoginSplash) {
    return (
      <>
        <SplashScreen name={customerName} />
        <StatusBar style="light" />
      </>
    );
  }

  // 3. 미인증 → 로그인/가입 화면
  if (!session) {
    return (
      <SafeAreaProvider>
        <AuthScreen onLoginSuccess={handleLoginSuccess} />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    );
  }

  // 4. 인증 완료 → 메인 앱
  return (
    <AppStateProvider session={session}>
      <SafeAreaProvider>
        <NavigationContainer>
          <TabNavigator />
        </NavigationContainer>
        <Toast />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </AppStateProvider>
  );
}
