'use server';

import * as xlsx from 'xlsx';
import bcrypt from 'bcryptjs';
import { pgPool } from '@/lib/db';
import { requireAuth, AuthError } from '@/lib/auth';
import { isTeacherOfClass } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';

const clean = (val: unknown) => (val ? String(val).trim() : null);

export async function addStudentsToClassAction(
  classId: number,
  type: 'manual' | 'excel',
  data: unknown
) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không có quyền thêm học sinh vào lớp này' };
    }

    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      let studentsToProcess: Array<Record<string, unknown>> = [];

      if (type === 'manual') {
        const manualData = data as { student_code?: unknown } | null;
        const code = clean(manualData?.student_code);
        if (!code) {
          await client.query('ROLLBACK');
          return { success: false, message: 'Vui lòng nhập mã học sinh' };
        }
        studentsToProcess.push({
          student_code: code.toUpperCase(),
          name: 'Học sinh mới',
        });
      } else {
        if (!(data instanceof File)) {
          await client.query('ROLLBACK');
          return { success: false, message: 'Vui lòng chọn file Excel hợp lệ' };
        }
        const arrayBuffer = await data.arrayBuffer();
        const workbook = xlsx.read(Buffer.from(arrayBuffer), { type: 'buffer' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        studentsToProcess = xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet);
      }

      let successCount = 0;
      for (const row of studentsToProcess) {
        const code = clean(row['MSSV'] || row['student_code']);
        const name = clean(row['HoTen'] || row['name']) || 'Học sinh mới';

        if (!code) continue;

        const passHash = await bcrypt.hash(code, 10);

        const insertedRes = await client.query<{ student_id: number }>(
          `
          INSERT INTO student (student_code, name, password_hash)
          VALUES ($1, $2, $3)
          ON CONFLICT (student_code) DO NOTHING
          RETURNING student_id
        `,
          [code, name, passHash]
        );

        let studentId = insertedRes.rows[0]?.student_id;
        if (!studentId) {
          const existingRes = await client.query<{ student_id: number }>(
            'SELECT student_id FROM student WHERE student_code = $1',
            [code]
          );
          studentId = existingRes.rows[0]?.student_id;
        }

        if (!studentId) continue;

        const enrollRes = await client.query(
          `
          INSERT INTO enrollment (student_id, class_id)
          VALUES ($1, $2)
          ON CONFLICT DO NOTHING
        `,
          [studentId, classId]
        );

        if (enrollRes.rowCount && enrollRes.rowCount > 0) {
          successCount++;
        }
      }

      await client.query('COMMIT');
      return {
        success: true,
        message: `🎉 Đã xử lý xong. Thêm mới ${successCount} học sinh vào lớp!`,
      };
    } catch (e) {
      await client.query('ROLLBACK');
      return { success: false, message: 'Lỗi: ' + getErrorMessage(e) };
    } finally {
      client.release();
    }
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}
