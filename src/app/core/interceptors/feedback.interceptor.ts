import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { MessageService, ConfirmationService } from 'primeng/api';
import { tap } from 'rxjs';
import { applyApiError } from '../../shared/models/api-error';
@Injectable({providedIn:'root'})
export class FeedbackService {
 private readonly messages=inject(MessageService); private readonly confirmations=inject(ConfirmationService); private recent='';private at=0;
 show(severity:'success'|'error'|'warn'|'info',detail:string){const key=severity+detail;if(this.recent===key&&Date.now()-this.at<1500)return;this.recent=key;this.at=Date.now();this.messages.add({severity,summary:severity==='success'?'انجام شد':severity==='error'?'خطا':severity==='warn'?'توجه':'اطلاع',detail,life:severity==='error'?7000:4000});}
 confirm(message:string,accept:()=>void){this.confirmations.confirm({header:'تأیید عملیات',message,icon:'pi pi-exclamation-triangle',acceptLabel:'تأیید',rejectLabel:'انصراف',accept,rejectButtonProps:{outlined:true,severity:'secondary'}});}
}
export const feedbackInterceptor:HttpInterceptorFn=(request,next)=>{
 const feedback=inject(FeedbackService);if(!request.url.startsWith('/api/'))return next(request);
 const mutation=!['GET','HEAD','OPTIONS'].includes(request.method);
 return next(request).pipe(tap({next:event=>{if(event instanceof HttpResponse&&mutation)feedback.show('success',request.url.includes('/auth/login')?'با موفقیت وارد شدید.':request.url.includes('/auth/logout')?'از حساب خارج شدید.':'عملیات با موفقیت انجام شد.');},error:err=>{if(err.status!==401||request.url.includes('/auth/login'))feedback.show('error',applyApiError(err));}}));
};
