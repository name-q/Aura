import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Empty } from '../../components/ui/Empty';
import { Pagination } from '../../components/ui/Pagination';
import {
  notificationService,
  NotificationItem,
  NotificationType,
} from '../../services/notification';

/** 通知类型对应的 Material Symbols 图标 */
const typeIconMap: Record<NotificationType, string> = {
  ORDER: 'local_mall',
  INVENTORY: 'inventory_2',
  RECHARGE: 'credit_card',
  ENTERPRISE: 'apartment',
  REFUND: 'replay',
  SYSTEM: 'info',
};

/** 分类筛选 tabs */
const categoryTabs: { label: string; types: NotificationType[] | null }[] = [
  { label: '全部', types: null },
  { label: '订单通知', types: ['ORDER'] },
  { label: '系统公告', types: ['SYSTEM'] },
  { label: '账户安全', types: ['RECHARGE', 'ENTERPRISE'] },
];

/** 相对时间格式化 */
function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}天前`;
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

const PAGE_SIZE = 10;

const NotificationPage: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);

  const currentTypes = categoryTabs[activeTab].types;

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params: { page: number; pageSize: number; type?: NotificationType } = {
        page,
        pageSize: PAGE_SIZE,
      };
      // 如果选了特定分类，传第一个 type（后端支持单 type 筛选）
      if (currentTypes && currentTypes.length === 1) {
        params.type = currentTypes[0];
      }
      const res = await notificationService.getNotifications(params);
      setNotifications(res.list);
      setTotal(res.total);
    } catch {
      // 静默处理
    } finally {
      setLoading(false);
    }
  }, [page, currentTypes]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleTabChange = (index: number) => {
    setActiveTab(index);
    setPage(1);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // 静默处理
    }
  };

  const handleClickNotification = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await notificationService.markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
      } catch {
        // 静默处理
      }
    }
    if (item.link) {
      navigate(item.link);
    }
  };

  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="pt-[56px] pb-stack-lg px-margin max-w-[1024px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-stack-sm mb-[48px]">
        <h1 className="font-h2 text-h2 text-primary tracking-tight">通知中心</h1>
        {hasUnread && (
          <button
            onClick={handleMarkAllRead}
            className="self-start md:self-auto font-label-sm text-label-sm text-secondary hover:text-primary transition-colors flex items-center gap-1"
          >
            <Icon name="done_all" size={18} />
            全部标记为已读
          </button>
        )}
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[48px]">
        {/* Sidebar / Filters */}
        <aside className="lg:col-span-3">
          <div className="sticky top-[120px] flex flex-row lg:flex-col gap-2 overflow-x-auto pb-4 lg:pb-0 hide-scrollbar">
            {categoryTabs.map((tab, index) => (
              <button
                key={tab.label}
                onClick={() => handleTabChange(index)}
                className={`flex-shrink-0 text-left px-4 py-2.5 rounded-lg font-label-sm text-label-sm transition-colors flex items-center justify-between ${
                  activeTab === index
                    ? 'bg-surface-container-highest text-primary'
                    : 'hover:bg-surface-container-highest text-secondary hover:text-primary'
                }`}
              >
                <span className={activeTab === index ? 'font-medium' : ''}>{tab.label}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Notifications Feed */}
        <div className="lg:col-span-9 flex flex-col">
          {loading && notifications.length === 0 ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : notifications.length === 0 ? (
            <Empty
              icon="notifications_none"
              title="暂无通知"
              description="当有新的通知时，会在这里显示"
            />
          ) : (
            <>
              {notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleClickNotification(item)}
                  className={`py-[24px] border-b border-outline-variant flex items-start gap-[20px] relative group cursor-pointer transition-opacity ${
                    item.isRead ? 'opacity-70 hover:opacity-100' : ''
                  }`}
                >
                  {/* Icon */}
                  <div
                    className={`w-[48px] h-[48px] bg-surface-variant rounded-full flex items-center justify-center flex-shrink-0 ${
                      item.isRead ? 'text-secondary' : 'text-primary'
                    }`}
                  >
                    <Icon name={typeIconMap[item.type] || 'notifications'} size={20} />
                  </div>

                  {/* Content */}
                  <div className="flex-grow pt-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2">
                        {!item.isRead && (
                          <span className="w-2 h-2 bg-[#0066cc] rounded-full flex-shrink-0" />
                        )}
                        <h3 className="font-h3 text-[16px] text-primary truncate">
                          {item.title}
                        </h3>
                      </div>
                      <span className="font-caption text-caption text-[#8e8e93] flex-shrink-0 ml-4">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p
                      className={`font-body-md text-body-md mb-3 leading-relaxed line-clamp-2 ${
                        item.isRead ? 'text-secondary' : 'text-[#3a3a3c]'
                      }`}
                    >
                      {item.content}
                    </p>
                    {item.link && (
                      <button className={`font-label-sm text-[13px] font-medium ${
                        item.isRead
                          ? 'text-secondary hover:text-primary'
                          : 'text-[#0066cc] hover:opacity-80'
                      }`}>
                        查看详情
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Pagination */}
              <Pagination
                current={page}
                total={total}
                pageSize={PAGE_SIZE}
                onChange={setPage}
                className="mt-8"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationPage;
