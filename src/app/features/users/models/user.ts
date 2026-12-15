export interface UserViewModel {
  publicId: string;
  userName: string;
  phoneNumber: string | null;
  email: string | null;
  isActive: boolean;
  roles: string[];
  roleDisplayNames: string[];
  version: string;
}
export interface SaveUser {
  userName: string;
  phoneNumber: string | null;
  email: string | null;
  isActive: boolean;
  roles: string[];
  password: string | null;
  version: string | null;
}
