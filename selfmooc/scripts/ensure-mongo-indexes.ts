import { getMongoDb } from '../lib/db';

async function main() {
  const db = await getMongoDb();

  await db
    .collection('notification')
    .createIndex({ recipient_id: 1, recipient_type: 1, created_at: -1 });
  await db.collection('validation').createIndex({ pg_submission_id: 1 });
  await db
    .collection('parent_teacher_messages')
    .createIndex({ conversation_id: 1, created_at: 1 });
  await db
    .collection('class_announcement')
    .createIndex({ pg_class_id: 1, created_at: -1 });
  await db.collection('security_audit_log').createIndex({ created_at: -1 });

  console.log('MongoDB indexes ensured successfully.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to ensure MongoDB indexes:', err);
  process.exit(1);
});
