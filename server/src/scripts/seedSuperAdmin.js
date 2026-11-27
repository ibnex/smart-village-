import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { ROLES } from '../utils/enums.js';
import { isValidIndianPhone, normalizeIndianPhone } from '../utils/phone.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function seedSuperAdmin() {
  const name = String(process.env.SUPER_ADMIN_NAME || 'System Super Admin').trim();
  const phone = normalizeIndianPhone(process.env.SUPER_ADMIN_PHONE || '');
  const password = String(process.env.SUPER_ADMIN_PASSWORD || '');

  if (!isValidIndianPhone(phone)) {
    throw new Error('SUPER_ADMIN_PHONE must be a valid 10-digit Indian mobile number in server/.env.');
  }
  if (password.length < 10 || password.includes('your_strong')) {
    throw new Error('SUPER_ADMIN_PASSWORD must be a strong password (at least 10 characters) in server/.env.');
  }

  const dbRes = await connectDatabase();
  if (!dbRes.connected) {
    throw new Error('MONGODB_URI must be configured and reachable before seeding Super Admin.');
  }

  try {
    const existing = await User.findOne({ role: ROLES.SUPER_ADMIN });
    if (existing) {
      console.log(`[SEED] Super Admin already exists (id=${existing._id}). No duplicate created.`);
      return;
    }

    const phoneConflict = await User.findOne({ phone });
    if (phoneConflict) {
      throw new Error('SUPER_ADMIN_PHONE is already used by another account.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await User.create({
      name,
      phone,
      passwordHash,
      role: ROLES.SUPER_ADMIN,
      villageId: null,
      requestedVillageId: null,
      accountStatus: null,
      preferredLanguage: 'en'
    });

    // Never log passwords or raw credentials
    console.log(`[SEED] Super Admin created cleanly (id=${created._id}, role=${created.role}).`);
  } finally {
    await disconnectDatabase();
  }
}

seedSuperAdmin().catch((err) => {
  console.error('[SEED] Failed:', err.message);
  process.exit(1);
});
