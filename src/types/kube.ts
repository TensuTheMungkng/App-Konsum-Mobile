export type AppRoute =
  | 'splash'
  | 'welcome'
  | 'login'
  | 'register'
  | 'home'
  | 'order'
  | 'order_summary'
  | 'track'
  | 'history'
  | 'chat'
  | 'notifications'
  | 'profile'
  | 'edit_profile'
  | 'delivery_address';

export type MainTab = 'home' | 'order' | 'track' | 'history';

export interface Product {
  id: number | string;
  name: string;
  price: number;
  umkm_price?: number | null;
  umkm_min_order?: number | null;
  unit_weight_kg?: number | null;
  stock: number;
  is_active: boolean;
}

export interface UserPrivilege {
  role_id: number;
  account_status: string;
  is_active_umkm: boolean;
  is_pending_umkm: boolean;
}

export interface PaymentMethod {
  id: number | string;
  name: string;
  code?: string;
  account_number?: string | null;
  account_name?: string | null;
  account_holder?: string | null;
  qris_image_url?: string | null;
  is_active?: boolean;
}

export interface ConsumerAddress {
  id?: string | null;
  raw_label: string;
  label: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  is_primary: boolean;
}

export interface OrderSummaryItem {
  name: string;
  unit?: string;
  quantity: number;
  price_per_unit: number;
  subtotal: number;
}

export interface OrderSummaryPayload {
  orderId: string | number;
  dbOrderId: string | number;
  outletName: string;
  outletAddress: string;
  ordererInfo: string;
  deliveryScheduleLabel: string;
  paymentMethod: PaymentMethod;
  orderedItems: OrderSummaryItem[];
  totalAmount: number;
  notes?: string | null;
  initialPaymentStatus?: string | null;
  initialPaymentProofUrl?: string | null;
  initialPaymentScheme?: string | null;
  initialDpAmount?: number | null;
  initialRemainingAmount?: number | null;
  isActiveUmkm?: boolean;
}

export interface OrderPrefill {
  initialQuantities?: Record<string, number>;
  initialAddress?: string;
  initialNotes?: string;
}

export interface ChatTarget {
  orderId?: number | null;
  orderCode: string;
  roomType: 'order_chat' | 'consumer_admin';
  recipientName: string;
  recipientSubtitle: string;
  courierUserId?: string | null;
  isOrderClosed?: boolean;
}

export interface CourierInfo {
  id: string;
  profile_id?: number | string | null;
  name: string;
  phone: string;
  vehicle_type: string;
  license_plate: string;
  delivery_status: string;
}

export interface DeliveryLog {
  id: number | string;
  delivery_id?: number | string;
  notes?: string | null;
  description?: string | null;
  status?: string | null;
  created_at?: string | null;
}

export interface TrackableOrderItem {
  id?: number | string;
  product_id?: number | string;
  quantity: number;
  price_per_unit?: number;
  subtotal?: number;
  unit_weight?: number;
  products?: {
    id?: number | string;
    name?: string;
    unit_weight_kg?: number;
    unit_weight?: number;
  } | null;
}

export interface TrackableOrder {
  id: number | string;
  order_code?: string;
  order_status?: string;
  payment_status?: string;
  delivery_address?: string;
  delivery_type?: string;
  scheduled_time?: string | null;
  notes?: string | null;
  total_amount?: number;
  created_at?: string;
  items: TrackableOrderItem[];
  delivery?: Record<string, unknown> | null;
  courier?: CourierInfo | null;
  logs: DeliveryLog[];
}

export interface HistoryOrder {
  id: number | string;
  order_code?: string;
  order_status?: string;
  payment_status?: string;
  payment_proof_url?: string | null;
  payment_scheme?: string | null;
  dp_amount?: number | null;
  remaining_amount?: number | null;
  delivery_address?: string;
  delivery_type?: string;
  scheduled_time?: string | null;
  notes?: string | null;
  total_amount?: number;
  created_at?: string;
  items: Array<{
    product_id?: number | string;
    product_name: string;
    quantity: number;
    price_per_unit: number;
    subtotal: number;
  }>;
  payment_method: PaymentMethod;
}

export interface ChatMessage {
  id: number | string;
  order_id?: number | null;
  room_type: string;
  courier_user_id?: string | null;
  sender_id: string;
  sender_role?: string;
  sender_name?: string;
  message: string;
  is_read?: boolean;
  created_at?: string;
}

export interface AppNotification {
  id: number | string;
  consumer_id?: string;
  sender_id?: string;
  category?: string;
  title?: string;
  message?: string;
  reference_id?: string | null;
  is_read?: boolean;
  created_at?: string;
}

export interface HomeLastOrder {
  id: number | string;
  order_code?: string;
  created_at?: string;
  total_amount?: number;
  delivery_address?: string;
  notes?: string;
  status?: string;
  order_items: Array<{
    quantity: number;
    product_id: number | string;
    products?: {
      name: string;
      unit: string;
      unit_weight_kg: number;
    };
  }>;
}

export interface HomeActiveOrder {
  id: number | string;
  order_code?: string;
  created_at?: string;
  total_amount?: number;
  delivery_address?: string;
  status?: string;
  courier_profiles?: {
    users?: {
      name?: string;
    } | null;
  } | null;
}

export interface HomeSummary {
  lastOrder: HomeLastOrder | null;
  activeOrder: HomeActiveOrder | null;
  monthlyTotal: number;
  monthlyQty: number;
}
