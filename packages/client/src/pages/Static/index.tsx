import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';

// Static page content registry
const pages: Record<string, { title: string; content: React.ReactNode }> = {
  '/privacy': {
    title: '隐私政策',
    content: (
      <>
        <p>更新日期：2024年1月1日</p>
        <h2>1. 信息收集</h2>
        <p>我们收集您在使用 Aura（灵光）平台时提供的信息，包括但不限于：注册信息（姓名、邮箱、手机号）、企业信息（公司名称、统一社会信用代码）、交易信息（订单记录、支付信息）。</p>
        <h2>2. 信息使用</h2>
        <p>我们使用收集的信息用于：提供和改进服务、处理交易和订单、发送服务通知、保障账户安全。</p>
        <h2>3. 信息保护</h2>
        <p>我们采用行业标准的安全措施保护您的个人信息，包括数据加密、访问控制和安全审计。</p>
        <h2>4. 信息共享</h2>
        <p>未经您的同意，我们不会向第三方共享您的个人信息，法律法规要求的情况除外。</p>
        <h2>5. Cookie 使用</h2>
        <p>我们使用 Cookie 和类似技术来提升用户体验、分析流量和个性化内容。</p>
        <h2>6. 联系我们</h2>
        <p>如您对本隐私政策有任何疑问，请通过 privacy@aura.com 联系我们。</p>
      </>
    ),
  },
  '/terms': {
    title: '服务条款',
    content: (
      <>
        <p>生效日期：2024年1月1日</p>
        <h2>1. 服务说明</h2>
        <p>Aura（灵光）是一个面向企业的办公设备采购平台，为企业用户提供一站式采购解决方案。</p>
        <h2>2. 账户注册</h2>
        <p>您需要注册账户才能使用本平台的完整功能。注册时请提供真实、准确的信息，并妥善保管账户密码。</p>
        <h2>3. 交易规则</h2>
        <p>所有交易均通过企业账户余额支付。下单后系统将自动扣减余额，取消订单后余额将原路退回。</p>
        <h2>4. 商品与服务</h2>
        <p>平台展示的商品信息（包括价格、库存、规格）以下单时的实际信息为准。我们保留修改商品信息的权利。</p>
        <h2>5. 售后服务</h2>
        <p>我们提供7天无理由退换货服务（特殊商品除外）。退款将在审核通过后3-5个工作日内退回企业账户。</p>
        <h2>6. 知识产权</h2>
        <p>本平台的所有内容（包括但不限于文字、图片、标识、软件）均受知识产权法保护。</p>
      </>
    ),
  },
  '/about': {
    title: '关于我们',
    content: (
      <>
        <h2>公司简介</h2>
        <p>Aura（灵光）成立于2020年，是一家专注于企业办公设备采购的科技公司。我们致力于为企业提供高品质、极简的办公设备采购体验。</p>
        <h2>我们的使命</h2>
        <p>让企业采购变得简单、透明、高效。通过技术创新和供应链优化，帮助企业降低采购成本，提升办公效率。</p>
        <h2>核心优势</h2>
        <p>• 正品保障：所有商品均为品牌授权正品<br/>• 企业专享：专属企业价格和批量优惠<br/>• 极速配送：全国主要城市次日达<br/>• 专属服务：一对一企业客户经理</p>
        <h2>联系方式</h2>
        <p>地址：深圳市南山区科技园南区<br/>电话：400-888-8888<br/>邮箱：contact@aura.com</p>
      </>
    ),
  },
  '/careers': {
    title: '加入我们',
    content: (
      <>
        <h2>为什么选择 Aura</h2>
        <p>在 Aura，你将与一群充满激情的伙伴一起，用技术改变企业采购的方式。我们提供有竞争力的薪酬、灵活的工作方式和广阔的成长空间。</p>
        <h2>在招职位</h2>
        <p>• 高级前端工程师 - 深圳<br/>• 后端开发工程师 - 深圳<br/>• 产品经理 - 深圳<br/>• UI/UX 设计师 - 深圳/远程<br/>• 供应链运营 - 深圳</p>
        <h2>福利待遇</h2>
        <p>• 六险一金 + 补充商业保险<br/>• 弹性工作制<br/>• 年度体检 + 健身补贴<br/>• 每年15天带薪年假<br/>• 股票期权激励</p>
        <h2>投递方式</h2>
        <p>请将简历发送至 hr@aura.com，邮件标题格式：【应聘职位】- 姓名</p>
      </>
    ),
  },
  '/contact': {
    title: '联系我们',
    content: (
      <>
        <h2>客服热线</h2>
        <p>400-888-8888（工作日 9:00-18:00）</p>
        <h2>商务合作</h2>
        <p>邮箱：business@aura.com</p>
        <h2>技术支持</h2>
        <p>邮箱：support@aura.com</p>
        <h2>公司地址</h2>
        <p>深圳市南山区科技园南区深圳湾创业投资大厦 15F</p>
        <h2>媒体联络</h2>
        <p>邮箱：pr@aura.com</p>
      </>
    ),
  },
  '/disclaimer': {
    title: '免责声明',
    content: (
      <>
        <h2>1. 信息准确性</h2>
        <p>本平台尽力确保所展示信息的准确性，但不对信息的完整性、及时性作出保证。商品价格、库存等信息以实际下单时为准。</p>
        <h2>2. 服务中断</h2>
        <p>因系统维护、升级或不可抗力等原因导致的服务中断，本平台不承担责任，但会尽快恢复服务。</p>
        <h2>3. 第三方链接</h2>
        <p>本平台可能包含第三方网站的链接，我们不对第三方网站的内容和服务负责。</p>
        <h2>4. 知识产权</h2>
        <p>用户不得未经授权复制、传播本平台的任何内容。</p>
      </>
    ),
  },
  '/support': {
    title: '企业支持',
    content: (
      <>
        <h2>专属客户经理</h2>
        <p>每个企业客户都配有专属客户经理，提供一对一的采购咨询和售后服务。</p>
        <h2>批量采购</h2>
        <p>大批量采购享受额外折扣，请联系您的客户经理获取报价。</p>
        <h2>定制服务</h2>
        <p>支持企业定制化需求，包括设备预装、资产标签、批量部署等。</p>
        <h2>培训服务</h2>
        <p>提供设备使用培训和IT运维支持，帮助企业快速上手。</p>
      </>
    ),
  },
  '/logistics': {
    title: '全球物流',
    content: (
      <>
        <h2>配送范围</h2>
        <p>覆盖全国31个省市自治区，主要城市支持次日达。</p>
        <h2>物流合作伙伴</h2>
        <p>与顺丰、京东物流、德邦等头部物流企业深度合作，确保配送时效和安全。</p>
        <h2>大件配送</h2>
        <p>大件商品提供送货上楼、安装调试等增值服务。</p>
        <h2>物流追踪</h2>
        <p>支持实时物流追踪，订单状态变更即时通知。</p>
      </>
    ),
  },
  '/help/returns': {
    title: '售后政策',
    content: (
      <>
        <h2>退换货政策</h2>
        <p>自签收之日起7天内，商品未拆封且不影响二次销售的，支持无理由退换货。</p>
        <h2>退款流程</h2>
        <p>1. 在订单详情页提交退款申请<br/>2. 客服审核（1-2个工作日）<br/>3. 寄回商品<br/>4. 验收通过后退款至企业账户（3-5个工作日）</p>
        <h2>不支持退换的情况</h2>
        <p>• 已拆封的软件产品<br/>• 定制化商品<br/>• 超过退换期限的商品<br/>• 人为损坏的商品</p>
      </>
    ),
  },
  '/help/faq': {
    title: '常见问题',
    content: (
      <>
        <h2>账户相关</h2>
        <p><strong>Q: 如何注册企业账户？</strong><br/>A: 点击注册页面，填写企业信息和管理员信息，提交审核后即可使用。</p>
        <p><strong>Q: 忘记密码怎么办？</strong><br/>A: 在登录页点击"忘记密码"，通过手机号或邮箱验证后重置密码。</p>
        <h2>订单相关</h2>
        <p><strong>Q: 如何查看订单状态？</strong><br/>A: 登录后进入"我的订单"页面，可查看所有订单的实时状态。</p>
        <p><strong>Q: 可以修改已提交的订单吗？</strong><br/>A: 订单发货前可以取消，发货后需要走退换货流程。</p>
        <h2>支付相关</h2>
        <p><strong>Q: 支持哪些支付方式？</strong><br/>A: 目前支持企业账户余额支付，可通过对公转账充值。</p>
      </>
    ),
  },
  '/help/guide': {
    title: '采购指南',
    content: (
      <>
        <h2>采购流程</h2>
        <p>1. 浏览商品或使用搜索功能找到所需商品<br/>2. 加入购物车并确认数量<br/>3. 选择收货地址，提交订单<br/>4. 系统自动从企业余额扣款<br/>5. 等待发货和收货</p>
        <h2>批量采购</h2>
        <p>如需大批量采购（单次超过10万元），建议联系客户经理获取专属报价。</p>
        <h2>采购单功能</h2>
        <p>企业可以创建采购单进行内部审批流程，审批通过后再统一下单。</p>
        <h2>发票开具</h2>
        <p>订单完成后可在"发票管理"中申请开具增值税发票。</p>
      </>
    ),
  },
};

