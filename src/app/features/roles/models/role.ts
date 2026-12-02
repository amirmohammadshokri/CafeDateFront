export interface RoleViewModel {
  publicId: string;
  name: string;
  permissions: string[];
  version: string;
}
export interface SaveRole {
  name: string;
  permissions: string[];
  version: string | null;
}
export const permissionLabels: Record<string, string> = {
  'Users.Read': 'مشاهده کاربران',
  'Users.Write': 'ایجاد و ویرایش کاربران',
  'Roles.Read': 'مشاهده نقش‌ها و مجوزها',
  'Roles.Write': 'مدیریت نقش‌ها و مجوزها',
};
