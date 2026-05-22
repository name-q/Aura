import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. 创建角色
  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: {
      permissions: ['*'],
    },
    create: {
      name: 'admin',
      description: '超级管理员',
      permissions: ['*'],
      isSystem: true,
    },
  });

  const operatorRole = await prisma.role.upsert({
    where: { name: 'operator' },
    update: {
      permissions: [
        'dashboard:view',
        'product:view', 'product:create', 'product:edit',
        'category:view',
        'order:view', 'order:edit', 'order:ship',
        'enterprise:view',
        'inventory:view',
        'decoration:view',
      ],
    },
    create: {
      name: 'operator',
      description: '运营人员',
      permissions: [
        'dashboard:view',
        'product:view', 'product:create', 'product:edit',
        'category:view',
        'order:view', 'order:edit', 'order:ship',
        'enterprise:view',
        'inventory:view',
        'decoration:view',
      ],
      isSystem: true,
    },
  });

  const customerRole = await prisma.role.upsert({
    where: { name: 'customer' },
    update: {},
    create: {
      name: 'customer',
      description: '企业客户',
      permissions: [
        'product:view',
        'order:view',
      ],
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
    { name: '办公用品', icon: 'FileText', sort: 1 },
    { name: '电子设备', icon: 'Laptop', sort: 2 },
    { name: '劳保用品', icon: 'HardHat', sort: 3 },
    { name: '清洁用品', icon: 'Sparkles', sort: 4 },
    { name: '食品饮料', icon: 'Coffee', sort: 5 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { id: `cat-${cat.sort}` },
      update: { icon: cat.icon },
      create: { id: `cat-${cat.sort}`, ...cat },
    });
  }
  console.log('✅ Categories created');

  // 6. 系统配置
  const configs = [
    { key: 'siteName', value: 'Aura灵光', group: 'general' },
    { key: 'contactPhone', value: '400-800-0000', group: 'general' },
    { key: 'contactEmail', value: 'support@aura.com', group: 'general' },
    { key: 'address', value: '', group: 'general' },
    { key: 'shippingFee', value: '0', group: 'order' },
    { key: 'shippingFreeThreshold', value: '99', group: 'order' },
    { key: 'orderAutoCloseMinutes', value: '30', group: 'order' },
    { key: 'orderAutoConfirmDays', value: '7', group: 'order' },
    { key: 'copyright', value: '© 2025 Aura 灵光', group: 'general' },
    { key: 'icp', value: '', group: 'general' },
    { key: 'stockAlertThreshold', value: '10', group: 'inventory' },
    { key: 'bankAccountName', value: 'AURA MALL 零售有限公司', group: 'finance' },
    { key: 'bankName', value: '招商银行 上海分行', group: 'finance' },
    { key: 'bankAccountNo', value: '6225 8800 1234 5678', group: 'finance' },
    { key: 'billingDay', value: '1', group: 'finance' },
    { key: 'initialCredit', value: '30000', group: 'finance' },
  ];

  for (const config of configs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: { value: config.value, group: config.group },
      create: config,
    });
  }
  console.log('✅ System configs created');

  // Shipping Carriers
  const carriers = [
    { name: '顺丰速运', trackingUrl: 'https://www.sf-express.com/chn/sc/waybill/waybill-detail/{orderId}' },
    { name: '中通快递', trackingUrl: 'https://www.zto.com/guestservice/bill?billno={orderId}' },
    { name: '圆通速递', trackingUrl: 'https://www.yto.net.cn/query/index.html' },
    { name: '韵达快递', trackingUrl: 'https://www.yundaex.com/cn/tracking?mailNo={orderId}' },
    { name: '申通快递', trackingUrl: 'https://www.sto.cn/query/detail?billNo={orderId}' },
  ];

  for (const carrier of carriers) {
    const existing = await prisma.shippingCarrier.findFirst({ where: { name: carrier.name } });
    if (!existing) {
      await prisma.shippingCarrier.create({ data: { name: carrier.name, trackingUrl: carrier.trackingUrl, enabled: true } });
    }
  }
  console.log('✅ Shipping carriers created');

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
