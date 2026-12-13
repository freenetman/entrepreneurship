// Deterministic workbook generation for the portable Advanced bundle.
export function buildFinancialWorkbook(zipBytes) {
  // Minimal deterministic OOXML writer: the build already owns a ZIP writer.
  // No macro, external reference, dependency or user data is embedded.
  const xml = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const C = (v, s=0) => ({v,s});
  const F = (f, s=7) => ({f,s});
  const input = (s=5,v=null) => C(v,s);
  const title = v => C(v,1);
  const note = v => C(v,3);
  const header = (...items) => items.map(v=>C(v,2));
  const names = ['راهنما','ورودی‌ها','پایه','نامطلوب','مطلوب','خلاصه','حساسیت'];
  const quoted = name => "'"+name+"'";
  const R = addr => quoted(names[1])+'!'+addr;
  const col = i => {let a='';for(let n=i+1;n;n=Math.floor((n-1)/26))a=String.fromCharCode(65+(n-1)%26)+a;return a;};
  const sheets = [];
  function add(name, rows, widths, freeze=0, merges=[], heights={}) {
    const data=rows.map((row,i)=>{
      const r=i+1;
      const cells=row.map((c,j)=>{
        if(c==null)return '';
        if(typeof c!=='object')c=C(c);
        const ref=col(j)+r, a=' r="'+ref+'" s="'+c.s+'"';
        if(c.f!==undefined)return '<c'+a+'><f>'+xml(c.f)+'</f><v></v></c>';
        if(c.v===null||c.v===undefined)return '<c'+a+'/>';
        if(typeof c.v==='number')return '<c'+a+'><v>'+c.v+'</v></c>';
        return '<c'+a+' t="inlineStr"><is><t xml:space="preserve">'+xml(c.v)+'</t></is></c>';
      }).join('');
      return '<row r="'+r+'"'+(heights[r]?' ht="'+heights[r]+'" customHeight="1"':'')+'>'+cells+'</row>';
    }).join('');
    const pane=freeze?'<pane ySplit="'+freeze+'" topLeftCell="A'+(freeze+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+(freeze+1)+'" sqref="A'+(freeze+1)+'"/>':'';
    sheets.push({name,body:decl+'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0">'+pane+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="21"/><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+data+'</sheetData>'+(merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(m=>'<mergeCell ref="'+m+'"/>').join('')+'</mergeCells>':'')+'</worksheet>'});
  }
  add(names[0],[
    [title('همراه پیشرفته | آزمایشگاه مالی و امکان‌سنجی')],
    [note('نسخه ۲ | مدل آموزشی ماهانه ۲۴ ماهه؛ داده واقعی را خودتان وارد کنید.')],
    header('مرحله','راهنما','منبع / ملاحظه'),
    [C('۱. ورودی‌ها'),note('ارز مبنا، نقد پیش از راه‌اندازی، هزینه‌ها، وصول و حداکثر سه محصول مستقل را وارد کنید.'),note('خالی یعنی نامعلوم؛ صفر فقط اگر واقعاً صفر است.')],
    [C('۲. سناریوها'),note('سه سناریوی مستقل با ضریب شروع و نرخ ماهانه. نرخ را با % وارد کنید؛ مثلاً ۵٪.'),note('فرض‌ها را با تاریخ و منبع ثبت کنید.')],
    [C('۳. نتیجه'),note('خلاصه و شیت‌های ۲۴ ماهه را مرور کنید؛ سود، نقد و شکاف ذخیره جدا هستند.'),note('مبلغ نیاز آغازین تضمین تأمین مالی نیست.')],
    [C('۴. حساسیت'),note('ضرایب نمونه قیمت و تقاضا را به تناسب مسئله تغییر دهید؛ اعداد نمونه شاهد بازار نیستند.'),note('سربه‌سر درآمد با ترکیب فروش همان ماه محاسبه می‌شود.')],
    [C('حدود مدل'),note('وصول همان ماه و ماه بعد؛ پرداخت هزینه‌ها همان ماه؛ تسویه مطالبات و بدهی اولیه ماه اول؛ ظرفیت مستقل؛ هزینه ارزی به یک ارز خارجی.'),note('مالیات، استهلاک، موجودی، بدهی تازه، اقساط و ظرفیت مشترک جدا مدل شوند.')],
    [C('منبع'),note('راهنمای financial-lab.md و فصل‌های ۳، ۴، ۱۰ و ۱۱؛ داده‌های بازار یا مالی کاربر از پیش وارد نشده‌اند.'),note('https://iran-karafarin.com/hamrah')],
    [C('کنترل'),note('خانه‌های آبی ورودی هستند. فرمول‌ها را تغییر ندهید. اگر پیام «ناقص» دیده می‌شود ابتدا داده را اصلاح کنید.'),note('فرمول‌ها با محاسبه خودکار Excel یا برنامه سازگار به‌روز می‌شوند.')]
  ],[24,76,51],3,['A1:C1','A2:C2'],{1:32,2:30,4:46,5:46,6:46,7:46,8:63,9:48,10:46});
  const inputs=[
    [title('ورودی‌ها | ابتدا داده و منبع را کامل کنید')],
    [note('همه مبالغ در ارز مبنا؛ هزینه ارزی بر حسب یک ارز خارجی. همه نرخ‌های رشد ماهانه‌اند.')],
    [C('واحد پول مبنا'),input(4),input(4)],
    [C('نقد پیش از راه‌اندازی'),input(),input(4)],
    [C('هزینه راه‌اندازی یک‌باره'),input(),input(4)],
    [C('حداقل ذخیره نقدی'),input(),input(4)],
    [C('هزینه ثابت ماه اول'),input(),input(4)],
    [C('نرخ تبدیل اولیه ارز خارجی'),input(),input(4)],
    [C('سهم وصول فروش همان ماه'),input(6),input(4)],
    [C('مطالبات اولیه، وصول ماه ۱'),input(),input(4)],
    [C('بدهی اولیه، پرداخت ماه ۱'),input(),input(4)],
    [C('وضعیت ورودی'),F('IFERROR(IF(AND(B3<>"",COUNT(B4:B11)=8,MIN(B4:B11)>=0,B8>0,B9<=1,COUNTIF(H15:H17,"OK")>0,COUNTIF(H15:H17,"ناقص")=0),"OK","ناقص"),"ناقص")',9),note('ستون سوم: منبع و تاریخ هر ورودی؛ نرخ ارز ۱ و هزینه ارزی صفر در صورت نداشتن هزینه خارجی.')],
    [note('محصول/خدمت: یک تا سه ردیف؛ ردیف خالی غیرفعال است.')],
    header('محصول/خدمت','قیمت واحد','هزینه داخلی/واحد','هزینه ارزی/واحد','تقاضای ماه ۱','ظرفیت مستقل','منبع و تاریخ','وضعیت'),
  ];
  for(let r=15;r<=17;r++) inputs.push([input(4),input(),input(),input(),input(5),input(5),input(4),F('IF(COUNTA(A'+r+':G'+r+')=0,"",IFERROR(IF(AND(A'+r+'<>"",COUNT(B'+r+':F'+r+')=5,MIN(B'+r+':F'+r+')>=0,E'+r+'=INT(E'+r+'),F'+r+'=INT(F'+r+')),"OK","ناقص"),"ناقص"))',9)]);
  inputs.push([], [note('سناریوها: ضرایب شروع مثل ۱ و نرخ رشد مثل ۵٪؛ صفر یعنی بدون تغییر. نرخ باید بزرگ‌تر از −۱۰۰٪ باشد.')],
    header('سناریو','ضریب تقاضا','رشد تقاضا','ضریب قیمت','رشد قیمت','تورم هزینه داخلی','تغییر نرخ ارز','رشد هزینه ثابت','وضعیت','منبع و تاریخ'));
  for(let r=21;r<=23;r++) inputs.push([C(names[r-19]),input(),input(6),input(),input(6),input(6),input(6),input(6),F('IFERROR(IF(AND($B$12="OK",COUNT(B'+r+':H'+r+')=7,B'+r+'>=0,D'+r+'>=0,C'+r+'>-1,E'+r+'>-1,F'+r+'>-1,G'+r+'>-1,H'+r+'>-1),"OK","ناقص"),"ناقص")',9),input(4)]);
  add(names[1],inputs,[35,19,30,19,19,20,23,20,16,34],0,['A1:J1','A2:J2','A13:J13','A19:J19'],{1:32,2:30,12:44,13:27,14:34,19:30,20:36});
  for(let i=0;i<3;i++){
    const sr=21+i, name=names[2+i];
    const gate = s => 'IF($B$3<>"OK","",'+s+')';
    const rows=[
      [title('سناریوی '+name+' | ماه ۱ تا ۲۴')],
      [note('مبالغ به واحد پول ورودی‌ها؛ وصول فروش همان ماه/ماه بعد؛ فروش محدود به ظرفیت مستقل.')],
      [C('وضعیت'),F(R('I'+sr),9),C('واحد پول'),F('IF('+R('B3')+'="","",'+R('B3')+')',9)],
      header('ماه','فروش محصول ۱','فروش محصول ۲','فروش محصول ۳','درآمد','هزینه متغیر','حاشیه','هزینه ثابت','سود ساده','وصول نقد','پرداخت نقد','نقد آغاز','نقد پایان','شکاف ذخیره','مطالبات پایان','سربه‌سر درآمد')
    ];
    for(let r=5;r<=28;r++){
      const m=r-5;
      const growth=(c)=>'(1+'+R(c+sr)+')^'+m;
      const units=[15,16,17].map(p=>F(gate('IF('+R('H'+p)+'="OK",MIN('+R('F'+p)+',ROUNDDOWN('+R('E'+p)+'*'+R('B'+sr)+'*'+growth('C')+',0)),0)'),8));
      const sums=(fn)=>[15,16,17].map((p,j)=>'IF('+R('H'+p)+'="OK",'+col(j+1)+r+'*('+fn(p)+'),0)').join('+');
      const rev='('+sums(p=>R('B'+p))+')*'+R('D'+sr)+'*'+growth('E');
      const variable=sums(p=>R('C'+p)+'*'+growth('F')+'+'+R('D'+p)+'*'+R('B8')+'*'+growth('G'));
      const receipts='E'+r+'*'+R('B9')+'+'+(m===0?R('B10'):'E'+(r-1)+'*(1-'+R('B9')+')');
      const payments='F'+r+'+H'+r+(m===0?'+'+R('B11'):'');
      const opening=m===0?R('B4')+'-'+R('B5'):'M'+(r-1);
      rows.push([C(m+1,11),...units,F(gate(rev)),F(gate(variable)),F(gate('E'+r+'-F'+r)),F(gate(R('B7')+'*'+growth('H'))),F(gate('G'+r+'-H'+r)),F(gate(receipts)),F(gate(payments)),F(gate(opening)),F(gate('L'+r+'+J'+r+'-K'+r)),F(gate('MAX(0,'+R('B6')+'-M'+r+')')),F(gate('E'+r+'*(1-'+R('B9')+')')),F(gate('IF(G'+r+'>0,H'+r+'*E'+r+'/G'+r+',"")'))]);
    }
    add(name,rows,[10,...Array(15).fill(19)],4,['A1:P1','A2:P2'],{1:32,2:30,4:34});
  }
  const summary=[
    [title('خلاصه تصمیم | ۱۲ و ۲۴ ماه')],
    [note('شکاف آغازین: مبلغ اضافه نقد در ابتدا با فرض ثابت بودن دیگر ورودی‌ها. کسری و ذخیره را دوباره جمع نکنید.')],
    [C('واحد پول'),F('IF('+R('B3')+'="","",'+R('B3')+')',9)],
    header('سناریو','وضعیت','درآمد ۱۲ ماه','سود ۱۲ ماه','نقد ماه ۱۲','درآمد ۲۴ ماه','سود ۲۴ ماه','نقد ماه ۲۴','کمترین نقد','شکاف تا صفر','شکاف تا ذخیره','مطالبات ماه ۲۴')
  ];
  for(let i=0;i<3;i++){
    const n=names[2+i], s=quoted(n)+'!', r=5+i;
    const g=f=>F('IF(B'+r+'="OK",'+f+',"")',10);
    summary.push([C(n),F(s+'B3',9),g('SUM('+s+'E5:E16)'),g('SUM('+s+'I5:I16)'),g(s+'M16'),g('SUM('+s+'E5:E28)'),g('SUM('+s+'I5:I28)'),g(s+'M28'),g('MIN('+s+'L5,'+s+'M5:M28)'),g('MAX(0,-I'+r+')'),g('MAX(0,'+R('B6')+'-I'+r+')'),g(s+'O28')]);
  }
  summary.push([], [note('کمترین نقد شامل لحظه پس از راه‌اندازی و انتهای ماه‌هاست؛ کسری درون‌ماه ممکن است پنهان بماند.')],[note('سود عملیاتی ساده پیش از مالیات/استهلاک/تأمین مالی است. برنامه تأمین سرمایه و شواهد بازار را جدا بررسی کنید.')]);
  add(names[5],summary,[18,13,...Array(10).fill(20)],4,['A1:L1','A2:L2','A9:L9','A10:L10'],{1:32,2:30,4:36,9:30,10:30});
  const sens=[
    [title('تحلیل حساسیت | سود ساده ماه ۱ پایه')],
    [note('ضرایب نمونه روی تقاضا و قیمت سناریوی پایه؛ تغییرشان دهید. ظرفیت ثابت و هزینه واحد بدون شوک اضافی.')],
    [C('وضعیت'),F(R('I21'),9)],
    [C('تقاضا / قیمت',2),input(5,0.9),input(5,1),input(5,1.1)]
  ];
  for(let r=5;r<=7;r++){
    const row=[input(5,[0.8,1,1.2][r-5])];
    for(let c=1;c<=3;c++){
      const pFactor=col(c)+'$4',qFactor='$A'+r;
      const terms=[15,16,17].map(p=>'IF('+R('H'+p)+'="OK",MIN('+R('F'+p)+',ROUNDDOWN('+R('E'+p)+'*'+R('B21')+'*'+qFactor+',0))*('+R('B'+p)+'*'+R('D21')+'*'+pFactor+'-'+R('C'+p)+'-'+R('D'+p)+'*'+R('B8')+'),0)').join('+');
      row.push(F('IFERROR(IF(AND($B$3="OK",ISNUMBER('+qFactor+'),ISNUMBER('+pFactor+'),'+qFactor+'>=0,'+pFactor+'>=0),'+terms+'-'+R('B7')+',"") ,"")'));
    }
    sens.push(row);
  }
  sens.push([], [note('هر خانه یک برآورد مستقل است، نه پیش‌بینی قطعی. ضریب ۱ یعنی همان پایه.')]);
  add(names[6],sens,[27,26,26,26],4,['A1:D1','A2:D2','A9:D9'],{1:32,2:40,9:35});
  const font=(color,bold=false,size=11)=>'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Calibri"/></font>';
  const fill=color=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+color+'"/><bgColor indexed="64"/></patternFill></fill>';
  const xf=(fontId,fillId,fmt=0,align='right',wrap=false)=>'<xf numFmtId="'+fmt+'" fontId="'+fontId+'" fillId="'+fillId+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center"'+(wrap?' wrapText="1"':'')+'/></xf>';
  const styles=decl+'<styleSheet xmlns="'+ns+'"><numFmts count="3"><numFmt numFmtId="164" formatCode="'+xml('#,##0.00;[Red](#,##0.00);"-"')+'"/><numFmt numFmtId="165" formatCode="'+xml('#,##0;[Red](#,##0);"-"')+'"/><numFmt numFmtId="166" formatCode="'+xml('0.0%;[Red](0.0%);"-"')+'"/></numFmts><fonts count="5">'+font('193C37')+font('FFFFFF',true,14)+font('FFFFFF',true)+font('0000AA')+font('008000')+'</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+fill('106A64')+fill('EFF5F3')+fill('FFF4D6')+'</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">'+[
    xf(0,0),xf(1,2,0,'right'),xf(2,2,0,'center',true),xf(0,3,0,'right',true),xf(3,4,0,'right',true),xf(3,4,164),xf(3,4,166),xf(0,0,164),xf(0,0,165),xf(0,3,0,'center'),xf(4,0,164),xf(0,3,165,'center')
  ].join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const files=new Map();
  files.set('[Content_Types].xml',decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
  files.set('_rels/.rels',decl+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  files.set('xl/workbook.xml',decl+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/></workbook>');
  files.set('xl/_rels/workbook.xml.rels',decl+'<Relationships xmlns="'+pkg+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>');
  files.set('xl/styles.xml',styles);
  sheets.forEach((s,i)=>files.set('xl/worksheets/sheet'+(i+1)+'.xml',s.body));
  return zipBytes(files);
}
