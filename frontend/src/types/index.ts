export interface License {
  id: number;
  key: string;
  status: 'active' | 'used' | 'revoked' | 'expired';
  plan: 'trial' | 'basic' | 'pro' | 'enterprise';
  product: string;
  max_activations: number;
  activations_count: number;
  notes: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activation {
  id: number;
  license_id: number;
  machine_id: string;
  hostname: string;
  activated_at: string;
  last_validated_at: string;
  is_active: number;
}

export interface DashboardStats {
  total_licenses: number;
  active_licenses: number;
  used_licenses: number;
  revoked_licenses: number;
  expired_licenses: number;
  total_activations: number;
}
