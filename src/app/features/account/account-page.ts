import { Component } from '@angular/core';
import { PasswordForm } from './password-form';

@Component({
  selector: 'app-account-page',
  imports: [PasswordForm],
  templateUrl: './account-page.html',
  styleUrl: './account-page.scss',
})
export class AccountPage {}
