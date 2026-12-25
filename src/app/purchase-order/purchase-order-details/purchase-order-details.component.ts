import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GrnDetailsComponent } from 'app/purchase-order/purchase-order-details/grn-details/grn-details.component';
import { InvoiceComponent } from 'app/purchase-order/purchase-order-details/invoice/invoice.component';
import { ReturnDetailsComponent } from 'app/purchase-order/purchase-order-details/return-details/return-details.component';
import { ShipmentDetailsComponent } from 'app/purchase-order/purchase-order-details/shipment-details/shipment-details.component';
import { AddShipmentLine } from 'app/purchase-order/purchase-order-details/add-shipment-modal/add-shipment-modal.component';
import { PurchaseOrderService, SalesOrderDetails } from 'app/shared/services/purchase-order.service';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-vendor-purchase-order-details',
  templateUrl: './purchase-order-details.component.html',
  styleUrls: ['./purchase-order-details.component.scss'],
  standalone: false
})
export class PurchaseOrderDetailsComponent implements OnInit {
  @ViewChild('detailModal') detailModal!: TemplateRef<any>;
  @ViewChild('shipmentDetailComp') shipmentDetailComp?: ShipmentDetailsComponent;
  @ViewChild('grnDetailComp') grnDetailComp?: GrnDetailsComponent;
  @ViewChild('invoiceDetailComp') invoiceDetailComp?: InvoiceComponent;
  @ViewChild('returnDetailComp') returnDetailComp?: ReturnDetailsComponent;
  poDetails: any;
  salesOrders: SalesOrderDetails[] = [];
  salesLoading = false;
  salesError = false;
  salesItemsExpanded = true;
  rejectionReason = '';
  rejecting = false;
  loading = true;
  poId!: number;
  itemsExpanded: boolean = true;
  selectedTab: any = 'po-details';
  get shipmentTabItems(): SalesOrderDetails['items'] {
    return this.salesOrders[0]?.items ?? [];
  }

  get canAddShipment(): boolean {
    return !this.salesLoading && !this.salesError && this.shipmentTabItems.some(item => this.remainingQty(item) > 0);
  }
  grnList: any[] = [];
  invoiceList: { id: number; readyForPosting: boolean }[] = [];
  selectedInvoiceId?: number;
  postingInvoice = false;
  returnsList: any[] = [];
  selectedShipmentId?: number;
  selectedGrnId?: number;
  selectedInvoicePoId?: number;
  selectedReturnId?: number;
  modalTitle = '';
  modalRef?: NgbModalRef;
  grnLoaded = false;
  invoiceLoaded = false;
  returnsLoaded = false;
  modalShipmentReady = false;
  modalShipmentIsEdit = false;
  modalShipmentReadyForPosting = false;
  modalInvoiceReady = false;
  modalInvoiceIsEdit = false;
  modalGrnReady = false;
  modalReturnReady = false;
  requestingInvoice = false;

  constructor(
    private route: ActivatedRoute,
    private purchaseOrderService: PurchaseOrderService,
    private toastr: ToastrService,
    private router: Router,
    public cdr: ChangeDetectorRef,
    private spinner: NgxSpinnerService,
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
    this.poId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadPurchaseOrder();
  }

