import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from '../lib/supabase';
import { CONFIRM_EMAIL_REDIRECT } from '../constants/urls';

const STAMP_GOAL = 10;
const AppStateContext = createContext(null);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function todayLabel() {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function generateMemberId(userId) {
  return 'BNB-' + userId.replace(/-/g, '').slice(0, 4).toUpperCase();
}

export function AppStateProvider({ children, session }) {
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState('Member');
  const [memberId, setMemberId] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState('');
  const [stamps, setStamps] = useState(0);
  const [lifetimeStamps, setLifetimeStamps] = useState(0);
  const [stampLog, setStampLog] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [qrMode, setQrMode] = useState('store');
  const [toast, setToast] = useState(null);
  const [notices, setNotices] = useState([]);
  const [emailPrefGeneral, setEmailPrefGeneral] = useState(true);
  const [emailPrefPersonalised, setEmailPrefPersonalised] = useState(true);
  const [analyticsOptIn, setAnalyticsOptIn] = useState(false);

  const userId = session?.user?.id;

  const showToast = useCallback((message) => {
    setToast({ message, id: Date.now() });
  }, []);

  const registerForPushNotifications = useCallback(async () => {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      });
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    try {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
      await supabase.from('customers').update({ push_token: token }).eq('id', userId);
    } catch (e) {
      console.error('push token registration error:', e);
    }
  }, [userId]);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      // Fetch or create customer record
      let { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', userId)
        .single();

      if (customerError?.code === 'PGRST116') {
        const newMemberId = generateMemberId(userId);
        const meta = session.user.user_metadata || {};
        const displayName = meta.name || session.user.email?.split('@')[0] || 'Member';
        const { data: created, error: createError } = await supabase
          .from('customers')
          .insert({
            id: userId,
            name: displayName,
            first_name: meta.first_name || null,
            last_name: meta.last_name || null,
            member_id: newMemberId,
            phone: meta.phone || null,
            country: meta.country || null,
            address: meta.address || null,
            gender: meta.gender || null,
          })
          .select()
          .single();
        if (createError) {
          console.error('customer creation error:', createError);
        }
        customer = created;
      }

      if (customer) {
        setCustomerName(customer.name);
        setMemberId(customer.member_id);
        setFirstName(customer.first_name || '');
        setLastName(customer.last_name || '');
        setPhone(customer.phone || '');
        setCountry(customer.country || '');
        setAddress(customer.address || '');
        setGender(customer.gender || '');
        setEmailPrefGeneral(customer.email_pref_general ?? true);
        setEmailPrefPersonalised(customer.email_pref_personalised ?? true);
        setAnalyticsOptIn(customer.analytics_opt_in ?? false);
        registerForPushNotifications();
      }
      setEmail(session.user.email || '');

      // Fetch stamps + redemptions + notices in parallel
      const [stampsRes, redemptionsRes, noticesRes, dismissalsRes] = await Promise.all([
        supabase
          .from('stamps')
          .select('*')
          .eq('customer_id', userId)
          .order('scanned_at', { ascending: false }),
        supabase
          .from('reward_redemptions')
          .select('*')
          .eq('customer_id', userId)
          .order('redeemed_at', { ascending: false }),
        supabase
          .from('notices')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('notice_dismissals')
          .select('notice_id')
          .eq('customer_id', userId),
      ]);

      const allStamps = stampsRes.data || [];
      const allRedemptions = redemptionsRes.data || [];
      const dismissedIds = new Set((dismissalsRes.data || []).map((d) => d.notice_id));
      setNotices((noticesRes.data || []).filter((n) => !dismissedIds.has(n.id)));

      // Current cycle = stamps since the last redemption
      const lastRedeemedAt = allRedemptions[0]?.redeemed_at ?? null;
      const cycleStamps = lastRedeemedAt
        ? allStamps.filter((s) => s.scanned_at > lastRedeemedAt)
        : allStamps;

      const currentCount = cycleStamps.length;

      setStamps(currentCount);
      setLifetimeStamps(allStamps.length);
      setStampLog(
        cycleStamps.map((s) => ({
          date: new Date(s.scanned_at).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
          branch: s.branch,
        }))
      );

      const usedRewards = allRedemptions.map((r) => ({
        id: r.id,
        name: r.name,
        status: 'used',
        meta: `Used · ${new Date(r.redeemed_at).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })} · ${r.branch}`,
      }));

      setRewards(
        currentCount >= STAMP_GOAL
          ? [{ id: 'current', name: 'Free Item', status: 'available', meta: 'Ready to use!' }, ...usedRewards]
          : usedRewards
      );
    } catch (e) {
      console.error('loadData error:', e);
    } finally {
      setLoading(false);
    }
  }, [userId, session, registerForPushNotifications]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scanStamp = useCallback(
    async (source) => {
      const { data, error } = await supabase.rpc('add_stamp', { p_source: source });

      if (error) {
        showToast('Something went wrong. Try again.');
        return;
      }

      if (!data.success) {
        if (data.error === 'daily_limit_reached') {
          showToast("You've collected today's stamps 🙏 Come back tomorrow!");
        } else if (data.error === 'reward_ready') {
          showToast('Your Free Item is already ready! Use it first 🎁');
        }
        return;
      }

      const newCount = data.new_count;
      setStamps(newCount);
      setLifetimeStamps((l) => l + 1);
      setStampLog((log) => [{ date: todayLabel(), branch: 'Fleet St' }, ...log]);

      if (newCount >= STAMP_GOAL) {
        showToast('🎉 10/10 complete! Your Free Item is ready!');
        setRewards((prev) => [
          { id: 'current', name: 'Free Item', status: 'available', meta: 'Ready to use!' },
          ...prev.filter((r) => r.id !== 'current'),
        ]);
      } else if (source === 'staff') {
        showToast('✅ Staff confirmed! +1 stamp');
      } else {
        showToast('+1 stamp! ✨');
      }
    },
    [userId, showToast]
  );

  const useReward = useCallback(async () => {
    const { data, error } = await supabase.rpc('redeem_reward');

    if (error || !data?.success) {
      showToast('Something went wrong. Try again.');
      return;
    }

    const newReward = {
      id: Date.now().toString(),
      name: 'Free Item',
      status: 'used',
      meta: `Used · ${todayLabel()} · Fleet St`,
    };

    setStamps(0);
    setStampLog([]);
    setRewards((prev) => [newReward, ...prev.filter((r) => r.id !== 'current')]);
    showToast('🎉 Reward redeemed! Enjoy your free item.');
  }, [showToast]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const updateProfile = useCallback(
    async ({
      firstName: newFirstName,
      lastName: newLastName,
      phone: newPhone,
      country: newCountry,
      address: newAddress,
      gender: newGender,
    }) => {
      if (!userId) return { error: 'unauthorized' };

      const displayName = `${newFirstName} ${newLastName}`.trim();

      const { error: dbError } = await supabase
        .from('customers')
        .update({
          name: displayName,
          first_name: newFirstName,
          last_name: newLastName,
          phone: newPhone,
          country: newCountry,
          address: newAddress,
          gender: newGender,
        })
        .eq('id', userId);

      if (dbError) return { error: dbError.message };

      await supabase.auth.updateUser({
        data: {
          first_name: newFirstName,
          last_name: newLastName,
          name: displayName,
          phone: newPhone,
          country: newCountry,
          address: newAddress,
          gender: newGender,
        },
      });

      setCustomerName(displayName);
      setFirstName(newFirstName);
      setLastName(newLastName);
      setPhone(newPhone);
      setCountry(newCountry);
      setAddress(newAddress);
      setGender(newGender);

      return { error: null };
    },
    [userId]
  );

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (reauthError) return { error: 'current_password_incorrect' };

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return { error: error ? error.message : null };
    },
    [email]
  );

  const changeEmail = useCallback(
    async (currentPassword, newEmail) => {
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (reauthError) return { error: 'current_password_incorrect' };

      const { error } = await supabase.auth.updateUser(
        { email: newEmail },
        { emailRedirectTo: CONFIRM_EMAIL_REDIRECT }
      );
      if (error) return { error: error.message };

      // Best-effort notice to the OLD address — the request already
      // succeeded either way, so a notify failure shouldn't block the user.
      try {
        await supabase.functions.invoke('notify-email-change', {
          body: { newEmail },
        });
      } catch (notifyError) {
        console.warn('notify-email-change failed:', notifyError);
      }

      return { error: null };
    },
    [email]
  );

  const dismissNotice = useCallback(
    async (noticeId) => {
      if (!userId) return;
      setNotices((prev) => prev.filter((n) => n.id !== noticeId));
      await supabase
        .from('notice_dismissals')
        .insert({ customer_id: userId, notice_id: noticeId });
    },
    [userId]
  );

  const updateEmailPreferences = useCallback(
    async ({ general, personalised }) => {
      if (!userId) return { error: 'unauthorized' };
      const { error } = await supabase
        .from('customers')
        .update({ email_pref_general: general, email_pref_personalised: personalised })
        .eq('id', userId);
      if (error) return { error: error.message };
      setEmailPrefGeneral(general);
      setEmailPrefPersonalised(personalised);
      return { error: null };
    },
    [userId]
  );

  const updateAnalyticsOptIn = useCallback(
    async (optIn) => {
      if (!userId) return { error: 'unauthorized' };
      const { error } = await supabase
        .from('customers')
        .update({ analytics_opt_in: optIn })
        .eq('id', userId);
      if (error) return { error: error.message };
      setAnalyticsOptIn(optIn);
      return { error: null };
    },
    [userId]
  );

  const deleteAccount = useCallback(async (reason) => {
    const { error } = await supabase.functions.invoke('delete-account', {
      body: { reason },
    });
    if (error) return { error: error.message };
    await supabase.auth.signOut();
    return { error: null };
  }, []);

  const value = useMemo(
    () => ({
      loading,
      customerName,
      memberId,
      email,
      firstName,
      lastName,
      phone,
      country,
      address,
      gender,
      stamps,
      lifetimeStamps,
      stampLog,
      rewards,
      qrMode,
      setQrMode,
      scanStamp,
      useReward,
      signOut,
      updateProfile,
      changePassword,
      changeEmail,
      notices,
      dismissNotice,
      emailPrefGeneral,
      emailPrefPersonalised,
      updateEmailPreferences,
      analyticsOptIn,
      updateAnalyticsOptIn,
      deleteAccount,
      toast,
      showToast,
    }),
    [
      loading,
      customerName,
      memberId,
      email,
      firstName,
      lastName,
      phone,
      country,
      address,
      gender,
      stamps,
      lifetimeStamps,
      stampLog,
      rewards,
      qrMode,
      scanStamp,
      useReward,
      signOut,
      updateProfile,
      changePassword,
      changeEmail,
      notices,
      dismissNotice,
      emailPrefGeneral,
      emailPrefPersonalised,
      updateEmailPreferences,
      analyticsOptIn,
      updateAnalyticsOptIn,
      deleteAccount,
      toast,
      showToast,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
