import { supabase } from '../lib/supabase';

export interface MitraProfileResponse {
  user: {
    id: string;
    name?: string;
    email?: string;
    phone?: string;
  };
  consumer: {
    id?: number | string;
    cafe_name?: string | null;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
}

export const ProfileService = {
  async getUserId(): Promise<string> {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw new Error('Sesi login tidak ditemukan. Silakan masuk kembali.');
    }
    return data.user.id;
  },

  async getMitraProfile(): Promise<MitraProfileResponse> {
    const userId = await this.getUserId();

    const { data: userData, error: userErr } = await supabase
      .from('users')
      .select('id, name, email, phone')
      .eq('id', userId)
      .single();

    if (userErr) throw userErr;

    const { data: consumerData } = await supabase
      .from('consumer_profiles')
      .select('id, cafe_name, address, latitude, longitude')
      .eq('user_id', userId)
      .maybeSingle();

    return {
      user: userData,
      consumer: consumerData ?? {},
    };
  },

  async updateProfileAndContact(params: {
    name: string;
    phone: string;
    cafeName: string;
  }): Promise<void> {
    const userId = await this.getUserId();

    const { error: userErr } = await supabase
      .from('users')
      .update({
        name: params.name,
        phone: params.phone,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (userErr) throw userErr;

    const { error: profErr } = await supabase.from('consumer_profiles').upsert(
      {
        user_id: userId,
        cafe_name: params.cafeName,
      },
      { onConflict: 'user_id' },
    );

    if (profErr) throw profErr;
  },

  async updateDeliveryAddress(params: {
    address: string;
    latitude?: number | null;
    longitude?: number | null;
  }): Promise<void> {
    const userId = await this.getUserId();

    const { error } = await supabase.from('consumer_profiles').upsert(
      {
        user_id: userId,
        address: params.address,
        latitude: params.latitude ?? null,
        longitude: params.longitude ?? null,
      },
      { onConflict: 'user_id' },
    );

    if (error) throw error;
  },
};
