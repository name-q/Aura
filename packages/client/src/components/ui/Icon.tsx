import React from 'react';
import {
  Search, ShoppingCart, Bell, UserCircle, ShoppingCart as AddShoppingCart,
  Check, ChevronLeft, ChevronRight, X, FileText, AlertCircle, RotateCcw,
  Image, AlertTriangle, ArrowRight, Mail, CheckCircle, ArrowLeft,
  Truck, MapPin, Wallet, Package, Box, Lock, Smartphone, Monitor,
  Info, CircleAlert, Paperclip, ArrowUp, Bot, Armchair,
  CheckCheck, ShoppingBag, CreditCard, Building2, Undo2, Clock,
  FileType2, ChevronDown, Inbox, BellOff,
  Plus, MapPinOff, Pencil, Trash2, Minus, RefreshCw, Building,
  LayoutGrid, Camera, Receipt, SearchX, BadgeCheck,
  Copy, Landmark, Upload, Calendar, Filter, LogOut, Send, CircleStop, Sparkles,
  type LucideIcon,
} from 'lucide-react';

/**
 * Material Symbols name → lucide-react component 映射
 */
const iconMap: Record<string, LucideIcon> = {
  // Header / 通用导航
  search: Search,
  shopping_cart: ShoppingCart,
  notifications: Bell,
  notifications_none: BellOff,
  account_circle: UserCircle,
  add_shopping_cart: AddShoppingCart,

  // 操作
  add: Plus,
  check: Check,
  check_circle: CheckCircle,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  chevron_down: ChevronDown,
  expand_more: ChevronDown,
  close: X,
  arrow_forward: ArrowRight,
  arrow_back: ArrowLeft,
  arrow_upward: ArrowUp,
  done_all: CheckCheck,
  edit: Pencil,
  delete: Trash2,
  remove: Minus,
  content_copy: Copy,
  filter_list: Filter,

  // 文件/文档
  description: FileText,
  picture_as_pdf: FileType2,
  receipt_long: Receipt,
  upload: Upload,

  // 状态/提示
  error_outline: AlertCircle,
  error: CircleAlert,
  warning: AlertTriangle,
  info: Info,
  verified: BadgeCheck,

  // 订单/物流
  assignment_return: RotateCcw,
  local_shipping: Truck,
  location_on: MapPin,
  location_off: MapPinOff,
  account_balance_wallet: Wallet,
  account_balance: Landmark,
  package: Package,
  inventory_2: Box,

  // 图片/媒体
  image: Image,
  photo_camera: Camera,
  calendar_today: Calendar,

  // 安全
  lock: Lock,
  "log-out": LogOut,
  phone_android: Smartphone,
  smartphone: Smartphone,
  mail: Mail,
  devices: Monitor,

  // AI 导购
  smart_toy: Bot,
  chair: Armchair,
  attach_file: Paperclip,
  sparkles: Sparkles,
  send: Send,
  "circle-stop": CircleStop,
  "arrow-left": ArrowLeft,
  // 通知类型
  local_mall: ShoppingBag,
  credit_card: CreditCard,
  apartment: Building2,
  replay: Undo2,

  // 订单状态
  schedule: Clock,
  undo: Undo2,
  autorenew: RefreshCw,

  // 分类/商业
  category: LayoutGrid,
  business: Building,
  search_off: SearchX,

  // Empty 默认
  inbox: Inbox,
};

export interface IconProps {
  name: string;
  className?: string;
  filled?: boolean;
  size?: number;
  weight?: number;
}

export const Icon: React.FC<IconProps> = ({
  name,
  className = '',
  size = 24,
}) => {
  const LucideComponent = iconMap[name];
  if (!LucideComponent) {
    // 开发环境下警告未映射的图标
    if (import.meta.env.DEV) {
      console.warn(`[Icon] Unmapped icon name: "${name}"`);
    }
    return null;
  }
  return <LucideComponent size={size} className={className} />;
};
