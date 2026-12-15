import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-company-profile-contact-modal',
  templateUrl: './company-profile-contact-modal.component.html',
  styleUrls: ['./company-profile-contact-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CompanyProfileContactModalComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
