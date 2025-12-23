export interface User {
  id: string;
  mobile_no: string;
  full_name: string;
  email: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
  current_latitude: number | null;
  current_longitude: number | null;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (mobileNo: string, password: string) => Promise<void>;
  logout: () => void;
}
