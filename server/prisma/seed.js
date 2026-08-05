import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@zeypoint.local';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin already exists:', email);
    return;
  }
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash('admin123', 10),
      full_name: 'Zeypoint Admin',
      role: 'super_admin',
      email_verified: true,
      account_status: 'active',
      onboarding_status: 'approved',
    },
  });
  console.log('Seeded admin@zeypoint.local / admin123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
