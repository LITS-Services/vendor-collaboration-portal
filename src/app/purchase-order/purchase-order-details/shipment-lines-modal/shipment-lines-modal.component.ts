import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { ShipmentService } from 'app/shared/services/shipment.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-shipment-lines-modal',
  templateUrl: './shipment-lines-modal.component.html',
  styleUrls: ['./shipment-lines-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ShipmentLinesModalComponent implements OnInit {
  @Input() poLineId!: number;
  @Input() itemName!: string;
  @Input() orderedQty!: number;
  @Output() stateChange = new EventEmitter<{ ready: boolean }>();

  form!: FormGroup;
  itemsForm!: FormArray;
  loading = true;
  totalShipped = 0;

  constructor(
    private fb: FormBuilder,
    private shipmentService: ShipmentService,
    private toastr: ToastrService,
    private spinner: NgxSpinnerService
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      items: this.fb.array([])
    });

    this.itemsForm = this.form.get('items') as FormArray;
    this.loadShipmentLines();
  }

  loadShipmentLines() {
    this.loading = true;
    this.spinner.show();
    this.shipmentService.getShipmentLinesByPoLineId(this.poLineId).subscribe({
      next: (res) => {
        const data = res?.value || res;
        this.itemsForm.clear();
        this.totalShipped = 0;

        if (data && data.length > 0) {
          data.forEach((line: any) => {
            const quantity = Number(line.quantity) || 0;
            this.totalShipped += quantity;
            this.itemsForm.push(this.fb.group({
              id: [{ value: line.id, disabled: true }],
              quantity: [{ value: quantity, disabled: true }],
              shipmentDate: [{ value: this.toDateInputValue(line.shipmentDate), disabled: true }]
            }));
          });
        }

        this.spinner.hide();
        this.loading = false;
        this.stateChange.emit({ ready: true });
      },
      error: () => {
        this.spinner.hide();
        this.loading = false;
        this.stateChange.emit({ ready: true });
        this.toastr.error('Failed to load shipment lines');
      }
    });
  }

  private toDateInputValue(dateStr: string | null | undefined): string | null {
    return dateStr ? dateStr.split('T')[0] : null;
  }
}
