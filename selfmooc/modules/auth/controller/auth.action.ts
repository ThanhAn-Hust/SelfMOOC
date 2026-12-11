'use server';

import { cookies, headers } from 'next/headers';
import { checkRateLimit } from '@/lib/rate-limit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { recordAuditEvent } from '@/lib/audit';
import { authenticateUser, registerUser } from '../services/auth.service';
import { loginSchema, registerSchema } from '../models/auth.model';
import { signToken } from '../utils/auth.util';

async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwarded = headerList.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headerList.get('x-real-ip') || 'unknown';
}

export async function loginAction(formData: unknown) {
  try {
    const ip = await getClientIp();
    const rate = await checkRateLimit(`login:${ip}`, 5, 60_000);
    if (!rate.allowed) {
      return {
        success: false,
        message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau 1 phút.',
      };
    }

    const turnstileToken =
      typeof formData === 'object' && formData !== null && 'turnstileToken' in formData
        ? String((formData as { turnstileToken?: unknown }).turnstileToken ?? '')
        : undefined;
    if (!(await verifyTurnstileToken(turnstileToken, ip))) {
      return { success: false, message: 'Xác minh bảo mật không hợp lệ.' };
    }

    const validatedFields = loginSchema.safeParse(formData);
    if (!validatedFields.success) {
      return { success: false, message: validatedFields.error.issues[0].message };
    }

    const cleanData = validatedFields.data;
    const user = await authenticateUser(cleanData);

    if (!user) {
      await recordAuditEvent({
        action: 'login_failed',
        actorRole: cleanData.role,
        metadata: {
          ip,
          identifier:
            cleanData.role === 'student' ? cleanData.student_code : cleanData.email,
        },
      });
      return { success: false, message: 'Email hoặc mật khẩu không chính xác' };
    }

    const token = await signToken(user);
    const cookieStore = await cookies();
    cookieStore.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    await recordAuditEvent({
      action: 'login_success',
      actorId: user.id,
      actorRole: user.role,
      metadata: { ip },
    });

    return {
      success: true,
      message: 'Đăng nhập thành công!',
      data: user,
    };
  } catch (error) {
    console.error('Lỗi Server Action Login:', error);
    return { success: false, message: 'Lỗi hệ thống, vui lòng thử lại sau.' };
  }
}

export async function registerAction(formData: unknown) {
  try {
    const ip = await getClientIp();
    const rate = await checkRateLimit(`register:${ip}`, 3, 10 * 60_000);
    if (!rate.allowed) {
      return {
        success: false,
        message: 'Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ít phút.',
      };
    }

    const turnstileToken =
      typeof formData === 'object' && formData !== null && 'turnstileToken' in formData
        ? String((formData as { turnstileToken?: unknown }).turnstileToken ?? '')
        : undefined;
    if (!(await verifyTurnstileToken(turnstileToken, ip))) {
      return { success: false, message: 'Xác minh bảo mật không hợp lệ.' };
    }

    const validatedFields = registerSchema.safeParse(formData);
    if (!validatedFields.success) {
      return { success: false, message: validatedFields.error.issues[0].message };
    }

    const newUser = await registerUser(validatedFields.data);
    const token = await signToken(newUser);

    const cookieStore = await cookies();
    cookieStore.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return {
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      data: newUser,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi hệ thống';
    return { success: false, message };
  }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
  return { success: true, message: 'Đã đăng xuất thành công' };
}
