import { Component, forwardRef, input, output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
@Component({
 selector: 'app-persian-time-field',
 providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PersianTimeField), multi: true}],
 template: `<div class="time-fields" dir="rtl">
 <label>ساعت<select [id]="inputId()" [value]="hour" [disabled]="disabled || readOnly()" (change)="changeHour($any($event.target).value)" (blur)="touched()"><option value="">—</option>@for(n of hours; track n){<option [value]="n">{{ label(n) }}</option>}</select></label>
 <label>دقیقه<select [value]="minute" [disabled]="disabled || readOnly()" (change)="changeMinute($any($event.target).value)" (blur)="touched()"><option value="">—</option>@for(n of minutes; track n){<option [value]="n">{{ label(n) }}</option>}</select></label>
 <small>۲۴ ساعته · به وقت تهران</small></div>`,
 styles: [`.time-fields{display:flex;align-items:end;gap:.6rem;flex-wrap:wrap}label{display:grid;gap:.3rem}select{min-width:76px;padding:.5rem;border:1px solid var(--border);border-radius:8px;color:var(--ink);background:var(--surface)}small{color:var(--muted);font-size:.75rem}`],
})
export class PersianTimeField implements ControlValueAccessor {
 readonly inputId=input(''); readonly readOnly=input(false); readonly timeValue=input(''); readonly timeValueChange=output<string>();
 readonly hours=Array.from({length:24},(_,i)=>i.toString().padStart(2,'0'));readonly minutes=Array.from({length:60},(_,i)=>i.toString().padStart(2,'0'));
 hour='';minute='';disabled=false;
 private changed:(value:string)=>void=()=>{};touched:()=>void=()=>{};
 ngOnChanges(){if(this.timeValue())this.writeValue(this.timeValue());}
 label(n:string){return n.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);}
 writeValue(value:unknown){const text=typeof value==='string'?value:'';this.hour=text.slice(0,2);this.minute=text.slice(3,5);}
 registerOnChange(fn:(value:string)=>void){this.changed=fn;}registerOnTouched(fn:()=>void){this.touched=fn;}setDisabledState(value:boolean){this.disabled=value;}
 changeHour(value:string){this.hour=value;if(!this.minute)this.minute='00';this.publish();}changeMinute(value:string){this.minute=value;this.publish();}
 private publish(){const value=this.hour&&this.minute?this.hour+':'+this.minute+':00':'';this.changed(value);this.timeValueChange.emit(value);this.touched();}
}
