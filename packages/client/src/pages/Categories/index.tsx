import React, { useEffect, useState } from 'react';
import { productService } from '../../services/product';
import type { Category } from '../../types';
import CategoryItem from './CategoryItem';
import CategoryGroup from './CategoryGroup';

const Categories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const tree = await productService.getCategories();
        setCategories(Array.isArray(tree) ? tree : []);
        if (tree.length > 0) {
          setActiveId(tree[0].id);
        }
      } catch {
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const activeCategory = categories.find((c) => c.id === activeId);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
        <p className="text-on-surface-variant">暂无分类数据</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 pt-6 pb-16">
      {/* 页面标题 - 移动端显示 */}
      <h1 className="text-2xl font-bold text-primary mb-6 md:hidden">全部分类</h1>

      {/* 移动端：顶部横向滚动 tab */}
      <div className="md:hidden mb-6">
        <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveId(cat.id)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                activeId === cat.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* 桌面端：左右分栏 */}
      <div className="flex gap-6">
        {/* 左侧：一级分类列表 - 桌面端显示 */}
        <aside className="hidden md:block w-60 flex-shrink-0 sticky top-[80px] h-[calc(100vh-100px)] overflow-y-auto pr-4 border-r border-surface-variant">
          <h2 className="text-xl font-bold text-primary mb-4 px-4">全部分类</h2>
          <nav className="space-y-1" aria-label="分类导航">
            {categories.map((cat) => (
              <CategoryItem
                key={cat.id}
                category={cat}
                active={activeId === cat.id}
                onClick={() => setActiveId(cat.id)}
              />
            ))}
          </nav>
        </aside>

        {/* 右侧：二级+三级分类内容 */}
        <div className="flex-grow min-w-0">
          {activeCategory && activeCategory.children && activeCategory.children.length > 0 ? (
            activeCategory.children.map((subCat) => (
              <CategoryGroup key={subCat.id} category={subCat} />
            ))
          ) : activeCategory ? (
            <CategoryGroup category={activeCategory} />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default Categories;