const StaticPage: React.FC = () => {
  const location = useLocation();
  const pageData = pages[location.pathname];

  if (!pageData) {
    return (
      <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <Icon name="error_outline" size={48} className="text-on-surface-variant mb-4 opacity-40" />
          <h1 className="font-h3 text-h3 text-primary mb-2">页面未找到</h1>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">
            您访问的页面不存在
          </p>
          <Link
            to="/"
            className="bg-primary text-on-primary font-label-sm text-label-sm py-2.5 px-5 rounded hover:opacity-90 transition-opacity"
          >
            返回首页
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-stack-md font-caption text-caption text-on-surface-variant">
        <Link to="/" className="hover:text-primary transition-colors">首页</Link>
        <Icon name="chevron_right" size={14} />
        <span className="text-primary">{pageData.title}</span>
      </nav>

      {/* Content */}
      <article className="bg-surface-container-lowest border border-surface-variant rounded-lg p-8 md:p-12 max-w-4xl">
        <h1 className="font-h2 text-h2 text-primary mb-8">{pageData.title}</h1>
        <div className="prose prose-sm max-w-none [&_h2]:font-h3 [&_h2]:text-h3 [&_h2]:text-primary [&_h2]:mt-8 [&_h2]:mb-4 [&_p]:font-body-md [&_p]:text-body-md [&_p]:text-on-surface-variant [&_p]:mb-4 [&_p]:leading-relaxed">
          {pageData.content}
        </div>
      </article>
    </main>
  );
};

export default StaticPage;
