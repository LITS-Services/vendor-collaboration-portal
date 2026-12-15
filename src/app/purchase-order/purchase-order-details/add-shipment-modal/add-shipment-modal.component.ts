import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { ShipmentService } from 'app/shared/services/shipment.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import Swal from 'sweetalert2';

export interface AddShipmentLine {
  purchaseOrderLineId: number;
  itemName: string;
  orderedQty: number;
  shippedQty: number;
  remainingQty: number;
}

@Component({
  selector: 'app-add-shipment-modal',
  templateUrl: './add-shipment-modal.component.html',
  styleUrls: ['./add-shipment-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AddShipmentModalComponent implements OnInit {
  @Input() lines: AddShipmentLine[] = [];
  @Output() stateChange = new EventEmitter<{ ready: boolean }>();
  @Output() saved = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  form!: FormGroup;
  itemsForm!: FormArray;
  loading = false;
  canSave = false;

  constructor(
    private fb: FormBuilder,
    private shipmentService: ShipmentService,
    private toastr: ToastrService,
    private spinner: NgxSpinnerService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      items: this.fb.array((this.lines ?? []).map(line => this.createRow(line)))
    });
    this.itemsForm = this.form.get('items') as FormArray;
    this.itemsForm.valueChanges.subscribe(() => this.refreshState());
    this.refreshState();
  }

  quantityError(row: AbstractControl): string | null {
    const state = this.rowState(row);
    if (state === 'partial' && this.isBlank(row.get('quantity')?.value)) {
      return 'Quantity is required';
    }
    if (state === 'invalid') {
      const qty = Number(row.get('quantity')?.value);
      const remaining = Number(row.get('remainingQty')?.value ?? 0);
      if (!Number.isFinite(qty) || qty <= 0) {
        return 'Quantity must be greater than zero';
      }
      if (qty > remaining) {
        return `Cannot exceed remaining quantity (${remaining})`;
      }
    }
    return null;
  }

  dateError(row: AbstractControl): string | null {
    return this.rowState(row) === 'partial' && this.isBlank(row.get('shipmentDate')?.value)
      ? 'Shipment date is required'
      : null;
  }

  canSaveShipment(): boolean {
    if (this.loading || !this.itemsForm) {
      return false;
    }

    let completeRows = 0;
    for (const row of this.itemsForm.controls) {
      const state = this.rowState(row);
      if (state === 'partial' || state === 'invalid') {
        return false;
      }
      if (state === 'complete') {
        completeRows++;
      }
    }

    return completeRows > 0;
  }

  save(): void {
    if (!this.canSaveShipment()) {
      this.itemsForm.controls.forEach(ctrl => ctrl.markAllAsTouched());
      this.toastr.warning('Enter both quantity and shipment date for each line you want to ship.');
      return;
    }

    const linesPayload = this.itemsForm.controls
      .filter(ctrl => this.rowState(ctrl) === 'complete')
      .map(ctrl => ({
        id: 0,
        purchaseOrderLineId: Number(ctrl.get('purchaseOrderLineId')?.value),
        quantity: Number(ctrl.get('quantity')?.value),
        shipmentDate: this.toApiDate(ctrl.get('shipmentDate')?.value)
      }));

    if (linesPayload.length === 0) {
      this.toastr.warning('Enter a quantity for at least one purchase order line.');
      return;
    }

    Swal.fire({
      title: 'Confirm Shipment',
      text: 'Are you sure you want to save this shipment?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, continue',
      cancelButtonText: 'Cancel'
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.loading = true;
      this.spinner.show();
      this.shipmentService.saveShipmentLines({ lines: linesPayload }).subscribe({
        next: (res) => {
          this.loading = false;
          this.spinner.hide();
          if (res && typeof res === 'object' && res.isSuccess === false) {
            return;
          }
          this.saved.emit();
        },
        error: () => {
          this.loading = false;
          this.spinner.hide();
        }
      });
    });
  }

  private createRow(line: AddShipmentLine): FormGroup {
    return this.fb.group({
      purchaseOrderLineId: [line.purchaseOrderLineId],
      itemName: [line.itemName],
      orderedQty: [line.orderedQty],
      shippedQty: [line.shippedQty],
      remainingQty: [line.remainingQty],
      quantity: [null],
      shipmentDate: [null]
    });
  }

  private rowState(row: AbstractControl): 'empty' | 'partial' | 'invalid' | 'complete' {
    const quantity = row.get('quantity')?.value;
    const shipmentDate = row.get('shipmentDate')?.value;
    const quantityBlank = this.isBlank(quantity);
    const dateBlank = this.isBlank(shipmentDate);

    if (quantityBlank && dateBlank) {
      return 'empty';
    }
    if (quantityBlank || dateBlank) {
      return 'partial';
    }

    const qty = Number(quantity);
    const remaining = Number(row.get('remainingQty')?.value ?? 0);
    if (!Number.isFinite(qty) || qty <= 0 || qty > remaining) {
      return 'invalid';
    }

    return 'complete';
  }

  private isBlank(value: unknown): boolean {
    return value === null || value === undefined || String(value).trim() === '';
  }

  private refreshState(): void {
    this.canSave = this.canSaveShipment();
    this.stateChange.emit({ ready: this.canSave });
  }

  private toApiDate(value: string | Date | null | undefined): string | null {
    if (!value) {
      return null;
    }
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
}
