import { RouteInfo } from './vertical-menu.metadata';

// Sidebar menu Routes and data
export const ROUTES: RouteInfo[] = [
  {
    path: '/dashboard/dashboard1',
    title: 'Dashboard',
    icon: 'assets/img/sidebar-icons/Dashboard_icon.svg',
    class: '',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    permission: 'rfq.view',
    submenu: []
  },
  {
    path: '/company',
    title: 'Companies',
    icon: 'assets/img/sidebar-icons/Sourcing Companies_icon.svg',
    class: '',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    permission: 'vendor-companies.view',
    submenu: []
  },
  {
    path: '/rfq',
    title: 'RFQs',
    icon: 'assets/img/sidebar-icons/RFQ_icon.svg',
    class: '',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    permission: 'rfq.view',
    submenu: []
  },
  {
    path: '/purchase-order',
    title: 'POs',
    icon: 'assets/img/sidebar-icons/Purchase Order.svg',
    class: '',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    permission: 'purchase-order.view',
    submenu: []
  },
  {
    path: '/invoices',
    title: 'Invoices',
    icon: 'assets/img/sidebar-icons/Invoices_icon.svg',
    class: '',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    permission: 'purchase-order.view',
    submenu: []
  },
  {
    path: '',
    title: 'Reports',
    icon: 'ft-bar-chart-2',
    class: 'has-sub',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    submenu: [
      {
        path: '/reports/sales-report',
        title: 'Sales Report',
        icon: 'assets/img/sidebar-icons/childmenu-icons/Sales Report_icon.svg',
        class: '',
        badge: '',
        badgeClass: '',
        isExternalLink: false,
        submenu: []
      },
      {
        path: '/reports/bids-win-loss-report',
        title: 'Quote Win/Loss Analysis Report',
        icon: 'assets/img/sidebar-icons/childmenu-icons/Quote Win Loss_icon.svg',
        class: '',
        badge: '',
        badgeClass: '',
        isExternalLink: false,
        submenu: []
      }
    ]
  },
  {
    path: '/history',
    title: 'History',
    icon: 'assets/img/sidebar-icons/History_icon.svg',
    class: '',
    badge: '',
    badgeClass: '',
    isExternalLink: false,
    permission: 'rfq.view',
    submenu: []
  }
];
