// إعدادات عامة
moment.locale('ar-sa');
const HIJRI_YEAR_DEFAULT = 1447;
const WEEKDAYS = ['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة']; // نبدأ بالسبت

// عناصر الواجهة
const regionSelect = document.getElementById('regionSelect');
const monthLabel = document.getElementById('monthLabel');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const printBtn = document.getElementById('printBtn');
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');
const clearBtn = document.getElementById('clearBtn');

const iDay = document.getElementById('iDay');
const iMonth = document.getElementById('iMonth');
const iYear = document.getElementById('iYear');
const titleInput = document.getElementById('title');
const descInput = document.getElementById('desc');
const colorInput = document.getElementById('color');
const saveEventBtn = document.getElementById('saveEventBtn');
const resetFormBtn = document.getElementById('resetFormBtn');

const grid = document.getElementById('grid');

let iYearState = HIJRI_YEAR_DEFAULT;
let iMonthState = 0; // محرم = 0

// تعبئة أشهر 1447 بالهجري
const HIJRI_MONTHS_AR = [
  'محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة',
  'رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'
];
iYear.value = HIJRI_YEAR_DEFAULT;
HIJRI_MONTHS_AR.forEach((n,idx)=>{
  const op = document.createElement('option');
  op.value = idx; op.textContent = n;
  iMonth.appendChild(op);
});

// مفتاح التخزين حسب المنطقة
function storageKey(){
  return `events_1447_${REGION_DEFAULT}`;
}

// جلب وحفظ الأحداث
function loadEvents(){
  try { return JSON.parse(localStorage.getItem(storageKey()) || '{}'); }
  catch { return {}; }
}
function saveEvents(data){
  localStorage.setItem(storageKey(), JSON.stringify(data));
}

function iDateKey(y,m,d){
  const mm = String(m+1).padStart(2,'0');
  const dd = String(d).padStart(2,'0');
  return `${y}-${mm}-${dd}`;
}

// حساب اليوم الأول وعدد الأيام في الشهر الهجري
function monthInfo(y, m){
  const start = moment().iYear(y).iMonth(m).startOf('iMonth');
  const end = start.clone().endOf('iMonth');
  const daysInMonth = end.iDate();
  const gStartDow = start.day(); // 0=أحد ... 6=سبت
  const saturdayFirstIndex = (gStartDow + 6) % 7; // يجعل السبت=0
  return { start, daysInMonth, offset: saturdayFirstIndex };
}

// عرض التقويم
function render(){
  const events = loadEvents();
  const { start, daysInMonth, offset } = monthInfo(iYearState, iMonthState);

  monthLabel.textContent = `${HIJRI_MONTHS_AR[iMonthState]} ${iYearState}هـ`;

  grid.innerHTML = '';
  for(let i=0;i<offset;i++){
    const div = document.createElement('div');
    div.className = 'day muted';
    grid.appendChild(div);
  }

  for(let d=1; d<=daysInMonth; d++){
    const cell = document.createElement('div');
    cell.className = 'day';
    const m = moment().iYear(iYearState).iMonth(iMonthState).iDate(d);
    const gdate = m.clone().format('YYYY/MM/DD');

    const num = document.createElement('div');
    num.className = 'num';
    num.textContent = d;

    const g = document.createElement('div');
    g.className = 'gdate';
    g.textContent = gdate;

    const list = document.createElement('div');

    const key = iDateKey(iYearState, iMonthState, d);
    if (events[key]){
      events[key].forEach(ev=>{
        const pill = document.createElement('div');
        pill.className = 'event';
        pill.style.background = ev.color || '#e5e7eb';
        pill.textContent = ev.title;
        pill.title = ev.desc || '';
        pill.onclick = () => fillFormFromEvent(d, ev);
        list.appendChild(pill);
      });
    }

    cell.appendChild(num);
    cell.appendChild(g);
    cell.appendChild(list);

    cell.addEventListener('click', ()=>{
      iDay.value = d;
      iMonth.value = iMonthState;
      iYear.value = iYearState;
    });

    grid.appendChild(cell);
  }
}

function fillFormFromEvent(day, ev){
  iDay.value = day;
  iMonth.value = iMonthState;
  iYear.value = iYearState;
  titleInput.value = ev.title || '';
  descInput.value = ev.desc || '';
  colorInput.value = ev.color || '#2563eb';
}

saveEventBtn.addEventListener('click', ()=>{
  const d = parseInt(iDay.value,10);
  const m = parseInt(iMonth.value,10);
  const y = parseInt(iYear.value,10);
  if (!d || isNaN(m) || !y){ alert('أكمل التاريخ الهجري.'); return; }
  if (!titleInput.value.trim()){ alert('أدخل عنوان الحدث.'); return; }

  const key = iDateKey(y,m,d);
  const data = loadEvents();
  const arr = data[key] || [];
  const existing = arr.findIndex(e => e.title === titleInput.value.trim());
  const payload = { title: titleInput.value.trim(), desc: descInput.value.trim(), color: colorInput.value };
  if (existing >= 0) arr[existing] = payload; else arr.push(payload);
  data[key] = arr;
  saveEvents(data);
  render();
});

resetFormBtn.addEventListener('click', ()=>{
  iDay.value = ''; titleInput.value = ''; descInput.value=''; colorInput.value='#2563eb';
});

prevBtn.addEventListener('click', ()=>{
  iMonthState = (iMonthState + 11) % 12;
  if (iMonthState === 11) iYearState--;
  render();
});
nextBtn.addEventListener('click', ()=>{
  iMonthState = (iMonthState + 1) % 12;
  if (iMonthState === 0) iYearState++;
  render();
});

regionSelect.addEventListener('change', ()=> {
  // عندما تتغير المنطقة، نعيد التحميل من مفتاح مختلف
  render();
});

document.querySelector('.importLabel').addEventListener('click', ()=> importInput.click());
printBtn.addEventListener('click', ()=> window.print());

exportBtn.addEventListener('click', ()=>{
  const data = loadEvents();
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `calendar_${storageKey()}.json`; a.click();
  URL.revokeObjectURL(url);
});

importInput.addEventListener('change', async (e)=>{
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  try{
    const data = JSON.parse(text);
    localStorage.setItem(storageKey(), JSON.stringify(data));
    alert('تم الاستيراد بنجاح ✅'); render();
  }catch{
    alert('ملف غير صالح');
  }
});

clearBtn.addEventListener('click', ()=>{
  if (confirm('سيتم حذف كل الأحداث لهذه المنطقة. هل أنت متأكد؟')) {
    localStorage.removeItem(storageKey());
    render();
  }
});

// REGION_DEFAULT will be replaced when generating files
const REGION_DEFAULT = "all";

iMonth.value = iMonthState;
render();
