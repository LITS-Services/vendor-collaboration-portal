import { Component, ChangeDetectionStrategy } from '@angular/core';
import * as swalFunctions from '../../../shared/data/sweet-alerts';


@Component({
    selector: 'app-sweet-alerts',
    templateUrl: './sweet-alerts.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./sweet-alerts.component.scss'],


})

export class SweetAlertsComponent  {
  swal =  swalFunctions;
}
