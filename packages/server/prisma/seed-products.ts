import { PrismaClient, ProductStatus, ImageType } from '@prisma/client';

const prisma = new PrismaClient();

// 使用 picsum.photos 和 placehold.co 作为开源图片
const img = (id: number, w = 800, h = 800) => `https://picsum.photos/id/${id}/${w}/${h}`;
const placeholder = (w: number, h: number, text: string) => `https://placehold.co/${w}x${h}/f5f5f5/333?text=${encodeURIComponent(text)}`;

interface ProductSeed {
  name: string;
  categoryId: string;
  brand?: string;
  description?: string;
  detail: string;
  images: string[];
  skus: { specs: Record<string, string>; price: number; stock: number; image?: string }[];
}

const products: ProductSeed[] = [
  // ===== 办公用品 (cat-1) =====
  {
    name: 'A4复印纸 70g 500张/包',
    categoryId: 'cat-1',
    brand: '得力',
    description: '高白度办公复印纸，适用于各类打印机和复印机',
    detail: '<h2>产品详情</h2><p>规格：A4 (210×297mm)</p><p>克重：70g/㎡</p><p>张数：500张/包</p><p>白度：100±3%</p><p>适用设备：激光打印机、喷墨打印机、复印机</p><img src="https://picsum.photos/id/24/800/600" /><p>采用优质原生木浆，纸面平滑，不卡纸，双面打印不透墨。</p>',
    images: [img(24), img(42), img(60)],
    skus: [
      { specs: { '包装': '单包' }, price: 0.1, stock: 9999 },
      { specs: { '包装': '5包装' }, price: 0.2, stock: 5000 },
      { specs: { '包装': '整箱(10包)' }, price: 35, stock: 2000 },
    ],
  },
  {
    name: '中性笔 0.5mm 黑色 12支装',
    categoryId: 'cat-1',
    brand: '晨光',
    description: '顺滑书写，速干不晕染',
    detail: '<h2>产品详情</h2><p>笔尖：0.5mm 子弹头</p><p>墨水：中性墨水，速干配方</p><p>颜色：黑色</p><p>数量：12支/盒</p><img src="https://picsum.photos/id/180/800/600" /><p>握感舒适，长时间书写不疲劳。适合日常办公、签字、笔记。</p>',
    images: [img(180), img(181)],
    skus: [
      { specs: { '颜色': '黑色' }, price: 15.9, stock: 3000 },
      { specs: { '颜色': '蓝色' }, price: 15.9, stock: 2000 },
      { specs: { '颜色': '红色' }, price: 15.9, stock: 1500 },
    ],
  },
  {
    name: '文件夹 A4 双夹 10个装',
    categoryId: 'cat-1',
    brand: '得力',
    description: 'PP材质，耐用不变形，分类收纳好帮手',
    detail: '<h2>产品详情</h2><p>材质：PP聚丙烯</p><p>规格：A4</p><p>夹具：双强力夹</p><p>数量：10个/包</p><img src="https://picsum.photos/id/20/800/600" /><p>透明封面，方便查看内容。多色可选，分类管理更高效。</p>',
    images: [img(20), img(21)],
    skus: [
      { specs: { '颜色': '蓝色' }, price: 28, stock: 800 },
      { specs: { '颜色': '黑色' }, price: 28, stock: 800 },
      { specs: { '颜色': '透明' }, price: 25, stock: 600 },
    ],
  },
  {
    name: '便利贴 76×76mm 400张 荧光色',
    categoryId: 'cat-1',
    brand: '3M',
    description: '反复粘贴不留痕，会议记录好帮手',
    detail: '<h2>产品详情</h2><p>尺寸：76×76mm</p><p>张数：400张（4色×100张）</p><p>颜色：荧光黄/绿/橙/粉</p><img src="https://picsum.photos/id/68/800/600" /><p>3M专利胶水，粘性持久，撕下不留残胶。</p>',
    images: [img(68)],
    skus: [
      { specs: { '规格': '标准(76×76mm)' }, price: 12.5, stock: 5000 },
      { specs: { '规格': '加大(102×152mm)' }, price: 18, stock: 3000 },
    ],
  },

  // ===== 电子设备 (cat-2) =====
  {
    name: 'MacBook Pro 14英寸 M3 Pro芯片',
    categoryId: 'cat-2',
    brand: 'Apple',
    description: '18GB统一内存，512GB固态硬盘，深空黑色',
    detail: '<h2>产品详情</h2><p>芯片：Apple M3 Pro</p><p>内存：18GB 统一内存</p><p>存储：512GB SSD</p><p>屏幕：14.2英寸 Liquid Retina XDR</p><p>分辨率：3024×1964</p><img src="https://picsum.photos/id/0/800/600" /><p>M3 Pro芯片带来突破性性能，12核CPU和18核GPU，让专业工作流畅无比。</p><img src="https://picsum.photos/id/1/800/600" /><p>Liquid Retina XDR显示屏，峰值亮度1600尼特，P3广色域。</p>',
    images: [img(0), img(1), img(2)],
    skus: [
      { specs: { '颜色': '深空黑', '内存': '18GB', '存储': '512GB' }, price: 16999, stock: 50 },
      { specs: { '颜色': '深空黑', '内存': '36GB', '存储': '1TB' }, price: 22999, stock: 30 },
      { specs: { '颜色': '银色', '内存': '18GB', '存储': '512GB' }, price: 16999, stock: 40 },
      { specs: { '颜色': '银色', '内存': '36GB', '存储': '1TB' }, price: 22999, stock: 20 },
    ],
  },
  {
    name: 'Dell U2723QE 27英寸4K显示器',
    categoryId: 'cat-2',
    brand: 'Dell',
    description: 'IPS Black面板，Type-C 90W反向充电，HDR400',
    detail: '<h2>产品详情</h2><p>面板：27英寸 IPS Black</p><p>分辨率：3840×2160 (4K)</p><p>色域：98% DCI-P3</p><p>接口：USB-C(90W PD)×1, HDMI×1, DP×1</p><img src="https://picsum.photos/id/48/800/600" /><p>IPS Black技术，对比度2000:1，暗部细节更丰富。USB-C一线连接，供电+传输+显示三合一。</p>',
    images: [img(48), img(49)],
    skus: [
      { specs: { '型号': 'U2723QE' }, price: 3699, stock: 100 },
    ],
  },
  {
    name: 'MX Master 3S 无线蓝牙鼠标',
    categoryId: 'cat-2',
    brand: 'Logitech',
    description: '8000DPI传感器，静音点击，MagSpeed电磁滚轮',
    detail: '<h2>产品详情</h2><p>传感器：8000DPI</p><p>连接：蓝牙 + USB接收器</p><p>电池：充电式，续航70天</p><p>特性：MagSpeed电磁滚轮，静音点击</p><img src="https://picsum.photos/id/60/800/600" /><p>人体工学设计，支持Flow跨屏控制，最多连接3台设备。</p>',
    images: [img(60), img(61)],
    skus: [
      { specs: { '颜色': '石墨黑' }, price: 699, stock: 200 },
      { specs: { '颜色': '珍珠白' }, price: 699, stock: 150 },
      { specs: { '颜色': '浅灰色' }, price: 699, stock: 100 },
    ],
  },
  {
    name: '机械键盘 87键 Cherry轴',
    categoryId: 'cat-2',
    brand: 'HHKB',
    description: '静电容轴体，PBT键帽，Type-C有线连接',
    detail: '<h2>产品详情</h2><p>轴体：Cherry MX 静音红轴/茶轴/青轴</p><p>键帽：PBT双色注塑</p><p>背光：白色LED</p><p>连接：USB Type-C</p><img src="https://picsum.photos/id/119/800/600" /><p>紧凑87键布局，节省桌面空间。Cherry原厂轴体，手感一致性极佳。</p>',
    images: [img(119), img(120)],
    skus: [
      { specs: { '轴体': '静音红轴' }, price: 899, stock: 80 },
      { specs: { '轴体': '茶轴' }, price: 849, stock: 100 },
      { specs: { '轴体': '青轴' }, price: 849, stock: 60 },
    ],
  },
  {
    name: 'AirPods Pro 第二代 (USB-C)',
    categoryId: 'cat-2',
    brand: 'Apple',
    description: '自适应降噪，通透模式，个性化空间音频',
    detail: '<h2>产品详情</h2><p>芯片：Apple H2</p><p>降噪：自适应主动降噪</p><p>续航：单次6小时，配合充电盒30小时</p><p>接口：USB-C</p><img src="https://picsum.photos/id/96/800/600" /><p>H2芯片驱动的自适应降噪，根据环境自动调节。支持对话感知，摘下自动暂停。</p>',
    images: [img(96), img(97)],
    skus: [
      { specs: { '版本': 'USB-C标准版' }, price: 1799, stock: 300 },
    ],
  },
  {
    name: '27英寸电竞显示器 2K 165Hz',
    categoryId: 'cat-2',
    brand: 'ASUS',
    description: 'Fast IPS面板，1ms响应，G-Sync兼容',
    detail: '<h2>产品详情</h2><p>面板：27英寸 Fast IPS</p><p>分辨率：2560×1440 (2K)</p><p>刷新率：165Hz</p><p>响应时间：1ms GTG</p><img src="https://picsum.photos/id/160/800/600" /><p>165Hz高刷新率配合1ms响应，画面流畅无拖影。支持G-Sync和FreeSync双认证。</p>',
    images: [img(160)],
    skus: [
      { specs: { '型号': 'VG27AQ1A' }, price: 2299, stock: 80 },
    ],
  },
  {
    name: 'ThinkPad X1 Carbon Gen11',
    categoryId: 'cat-2',
    brand: 'Lenovo',
    description: '14英寸 2.8K OLED，i7-1365U，16GB，512GB',
    detail: '<h2>产品详情</h2><p>处理器：Intel Core i7-1365U</p><p>内存：16GB LPDDR5</p><p>存储：512GB PCIe 4.0 SSD</p><p>屏幕：14英寸 2.8K OLED</p><p>重量：1.12kg</p><img src="https://picsum.photos/id/180/800/600" /><p>经典商务轻薄本，通过MIL-STD-810H军标认证。2.8K OLED屏幕，100% DCI-P3色域。</p>',
    images: [img(180), img(183)],
    skus: [
      { specs: { '配置': 'i7/16GB/512GB' }, price: 12999, stock: 40 },
      { specs: { '配置': 'i7/32GB/1TB' }, price: 15999, stock: 20 },
    ],
  },

  // ===== 劳保用品 (cat-3) =====
  {
    name: '一次性医用口罩 50只装',
    categoryId: 'cat-3',
    brand: '稳健',
    description: '三层防护，BFE≥95%，独立包装',
    detail: '<h2>产品详情</h2><p>层数：三层（无纺布+熔喷布+无纺布）</p><p>过滤效率：BFE≥95%</p><p>数量：50只/盒</p><p>包装：独立密封包装</p><img src="https://picsum.photos/id/250/800/600" /><p>医用级别防护，透气舒适，长时间佩戴不闷。弹性耳带，不勒耳朵。</p>',
    images: [img(250)],
    skus: [
      { specs: { '颜色': '白色' }, price: 0.1, stock: 50000 },
      { specs: { '颜色': '蓝色' }, price: 0.1, stock: 50000 },
      { specs: { '颜色': '黑色' }, price: 0.2, stock: 30000 },
    ],
  },
  {
    name: '防护手套 丁腈材质 100只装',
    categoryId: 'cat-3',
    brand: '安思尔',
    description: '食品级丁腈，防油防化学品，无粉设计',
    detail: '<h2>产品详情</h2><p>材质：丁腈橡胶</p><p>厚度：0.1mm</p><p>数量：100只/盒</p><p>尺码：S/M/L/XL</p><img src="https://picsum.photos/id/225/800/600" /><p>食品级材质，通过FDA认证。无粉设计，减少过敏风险。指尖麻面处理，防滑抓握。</p>',
    images: [img(225)],
    skus: [
      { specs: { '尺码': 'S' }, price: 45, stock: 2000 },
      { specs: { '尺码': 'M' }, price: 45, stock: 3000 },
      { specs: { '尺码': 'L' }, price: 45, stock: 3000 },
      { specs: { '尺码': 'XL' }, price: 45, stock: 1500 },
    ],
  },
  {
    name: '安全帽 ABS材质 国标V型',
    categoryId: 'cat-3',
    brand: '梅思安',
    description: 'ABS工程塑料，抗冲击，透气设计',
    detail: '<h2>产品详情</h2><p>材质：ABS工程塑料</p><p>标准：GB/T 2811-2019</p><p>类型：V型（通风款）</p><p>重量：约380g</p><img src="https://picsum.photos/id/239/800/600" /><p>通过国家安全认证，抗冲击、耐穿刺。8点式内衬，佩戴舒适稳固。</p>',
    images: [img(239)],
    skus: [
      { specs: { '颜色': '白色' }, price: 68, stock: 500 },
      { specs: { '颜色': '红色' }, price: 68, stock: 500 },
      { specs: { '颜色': '黄色' }, price: 68, stock: 500 },
      { specs: { '颜色': '蓝色' }, price: 68, stock: 300 },
    ],
  },

  // ===== 清洁用品 (cat-4) =====
  {
    name: '洗手液 500ml 泡沫型',
    categoryId: 'cat-4',
    brand: '蓝月亮',
    description: '氨基酸配方，温和不伤手，抑菌99.9%',
    detail: '<h2>产品详情</h2><p>容量：500ml</p><p>类型：泡沫型</p><p>成分：氨基酸表活+植物精华</p><p>功效：清洁+抑菌</p><img src="https://picsum.photos/id/306/800/600" /><p>按压即出绵密泡沫，无需搓揉起泡。pH值接近肌肤，温和不紧绷。</p>',
    images: [img(306)],
    skus: [
      { specs: { '香型': '清新花香' }, price: 19.9, stock: 3000 },
      { specs: { '香型': '柠檬清爽' }, price: 19.9, stock: 2000 },
    ],
  },
  {
    name: '垃圾袋 加厚 45×50cm 100只',
    categoryId: 'cat-4',
    brand: '妙洁',
    description: '加厚PE材质，承重强，不易破裂',
    detail: '<h2>产品详情</h2><p>尺寸：45×50cm</p><p>厚度：2.5丝</p><p>数量：100只/卷</p><p>材质：PE新料</p><img src="https://picsum.photos/id/312/800/600" /><p>加厚设计，承重可达8kg。点断式设计，撕取方便。适合办公室小型垃圾桶。</p>',
    images: [img(312)],
    skus: [
      { specs: { '规格': '小号(45×50cm)' }, price: 9.9, stock: 5000 },
      { specs: { '规格': '大号(60×80cm)' }, price: 15.9, stock: 3000 },
    ],
  },
  {
    name: '抽纸 3层 120抽 24包整箱',
    categoryId: 'cat-4',
    brand: '维达',
    description: '原生木浆，柔韧亲肤，湿水不易破',
    detail: '<h2>产品详情</h2><p>层数：3层</p><p>抽数：120抽/包</p><p>数量：24包/箱</p><p>材质：100%原生木浆</p><img src="https://picsum.photos/id/315/800/600" /><p>通过欧盟AP食品级认证，可接触食品。韧性强，湿水后不易破裂。</p>',
    images: [img(315)],
    skus: [
      { specs: { '包装': '24包/箱' }, price: 59.9, stock: 1000 },
      { specs: { '包装': '4包体验装' }, price: 12.9, stock: 3000 },
    ],
  },

  // ===== 食品饮料 (cat-5) =====
  {
    name: '速溶咖啡 意式浓缩 30条装',
    categoryId: 'cat-5',
    brand: '三顿半',
    description: '冻干即溶，3秒溶于冰水，无需搅拌',
    detail: '<h2>产品详情</h2><p>类型：冻干速溶咖啡</p><p>产地：云南/埃塞俄比亚拼配</p><p>数量：30条/盒</p><p>净含量：2g/条</p><img src="https://picsum.photos/id/425/800/600" /><p>超级萃取技术，保留咖啡原始风味。冷热水均可溶解，3秒即饮。</p>',
    images: [img(425), img(431)],
    skus: [
      { specs: { '口味': '经典意式' }, price: 89, stock: 500 },
      { specs: { '口味': '美式黑咖' }, price: 79, stock: 400 },
      { specs: { '口味': '拿铁风味' }, price: 99, stock: 300 },
    ],
  },
  {
    name: '矿泉水 550ml 24瓶/箱',
    categoryId: 'cat-5',
    brand: '农夫山泉',
    description: '天然弱碱性水，适合日常饮用',
    detail: '<h2>产品详情</h2><p>容量：550ml/瓶</p><p>数量：24瓶/箱</p><p>水源：长白山天然矿泉</p><p>pH值：7.3±0.5（弱碱性）</p><img src="https://picsum.photos/id/440/800/600" /><p>源自长白山深层矿泉，富含偏硅酸等矿物质。口感清冽甘甜。</p>',
    images: [img(440)],
    skus: [
      { specs: { '规格': '550ml×24瓶' }, price: 28, stock: 2000 },
      { specs: { '规格': '380ml×24瓶' }, price: 24, stock: 1500 },
      { specs: { '规格': '2L×6瓶' }, price: 22, stock: 800 },
    ],
  },
  {
    name: '坚果混合装 每日坚果 30袋',
    categoryId: 'cat-5',
    brand: '三只松鼠',
    description: '6种坚果+3种果干，独立小包装，办公室零食',
    detail: '<h2>产品详情</h2><p>成分：巴旦木、腰果、核桃仁、榛子、蔓越莓、蓝莓干等</p><p>数量：30袋/盒</p><p>净含量：25g/袋</p><img src="https://picsum.photos/id/452/800/600" /><p>科学配比，每日一袋补充营养。独立锁鲜包装，随时随地享用。</p>',
    images: [img(452)],
    skus: [
      { specs: { '规格': '30袋/盒' }, price: 128, stock: 600 },
      { specs: { '规格': '7袋体验装' }, price: 35, stock: 1000 },
    ],
  },
];

