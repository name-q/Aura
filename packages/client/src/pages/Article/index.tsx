import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ChevronRight } from 'lucide-react';
import api from '@/services/api';
import { useConfigStore } from '@/stores/config';

interface ArticleData {
  id: string;
  title: string;
  slug: string;
  content: string;
}

/** 从 HTML 内容中提取纯文本前 N 个字符作为 description */
function extractDescription(html: string, maxLen = 150): string {
  const text = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

const Article: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const siteName = useConfigStore((s) => s.config.siteName);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    api.get(`/client/pages/${slug}`)
      .then((data: any) => {
        setArticle(data);
      })
      .catch((err: any) => {
        if (err?._httpStatus === 404) {
          setNotFound(true);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
        <div className="flex justify-center items-center min-h-[40vh]">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </main>
    );
  }

  if (notFound || !article) {
    return (
      <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
        <Helmet>
          <title>页面未找到</title>
        </Helmet>
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-4">
            <ChevronRight className="w-6 h-6 text-on-surface-variant opacity-40" />
          </div>
          <h1 className="font-h3 text-h3 text-primary mb-2">页面未找到</h1>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">
            您访问的页面不存在或已被移除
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

  const description = extractDescription(article.content);
  const currentUrl = window.location.href;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    url: currentUrl,
    publisher: {
      '@type': 'Organization',
      name: siteName,
    },
  };

  return (
    <main className="max-w-[1280px] mx-auto px-6 py-stack-lg">
      <Helmet>
        <title>{article.title}</title>
        <meta name="description" content={description} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-stack-md font-caption text-caption text-on-surface-variant">
        <Link to="/" className="hover:text-primary transition-colors">首页</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-primary">{article.title}</span>
      </nav>

      {/* Content */}
      <article className="bg-surface-container-lowest border border-surface-variant rounded-lg p-8 md:p-12 max-w-4xl">
        <h1 className="font-h2 text-h2 text-primary mb-8">{article.title}</h1>
        <div
          className="prose prose-sm max-w-none [&_h2]:font-h3 [&_h2]:text-h3 [&_h2]:text-primary [&_h2]:mt-8 [&_h2]:mb-4 [&_h1]:font-h2 [&_h1]:text-h2 [&_h1]:text-primary [&_h1]:mt-8 [&_h1]:mb-4 [&_h3]:font-bold [&_h3]:text-on-surface [&_h3]:mt-6 [&_h3]:mb-3 [&_p]:font-body-md [&_p]:text-body-md [&_p]:text-on-surface-variant [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_li]:mb-2 [&_li]:text-on-surface-variant [&_a]:text-primary [&_a]:underline [&_img]:rounded-lg [&_img]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-on-surface-variant"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
      </article>
    </main>
  );
};

export default Article;
