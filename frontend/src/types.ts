export interface CategorySimple {
  id: number;
  name: string;
  icon_url?: string | null;
}

export interface Tag {
  id: number;
  name: string;
  description?: string | null;
  color?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  category_id: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category: CategorySimple;
  tags: Tag[];
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  parent_id?: number | null;
  is_navigation?: boolean;
  sort_order?: number;
  icon_url?: string | null;
}

export interface AttributeValue {
  id: number;
  value: string;
  extra?: string | null;
  sort_order: number;
  attribute_id: number;
  created_at: string;
  updated_at: string;
}

export interface SKU {
  id: number;
  product_id: number;
  code?: string | null;
  name: string;
  price: number;
  stock: number;
  is_active: boolean;
  image_url?: string | null;
  created_at: string;
  updated_at: string;
  attribute_values: AttributeValue[];
}

export interface CartItem {
  id: number;
  sku_id: number;
  quantity: number;
  price: number;
  created_at: string;
  updated_at: string;
  sku: SKU;
}

export interface Cart {
  id: number;
  user_id: number;
  items: CartItem[];
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  sku_id: number;
  quantity: number;
  price: number;
  product_name?: string;
  sku: SKU;
}

export interface Order {
  id: number;
  order_sn: string;
  user_id: number;
  total_amount: number;
  promotion_amount: number;
  coupon_discount_amount: number;
  pay_amount: number;
  status: string;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  notes?: string | null;
  created_at: string;
  items: OrderItem[];
}

export interface LoginRequest {
  username_or_email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface CreateOrderRequest {
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  notes?: string | null;
  user_coupon_id?: number | null;
}

export interface CouponTemplate {
  id: number;
  name: string;
  description?: string | null;
  type: string;
  discount_value: number;
  min_amount?: number | null;
  total_quantity?: number | null;
  remaining_quantity?: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  is_active?: boolean;
}

export interface UserCoupon {
  id: number;
  template_id: number;
  status: string;
  claimed_at?: string | null;
  used_at?: string | null;
  expires_at?: string | null;
  template?: CouponTemplate;
}

export interface Promotion {
  id: number;
  name: string;
  description?: string | null;
  type?: string | null;
  discount_value?: number | null;
  start_time?: string | null;
  end_time?: string | null;
  is_active?: boolean;
}

export interface SeckillProduct {
  id: number;
  sku_id: number;
  seckill_price: number;
  seckill_stock: number;
  purchase_limit: number;
  sku?: SKU;
}

export interface SeckillActivityPublic {
  id: number;
  name: string;
  description?: string | null;
  start_time: string;
  end_time: string;
  status: string;
}

export interface SeckillActivity extends SeckillActivityPublic {
  products: SeckillProduct[];
}

export interface UserProfileTag {
  id: number;
  tag_key: string;
  tag_value: string;
  created_at?: string;
}

// Admin types
export interface AdminStats {
  total_products?: number;
  total_orders?: number;
  total_users?: number;
  total_revenue?: number;
}

export interface UserInfo {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface RoleSimple {
  id: number;
  name: string;
  description?: string | null;
}

export interface UserMe {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  roles: RoleSimple[];
}
