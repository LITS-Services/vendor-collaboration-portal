import { DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, Inject, OnInit, Renderer2, TemplateRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CompanyService } from 'app/shared/services/company.service';
import { ConfigService } from 'app/shared/services/config.service';
import { LayoutService } from 'app/shared/services/layout.service';
import { SwiperConfigInterface, SwiperDirective } from 'ngx-swiper-wrapper';
import { Subscription } from 'rxjs';
import { CompanyContactModalComponent } from '../company-contact-modal/company-contact-modal.component';
import { CompanyAddressModalComponent } from '../company-address-modal/company-address-modal.component';
import { CompanyProfileAttachmentComponent } from '../company-profile-attachment/company-profile-attachment.component';
import { ToastrService } from 'ngx-toastr';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { NgxSpinnerService } from 'ngx-spinner';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-company-registration',
  templateUrl: './company-registration.component.html',
  styleUrls: ['./company-registration.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CompanyRegistrationComponent implements OnInit {

  @ViewChild('remarksModal') remarksModal!: TemplateRef<any>;
  selectedVendorEntityAssociationId: number | null = null;
  public config: any = {};
  layoutSub: Subscription;
  isEditMode: boolean = false;
  bankForm!: FormGroup;
  companyForm!: FormGroup; // <-- FormGroup for user remarks
  bankList: any[] = [];
  addressList: any[] = [];
  contactList: any[] = [];
  attachedFiles: any[] = [];
  vendorAccountNumber: string = '';
  isLoading: boolean = false;
  companyId: number | null = null;
  remarks: string = '';
  trn: string = ''; // Added TRN field
  paymentMethod: string = '';
  paymentTerm: string = '';
  vendorPostingGroup: string = '';
  vatBusinessPostingGroup: string = '';
  generalBusinessPostingGroup: string = '';
  paymentMethodOptions: Array<{ id: string | number; desc: string }> = [];
  paymentTermOptions: Array<{ id: string | number; desc: string }> = [];
  vendorPostingGroupOptions: Array<{ id: string | number; desc: string }> = [];
  vatBusinessPostingGroupOptions: Array<{ id: string | number; desc: string }> = [];
  generalBusinessPostingGroupOptions: Array<{ id: string | number; desc: string }> = [];
  categoryOptions: Array<{ id: number; name: string; code?: string; desc: string }> = [];
  selectedCategoryIds: number[] = [];

  showContactDeletePopup: boolean = false;
  showAddressDeletePopup: boolean = false;
  showBankDeletePopup: boolean = false;
  contactIndexToDelete: number | null = null;
  addressIndexToDelete: number | null = null;
  bankIndexToDelete: number | null = null;

  aboutCompany: string = '';
  companyType: string = 'Organization';
  companyName: string = '';
  primaryCurrency: string = '';
  websiteUrl: string = '';  // Added websiteUrl
  vendorCategory: string = '';
  lineOfBusiness: string = '';
  birthCountry: string = '';
  employeeResponsible: string = '';
  segment: string = '';
  speciality: string = '';
  chain: string = '';
  note: string = '';
  userId: string = '';

  createdBy: string = '';
  modifiedBy: string = '';

  public swipeConfig: SwiperConfigInterface = {
    slidesPerView: 'auto',
    centeredSlides: false,
    spaceBetween: 15
  };

  editingContactIndex: number | null = null;
  editingContact: any = this.createEmptyContact();

  editingAddressIndex: number | null = null;
  editingAddress: any = this.createEmptyAddress();
  editingBankIndex: number | null = null;


  logoFile: File | null = null;
  logoPreviewUrl: string | null = null;

  // for edit mode (logo already saved on server)
  existingLogoUrl: string | null = null;
  isDraggingLogo: boolean = false;


  private createEmptyContact() {
    return {
      description: '',
      type: 'phoneNo',
      contactNumber: '',
      extension: '',
      primary: false
    };
  }


  private createEmptyAddress() {
    return {
      street: '',
      city: '',
      state: '',
      zip: '',
      country: '',
      primary: false
    };
  }

  companyTabs: Array<'general' | 'addresses' | 'contacts' | 'purchasing' | 'bank' | 'attachments'> = [
    'general',
    'addresses',
    'contacts',
    'purchasing',
    'bank',
    'attachments'
  ];

  // default: first tab
  selectedTab: 'general' | 'addresses' | 'contacts' | 'purchasing' | 'bank' | 'attachments' = 'general';

  selectTab(tab: 'general' | 'addresses' | 'contacts' | 'purchasing' | 'bank' | 'attachments'): void {
    this.selectedTab = tab;
  }
  @ViewChild(SwiperDirective, { static: false }) directiveRef?: SwiperDirective;

  constructor(
    private configService: ConfigService,
    private modalService: NgbModal,
    private layoutService: LayoutService,
    @Inject(DOCUMENT) private document: Document,
    private renderer: Renderer2,
    private cdr: ChangeDetectorRef,
    private companyService: CompanyService,
    private router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService,
    private fb: FormBuilder,
    private spinner: NgxSpinnerService,

  ) {
    this.config = this.configService.templateConf;
  }

  ngOnInit() {
    // ==================== Bank Form ====================
    this.bankForm = this.fb.group({
      bankName: ['', Validators.required],
      accountHolderName: ['', Validators.required],
      accountNumber: ['', Validators.required],
      iban: ['', Validators.required],
      swiftCode: [''],
      branchName: [''],
      branchAddress: [''],
      bankCountry: ['', Validators.required],
      bankCurrency: ['', Validators.required]
    });

    // ==================== Company Form (User Remarks) ====================
    this.companyForm = this.fb.group({
      remarks: ['']
    });

    this.userId = localStorage.getItem('userId') || '';
    this.createdBy = localStorage.getItem('username') || '';
    this.modifiedBy = localStorage.getItem('username') || '';

    if (!this.userId) {
      this.toastr.warning('Vendor not found! Redirecting to login.', 'Warning');
      this.router.navigate(['../']);
      return;
    }
    this.remarks = '';

    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        this.companyId = +params['id'];
        this.loadCompanyById(this.companyId);
      }
    });

    this.loadAccountingLookups();
    this.loadCategories();
    this.generateVendorAccountNumber();

    this.layoutSub = this.configService.templateConf$.subscribe((templateConf) => {
      if (templateConf) this.config = templateConf;
      this.cdr.markForCheck();
    });
  }

  ngAfterViewInit() {
    let conf = this.config;
    conf.layout.sidebar.collapsed = true;
    this.configService.applyTemplateConfigChange({ layout: conf.layout });
  }

  ngOnDestroy() {
    let conf = this.config;
    conf.layout.sidebar.collapsed = false;
    this.configService.applyTemplateConfigChange({ layout: conf.layout });
    if (this.layoutSub) this.layoutSub.unsubscribe();
  }


  private get currentTabIndex(): number {
    return this.companyTabs.indexOf(this.selectedTab);
  }

  isFirstTab(): boolean {
    return this.currentTabIndex === 0;
  }

  isLastTab(): boolean {
    return this.currentTabIndex === this.companyTabs.length - 1;
  }

  goToNextTab(): void {
    const idx = this.currentTabIndex;
    if (idx < this.companyTabs.length - 1) {
      this.selectedTab = this.companyTabs[idx + 1];
    }
  }

  goToPrevTab(): void {
    const idx = this.currentTabIndex;
    if (idx > 0) {
      this.selectedTab = this.companyTabs[idx - 1];
    }
  }


  openContactEditor(index?: number) {
    if (index !== undefined && index !== null) {
      // Edit existing
      this.editingContactIndex = index;
      const existing = this.contactList[index];
      this.editingContact = {
        ...existing,
        type: !existing?.type || existing.type === 'Mobile' ? 'phoneNo' : existing.type
      };
    } else {
      // Add new
      this.editingContactIndex = null;
      this.editingContact = this.createEmptyContact();
    }
  }

  cancelContactEdit(): void {
    this.editingContactIndex = null;
    this.editingContact = this.createEmptyContact();
    this.cdr.markForCheck();
  }

  getContactTypeLabel(type?: string): string {
    switch ((type || '').trim()) {
      case 'phoneNo':
      case 'Mobile':
        return 'Phone / Mobile';
      case 'Email':
        return 'Email';
      case 'Fax':
        return 'Fax';
      default:
        return type || '-';
    }
  }

  onContactSubmit(contact: any) {
    const description = (contact?.description || '').toString().trim();
    const type = (contact?.type || '').toString().trim();
    const contactNumber = (contact?.contactNumber || '').toString().trim();

    if (!description || !type || !contactNumber) {
      this.toastr.warning('Please fill in all required contact fields.', 'Validation Error');
      this.cdr.detectChanges();
      return;
    }

    if (contact.primary || contact.isPrimary) {
      const hasPrimary = this.contactList.some((c, i) => (c.primary || c.isPrimary) && i !== this.editingContactIndex);
      if (hasPrimary) {
        const msg = 'A primary contact already exists. You can only have one primary contact.';
        this.toastr.error(msg, 'Validation Error');
        this.cdr.detectChanges();
        return;
      }
    }

    const normalizedContact = {
      ...contact,
      description,
      type,
      contactNumber,
      extension: (contact?.extension || '').toString().trim(),
      primary: !!(contact.primary || contact.isPrimary)
    };

    if (this.editingContactIndex === null) {
      this.contactList = [...this.contactList, normalizedContact];
      this.editingContact = this.createEmptyContact();
    } else {
      //EDIT
      this.contactList = this.contactList.map((c, i) =>
        i === this.editingContactIndex ? normalizedContact : c
      );

      // Clear edit state + model and close editor
      this.editingContactIndex = null;
      this.editingContact = this.createEmptyContact();
    }

    this.cdr.markForCheck();
  }

  openAddressEditor(index?: number) {
    if (index !== undefined && index !== null) {
      // EDIT MODE – clone so changes don't touch the grid until submit
      this.editingAddressIndex = index;
      this.editingAddress = { ...this.addressList[index] };
    } else {
      // ADD MODE
      this.editingAddressIndex = null;
      this.editingAddress = this.createEmptyAddress();
    }


  }

  onAddressSubmit(address: any) {
    if (address.primary || address.isPrimary) {
      const hasPrimary = this.addressList.some((a, i) => (a.primary || a.isPrimary) && i !== this.editingAddressIndex);
      if (hasPrimary) {
        const msg = 'A primary address already exists. You can only have one primary address.';
        this.toastr.error(msg, 'Validation Error');
        this.cdr.detectChanges();
        return;
      }
    }

    if (this.editingAddressIndex === null) {
      // ===== ADD MODE =====
      this.addressList = [...this.addressList, { ...address }];

      // Reset form for next add, keep editor open
      this.editingAddress = this.createEmptyAddress();

    } else {
      // ===== EDIT MODE =====
      this.addressList = this.addressList.map((a, i) =>
        i === this.editingAddressIndex ? { ...address } : a
      );

      // Reset and close
      this.editingAddressIndex = null;
      this.editingAddress = this.createEmptyAddress();
    }

    this.cdr.markForCheck();
  }

  isReadOnly: boolean = false;

  private normalizeLookupOptions(res: any): Array<{ id: string | number; desc: string }> {
    const list = res?.data || res?.result || res?.$values || res || [];
    if (!Array.isArray(list)) return [];

    return list.map((item: any) => ({
      id: item?.id ?? item?.Id ?? item?.value ?? item?.code ?? '',
      desc: item?.desc ?? item?.description ?? item?.name ?? item?.label ?? ''
    })).filter((item: any) => item.desc);
  }

  private resolveLookupDesc(
    selectedValue: string | number,
    options: Array<{ id: string | number; desc: string }>
  ): string {
    if (selectedValue === null || selectedValue === undefined || selectedValue === '') return '';
    const match = options.find((o) => o.id === selectedValue || o.desc === selectedValue);
    return match?.desc || String(selectedValue);
  }

  loadAccountingLookups(): void {
    forkJoin({
      vendorPostingGroup: this.companyService.getLookupByCode('vendor-posting-group'),
      vatBusinessPostingGroup: this.companyService.getLookupByCode('vat-business-posting-group'),
      generalBusinessPostingGroup: this.companyService.getLookupByCode('general-bus-posting-group'),
      paymentMethod: this.companyService.getLookupByCode('payment-method'),
      paymentTerm: this.companyService.getLookupByCode('payment-term')
    }).subscribe({
      next: (res) => {
        this.vendorPostingGroupOptions = this.normalizeLookupOptions(res.vendorPostingGroup);
        this.vatBusinessPostingGroupOptions = this.normalizeLookupOptions(res.vatBusinessPostingGroup);
        this.generalBusinessPostingGroupOptions = this.normalizeLookupOptions(res.generalBusinessPostingGroup);
        this.paymentMethodOptions = this.normalizeLookupOptions(res.paymentMethod);
        this.paymentTermOptions = this.normalizeLookupOptions(res.paymentTerm);
        this.cdr.markForCheck();
      },
      error: () => {
        this.toastr.warning('Unable to load accounting lookups.');
      }
    });
  }

  loadCategories(): void {
    this.companyService.getCategoriesDropdown().subscribe({
      next: (res: any) => {
        const list = res?.value || res?.data || res?.result || res?.$values || res || [];
        if (Array.isArray(list)) {
          this.categoryOptions = list.map((item: any) => ({
            id: item?.id ?? item?.Id,
            name: item?.name ?? item?.Name ?? item?.description ?? item?.desc ?? '',
            code: item?.code ?? item?.Code ?? '',
            desc: item?.name ?? item?.Name ?? item?.description ?? item?.desc ?? ''
          }));
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error loading categories dropdown:', err);
      }
    });
  }

  private openCategorySelect: any = null;

  @HostListener('document:mousedown', ['$event'])
  onDocumentMousedown(event: MouseEvent): void {
    if (!this.openCategorySelect) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }
    if (target.closest('.ng-dropdown-panel')) {
      return;
    }
    const host = this.openCategorySelect.element || this.openCategorySelect._elementRef?.nativeElement;
    if (host && host.contains(target)) {
      return;
    }
    try {
      this.openCategorySelect.close();
      if (typeof this.openCategorySelect.detectChanges === 'function') {
        this.openCategorySelect.detectChanges();
      }
    } catch {}
    this.openCategorySelect = null;
  }

  onCategoryDropdownOpen(select?: any): void {
    this.openCategorySelect = select || null;
    setTimeout(() => {
      const host = select?.element || select?._elementRef?.nativeElement;
      const panel =
        host?.querySelector('.ng-dropdown-panel') ||
        document.querySelector('.ng-dropdown-panel');
      if (panel) {
        const input = panel.querySelector('.dropdown-search-input') as HTMLInputElement;
        if (input) {
          input.value = '';
          input.focus();
        }
      }
    }, 0);
  }

  onCategoryDropdownClose(select: any): void {
    if (this.openCategorySelect === select) {
      this.openCategorySelect = null;
    }
  }

  onCategorySearchKeyDown(event: KeyboardEvent, select: any): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      select?.close();
      if (typeof select?.detectChanges === 'function') {
        select.detectChanges();
      }
      return;
    }
    if (event.key === 'Tab') {
      select?.close();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter') {
      return;
    }
    event.stopPropagation();
  }

  loadCompanyById(companyId: number) {
    this.isLoading = true;
    this.spinner.show();


    this.companyService.getVendorCompanyById(companyId)
      .pipe(finalize(() => {
        this.spinner.hide();
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res: any) => {
          const company = res?.data || res;
          if (!company) {
            return;
          }

          // Check for ReadOnly Status (InProgress or Rejected)
          // Matching logic from company-list.component.ts
          const status = (company.status || company.requestStatus || '').toLowerCase();
          // requestStatusId: 0 or null is often pending/inprogress, but let's rely on string status if available or map it.
          // If status string is available:
          if (['inprogress', 'rejected'].includes(status)) {
            this.isReadOnly = true;
          } else {
            this.isReadOnly = false;
          }

          // Fallback if status string is empty but requestStatusId is known 'submitted' state? 
          // Assuming API returns a status string as seen in company-list.

          // General Info
          this.companyName = company.name || '';
          this.websiteUrl = company.websiteUrl || '';
          this.trn = company.TRN || company.trn || '';
          this.paymentMethod = company.paymentMethod || company.PaymentMethod || '';
          this.paymentTerm = company.paymentTerm || company.PaymentTerm || '';
          this.vendorPostingGroup = company.vendorPostingGroup || company.VendorPostingGroup || '';
          this.vatBusinessPostingGroup = company.vatBusinessPostingGroup || company.VATBusinessPostingGroup || '';
          this.generalBusinessPostingGroup = company.generalBusinessPostingGroup ||
            '';
          this.remarks = company.remarks || '';
          this.companyType = company.companyType || 'Organization';

          // Handle existing logo - add data URI prefix if missing
          if (company.logo) {
            this.existingLogoUrl = this.formatBase64Logo(company.logo);
          } else {
            this.existingLogoUrl = null;
          }

          this.companyForm.patchValue({ remarks: this.remarks });

          // Categories
          const incomingCategoryIds = company.categoryIds || (company.categories ? company.categories.map((c: any) => c.id || c.Id) : []);
          this.selectedCategoryIds = Array.isArray(incomingCategoryIds) ? incomingCategoryIds : [];

          // Purchasing Demographics
          const pd = company.vendorCompanyPurchasingDemographics || {};
          this.vendorCategory = pd.vendorType || '';
          this.primaryCurrency = pd.primaryCurrency || '';
          this.lineOfBusiness = pd.lineOfBusiness || '';
          this.birthCountry = pd.birthCountry || '';
          this.employeeResponsible = pd.employeeResponsible || '';
          this.segment = pd.segment || '';
          this.speciality = pd.speciality || '';
          this.chain = pd.chain || '';
          this.note = pd.note || '';

          // Addresses
          this.addressList = (company.vendorCompanyAddresses || []).map(a => ({
            street: a.street,
            city: a.city,
            state: a.state,
            zip: a.zip,
            country: a.country,
            primary: a.isPrimary || false
          }));

          // Contacts
          this.contactList = (company.vendorCompanyContactDetails || []).map(c => ({
            description: c.description,
            type: c.type,
            contactNumber: c.contactNumber,
            extension: c.extension || '',
            primary: c.isPrimary || false
          }));

          // Bank Details
          this.bankList = (company.vendorBankDetails || []).map(b => ({
            id: b.id,
            vendorCompanyId: b.vendorCompanyId,
            bankName: b.bankName,
            accountHolderName: b.accountHolderName,
            accountNumber: b.accountNumber,
            iban: b.iban,
            swiftCode: b.swifT_BIC_Code || b.swiftCode,
            branchName: b.branchName,
            branchAddress: b.branchAddress,
            bankCountry: b.country,
            bankCurrency: b.currency,
            isPrimary: b.isPrimary || false,
            createdBy: b.createdBy,
            createdDate: b.createdDate
          }));

          // Attachments
          this.attachedFiles = (company.vendorCompanyAttachments || []).map(f => ({
            fileName: f.fileName,
            format: f.fileFormat,
            fileContent: f.fileContent,
            attachedBy: f.attachedBy,
            remarks: f.remarks,
            attachedAt: f.attachedAt
          }));

          this.isEditMode = true;

          // Disable forms if read-only
          if (this.isReadOnly) {
            this.bankForm.disable();
            this.companyForm.disable();
          }

          this.isLoading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Error loading company:', err);
          this.isLoading = false;
          this.bankForm.enable();
          this.companyForm.enable();
        }
      });
  }






  generateVendorAccountNumber(): void {
    const storedSequence = localStorage.getItem('vendorSequence');
    let sequenceNumber = storedSequence ? parseInt(storedSequence, 10) : 0;
    sequenceNumber += 1;
    this.vendorAccountNumber = `lits-vcp-vendor-${sequenceNumber.toString().padStart(5, '0')}`;
    localStorage.setItem('vendorSequence', sequenceNumber.toString());
  }

  // loadProcurementCompanies() {
  //   this.companyService.getProcurementCompanies().subscribe({
  //     next: (res: any) => {
  //       if (res && Array.isArray(res.result)) {
  //         this.procurementCompanies = res.result;
  //       } else if (Array.isArray(res)) {
  //         this.procurementCompanies = res;
  //       } else if (res?.$values) {
  //         this.procurementCompanies = res.$values;
  //       } else {
  //         this.procurementCompanies = [];
  //       }
  //       this.cdr.detectChanges();
  //     },
  //     error: (err) => {
  //       console.error('Error fetching procurement companies:', err);
  //       this.procurementCompanies = [];
  //     }
  //   });
  // }




  confirmAddressDeletion(index: number) {

    this.showAddressDeletePopup = true;
    this.addressIndexToDelete = index;
  }

  closeAddressPopup() {
    this.showAddressDeletePopup = false;
    this.addressIndexToDelete = null;
  }

  removeAddress(index: number) {
    this.editingAddress = this.createEmptyAddress();
    this.addressList.splice(index, 1);
    this.closeAddressPopup();
  }

  getAddressesForPayload() {
    return this.addressList.map(a => ({
      street: a.street,
      city: a.city,
      state: a.state,
      zip: a.zip,
      country: a.country,
      isPrimary: (a.isPrimary !== undefined ? a.isPrimary : a.primary) || false
    }));
  }


  confirmContactDeletion(index: number) {
    this.showContactDeletePopup = true;
    this.contactIndexToDelete = index;

  }

  closeContactPopup() {
    this.showContactDeletePopup = false;
    this.contactIndexToDelete = null;
  }

  removeContact(index: number) {
    if (this.editingContactIndex === index) {
      this.editingContactIndex = null;
      this.editingContact = this.createEmptyContact();
    } else if (this.editingContactIndex !== null && index < this.editingContactIndex) {
      this.editingContactIndex -= 1;
    }
    this.contactList.splice(index, 1);
    this.closeContactPopup();
  }

  getContactsForPayload() {
    return this.contactList.map(c => ({
      description: c.description,
      type: c.type,
      contactNumber: c.contactNumber,
      extension: c.extension || '',
      isPrimary: (c.isPrimary !== undefined ? c.isPrimary : c.primary) || false
    }));
  }

  // ==================== Bank Methods ====================
  openBankModal(bank?: any, index?: number) {
    const modalRef = this.modalService.open(CompanyContactModalComponent, { centered: true });

    if (bank) {
      modalRef.componentInstance.contact = { ...bank };
      modalRef.componentInstance.isEditMode = true;
      modalRef.componentInstance.saveContact.subscribe((updatedBank: any) => {
        if (index !== undefined) this.bankList[index] = updatedBank;
        this.cdr.markForCheck();
      });
    } else {
      modalRef.componentInstance.addContact.subscribe((newBank: any) => {
        this.bankList.push(newBank);
        this.cdr.markForCheck();
      });
    }
  }

  confirmBankDeletion(index: number) {
    this.showBankDeletePopup = true;
    this.bankIndexToDelete = index;
  }

  closeBankPopup() {
    this.showBankDeletePopup = false;
    this.bankIndexToDelete = null;
  }



  getBankForPayload() {
    const now = new Date().toISOString();
    return this.bankList.map(b => ({
      id: b.id || 0,
      vendorCompanyId: this.companyId || 0,
      bankName: b.bankName || b.description || '',
      accountHolderName: b.accountHolderName || b.contactHolderName || '',
      accountNumber: b.accountNumber || b.contactNumber || '',
      iban: b.iban || b.extension || '',
      swifT_BIC_Code: b.swiftCode || b.type || '',
      branchName: b.branchName || '',
      branchAddress: b.branchAddress || '',
      country: b.bankCountry || '',
      currency: b.bankCurrency || '',
      createdDate: b.createdDate || now,
      modifiedDate: b.modifiedDate || now,
      createdBy: b.createdBy || this.createdBy,
      modifiedBy: b.modifiedBy || this.modifiedBy,
      isDeleted: b.isDeleted || false
    }));
  }


  // ==================== Attachments ====================
  openAttachmentModal() {
    const modalRef = this.modalService.open(CompanyProfileAttachmentComponent, { centered: true });
    modalRef.componentInstance.attachedFiles = [...this.attachedFiles];

    modalRef.componentInstance.saveAttachment.subscribe(async (updatedFiles: any[]) => {
      this.attachedFiles = await Promise.all(updatedFiles.map(async f => {
        if (f.file) {
          f.fileContent = await this.convertFileToBase64(f.file);
        }
        return f;
      }));
      this.cdr.markForCheck();
    });
  }

  onAttachmentsUpdated(files: any[]) {
    this.attachedFiles = files;
    this.cdr.markForCheck();
  }

  convertFileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!file) return reject('No file provided');
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === 'string') {
          // We only want the base64 part for the backend
          const base64 = result.split(',')[1];
          resolve(base64);
        } else {
          reject('FileReader result is not a string');
        }
      };
      reader.onerror = (error) => reject(error);
    });
  }

  private formatBase64Logo(base64: string): string {
    if (!base64) return '';
    // Check if it already has the data URI prefix
    if (base64.startsWith('data:image')) {
      return base64;
    }
    // Default to png if unknown, but browser often figures it out or we can try a generic one.
    // However, usually we can just assume standard image format.
    return `data:image/png;base64,${base64}`;
  }

  // ==================== Payload Helpers ====================
  getPurchasingDemographicsPayload() {
    return {
      primaryCurrency: this.primaryCurrency,
      vendorType: this.vendorCategory,
      lineOfBusiness: this.lineOfBusiness,
      birthCountry: this.birthCountry,
      employeeResponsible: this.employeeResponsible,
      segment: this.segment,
      speciality: this.speciality,
      chain: this.chain,
      note: this.note
    };
  }

  // ==================== Submit ====================
  // async submitForm() {
  //   if (!this.userId) {
  //     this.toastr.error('Vendor ID missing! Please login again.', 'Error');
  //     this.router.navigate(['/auth/login']);
  //     return;
  //   }

  //   // Convert attachments to base64
  //   this.attachedFiles = await Promise.all(this.attachedFiles.map(async f => {
  //     if (f.file && !f.fileContent) {
  //       f.fileContent = await this.convertFileToBase64(f.file);
  //     }
  //     return f;
  //   });

  //   const vendorCompanyPayload = {
  //     name: this.companyName,
  //     logo: '',
  //     requestStatusId: 1,
  //     procurementCompanyId: [...this.selectedProcurementCompanyIds],
  //     addresses: this.getAddressesForPayload(),
  //     contacts: this.getContactsForPayload(),
  //     bankDetails: this.getBankForPayload(),
  //     purchasingDemographics: this.getPurchasingDemographicsPayload(),
  //     attachments: this.attachedFiles.map(f => ({
  //       fileName: f.fileName,
  //       fileFormat: f.format?.split('/').pop() || f.format || 'unknown',
  //       fileContent: f.fileContent || '',
  //       attachedBy: f.attachedBy,
  //       remarks: f.remarks,
  //       attachedAt: f.attachedAt ? new Date(f.attachedAt).toISOString() : new Date().toISOString()
  //     }),
  //     remarks: this.companyForm?.get('remarks')?.value || this.remarks, // <-- User remarks
  //     createdBy: this.isEditMode ? undefined : this.createdBy,
  //     modifiedBy: this.isEditMode ? this.modifiedBy : undefined
  //   };

  //   // const payload = {
  //   //   vendorCompany: vendorCompanyPayload,
  //   //   SubmitterId: this.userId,
  //   //   procurementCompanyId: [...this.selectedProcurementCompanyIds]
  //   // };

  //   const payload = {
  //     vendorCompany: {
  //       ...vendorCompanyPayload,
  //       procurementCompanyId: [...this.selectedProcurementCompanyIds] // latest IDs
  //     },
  //     SubmitterId: this.userId,
  //     procurementCompanyId: [...this.selectedProcurementCompanyIds] // same here
  //   };


  //   this.isLoading = true;

  //   const apiCall = this.isEditMode
  //     ? this.companyService.updateCompany(this.companyId!, payload)
  //     : this.companyService.registerCompany(payload);

  //   apiCall.subscribe({
  //     next: () => {
  //       this.toastr.success(`Company ${this.isEditMode ? 'Updated' : 'Registered'} Successfully!`);
  //       this.isLoading = false;
  //       this.router.navigate(['/company/company-master']);
  //     },
  //     error: (err) => {
  //       console.error('Error saving company:', err);
  //       this.isLoading = false;
  //       this.toastr.error('Error saving company!');
  //     }
  //   });
  // }


  async submitForm() {
    if (!this.userId) {
      this.toastr.error('Vendor ID missing! Please login again.', 'Error');
      this.router.navigate(['/auth/login']);
      return;
    }

    if (this.isEditMode) {
      this.openRemarksModal();
      return; // Stop here, wait for modal
    }

    // Add mode → direct submit
    this.submitCompanyPayload();
  }


  openRemarksModal() {
    // Reset remarks before opening
    this.remarks = '';

    const modalRef = this.modalService.open(this.remarksModal, { centered: true, size: 'lg' });

    modalRef.result.then(
      (result) => {
        // Modal closed normally
        if (result === 'submit') {
          this.submitCompanyPayload(); // remarks already in this.remarks
        }
      },
      () => {
        // Modal dismissed (e.g., Cancel button or clicking outside)
        this.remarks = ''; // Reset remarks here as well
      }
    );
  }



  submitRemarks(modal: any) {
    if (!this.remarks || this.remarks.trim() === '') {
      this.toastr.error('Please enter remarks before submitting.');
      return;
    }

    // Close modal and trigger submit
    modal.close('submit');
  }


  async submitCompanyPayload() {
    if (!this.userId) {
      this.toastr.error('Vendor ID missing! Please login again.', 'Error');
      this.router.navigate(['/auth/login']);
      return;
    }

    if (
      !this.paymentMethod ||
      !this.paymentTerm ||
      !this.vendorPostingGroup ||
      !this.vatBusinessPostingGroup ||
      !this.generalBusinessPostingGroup
    ) {
      this.toastr.error('Please fill all required accounting fields.');
      return;
    }

    // Check for Duplicate TRN
    if (this.trn && this.trn.length === 15) {
      this.isLoading = true;
      this.spinner.show();

      try {
        const companiesRes = await this.companyService.getCompanyByVendorId(this.userId).toPromise();
        const existingCompanies = Array.isArray(companiesRes) ? companiesRes : companiesRes?.$values || [];

        const isDuplicateTRN = existingCompanies.some((c: any) =>
          c.trn === this.trn && c.id !== this.companyId
        );

        if (isDuplicateTRN) {
          this.toastr.error('This TRN is already registered with another company.', 'Duplicate TRN');
          this.isLoading = false;
          this.spinner.hide();
          return;
        }
      } catch (err) {
        console.error('Error checking duplicate TRN:', err);
        // Continue if API fails, or show error? Let's show error and stop to be safe.
        // this.toastr.warning('Could not verify TRN uniqueness. Please try again.');
        // this.isLoading = false;
        // this.spinner.hide();
        // return;
      }
    }

    // Convert attachments to base64
    this.attachedFiles = await Promise.all(this.attachedFiles.map(async f => {
      if (f.file && !f.fileContent) {
        f.fileContent = await this.convertFileToBase64(f.file);
      }
      return f;
    }));

    // Handle Logo Conversion
    let logoBase64 = '';
    if (this.logoFile) {
      try {
        logoBase64 = await this.convertFileToBase64(this.logoFile);
      } catch (e) {
        console.error('Error converting logo to base64', e);
      }
    } else {
      // If we are in edit mode and no new logo is selected, check for existing logo
      if (this.isEditMode && this.existingLogoUrl) {
        // Extract base64 from data URI
        const commaIndex = this.existingLogoUrl.indexOf(',');
        if (commaIndex > -1) {
          logoBase64 = this.existingLogoUrl.substring(commaIndex + 1);
        } else {
          logoBase64 = this.existingLogoUrl;
        }
      } else {
        logoBase64 = '';
      }
    }

    const vendorCompanyPayload = {
      name: this.companyName,
      websiteUrl: this.websiteUrl,
      TRN: this.trn, // Include TRN in payload
      paymentMethod: this.resolveLookupDesc(this.paymentMethod, this.paymentMethodOptions),
      paymentTerm: this.resolveLookupDesc(this.paymentTerm, this.paymentTermOptions),
      vendorPostingGroup: this.resolveLookupDesc(this.vendorPostingGroup, this.vendorPostingGroupOptions),
      vatBusinessPostingGroup: this.resolveLookupDesc(this.vatBusinessPostingGroup, this.vatBusinessPostingGroupOptions),
      generalBusinessPostingGroup: this.resolveLookupDesc(this.generalBusinessPostingGroup, this.generalBusinessPostingGroupOptions),
      logo: logoBase64,
      requestStatusId: 1,

      // procurementCompanyId: [...this.selectedProcurementCompanyIds], // REMOVED
      addresses: this.getAddressesForPayload(),
      contacts: this.getContactsForPayload(),
      bankDetails: this.getBankForPayload(),
      purchasingDemographics: this.getPurchasingDemographicsPayload(),
      categoryIds: this.selectedCategoryIds || [],
      attachments: this.attachedFiles.map(f => ({
        fileName: f.fileName,
        fileFormat: f.format?.split('/').pop() || f.format || 'unknown',
        fileContent: f.fileContent || '',
        attachedBy: f.attachedBy || this.createdBy,
        remarks: f.remarks,
        attachedAt: f.attachedAt ? new Date(f.attachedAt).toISOString() : new Date().toISOString()
      })),
      // remarks: this.companyForm?.get('remarks')?.value || this.remarks,
      createdBy: this.isEditMode ? undefined : this.createdBy,
      modifiedBy: this.isEditMode ? this.modifiedBy : undefined
    };

    // const payload = {
    //   vendorCompany: {
    //     ...vendorCompanyPayload,
    //     procurementCompanyId: [...this.selectedProcurementCompanyIds]
    //   },
    //   SubmitterId: this.userId,
    //   procurementCompanyId: [...this.selectedProcurementCompanyIds]
    // };

    const payload = {
      vendorCompany: {
        ...vendorCompanyPayload,
        // procurementCompanyId: [...this.selectedProcurementCompanyIds] // REMOVED
      },
      SubmitterId: this.userId,
      categoryIds: this.selectedCategoryIds || [],
      // procurementCompanyId: [...this.selectedProcurementCompanyIds], // REMOVED
      // VendorEntityAssociationId: this.selectedVendorEntityAssociationId , // REMOVED
      remarks: this.isEditMode ? this.remarks : (this.companyForm?.get('remarks')?.value || this.remarks),
      // <-- ADD
    };


    this.isLoading = true;
    this.spinner.show();

    const apiCall = this.isEditMode
      ? this.companyService.updateCompany(this.companyId, payload)
      : this.companyService.registerCompany(payload);

    apiCall
      .pipe(finalize(() => {
        this.isLoading = false;
        this.spinner.hide();
      }))
      .subscribe({
        next: () => {
          this.toastr.success(`Company ${this.isEditMode ? 'Updated' : 'Registered'} Successfully!`);
          this.router.navigate(['/company/company-list']);
        },
        error: () => {
          this.toastr.error('Error saving company!');
        }
      });
  }

  onLogoFileSelect(file: File | null) {
    if (!file) return;

    // size check 2MB
    if (file.size > 2 * 1024 * 1024) {
      this.toastr.error('Max 2MB allowed', 'File Size Limit');
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.toastr.error('Please upload an image file (PNG/JPG)', 'Invalid File Type');
      return;
    }

    this.logoFile = file;

    // preview
    if (this.logoPreviewUrl) URL.revokeObjectURL(this.logoPreviewUrl);
    this.logoPreviewUrl = URL.createObjectURL(file);
  }

  onLogoSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;

    // allow selecting same file again
    input.value = '';
    this.onLogoFileSelect(file);
  }

  onLogoDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingLogo = false;
    if (this.isReadOnly) return;

    const file = event.dataTransfer?.files?.[0] || null;
    this.onLogoFileSelect(file);
  }

  onLogoDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.isReadOnly) {
      this.isDraggingLogo = true;
    }
  }

  onLogoDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingLogo = false;
  }

  removeLogo() {
    this.logoFile = null;

    if (this.logoPreviewUrl) {
      URL.revokeObjectURL(this.logoPreviewUrl);
    }

    this.logoPreviewUrl = null;
    this.existingLogoUrl = null; // remove existing too (if you want)
  }

  goBack() {
    this.router.navigate(['/company/company-list']);
  }

  addBank(): void {
    if (this.bankForm.valid) {
      const newBank = this.bankForm.value;

      // Check for duplicates (IBAN or Account Number)
      const isDuplicate = this.bankList.some((b, i) =>
        (b.iban === newBank.iban || b.accountNumber === newBank.accountNumber) && i !== this.editingBankIndex
      );

      if (isDuplicate) {
        this.toastr.error('A bank card with the same IBAN or Account Number already exists.', 'Duplicate Detected');
        return;
      }

      if (this.editingBankIndex === null) {
        // ADD NEW
        this.bankList = [...this.bankList, newBank];
      } else {
        // EDIT EXISTING
        this.bankList = this.bankList.map((b, i) =>
          i === this.editingBankIndex ? { ...newBank } : b
        );

        // reset edit state
        this.editingBankIndex = null;
      }

      console.log('Bank List:', this.bankList);
      this.bankForm.reset();
    } else {
      console.warn('Please fill in all required fields.');
      this.bankForm.markAllAsTouched();
    }
  }

  removeBank(index: number) {
    // if deleting the row currently being edited, reset form + state
    if (this.editingBankIndex === index) {
      this.editingBankIndex = null;
      this.bankForm.reset();
    }

    this.bankList.splice(index, 1);
    this.closeBankPopup();
  }

  editBank(index: number): void {
    this.editingBankIndex = index;
    this.bankForm.patchValue(this.bankList[index]);
  }



}
