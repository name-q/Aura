/**
 * 权限码迁移脚本
 * 1. admin 角色 → permissions = ["*"]
 * 2. 旧权限码映射到新权限码
 * 3. operator 角色加入 decoration:view
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 旧 → 新 权限码映射
const PERMISSION_MAP: Record<string, string> = {
  'setting:view': 'system:config',
  'setting:edit': 'system:config',
  'role:view': 'system:role',
  'role:create': 'system:role',
  'role:edit': 'system:role',
  'role:delete': 'system:role',
  'user:view': 'system:user',
  'user:create': 'system:user',
  'user:edit': 'system:user',
  'user:delete': 'system:user',
};

async function main() {
  console.log('🔄 Migrating permissions...');

  const roles = await prisma.role.findMany();

  for (const role of roles) {
    const permissions = role.permissions as string[];

    if (role.name === 'admin') {
      // admin 角色强制设为通配符
      if (!permissions.includes('*')) {
        await prisma.role.update({
          where: { id: role.id },
          data: { permissions: ['*'] },
        });
        console.log(`  ✅ admin → ["*"]`);
      } else {
        console.log(`  ✅ admin already has ["*"]`);
      }
      continue;
    }

    // 映射旧权限码到新权限码
    let updated = false;
    const newPermissions = new Set<string>();

    for (const perm of permissions) {
      if (PERMISSION_MAP[perm]) {
        newPermissions.add(PERMISSION_MAP[perm]);
        updated = true;
      } else {
        newPermissions.add(perm);
      }
    }

    // operator 角色加入 decoration:view
    if (role.name === 'operator' && !newPermissions.has('decoration:view')) {
      newPermissions.add('decoration:view');
      updated = true;
    }

    if (updated) {
      const permArray = Array.from(newPermissions);
      await prisma.role.update({
        where: { id: role.id },
        data: { permissions: permArray },
      });
      console.log(`  ✅ ${role.name} → [${permArray.join(', ')}]`);
    } else {
      console.log(`  ⏭️  ${role.name} (no changes)`);
    }
  }

  console.log('\n🎉 Permission migration completed!');
}

main()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