async function main() {
  console.log('🛍️ Seeding 20 products...\n');

  // 先清理旧的测试商品数据
  const existingProducts = await prisma.product.findMany({
    where: { id: { startsWith: 'prod-seed-' } },
    select: { id: true },
  });
  if (existingProducts.length > 0) {
    console.log(`🗑️ Cleaning ${existingProducts.length} existing seed products...`);
    await prisma.productImage.deleteMany({
      where: { productId: { in: existingProducts.map(p => p.id) } },
    });
    await prisma.productSku.deleteMany({
      where: { productId: { in: existingProducts.map(p => p.id) } },
    });
    await prisma.product.deleteMany({
      where: { id: { startsWith: 'prod-seed-' } },
    });
  }

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const productId = `prod-seed-${String(i + 1).padStart(3, '0')}`;

    // 创建商品
    const product = await prisma.product.create({
      data: {
        id: productId,
        name: p.name,
        categoryId: p.categoryId,
        brand: p.brand,
        description: p.description,
        detail: p.detail,
        status: ProductStatus.ON_SALE,
        sort: i + 1,
        salesCount: Math.floor(Math.random() * 500),
      },
    });

    // 创建图片
    for (let j = 0; j < p.images.length; j++) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: p.images[j],
          sort: j,
          type: j === 0 ? ImageType.MAIN : ImageType.DETAIL,
        },
      });
    }

    // 创建 SKU
    for (const sku of p.skus) {
      await prisma.productSku.create({
        data: {
          productId: product.id,
          specs: sku.specs,
          price: sku.price,
          stock: sku.stock,
          image: sku.image,
          status: true,
        },
      });
    }

    const skuPrices = p.skus.map(s => s.price);
    const priceRange = skuPrices.length > 1
      ? `¥${Math.min(...skuPrices)} ~ ¥${Math.max(...skuPrices)}`
      : `¥${skuPrices[0]}`;
    console.log(`  ✅ [${i + 1}/20] ${p.name} (${p.skus.length} SKU, ${priceRange})`);
  }

  console.log('\n🎉 All 20 products seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`  - 办公用品: 4 products`);
  console.log(`  - 电子设备: 7 products`);
  console.log(`  - 劳保用品: 3 products`);
  console.log(`  - 清洁用品: 3 products`);
  console.log(`  - 食品饮料: 3 products`);
  console.log(`  - Price range: ¥0.1 ~ ¥22,999`);
  console.log(`  - Multi-spec products: MacBook(4 SKU), 口罩(3 SKU), 安全帽(4 SKU), etc.`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
