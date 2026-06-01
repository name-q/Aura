import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: 'postgresql://postgres:postgres@localhost:5433/aura_shop',
});

async function main() {
  // 获取企业ID
  const enterprise = await prisma.enterprise.findFirst({ select: { id: true } });
  if (!enterprise) {
    console.error('❌ 没有找到企业，请先运行主 seed');
    process.exit(1);
  }
  const enterpriseId = enterprise.id;

  // 清理旧数据
  await prisma.footerArticle.deleteMany({ where: { enterpriseId } });
  await prisma.footerCategory.deleteMany({ where: { enterpriseId } });

  // 设置页脚标题/副标题
  await prisma.systemConfig.upsert({
    where: { key: 'footer:title' },
    update: { value: 'Aura (灵光)' },
    create: { key: 'footer:title', value: 'Aura (灵光)', group: 'footer' },
  });
  await prisma.systemConfig.upsert({
    where: { key: 'footer:subtitle' },
    update: { value: '为您提供高品质、极简的办公设备与数字体验。' },
    create: { key: 'footer:subtitle', value: '为您提供高品质、极简的办公设备与数字体验。', group: 'footer' },
  });

  // 创建分类和文章
  const categories = [
    {
      name: '关于我们',
      sort: 0,
      articles: [
        { title: '公司简介', slug: 'about-us', sort: 0, content: '<h1>关于 Aura</h1><p>Aura（灵光）是一家专注于企业集采服务的数字化平台，致力于为企业提供高品质、极简的办公设备与数字体验。</p><p>我们通过整合优质供应链资源，为企业客户提供一站式采购解决方案，涵盖办公用品、电子设备、劳保用品等多个品类。</p>' },
        { title: '联系我们', slug: 'contact', sort: 1, content: '<h1>联系我们</h1><p>如有任何问题或合作意向，欢迎通过以下方式联系我们：</p><ul><li>客服邮箱：1620206666@qq.com</li><li>商务合作：1620206666@qq.com</li><li>工作时间：周一至周五 9:00-18:00</li></ul>' },
      ],
    },
    {
      name: '帮助中心',
      sort: 1,
      articles: [
        { title: '采购指南', slug: 'purchase-guide', sort: 0, content: '<h1>采购指南</h1><p>欢迎使用 Aura 企业集采平台。以下是快速上手指南：</p><ol><li>注册企业账号并提交资质审核</li><li>审核通过后即可浏览商品并加入购物车</li><li>提交订单后等待管理员确认</li><li>确认后安排发货，支持物流追踪</li></ol>' },
        { title: '常见问题', slug: 'faq', sort: 1, content: '<h1>常见问题</h1><h2>如何注册？</h2><p>点击首页"注册"按钮，填写企业信息和联系方式，上传营业执照等资质文件，等待审核通过即可。</p><h2>订单多久发货？</h2><p>一般情况下，订单确认后1-3个工作日内发货。</p><h2>支持退换货吗？</h2><p>收货7天内可申请退换货，请确保商品完好。</p>' },
        { title: '配送说明', slug: 'shipping', sort: 2, content: '<h1>配送说明</h1><p>我们支持全国范围配送，具体时效如下：</p><ul><li>同城配送：1-2个工作日</li><li>省内配送：2-3个工作日</li><li>跨省配送：3-5个工作日</li></ul><p>大件商品可能需要额外配送时间，具体以物流信息为准。</p>' },
      ],
    },
    {
      name: '政策条款',
      sort: 2,
      articles: [
        { title: '用户协议', slug: 'terms-of-service', sort: 0, content: '<h1>用户协议</h1><p>欢迎使用 Aura 企业集采平台。使用本平台前，请仔细阅读以下条款：</p><p>1. 用户需提供真实有效的企业信息进行注册。</p><p>2. 用户应妥善保管账号密码，因账号泄露造成的损失由用户自行承担。</p><p>3. 平台商品价格可能随市场波动调整，以下单时价格为准。</p><p>4. 本平台保留对违规账号进行处理的权利。</p>' },
        { title: '隐私政策', slug: 'privacy-policy', sort: 1, content: '<h1>隐私政策</h1><p>我们重视您的隐私保护。本政策说明我们如何收集、使用和保护您的个人信息：</p><p><strong>信息收集：</strong>我们收集您注册时提供的企业信息、联系方式，以及使用平台时产生的订单数据。</p><p><strong>信息使用：</strong>收集的信息仅用于提供服务、改善体验和必要的业务沟通。</p><p><strong>信息保护：</strong>我们采用行业标准的安全措施保护您的数据安全。</p>' },
      ],
    },
  ];

  for (const cat of categories) {
    const category = await prisma.footerCategory.create({
      data: {
        name: cat.name,
        sort: cat.sort,
        enterpriseId,
      },
    });
    for (const article of cat.articles) {
      await prisma.footerArticle.create({
        data: {
          categoryId: category.id,
          title: article.title,
          slug: article.slug,
          sort: article.sort,
          content: article.content,
          showInFooter: true,
          enterpriseId,
        },
      });
    }
    console.log(`✅ 分类 "${cat.name}" + ${cat.articles.length} 篇文章`);
  }

  console.log('\n🎉 页脚默认数据填充完成！');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
