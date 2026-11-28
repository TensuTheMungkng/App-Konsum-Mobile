import { supabase } from '../lib/supabase';

export const AuthService = {
  async getSession() {
    const { data } = await supabase.auth.getSession();
    return data.session;
  },

  async getCurrentUser() {
    const { data } = await supabase.auth.getUser();
    return data.user;
  },

  async registerAccount(params: {
    isUmkm: boolean;
    name: string;
    email: string;
    phone: string;
    address: string;
    latitude?: number | null;
    longitude?: number | null;
    password: string;
  }) {
    const cleanName = params.name.trim();
    const cleanEmail = params.email.trim();
    const cleanPhone = params.phone.trim();
    const cleanAddress = params.address.trim();
    const roleName = params.isUmkm ? 'umkm' : 'consumer';
    const targetRoleId = params.isUmkm ? 6 : 2;

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        data: {
          full_name: cleanName,
          name: cleanName,
          phone: cleanPhone,
          address: cleanAddress,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
          cafe_name: params.isUmkm ? cleanName : null,
          role: roleName,
          role_id: targetRoleId,
        },
      },
    });

    if (error) throw error;

    const userId = data.user?.id;
    if (userId) {
      let resolvedRoleId = targetRoleId;
      try {
        const { data: roleRow } = await supabase
          .from('roles')
          .select('id')
          .eq('name', roleName)
          .maybeSingle();

        if (roleRow?.id != null) {
          const parsed = Number.parseInt(String(roleRow.id), 10);
          if (!Number.isNaN(parsed)) resolvedRoleId = parsed;
        }
      } catch {
        // Fallback to default targetRoleId
      }

      await supabase.from('users').upsert(
        {
          id: userId,
          role_id: resolvedRoleId,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          account_status: params.isUmkm ? 'pending' : 'active',
          must_change_password: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      );

      await supabase.from('consumer_profiles').upsert(
        {
          user_id: userId,
          cafe_name: params.isUmkm ? cleanName : null,
          address: cleanAddress,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
        },
        { onConflict: 'user_id' },
      );
    }

    return data;
  },

  async login(params: { email: string; password: string }) {
    const { data: authRes, error } = await supabase.auth.signInWithPassword({
      email: params.email.trim(),
      password: params.password,
    });

    if (error) throw error;

    const userId = authRes.user?.id;
    let accountStatus = 'active';
    let roleName = 'consumer';

    if (userId) {
      const { data: userRow } = await supabase
        .from('users')
        .select('account_status, role_id, roles(name)')
        .eq('id', userId)
        .maybeSingle();

      if (userRow) {
        accountStatus = String(userRow.account_status ?? 'active').toLowerCase();
        const roleData = userRow.roles as { name?: string } | Array<{ name?: string }> | null;
        if (roleData && !Array.isArray(roleData) && roleData.name) {
          roleName = String(roleData.name).toLowerCase();
        } else if (Array.isArray(roleData) && roleData[0]?.name) {
          roleName = String(roleData[0].name).toLowerCase();
        } else if (userRow.role_id === 6) {
          roleName = 'umkm';
        }
      }

      if (
        accountStatus === 'suspended' ||
        accountStatus === 'banned' ||
        accountStatus === 'rejected'
      ) {
        await supabase.auth.signOut();
        throw new Error(
          'Akun Anda dinonaktifkan oleh admin. Hubungi layanan pelanggan Kube.',
        );
      }
    }

    return {
      auth: authRes,
      account_status: accountStatus,
      role: roleName,
    };
  },

  async sendPasswordResetEmail(email: string) {
    const redirectTo = window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) throw error;
  },

  async updateNewPassword(newPassword: string) {
    const { error } = await supabase.auth.updateUser({
      password: newPassword.trim(),
    });
    if (error) throw error;
  },

  async logout() {
    await supabase.auth.signOut();
  },
};
