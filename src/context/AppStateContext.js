import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from '../lib/supabase';
import { STAMP_GOAL } from '../constants/loyalty';
import { todayLabel, formatDate } from '../utils/date';

const AppStateContext = createContext(null);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Deterministic per-user, per-attempt member ID: slides an 8-hex-char window
// across the user's own UUID (32 hex chars once dashes are stripped) so a
// retry after a rare unique_violation produces a genuinely different
// candidate rather than repeating the same value forever.
function generateMemberId(userId, attempt = 0) {
  const hex = userId.replace(/-/g, '');
  const offset = attempt * 4; // 5 attempts max -> offset 0,4,8,12,16, well within hex.length-8 (24)
  return 'BNB-' + hex.slice(offset, offset + 8).toUpperCase();
}

// Edge functions return a structured { error: 'some_code', message? } JSON
// body on non-2xx responses, but supabase-js's functions.invoke() surfaces
// that as a FunctionsHttpError whose body must be read from error.context —
// it doesn't throw and doesn't auto-parse the body for you. `message`
// (when present) carries a human-readable detail — e.g. GoTrue's actual
// password-policy reason — that the bare `code` doesn't convey.
async function extractFunctionError(error) {
  if (!error) return { code: null, message: null };
  try {
    if (error.context && typeof error.context.json === 'function') {
      const body = await error.context.json();
      if (body?.error) return { code: body.error, message: body.message || null };
    }
  } catch {
    // fall through to the generic message below
  }
  return { code: 'unknown_error', message: error.message || null };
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
        const meta = session.user.user_metadata || {};
        const displayName = meta.name || session.user.email?.split('@')[0] || 'Member';
        const customerFields = {
          id: userId,
          name: displayName,
          first_name: meta.first_name || null,
          last_name: meta.last_name || null,
          phone: meta.phone || null,
          country: meta.country || null,
          address: meta.address || null,
          gender: meta.gender || null,
        };

        // Retry on a member_id collision (Postgres 23505) instead of giving
        // up after one attempt — a single silent failure here used to leave
        // the customer row permanently missing, bricking the account.
        const MAX_ATTEMPTS = 5;
        let created = null;
        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
          const { data, error: createError } = await supabase
            .from('customers')
            .insert({ ...customerFields, member_id: generateMemberId(userId, attempt) })
            .select()
            .single();
          if (!createError) {
            created = data;
            break;
          }
          if (createError.code !== '23505') {
            console.error('customer creation error:', createError);
            break;
          }
          // 23505 = unique_violation on member_id — regenerate and retry.
        }
        if (!created) {
          console.error('customer creation failed after retries: member_id collisions exhausted');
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
          date: formatDate(s.scanned_at),
          branch: s.branch,
        }))
      );

      const usedRewards = allRedemptions.map((r) => ({
        id: r.id,
        name: r.name,
        status: 'used',
        meta: `Used · ${formatDate(r.redeemed_at)} · ${r.branch}`,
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
    async (source, scannedValue = null) => {
      const { data, error } = await supabase.rpc('add_stamp', {
        p_source: source,
        p_scanned_value: scannedValue,
      });

      if (error) {
        showToast('Something went wrong. Try again.');
        return;
      }

      if (!data.success) {
        // 'daily_limit_reached' is unreachable as of 2026-08-16 — the
        // server no longer enforces a per-day cap (see constants/loyalty.js)
        // — kept in case a cap is ever reintroduced.
        if (data.error === 'daily_limit_reached') {
          showToast("You've collected today's stamps 🙏 Come back tomorrow!");
        } else if (data.error === 'reward_ready') {
          showToast('Your Free Item is already ready! Use it first 🎁');
        } else if (data.error === 'invalid_qr') {
          showToast("That doesn't look like a valid BONBAB code.");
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
    [showToast]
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

      // Only first_name/last_name/name are mirrored into user_metadata —
      // App.js's splash greeting reads them from the JWT before the first
      // customers-row fetch completes. phone/country/address/gender are
      // NOT re-read from user_metadata anywhere after first login, so
      // mirroring them here only widened what's embedded in the JWT for no
      // benefit.
      await supabase.auth.updateUser({
        data: {
          first_name: newFirstName,
          last_name: newLastName,
          name: displayName,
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

  // Password/email changes are verified server-side by the change-password/
  // change-email edge functions (which reauth with currentPassword before
  // applying anything) — a client-only "signInWithPassword then updateUser"
  // sequence can't actually stop someone with a stolen JWT from calling
  // PUT /auth/v1/user directly, skipping the reauth step entirely.
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const { error } = await supabase.functions.invoke('change-password', {
      body: { currentPassword, newPassword },
    });
    if (error) {
      const { code, message } = await extractFunctionError(error);
      return { error: code, message };
    }
    return { error: null };
  }, []);

  const changeEmail = useCallback(async (currentPassword, newEmail) => {
    const { error } = await supabase.functions.invoke('change-email', {
      body: { currentPassword, newEmail },
    });
    if (error) {
      const { code, message } = await extractFunctionError(error);
      return { error: code, message };
    }

    // Best-effort notice to the OLD address — the change already succeeded
    // either way, so a notify failure shouldn't block the user. invoke()
    // resolves normally (doesn't throw) on a non-2xx response, so the
    // returned error must be checked explicitly rather than relying on
    // try/catch.
    const { error: notifyError } = await supabase.functions.invoke('notify-email-change', {
      body: { newEmail },
    });
    if (notifyError) {
      console.warn('notify-email-change failed:', notifyError);
    }

    return { error: null };
  }, []);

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

  // Server-side password reauth happens inside the delete-account edge
  // function itself — previously this endpoint only required a valid
  // bearer token, so a leaked JWT alone was enough to irreversibly delete
  // an account.
  const deleteAccount = useCallback(async (reason, currentPassword) => {
    const { error } = await supabase.functions.invoke('delete-account', {
      body: { reason, currentPassword },
    });
    if (error) {
      const { code, message } = await extractFunctionError(error);
      return { error: code, message };
    }
    await supabase.auth.signOut();
    return { error: null };
  }, []);

  const value = {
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
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
