import {
  Component, OnInit, ViewChild, OnDestroy,
  ElementRef, AfterViewInit, ChangeDetectorRef, HostListener,
  ChangeDetectionStrategy
} from "@angular/core";
import { ROUTES } from './vertical-menu-routes.config';
import { HROUTES } from '../horizontal-menu/navigation-routes.config';
import { Router } from "@angular/router";
import { TranslateService } from '@ngx-translate/core';
import { customAnimations } from "../animations/custom-animations";
import { DeviceDetectorService } from 'ngx-device-detector';
import { ConfigService } from '../services/config.service';
import { Subscription } from 'rxjs';
import { LayoutService } from '../services/layout.service';

@Component({
  selector: "app-sidebar",
  templateUrl: "./vertical-menu.component.html",
  animations: customAnimations,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class VerticalMenuComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('toggleIcon') toggleIcon: ElementRef;
  public menuItems: any[];
  level: number = 0;
  logoUrl = 'assets/img/LITS Procurement and Sourcing.png';
  expandedLogoUrl = 'assets/img/LITS Procurement and Sourcing.png';
  public config: any = {};
  protected innerWidth: any;
  layoutSub: Subscription;
  configSub: Subscription;
  perfectScrollbarEnable = true;
  collapseSidebar = false;
  resizeTimeout;

  constructor(
    private router: Router,
    public translate: TranslateService,
    private layoutService: LayoutService,
    private configService: ConfigService,
    private cdr: ChangeDetectorRef,
    private deviceService: DeviceDetectorService
  ) {
    this.config = this.configService.templateConf;
    this.innerWidth = window.innerWidth;
    this.isTouchDevice();
  }

  ngOnInit() {
    this.menuItems = this.config?.layout?.menuPosition === 'Top' ? HROUTES : ROUTES;
  }

  ngAfterViewInit() {
    this.configSub = this.configService.templateConf$.subscribe((templateConf) => {
      if (templateConf) {
        this.config = templateConf;
      }
      this.loadLayout();
      this.cdr.markForCheck();
    });

    this.layoutSub = this.layoutService.overlaySidebarToggle$.subscribe(
      collapse => {
        if (this.config.layout.menuPosition === "Side") {
          this.collapseSidebar = collapse;
        }
      });
  }

  @HostListener('window:resize', ['$event'])
  onWindowResize(event) {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    this.resizeTimeout = setTimeout(() => {
      this.innerWidth = event.target.innerWidth;
      this.loadLayout();
      this.cdr.markForCheck();
    }, 200);
  }

  @HostListener('document:click')
  onDocumentClick() {
    const tooltipElements = document.querySelectorAll('.tooltip');
    tooltipElements.forEach((tooltip: any) => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip);
      }
    });
  }

  get isRtl(): boolean {
    return (
      typeof document !== 'undefined' &&
      (document.documentElement.dir === 'rtl' ||
        document.body?.classList.contains('rtl'))
    );
  }

  get tooltipPlacement(): string | string[] {
    return this.isRtl
      ? ['left', 'left-top', 'left-bottom']
      : ['right', 'right-top', 'right-bottom'];
  }

  getIconMaskUrl(icon: string): string {
    if (!icon) return '';
    return `url('${encodeURI(icon)}')`;
  }

  isMenuParentActive(menuItem: any): boolean {
    if (!menuItem?.submenu?.length) return false;
    const currentUrl = (this.router?.url || '').split('?')[0].split('#')[0];
    if (!currentUrl) return false;
    return menuItem.submenu.some((sub: any) => {
      if (sub?.path && (currentUrl === sub.path || currentUrl.startsWith(sub.path + '/'))) {
        return true;
      }
      if (sub?.submenu?.length) {
        return sub.submenu.some(
          (subSub: any) =>
            subSub?.path && (currentUrl === subSub.path || currentUrl.startsWith(subSub.path + '/'))
        );
      }
      return false;
    });
  }

  loadLayout() {
    if (this.config.layout.menuPosition === "Top") {
      if (this.innerWidth < 1200) {
        this.menuItems = HROUTES;
      }
    } else if (this.config.layout.menuPosition === "Side") {
      this.menuItems = ROUTES;
    }

    if (this.config.layout.sidebar.backgroundColor === 'white') {
      this.logoUrl = 'assets/img/logo-dark.png';
      this.expandedLogoUrl = 'assets/img/logo-dark.png';
    } else {
      this.logoUrl = 'assets/img/LITS Procurement and Sourcing.png';
      this.expandedLogoUrl = 'assets/img/LITS Procurement and Sourcing.png';
    }

    this.collapseSidebar = !!this.config.layout.sidebar.collapsed;
  }

  toggleSidebar() {
    let conf = this.config;
    conf.layout.sidebar.collapsed = !this.config.layout.sidebar.collapsed;
    this.configService.applyTemplateConfigChange({ layout: conf.layout });

    setTimeout(() => {
      this.fireRefreshEventOnWindow();
    }, 300);
  }

  fireRefreshEventOnWindow() {
    const evt = document.createEvent("HTMLEvents");
    evt.initEvent("resize", true, false);
    window.dispatchEvent(evt);
  }

  CloseSidebar() {
    this.layoutService.toggleSidebarSmallScreen(false);
  }

  onLeafMenuClick() {
    if (this.innerWidth < 1200) {
      this.layoutService.toggleSidebarSmallScreen(false);
    }
  }

  isSvg(icon: string): boolean {
    return !!icon && (icon.endsWith('.svg') || icon.includes('/'));
  }

  isTouchDevice() {
    const isMobile = this.deviceService.isMobile();
    const isTablet = this.deviceService.isTablet();
    this.perfectScrollbarEnable = !(isMobile || isTablet);
  }

  ngOnDestroy() {
    if (this.layoutSub) {
      this.layoutSub.unsubscribe();
    }
    if (this.configSub) {
      this.configSub.unsubscribe();
    }
  }
}
