import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GrnDetailsComponent } from 'app/purchase-order/purchase-order-details/grn-details/grn-details.component';
import { InvoiceComponent } from 'app/purchase-order/purchase-order-details/invoice/invoice.component';
import { ReturnDetailsComponent } from 'app/purchase-order/purchase-order-details/return-details/return-details.component';
import { ShipmentDetailsComponent } from 'app/purchase-order/purchase-order-details/shipment-details/shipment-details.component';
import { AddShipmentLine } from 'app/purchase-order/purchase-order-details/add-shipment-modal/add-shipment-modal.component';
import { PurchaseOrderService } from 'app/shared/services/purchase-order.service';
import { ShipmentService } from 'app/shared/services/shipment.service';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs/operators';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-vendor-purchase-order-details',
  templateUrl: './purchase-order-details.component.html',
  styleUrls: ['./purchase-order-details.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PurchaseOrderDetailsComponent implements OnInit {
  @ViewChild('detailModal') detailModal!: TemplateRef<any>;
  @ViewChild('shipmentDetailComp') shipmentDetailComp?: ShipmentDetailsComponent;
  @ViewChild('grnDetailComp') grnDetailComp?: GrnDetailsComponent;
  @ViewChild('invoiceDetailComp') invoiceDetailComp?: InvoiceComponent;
  @ViewChild('returnDetailComp') returnDetailComp?: ReturnDetailsComponent;
  poDetails: any;
  loading = true;
  poId!: number;
  itemsExpanded: boolean = true;
  selectedTab: any = 'po-details';
  shipments: any[] = [];
  shipmentTabItems: any[] = [];
  grnList: any[] = [];
  invoiceList: any[] = [];
  returnsList: any[] = [];
  selectedShipmentId?: number;
  selectedGrnId?: number;
  selectedInvoicePoId?: number;
  selectedReturnId?: number;
  modalTitle = '';
  modalRef?: NgbModalRef;
  shipmentLoaded = false;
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
    private shipmentService: ShipmentService,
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
        this.refreshShipmentTabItems();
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

  toggleItems() {
    this.itemsExpanded = !this.itemsExpanded;
  }

  goToShipment() {
    this.router.navigate(['shipment'], { relativeTo: this.route, skipLocationChange: true });
  }
  goBack() {
    this.router.navigate(['/purchase-order/purchase-order-list']);
  }

  selectTab(tab: any) {
    this.selectedTab = tab;
    this.cdr.detectChanges();

    if (tab === 'shipment-details' && !this.shipmentLoaded) {
      //this.loadShipments();
    }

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

  loadShipments() {
    this.loading = true;
    this.spinner.show();
    this.shipmentService.getAllShipmentDetailByPurchaseOrder(this.poId).subscribe({
      next: (res) => {
        this.shipments = this.extractRows(res);
        this.shipmentLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: () => {
        this.shipments = [];
        this.shipmentLoaded = true;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      }
    });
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

  refreshShipmentTabItems(): void {
    this.shipmentTabItems = this.poDetails?.items ?? [];
  }

  remainingQty(item: any): number {
    const ordered = Number(item?.quantity ?? item?.orderedQuantity ?? item?.qty ?? 0);
    const shipped = Number(item?.shippedQuantity ?? 0);
    const remaining = ordered - shipped;
    return remaining > 0.0000001 ? remaining : 0;
  }

  openShipmentLineDetail(row: any) {
    this.selectedPoLineId = row.id || row.purchaseOrderLineId;
    this.selectedOrderedQty = row.quantity ?? row.orderedQuantity ?? row.qty ?? 0;
    this.selectedItemName = row.itemName ?? row.item ?? '-';

    this.selectedShipmentId = undefined;
    this.selectedGrnId = undefined;
    this.selectedInvoicePoId = undefined;
    this.selectedReturnId = undefined;

    this.modalShipmentLinesReady = false;
    this.modalTitle = 'Shipment Details';
    this.modalRef = this.modalService.open(this.detailModal, { size: 'lg', centered: true, scrollable: true });
  }

  openAddShipment() {
    this.addShipmentLines = this.shipmentTabItems
      .filter((item: any) => this.remainingQty(item) > 0)
      .map((item: any) => ({
        purchaseOrderLineId: Number(item.purchaseOrderLineId || item.id),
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
    this.modalTitle = 'Add new Shipment';
    this.modalRef = this.modalService.open(this.addShipmentModal, { size: 'xl', centered: true, scrollable: true });
  }

  onShipmentLinesStateChange(event: { ready: boolean }) {
    this.modalShipmentLinesReady = event.ready;
    this.cdr.detectChanges();
  }

  onAddShipmentSaved() {
    this.closeModal();
    this.loadPurchaseOrder();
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

  rejectPurchaseOrder() {
    if (!this.poId) {
      return;
    }

    Swal.fire({
      title: 'Reject Purchase Order?',
      text: 'This action cannot be undone!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Reject',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6'
    }).then((result) => {
      if (result.isConfirmed) {
        this.loading = true;
        this.spinner.show();
        this.purchaseOrderService.rejectPurchaseOrder(this.poId)
          .pipe(finalize(() => { this.spinner.hide(); }))
          .subscribe({
            next: () => {
              this.loadPurchaseOrder();
            },
            error: () => {
              this.loading = false;
              this.toastr.error('Failed to reject Purchase Order');
            }
          });
      }
    });
  }
}