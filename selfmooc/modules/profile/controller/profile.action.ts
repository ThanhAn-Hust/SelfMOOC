'use server';

import { cookies } from 'next/headers';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { sendOtpEmail } from '@/lib/mail';
import { getSessionUser, type UserRole } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { recordAuditEvent } from '@/lib/audit';
import { pgPool } from '@/lib/db';
import { signToken } from '@/modules/auth/utils/auth.util';
import { generateOtpCode, signOtpToken, verifyOtpToken } from '@/modules/auth/services/otp.service';
import { 
  getUserProfileFromDB, 
  updateUserProfileInDB, 
  getPasswordHashFromDB, 
  updatePasswordInDB 
} from '../models/profile.model';

// ==========================================
// 1. HÀM LẤY THÔNG TIN CÁ NHÂN
// ==========================================
export async function getProfileAction() {
  const user = await getSessionUser();
  if (!user) return { success: false, message: 'Chưa đăng nhập hoặc phiên đăng nhập không hợp lệ' };

  try {
    const profileData = await getUserProfileFromDB(String(user.id), user.role);
    if (!profileData) return { success: false, message: 'Không tìm thấy hồ sơ' };

    return { success: true, data: profileData, role: user.role };
  } catch (error) {
    console.error(error);
    return { success: false, message: 'Lỗi khi lấy thông tin' };
  }
}

// ==========================================
// 2. HÀM CẬP NHẬT THÔNG TIN
// ==========================================
export async function updateProfileAction(formData: unknown) {
  const user = await getSessionUser();
  if (!user) return { success: false, message: 'Chưa đăng nhập hoặc phiên đăng nhập không hợp lệ' };

  // Xác thực dữ liệu bằng Zod
  const schema = z.object({
    name: z.string().min(1, 'Tên không được để trống'),
    phone: z.string().optional(),
    dob: z.string().optional(),
  });

  const parsed = schema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0].message };
  }

  const { name, phone, dob } = parsed.data;
  const dobValue = dob ? dob : null;

  try {
    // Gọi Model xử lý DB
    await updateUserProfileInDB(String(user.id), user.role, { name, phone, dobValue });
    return { success: true, message: '🎉 Cập nhật hồ sơ siêu tốc thành công! 🚀' };
  } catch (error) {
    console.error(error);
    return { success: false, message: 'Lỗi cập nhật DB' };
  }
}

// ==========================================
// 3. GỬI OTP ĐỔI MẬT KHẨU
// ==========================================
export async function requestOtpAction() {
  const cookieStore = await cookies();
  const user = await getSessionUser();
  if (!user || user.role === 'student') return { success: false, message: 'Không hợp lệ' };

  const rate = await checkRateLimit(`otp:${user.role}:${user.id}`, 3, 15 * 60_000);
  if (!rate.allowed) {
    return {
      success: false,
      message: 'Bạn đã yêu cầu OTP quá nhiều lần. Vui lòng thử lại sau 15 phút.',
    };
  }

  const otpCode = generateOtpCode();

  try {
    await sendOtpEmail(user.email, otpCode);
    const signedOtpToken = await signOtpToken(user.id, user.role, otpCode);

    cookieStore.set('reset_otp', signedOtpToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 5 * 60,
      path: '/',
    });

    return { success: true, message: '📩 Đã gửi mã OTP. Vui lòng kiểm tra Hòm thư (hoặc Spam) nhé!' };
  } catch (error) {
    console.error('LỖI GỬI MAIL:', error);
    return { success: false, message: '❌ Lỗi hệ thống: Không thể gửi email lúc này.' };
  }
}

// ==========================================
// 4. HÀM ĐỔI MẬT KHẨU
// ==========================================
export async function changePasswordAction(formData: FormData) {
  const cookieStore = await cookies();
  const user = await getSessionUser();
  if (!user) return { success: false, message: 'Chưa đăng nhập hoặc phiên đăng nhập không hợp lệ' };

  const rate = await checkRateLimit(`changepass:${user.role}:${user.id}`, 5, 15 * 60_000);
  if (!rate.allowed) {
    return {
      success: false,
      message: 'Quá nhiều lần thử đổi mật khẩu. Vui lòng thử lại sau 15 phút.',
    };
  }

  const oldPassword = formData.get('old_password') as string;
  const newPassword = formData.get('new_password') as string;
  const confirmPassword = formData.get('confirm_new_password') as string;
  const otpCodeInput = formData.get('otp_code') as string;

  if (!oldPassword) return { success: false, message: 'Vui lòng nhập mật khẩu cũ' };
  if (!newPassword || newPassword.length < 6) return { success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' };
  if (newPassword !== confirmPassword) return { success: false, message: 'Mật khẩu xác nhận không khớp nha!' };

  if (user.role === 'teacher' || user.role === 'parent') {
    const savedOtpToken = cookieStore.get('reset_otp')?.value;
    if (!savedOtpToken) return { success: false, message: 'Mã OTP đã hết hạn hoặc chưa được gửi' };
    const isValidOtp = await verifyOtpToken(savedOtpToken, user.id, user.role, otpCodeInput || '');
    if (!isValidOtp) return { success: false, message: '❌ Mã OTP không chính xác' };
  }

  try {
    // 1. Gọi Model lấy Hash cũ
    const currentHash = await getPasswordHashFromDB(String(user.id), user.role);
    if (!currentHash) return { success: false, message: 'Không tìm thấy người dùng' };

    // 2. So sánh mật khẩu
    const isMatch = await bcrypt.compare(oldPassword, currentHash);
    if (!isMatch) return { success: false, message: '❌ Mật khẩu cũ không chính xác!' };

    // 3. Gọi Model cập nhật Hash mới
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await updatePasswordInDB(String(user.id), user.role, hashedNewPassword);

    // Increment token_version in DB so old sessions are revoked immediately
    let nextTokenVersion = (user.token_version ?? 0) + 1;
    const roleMeta: Record<UserRole, { table: string; idCol: string }> = {
      student: { table: 'student', idCol: 'student_id' },
      teacher: { table: 'teacher', idCol: 'teacher_id' },
      parent: { table: 'parent', idCol: 'parent_id' },
    };
    const meta = roleMeta[user.role];
    try {
      const tvRes = await pgPool.query<{ token_version: number }>(
        `UPDATE ${meta.table} SET token_version = COALESCE(token_version, 0) + 1 WHERE ${meta.idCol} = $1 RETURNING token_version`,
        [user.id]
      );
      if (tvRes.rows[0]?.token_version !== undefined) {
        nextTokenVersion = tvRes.rows[0].token_version;
      }
    } catch {
      // Column token_version not yet migrated in older DB
    }

    const refreshedToken = await signToken({ ...user, token_version: nextTokenVersion });
    cookieStore.set('session', refreshedToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    if (user.role === 'teacher' || user.role === 'parent') {
      cookieStore.delete('reset_otp');
    }

    await recordAuditEvent({
      action: 'password_changed',
      actorId: user.id,
      actorRole: user.role,
    });

    return { success: true, message: '🎉 Đổi mật khẩu thành công rực rỡ!' };
  } catch (error) {
    console.error(error);
    return { success: false, message: 'Lỗi hệ thống khi lưu mật khẩu' };
  }
}