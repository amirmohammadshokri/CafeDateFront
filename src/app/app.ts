import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
@Component({ selector: 'app-root', imports: [RouterOutlet, ToastModule, ConfirmDialogModule], template: '<p-toast position="top-left" /><p-confirmdialog /><router-outlet />' })
export class App {}
