import {
  Activity,
  Archive,
  Award,
  Bell,
  Book,
  Bookmark,
  BookOpen,
  Bot,
  Box,
  Brain,
  Briefcase,
  Bug,
  Calculator,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Code,
  Code2,
  Coffee,
  Compass,
  Cpu,
  CreditCard,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileCode,
  FileText,
  Film,
  Flame,
  Folder,
  FolderGit2,
  Gamepad2,
  GitBranch,
  GitPullRequest,
  Globe,
  GripVertical,
  HardDrive,
  Headphones,
  Heart,
  Home,
  Image,
  Inbox,
  Key,
  Layers,
  LayoutGrid,
  Link,
  Lock,
  Mail,
  Map,
  MapPin,
  MessageSquare,
  Monitor,
  Moon,
  Music,
  Newspaper,
  Package,
  Palette,
  PenTool,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Rocket,
  Rss,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Sun,
  Terminal,
  Trash2,
  Tv,
  Upload,
  User,
  Users,
  Video,
  Wallet,
  Wifi,
  Wrench,
  X,
  Zap,
  createElement,
  type IconNode,
} from 'lucide';
import type { BookmarkIcon } from '../types';

export const PACK_ICONS: Record<string, IconNode> = {
  Globe,
  GitBranch,
  GitPullRequest,
  FolderGit2,
  Terminal,
  Code,
  Code2,
  FileCode,
  Server,
  Database,
  Cpu,
  Bug,
  Package,
  Box,
  Layers,
  LayoutGrid,
  Monitor,
  Bot,
  Brain,
  Sparkles,
  Rocket,
  Zap,
  Flame,
  Mail,
  Inbox,
  Send,
  MessageSquare,
  Calendar,
  Clock,
  Bell,
  BookOpen,
  Book,
  FileText,
  Newspaper,
  Rss,
  Search,
  Compass,
  Map,
  MapPin,
  HardDrive,
  Cloud,
  Folder,
  Archive,
  Play,
  Tv,
  Film,
  Video,
  Music,
  Headphones,
  Radio,
  Gamepad2,
  Camera,
  Image,
  Palette,
  PenTool,
  Home,
  Star,
  Heart,
  Bookmark,
  Award,
  Briefcase,
  CreditCard,
  Wallet,
  ShoppingBag,
  Coffee,
  Shield,
  Lock,
  Key,
  User,
  Users,
  Wifi,
  Activity,
  Calculator,
  Wrench,
  Settings,
  Sliders,
  Link,
  ExternalLink,
  Download,
  Upload,
};

export const UI_ICONS = {
  Search,
  Settings,
  Plus,
  Edit3,
  Trash2,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  GripVertical,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  Cloud,
  CloudSun,
  CloudRain,
  CloudDrizzle,
  CloudLightning,
  CloudSnow,
  Eye,
  Globe,
  MapPin,
  Download,
  Upload,
  Folder,
  LayoutGrid,
} as const;

export function createSvgIcon(node: IconNode, size = 18, className = ''): SVGElement {
  const svg = createElement(node);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('stroke-width', '2');
  if (className) {
    svg.setAttribute('class', className);
  }
  return svg;
}

export function getPackIconNames(): string[] {
  return Object.keys(PACK_ICONS);
}

export function extractHostname(url: string): string {
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return parsed.hostname;
  } catch {
    return '';
  }
}

export function getFaviconUrl(url: string): string {
  const host = extractHostname(url);
  if (!host) return '';
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
}

export function createBookmarkIconElement(
  icon: BookmarkIcon,
  url: string,
  title: string,
  size = 20,
): HTMLElement {
  const wrapper = document.createElement('span');
  wrapper.className = 'bm-icon-wrap';

  if (icon.type === 'pack') {
    const node = PACK_ICONS[icon.value] ?? Globe;
    wrapper.appendChild(createSvgIcon(node, size));
    return wrapper;
  }

  const imgSrc = icon.type === 'favicon' ? getFaviconUrl(url) : icon.value.trim();

  if (!imgSrc) {
    wrapper.appendChild(createSvgIcon(Globe, size));
    return wrapper;
  }

  const img = document.createElement('img');
  img.src = imgSrc;
  img.alt = title;
  img.width = size;
  img.height = size;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.className = 'bm-icon-img';

  img.onerror = () => {
    wrapper.innerHTML = '';
    wrapper.appendChild(createSvgIcon(Globe, size));
  };

  wrapper.appendChild(img);
  return wrapper;
}