  loadPurchaseOrder() {
    this.loading = true;
    this.spinner.show();
    this.purchaseOrderService.getPurchaseOrderById(this.poId).subscribe({
      next: (res) => {
        this.poDetails = res;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: () => {
        this.spinner.hide();
        this.loading = false;
      }
    });
  }


  goBacktoPOList() {
    this.router.navigate(['/purchase-order/purchase-order-list']);
  }

  toggleItems(isSales = false) {
    if (isSales) {
      this.salesItemsExpanded = !this.salesItemsExpanded;
    } else {
      this.itemsExpanded = !this.itemsExpanded;
    }
  }

  loadSalesOrders() {
    if (!this.poDetails?.purchaseOrderNo || this.salesLoading) return;

    this.salesLoading = true;
    this.salesError = false;
    this.salesOrders = [];
    this.purchaseOrderService.getSalesOrdersByPurchaseOrderNumber(this.poDetails.purchaseOrderNo, this.poId)
      .pipe(finalize(() => {
        this.salesLoading = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: orders => {
          if (Array.isArray(orders)) this.salesOrders = orders;
          else this.salesError = true;
        },
        error: () => this.salesError = true
      });
  }

  goToShipment() {
    this.router.navigate(['shipment'], { relativeTo: this.route, skipLocationChange: true });
  }
  goBack() {
    this.router.navigate(['/purchase-order/purchase-order-list']);
  }

  selectTab(tab: any) {
    this.selectedTab = tab;
    if (tab === 'sales-orders' || tab === 'shipment-details') this.loadSalesOrders();
    this.cdr.detectChanges();

    if (tab === 'grn-details' && !this.grnLoaded) {
      this.loadGrnList();
    }

    if (tab === 'invoice-details' && !this.invoiceLoaded) {
      this.loadInvoiceList();
    }

    if (tab === 'returns-details' && !this.returnsLoaded) {
      this.loadReturnsList();
    }
  }

  loadGrnList() {
    this.loading = true;
    this.spinner.show();
    this.purchaseOrderService.getAllGoodsReceiptNotes(this.poId).subscribe({
      next: (res) => {
        this.grnList = this.extractRows(res);
        this.grnLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: () => {
        this.grnList = [];
        this.grnLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      }
    });
  }

  loadInvoiceList() {
    this.selectedInvoiceId = undefined;
    this.loading = true;
    this.spinner.show();
    this.purchaseOrderService.getAllPoInvoices(this.poId, 1, 200).subscribe({
      next: (res) => {
        const rows = this.extractRows(res);
        this.invoiceList = rows;
        this.invoiceLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: () => {
        this.invoiceList = [];
        this.invoiceLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      }
    });
  }

  loadReturnsList() {
    this.loading = true;
    this.spinner.show();
    this.purchaseOrderService.getPurchaseReturnsByPurchaseOrderId(this.poId).subscribe({
      next: (res) => {
        this.returnsList = this.extractRows(res);
        this.returnsLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: () => {
        this.returnsList = [];
        this.returnsLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      }
    });
  }

  openShipmentDetail(row: any) {
    this.selectedShipmentId = row.id;
    this.selectedGrnId = undefined;
    this.selectedInvoicePoId = undefined;
    this.selectedReturnId = undefined;
    this.modalShipmentReady = false;
    this.modalShipmentIsEdit = false;
    this.modalShipmentReadyForPosting = false;
    this.modalTitle = 'Shipment Detail';
    this.modalRef = this.modalService.open(this.detailModal, { size: 'xl', centered: true, scrollable: true });
  }

  openGrnDetail(row: any) {
    this.selectedGrnId = row.id;
    this.selectedShipmentId = undefined;
    this.selectedInvoicePoId = undefined;
    this.selectedReturnId = undefined;
    this.modalGrnReady = false;
    this.modalTitle = 'Goods Receipt Note';
    this.modalRef = this.modalService.open(this.detailModal, { size: 'xl', centered: true, scrollable: true });
  }

  openInvoiceDetail(row: any) {
    this.selectedInvoicePoId = Number(row.purchaseOrderId);
    this.selectedShipmentId = undefined;
    this.selectedGrnId = undefined;
    this.selectedReturnId = undefined;
    this.modalInvoiceReady = false;
    this.modalInvoiceIsEdit = false;
    this.modalTitle = 'Invoice Detail';
    this.modalRef = this.modalService.open(this.detailModal, { size: 'xl', centered: true, scrollable: true });
  }

  openReturnDetail(row: any) {
    this.selectedReturnId = row.id;
    this.selectedShipmentId = undefined;
    this.selectedGrnId = undefined;
    this.selectedInvoicePoId = undefined;
    this.selectedPoLineId = undefined;
    this.modalReturnReady = false;
    this.modalTitle = 'Purchase Return Details';
    this.modalRef = this.modalService.open(this.detailModal, { size: 'xl', centered: true, scrollable: true });
  }

  onReturnStateChange(event: { ready: boolean }) {
    this.modalReturnReady = event.ready;
    this.cdr.detectChanges();
  }

  closeModal() {
    this.modalRef?.close();
  }

  saveShipmentFromModal() {
    this.shipmentDetailComp?.save();
  }

  cancelShipmentFromModal() {
    this.shipmentDetailComp?.deleteShipment();
  }

  downloadInvoiceFromModal() {
    this.invoiceDetailComp?.downloadInvoice();
  }

  requestInvoiceFromGrn() {
    this.closeModal();
    this.selectTab('invoice-details');
  }

  get canPostInvoice(): boolean {
    return !this.postingInvoice && this.invoiceList.some(
      row => row.id === this.selectedInvoiceId && row.readyForPosting === false
    );
  }

  postInvoice() {
    const invoiceId = this.selectedInvoiceId;
    if (!invoiceId || !this.canPostInvoice) return;

    this.postingInvoice = true;
    this.purchaseOrderService.postInvoice(invoiceId).pipe(
      finalize(() => {
        this.postingInvoice = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: result => {
        if (result?.isSuccess === false) return;
        this.invoiceList = this.invoiceList.map(row =>
          row.id === invoiceId ? { ...row, readyForPosting: true } : row
        );
      },
      error: () => { /* The response interceptor displays the error. */ }
    });
  }

  requestInvoice() {
    if (!this.poId || this.requestingInvoice) {
      return;
    }

    this.requestingInvoice = true;
    this.purchaseOrderService.requestInvoice(this.poId).subscribe({
      next: (res) => {
        this.requestingInvoice = false;
        if (res && typeof res === 'object' && res.isSuccess === false) {
          return;
        }
      },
      error: () => {
        this.requestingInvoice = false;
      }
    });
  }

  requestForPayment() {
    this.purchaseOrderService.requestForPayment(this.poId).subscribe({
      next: () => {
        this.toastr.success('Payment request sent successfully');
      },
      error: () => {
        this.toastr.error('Failed to send payment request');
      }
    });
  }



  onShipmentStateChange(event: { ready: boolean; isEdit: boolean; readyForPosting: boolean }) {
    this.modalShipmentReady = event.ready;
    this.modalShipmentIsEdit = event.isEdit;
    this.modalShipmentReadyForPosting = event.readyForPosting;
    this.cdr.detectChanges();
  }

  onGrnStateChange(event: { ready: boolean }) {
    this.modalGrnReady = event.ready;
    this.cdr.detectChanges();
  }

  onInvoiceStateChange(event: { ready: boolean; isEdit: boolean }) {
    this.modalInvoiceReady = event.ready;
    this.modalInvoiceIsEdit = event.isEdit;
    this.cdr.detectChanges();
  }

  // --- Shipment Lines Modal Logic ---
  @ViewChild('addShipmentModal') addShipmentModal!: TemplateRef<any>;
  selectedPoLineId?: number;
  selectedOrderedQty = 0;
  selectedItemName = '';
  modalShipmentLinesReady = false;
  addShipmentLines: AddShipmentLine[] = [];

  remainingQty(item: any): number {
    const ordered = Number(item?.quantity ?? item?.orderedQuantity ?? item?.qty ?? 0);
    const shipped = Number(item?.shippedQuantity ?? 0);
    const remaining = ordered - shipped;
    return remaining > 0.0000001 ? remaining : 0;
  }

  openShipmentLineDetail(row: any) {
    this.selectedPoLineId = row.purchaseOrderLineId;
    this.selectedOrderedQty = row.quantity ?? row.orderedQuantity ?? row.qty ?? 0;
    this.selectedItemName = row.itemName ?? row.item ?? '-';

    this.selectedShipmentId = undefined;
    this.selectedGrnId = undefined;
    this.selectedInvoicePoId = undefined;
    this.selectedReturnId = undefined;

    this.modalShipmentLinesReady = false;
    this.modalTitle = `Shipment details for ${this.salesOrders[0].salesOrderNumber}`;
    this.modalRef = this.modalService.open(this.detailModal, { size: 'lg', centered: true, scrollable: true });
  }

  openAddShipment() {
    if (!this.canAddShipment) return;
    this.addShipmentLines = this.shipmentTabItems
      .filter((item: any) => this.remainingQty(item) > 0)
      .map((item: any) => ({
        purchaseOrderLineId: item.purchaseOrderLineId,
        itemName: item.itemName ?? item.item ?? '-',
        orderedQty: Number(item.quantity ?? item.orderedQuantity ?? item.qty ?? 0),
        shippedQty: Number(item.shippedQuantity ?? 0),
        remainingQty: this.remainingQty(item)
      }));
    this.selectedPoLineId = undefined;
    this.selectedShipmentId = undefined;
    this.selectedGrnId = undefined;
    this.selectedInvoicePoId = undefined;
    this.selectedReturnId = undefined;
    this.modalTitle = `Add shipment for ${this.salesOrders[0].salesOrderNumber}`;
    this.modalRef = this.modalService.open(this.addShipmentModal, { size: 'xl', centered: true, scrollable: true });
  }

  onShipmentLinesStateChange(event: { ready: boolean }) {
    this.modalShipmentLinesReady = event.ready;
    this.cdr.detectChanges();
  }

  onAddShipmentSaved() {
    this.closeModal();
    this.loadSalesOrders();
  }
  // ----------------------------------

  mapStatusKey(status: any): string {
    const s = (status ?? '').toString().trim().toLowerCase();

    if (s === 'completed' || s === 'successful' || s === 'accepted' || s === 'paid' || s === 'closed') {
      return 'status-pill--completed';
    }

    if (s === 'rejected') {
      return 'status-pill--rejected';
    }

    if (s === 'pending for payment' || s === 'pending' || s === 'on hold' || s === 'delivered' || s === 'in process') {
      return 'status-pill--inprogress';
    }

    if (s === 'approved for payment' || s === 'approved' || s === 'new' || s === 'open') {
      return 'status-pill--new';
    }

    return 'status-pill--default';
  }

  private extractRows(res: any): any[] {
    if (Array.isArray(res)) {
      return res;
    }

    if (Array.isArray(res?.value)) {
      return res.value;
    }

    return res?.value?.result || res?.result || res?.items || res?.data?.items || res?.value?.items || [];
  }

  openRejectionModal(template: TemplateRef<any>): void {
    this.rejectionReason = '';
    this.modalService.open(template, {
      centered: true,
      ariaLabelledBy: 'reject-po-title',
      beforeDismiss: () => !this.rejecting
    });
  }

  submitRejection(modal: NgbModalRef): void {
    const reason = this.rejectionReason.trim();
    if (!this.poId || !reason || this.rejecting) return;

    this.rejecting = true;
    this.purchaseOrderService.rejectPurchaseOrder(this.poId, reason)
      .pipe(finalize(() => this.rejecting = false))
      .subscribe({
        next: result => {
          if (result?.isSuccess === false) return;
          modal.close();
          this.loadPurchaseOrder();
        },
        error: () => this.toastr.error('Failed to reject purchase order.')
      });
  }
}
