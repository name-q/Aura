import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. 创建角色
  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: {},
    create: {
      name: 'admin',
      description: '超级管理员',
      permissions: JSON.stringify(['*']),
      isSystem: true,
    },
  });

  const operatorRole = await prisma.role.upsert({
    where: { name: 'operator' },
    update: {},
    create: {
      name: 'operator',
      description: '运营人员',
      permissions: JSON.stringify([
        'product:read', 'product:write',
        'order:read', 'order:write',
        'enterprise:read',
      ]),
      isSystem: true,
    },
  });

  const customerRole = await prisma.role.upsert({
    where: { name: 'customer' },
    update: {},
    create: {
      name: 'customer',
      description: '企业客户',
      permissions: JSON.stringify([
        'product:read',
        'order:read', 'order:create',
        'address:read', 'address:write',
      ]),
      isSystem: true,
    },
  });

  console.log('✅ Roles created');

  // 2. 创建管理员账号
  const passwordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash,
      realName: '系统管理员',
      phone: '13800000000',
      email: 'admin@aura.com',
      roleId: adminRole.id,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Admin user created (admin / admin123)');

  // 3. 创建示例企业
  const enterprise = await prisma.enterprise.upsert({
    where: { id: 'demo-enterprise-001' },
    update: {},
    create: {
      id: 'demo-enterprise-001',
      name: '示例科技有限公司',
      licenseNo: '91110000MA0XXXXX',
      contact: '张经理',
      phone: '13900000001',
      address: '北京市朝阳区xxx路xxx号',
      balance: 50000,
      status: 'APPROVED',
    },
  });
  console.log('✅ Demo enterprise created');

  // 4. 创建企业客户账号
  const customerHash = await bcrypt.hash('customer123', 10);
  await prisma.user.upsert({
    where: { username: 'customer' },
    update: {},
    create: {
      username: 'customer',
      passwordHash: customerHash,
      realName: '张经理',
      phone: '13900000001',
      email: 'customer@demo.com',
      roleId: customerRole.id,
      enterpriseId: enterprise.id,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Customer user created (customer / customer123)');

  // 5. 创建商品分类
  const categories = [
    { name: '办公用品', icon: 'FileTextOutlined', sort: 1 },
    { name: '电子设备', icon: 'LaptopOutlined', sort: 2 },
    { name: '劳保用品', icon: 'SafetyOutlined', sort: 3 },
    { name: '清洁用品', icon: 'ClearOutlined', sort: 4 },
    { name: '食品饮料', icon: 'CoffeeOutlined', sort: 5 },
  ];

  for (const cat of categories) {
    await prisma.category.create({ data: cat });
  }
  console.log('✅ Categories created');

  // 6. 系统配置
  const configs = [
    { key: 'site_name', value: '灵光集采', group: 'general' },
    { key: 'site_logo', value: '/logo.png', group: 'general' },
    { key: 'order_auto_cancel_minutes', value: '30', group: 'order' },
    { key: 'order_auto_complete_days', value: '7', group: 'order' },
    { key: 'recharge_min_amount', value: '1000', group: 'finance' },
  ];

  for (const config of configs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: { value: config.value },
      create: config,
    });
  }
  console.log('✅ System configs created');

  console.log('\n🎉 Seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
