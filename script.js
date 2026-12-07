'use strict';
const SUPABASE_URL=window.MEDORA_CONFIG?.SUPABASE_URL||'';
const SUPABASE_PUBLISHABLE_KEY=window.MEDORA_CONFIG?.SUPABASE_PUBLISHABLE_KEY||'';
const supabaseClient=(window.supabase && SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY &&
  !SUPABASE_PUBLISHABLE_KEY.includes('PASTE_YOUR_'))
  ? window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{storage:window.sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}) : null;
const onlineReady=()=>!!supabaseClient;
const $=id=>document.getElementById(id);
const DEFAULT_SITE={
welcomeTitle:'به مدورا خوش آمدید',
welcomeText:'ممنونیم که ما را برای ثبت لحظه‌ها و ساخت تصویرهای ماندگار انتخاب کردید.',
heroLine1:'روایت شما،',heroLine2:'هنر ماست.',
heroDesc:'از ثبت لحظه‌های خاص تا ساخت هویت تصویری برندها؛ مدورا با تیمی خلاق و نگاه حرفه‌ای، ایده‌ها را به تصویر تبدیل می‌کند.',
servicesTitle:'خدمات تخصصی مدورا',
servicesIntro:'هر بخش را انتخاب کنید تا وارد صفحه اختصاصی نمونه‌کارها، توضیحات و تعرفه همان خدمت شوید.',
portfolioTitle:'نگاهی به دنیای مدورا',portfolioIntro:'نمونه‌هایی از خدمات و نگاه خلاقانه تیم ما.',
contactTitle:'راه‌های ارتباطی',contactIntro:'برای مشاوره و ثبت سفارش با ما در ارتباط باشید.',
footerCopy:'© تمامی حقوق برای گروه رسانه‌ای مدورا محفوظ است.',
phone:'09911945855',address:'شیراز، سه‌راه آستانه، پاساژ بین‌الحرمین، بلوک A',
telegram:'https://t.me/',whatsapp:'https://wa.me/989911945855',
addressHeading:'نشانی مدورا',phoneHeading:'ارتباط با ما',theme:'luxury',animations:{welcome:true,hover:true,scroll:true,cinematic:true}
};
const DEFAULT_SERVICES=[
{id:'photo',name:'عکاسی حرفه‌ای',icon:'📸',short:'ثبت لحظه‌ها با نگاه هنری',desc:'عکاسی پرتره، مراسم، محصول و فضای کسب‌وکار.',detail:'از برنامه‌ریزی تا ثبت و انتخاب تصاویر نهایی، با توجه به نیاز و هویت بصری پروژه.',price:0,packages:[],features:['مشاوره پیش از اجرا','انتخاب و اصلاح تصاویر','تحویل فایل باکیفیت']},
{id:'video',name:'فیلم‌برداری',icon:'🎥',short:'تصویر متحرک با کیفیت حرفه‌ای',desc:'فیلم‌برداری مراسم، پروژه‌ها و محتوای تبلیغاتی.',detail:'تولید و ثبت ویدئو با توجه به سناریو، فضای اجرا و هدف سفارش.',price:0,packages:[],features:['هماهنگی پیش از اجرا','تصویربرداری حرفه‌ای','تحویل فایل نهایی']},
{id:'commercial',name:'تیزر تبلیغاتی',icon:'🎬',short:'معرفی خلاقانه برندها',desc:'ساخت تیزر برای معرفی خدمات، محصولات و کسب‌وکارها.',detail:'ایده‌پردازی و ساخت تیزر متناسب با مخاطب و هویت برند.',price:0,packages:[],features:['ایده‌پردازی','تدوین و اصلاح رنگ','نسخه مناسب شبکه‌های اجتماعی']},
{id:'teaser',name:'تدوین ویدئو',icon:'✂️',short:'روایت منسجم و جذاب',desc:'تدوین، اصلاح رنگ، صداگذاری و آماده‌سازی ویدئو.',detail:'تبدیل تصاویر خام به محتوایی منسجم و آماده انتشار.',price:0,packages:[],features:['تدوین حرفه‌ای','اصلاح رنگ و نور','خروجی متناسب با پلتفرم']},
{id:'social',name:'مدیریت محتوای شبکه‌های اجتماعی',icon:'📱',short:'محتوای هدفمند برای فضای مجازی',desc:'طراحی و تولید محتوای تصویری برای شبکه‌های اجتماعی.',detail:'برنامه‌ریزی و تولید محتوای هماهنگ با لحن و هویت مجموعه.',price:0,packages:[],features:['ایده‌پردازی محتوا','طراحی پست و استوری','تقویم محتوایی']},
{id:'edit',name:'طراحی گرافیک',icon:'🎨',short:'هویت بصری ماندگار',desc:'طراحی پوستر، بنر، کاور و اقلام گرافیکی.',detail:'طراحی گرافیکی متناسب با هویت بصری و نیاز ارتباطی برند.',price:0,packages:[],features:['طراحی اختصاصی','ارائه فایل نهایی','اصلاحات هماهنگ‌شده']}
];
let site={...DEFAULT_SITE,...safeParse(localStorage.getItem('medora_site_text'),{})};
let services=safeParse(localStorage.getItem('medora_services_v3'),DEFAULT_SERVICES);
let works=safeParse(localStorage.getItem('medora_works_v3'),[]);
let currentUser=null;
const MEDORA_PRIMARY_ADMIN_EMAIL='ahmadrezamahdiyar74@gmail.com';
function safeParse(raw,fallback){try{return raw?JSON.parse(raw):fallback}catch{return fallback}}
function persistLocal(){localStorage.setItem('medora_site_text',JSON.stringify(site));localStorage.setItem('medora_services_v3',JSON.stringify(services));localStorage.setItem('medora_works_v3',JSON.stringify(works))}
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function setTheme(name){const allowed=['luxury','silver','turquoise-light','navy-gold','charcoal-silver','minimal'];if(!allowed.includes(name))return;site.theme=name;document.body.dataset.theme=name==='luxury'?'':name;persistLocal();const status=$('themeSaveStatus');if(status)status.textContent='در حال ذخیره قالب...';saveSettingsOnline().then(()=>{if(status)status.textContent='قالب با موفقیت برای همه بازدیدکنندگان ذخیره شد.';alert('قالب سایت با موفقیت ذخیره شد.')}).catch(e=>{if(status)status.textContent='قالب فقط در این دستگاه اعمال شد؛ ذخیره آنلاین ناموفق بود.';alert('قالب در این دستگاه اعمال شد اما آنلاین ذخیره نشد: '+e.message)})}
function setTextPalette(name){
 const allowed=['ivory','ice','champagne','mint','lavender','rose','silver','white'];
 if(!allowed.includes(name))return;
 site.textPalette=name;
 document.body.dataset.textPalette=name;
 persistLocal();
 const status=$('textPaletteSaveStatus');
 if(status)status.textContent='در حال ذخیره رنگ متن...';
 saveSettingsOnline().then(()=>{
  if(status)status.textContent='رنگ متن برای همه بازدیدکنندگان ذخیره شد.';
 }).catch(e=>{
  if(status)status.textContent='رنگ متن در این دستگاه اعمال شد؛ ذخیره آنلاین ناموفق بود: '+e.message;
 });
}
function applySite(){
const keys=['welcomeTitle','welcomeText','heroLine1','heroLine2','heroDesc','servicesTitle','servicesIntro','portfolioTitle','portfolioIntro','contactTitle','contactIntro','footerCopy','phone','address','addressHeading','phoneHeading'];
keys.forEach(k=>{const el=$(k);if(el)el.textContent=site[k]??''});
$('footerAddress').textContent=site.address||'';$('waLink').href=site.whatsapp||'#';$('tgLink').href=site.telegram||'#';$('mapLink').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(site.address||'');
document.body.dataset.theme=site.theme==='luxury'?'':(site.theme||'');
 document.body.dataset.textPalette=site.textPalette||'ivory';
}
function renderServices(){
$('serviceGrid').innerHTML=services.filter(s=>s.active!==false).map(s=>`<article class="service-card" onclick="openService('${esc(s.id)}')"><div class="service-icon">${esc(s.icon)}</div><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p><div class="service-bottom"><span>${Number(s.price)>0?'از '+Number(s.price).toLocaleString('fa-IR')+' تومان':'مشاهده جزئیات و تعرفه'}</span><span>←</span></div></article>`).join('');
}
function renderWorks(){
const shown=works.slice(0,6);
$('portfolioStrip').innerHTML=shown.length?shown.map(w=>`<div class="work-tile">${w.type==='video'?`<video src="${esc(w.image)}" controls playsinline preload="none"></video>`:(w.image?`<img src="${esc(w.image)}" alt="${esc(w.title)}" loading="lazy" decoding="async" fetchpriority="low">`:'')}<b>${esc(w.title)}</b></div>`).join(''):'<div class="work-tile"><b>نمونه‌کارهای مدورا</b></div><div class="work-tile"><b>عکاسی و تصویرسازی</b></div><div class="work-tile"><b>فیلم‌برداری و تولید محتوا</b></div>';
initScrollReveal();
}
async function openService(id){
const s=services.find(x=>x.id===id);if(!s)return;
if(location.hash !== '#service-'+encodeURIComponent(id))history.pushState({medoraService:id},'', '#service-'+encodeURIComponent(id));
const related=works.filter(w=>w.service===id);
const prices=s.packages?.length?s.packages.map(p=>`<div class="price-item"><span>${esc(p.name)}</span><b>${Number(p.price).toLocaleString('fa-IR')} تومان</b></div>`).join(''):`<div class="price-item"><span>تعرفه این خدمت</span><b>${Number(s.price)>0?Number(s.price).toLocaleString('fa-IR')+' تومان':'برای دریافت قیمت تماس بگیرید'}</b></div>`;
const samples=related.map(w=>`<div class="sample">${w.type==='video'?`<video src="${esc(w.image)}" controls playsinline preload="none"></video>`:(w.image?`<img src="${esc(w.image)}" alt="${esc(w.title)}" loading="lazy" decoding="async" fetchpriority="low">`:'')}<span><b>${esc(w.title)}</b><br>${esc(w.desc||'')}</span></div>`).join('');
$('detailContent').innerHTML=`<div class="detail-hero"><div><div class="eyebrow">خدمات تخصصی مدورا</div><h1>${esc(s.name)}</h1><p>${esc(s.detail||s.desc)}</p><a class="btn btn-gold" href="${esc(site.whatsapp)}" target="_blank" rel="noopener">درخواست مشاوره و سفارش</a></div><div class="detail-symbol">${esc(s.icon)}</div></div><div class="detail-content"><div class="detail-box"><h3>ویژگی‌ها و جزئیات خدمت</h3><ul>${(s.features||[]).map(f=>`<li>${esc(f)}</li>`).join('')}</ul></div><div class="detail-box"><h3>تعرفه و پکیج‌ها</h3><div class="price-list">${prices}</div><p class="tiny">قیمت نهایی با توجه به جزئیات پروژه و هماهنگی با مجموعه تأیید می‌شود.</p></div></div><div class="detail-box" style="margin-top:20px"><h3>نمونه‌کارهای این بخش</h3><div class="sample-grid">${samples||'<div class="tiny">نمونه‌کارهای این بخش هنوز بارگذاری نشده‌اند.</div>'}</div></div>`;
$('homeView').style.display='none';$('detailView').style.display='block';window.scrollTo({top:0,behavior:'smooth'});
}
function showHome(fromPopState=false){
$('detailView').style.display='none';$('homeView').style.display='block';
if(!fromPopState && location.hash.startsWith('#service-'))history.replaceState({},'',location.pathname+location.search);
setTimeout(()=>window.scrollTo({top:0,behavior:'smooth'}),30)
}
function enterSite(){$('welcome').classList.add('welcome-hide');setTimeout(()=>{$('welcome').style.display='none';window.updateCustomerPanelButton?.()},1000)}
function openAdmin(){$('adminModal').classList.add('show')}
function closeModal(id){$(id).classList.remove('show')}
function isMedoraPrimaryAdmin(){return String(currentUser?.email||'').toLowerCase()===MEDORA_PRIMARY_ADMIN_EMAIL}
function updateAdminAccessVisibility(){
  const button=$('adminAccessTab');
  const panel=$('panel-access');
  const allowed=!!currentUser&&isMedoraPrimaryAdmin();
  if(button)button.style.display=allowed?'':'none';
  if(panel&&!allowed)panel.classList.remove('active');
}
function tab(name,btn){
  if(name==='access'&&!isMedoraPrimaryAdmin()){
    alert('شما اجازه دسترسی به مدیریت مدیران را ندارید.');
    return;
  }
  const target=$('panel-'+name);
  if(!target||!btn)return;
  document.querySelectorAll('.admin-tabs button').forEach(x=>x.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.admin-panel').forEach(x=>x.classList.remove('active'));
  target.classList.add('active');
  if(name==='access')loadAdminAccess();
}
async function adminLogin(){
if(!onlineReady()){alert('اتصال Supabase در دسترس نیست.');return}
const email=$('adminEmail').value.trim().toLowerCase(),password=$('adminPassword').value;
if(email!==MEDORA_PRIMARY_ADMIN_EMAIL){alert('این حساب، حساب مدیر اصلی مدورا نیست.');return}
if(!password){alert('رمز عبور را وارد کنید.');return}
const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
if(error){alert('ورود ناموفق بود. ایمیل و رمز حساب مدیر را بررسی کنید.');return}
const {data:profile,error:profileError}=await supabaseClient.from('profiles').select('role').eq('id',data.user.id).maybeSingle();
if(profileError||profile?.role!=='admin'||String(data.user.email||'').toLowerCase()!==MEDORA_PRIMARY_ADMIN_EMAIL){await supabaseClient.auth.signOut({scope:'local'});alert('این حساب تأییدشده مدیر اصلی مدورا نیست.');return}
currentUser=data.user;updateAdminAccessVisibility();$('loginBox').hidden=true;$('adminArea').hidden=false;$('adminIdentity').textContent='وارد شده: '+email;
await loadOnlineContent();fillAdmin();renderAdminLists();await seedServicesIfEmpty();
if(isMedoraPrimaryAdmin())await loadAdminAccess();
}
async function adminLogout(){
  if(onlineReady())await supabaseClient.auth.signOut();
  currentUser=null;
  updateAdminAccessVisibility();
  document.querySelectorAll('.admin-tabs button').forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('.admin-panel').forEach(x=>x.classList.remove('active'));
  const siteTab=document.querySelector('.admin-tabs button');
  if(siteTab)siteTab.classList.add('active');
  if($('panel-site'))$('panel-site').classList.add('active');
  $('adminArea').hidden=true;$('loginBox').hidden=false;$('adminPassword').value='';
}
async function restoreSession(){
  currentUser=null;
  if(!onlineReady()){
    updateAdminAccessVisibility();
    if(typeof window.updateMedoraManagementVisibility==='function')window.updateMedoraManagementVisibility();
    return;
  }
  const {data}=await supabaseClient.auth.getSession();
  const user=data?.session?.user;
  if(!user){
    updateAdminAccessVisibility();
    if(typeof window.updateMedoraManagementVisibility==='function')window.updateMedoraManagementVisibility();
    return;
  }
  const {data:profile,error}=await supabaseClient.from('profiles').select('role').eq('id',user.id).maybeSingle();
  if(!error&&profile?.role==='admin'&&String(user.email||'').toLowerCase()===MEDORA_PRIMARY_ADMIN_EMAIL){
    currentUser=user;
    updateAdminAccessVisibility();
    $('loginBox').hidden=true;$('adminArea').hidden=false;
    $('adminIdentity').textContent='وارد شده: '+user.email;
    fillAdmin();renderAdminLists();
    if(isMedoraPrimaryAdmin())await loadAdminAccess();
  }else{
    await supabaseClient.auth.signOut({scope:'local'});
    updateAdminAccessVisibility();
  }
  if(typeof window.updateMedoraManagementVisibility==='function')window.updateMedoraManagementVisibility();
}
async function loadAdminAccess(){
  const list=$('adminAccessList'),notice=$('adminAccessNotice');
  if(!list||!notice)return;
  if(!currentUser||!isMedoraPrimaryAdmin()){
    list.innerHTML='';
    notice.textContent='شما اجازه مشاهده این بخش را ندارید.';
    return;
  }
  list.innerHTML='';notice.textContent='در حال دریافت فهرست مدیران...';
  const {data,error}=await supabaseClient.rpc('medora_list_admins');
  if(error){notice.textContent='دریافت فهرست انجام نشد: '+error.message;return}
  if(!data?.length){notice.textContent='هیچ حساب مدیری در فهرست پیدا نشد.';return}
  notice.textContent='شما مدیر اصلی هستید و می‌توانید دسترسی مدیران دیگر را لغو کنید.';
  data.forEach(admin=>{
    const row=document.createElement('div');row.className='admin-item';
    const info=document.createElement('span');
    const email=document.createElement('b');email.textContent=admin.email||'ایمیل ثبت نشده';
    const detail=document.createElement('small');detail.textContent='شناسه: '+admin.user_id;
    info.append(email,document.createElement('br'),detail);row.appendChild(info);
    if(String(admin.email||'').toLowerCase()!==MEDORA_PRIMARY_ADMIN_EMAIL){
      const button=document.createElement('button');button.type='button';button.className='btn btn-line';button.textContent='لغو دسترسی';
      button.addEventListener('click',()=>revokeAdminAccess(admin.user_id,admin.email));row.appendChild(button);
    }else{
      const label=document.createElement('span');label.className='tiny';label.textContent='مدیر اصلی';row.appendChild(label);
    }
    list.appendChild(row);
  });
}
async function revokeAdminAccess(userId,email){
  if(!isMedoraPrimaryAdmin()){alert('فقط مدیر اصلی می‌تواند دسترسی مدیران را لغو کند.');return}
  if(!confirm('دسترسی مدیریتی این حساب لغو شود؟\n'+email+'\nاین حساب پس از لغو دیگر نمی‌تواند وارد پنل مدیریت شود.'))return;
  const {error}=await supabaseClient.rpc('medora_revoke_admin',{target_user_id:userId});
  if(error){alert('لغو دسترسی انجام نشد: '+error.message);return}
  alert('دسترسی مدیریتی این حساب لغو شد.');
  await loadAdminAccess();
}
function fillAdmin(){
const keys=['welcomeTitle','welcomeText','heroLine1','heroLine2','heroDesc','servicesTitle','servicesIntro','portfolioTitle','portfolioIntro','contactTitle','contactIntro','footerCopy'];
keys.forEach(k=>$('e_'+k).value=site[k]||'');
['phone','address','telegram','whatsapp','addressHeading','phoneHeading'].forEach(k=>$('e_'+k).value=site[k]||'');
}
async function saveSettingsOnline(){
if(!onlineReady())throw new Error('اتصال Supabase در config.js تنظیم نشده است.');
const {error}=await supabaseClient.from('site_settings').upsert({id:1,content:site,updated_at:new Date().toISOString()},{onConflict:'id'});
if(error)throw error;
}
async function saveSiteText(){
['welcomeTitle','welcomeText','heroLine1','heroLine2','heroDesc','servicesTitle','servicesIntro','portfolioTitle','portfolioIntro','contactTitle','contactIntro','footerCopy'].forEach(k=>site[k]=$('e_'+k).value);
try{await saveSettingsOnline();persistLocal();applySite();alert('متن‌های سایت در فضای آنلاین ذخیره شد.')}catch(e){alert('ذخیره آنلاین انجام نشد: '+e.message)}
}
async function saveContact(){
['phone','address','telegram','whatsapp','addressHeading','phoneHeading'].forEach(k=>site[k]=$('e_'+k).value);
try{await saveSettingsOnline();persistLocal();applySite();alert('اطلاعات تماس آنلاین ذخیره شد.')}catch(e){alert('ذخیره آنلاین انجام نشد: '+e.message)}
}
function packageLines(value){return value.split('\n').map(x=>x.trim()).filter(Boolean).map(line=>{const a=line.split('|');return{name:(a[0]||'پکیج').trim(),price:Number((a[1]||'0').replace(/[^\d]/g,''))}})}
async function saveService(){
  if(!onlineReady()){
    alert('ابتدا اتصال Supabase را در config.js کامل کنید.');
    return;
  }
  const oldId=$('s_id').value.trim();
  const name=$('s_name').value.trim();
  if(!name){
    alert('نام خدمت را وارد کنید.');
    return;
  }
  const item={
    id:null,
    name,
    icon:$('s_icon').value||'✦',
    short:$('s_short').value,
    desc:$('s_desc').value,
    detail:$('s_detail').value,
    price:Number($('s_price').value||0),
    packages:packageLines($('s_packages').value),
    features:$('s_features').value.split('\n').map(x=>x.trim()).filter(Boolean),
    active:true
  };
  const row={
    title:item.name,
    name:item.name,
    icon:item.icon,
    short_description:item.short,
    description:item.desc,
    detail:item.detail,
    price:item.price,
    packages:item.packages,
    features:item.features,
    active:true,
    is_active:true,
    updated_at:new Date().toISOString()
  };
  try{
    let serviceId=null;
    const isUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(oldId);
    if(isUuid){
      serviceId=oldId;
    }else{
      const {data:existing,error:findError}=await supabaseClient
        .from('services')
        .select('id')
        .eq('name',name)
        .maybeSingle();
      if(findError)throw findError;
      if(existing)serviceId=existing.id;
    }
    if(serviceId)row.id=serviceId;
    const {data:savedService,error}=await supabaseClient
      .from('services')
      .upsert(row,{onConflict:'id'})
      .select()
      .single();
    if(error)throw error;
    item.id=savedService.id;
    const i=services.findIndex(x=>String(x.id)===String(oldId)||String(x.id)===String(item.id));
    if(i>=0)services[i]=item;
    else services.push(item);
    persistLocal();renderServices();renderAdminLists();
    ['s_id','s_name','s_icon','s_short','s_desc','s_detail','s_price','s_packages','s_features'].forEach(k=>$(k).value='');
    alert('خدمت با موفقیت در پایگاه داده آنلاین ذخیره شد.');
  }catch(error){
    alert('ذخیره خدمت ناموفق بود: '+error.message);
  }
}
function editService(id){
const s=services.find(x=>x.id===id);if(!s)return;
$('s_id').value=s.id;$('s_name').value=s.name;$('s_icon').value=s.icon;$('s_short').value=s.short||'';$('s_desc').value=s.desc||'';$('s_detail').value=s.detail||'';$('s_price').value=s.price||0;$('s_packages').value=(s.packages||[]).map(p=>p.name+' | '+p.price).join('\n');$('s_features').value=(s.features||[]).join('\n');
document.querySelector('.admin-tabs button:nth-child(2)').click();
}
async function delService(id){
if(!onlineReady()){alert('ابتدا اتصال Supabase را در config.js کامل کنید.');return}
if(!confirm('این خدمت حذف شود؟'))return;
const {error}=await supabaseClient.from('services').delete().eq('id',id);if(error){alert('حذف انجام نشد: '+error.message);return}
services=services.filter(s=>s.id!==id);persistLocal();renderServices();renderAdminLists();
}
let medoraWorkSaving=false;
function setWorkUploadStatus(message,percent=null,error=false){
 const box=$('w_upload_status'),bar=$('w_upload_bar'),label=$('w_upload_label');
 if(!box)return;
 box.hidden=!message;
 if(label)label.textContent=message||'';
 if(bar){bar.style.width=percent===null?'0%':Math.max(0,Math.min(100,percent))+'%';bar.parentElement.hidden=percent===null;}
 box.classList.toggle('is-error',!!error);
}
async function uploadMedoraPortfolioFile(file,path){
 const bucket=supabaseClient.storage.from('medora-portfolio');
 if(file.size>6*1024*1024){
  if(!window.tus?.Upload)throw new Error('ابزار بارگذاری مطمئن فایل‌های بزرگ بارگذاری نشده است. صفحه را تازه‌سازی کنید.');
  const {data:{session},error:sessionError}=await supabaseClient.auth.getSession();
  if(sessionError)throw sessionError;
  if(!session?.access_token)throw new Error('نشست مدیر منقضی شده است؛ دوباره وارد پنل مدیریت شوید.');
  const cfg=window.MEDORA_CONFIG||{};
  return await new Promise((resolve,reject)=>{
   const upload=new window.tus.Upload(file,{
    endpoint:'https://jalsvqvxidmfhsjpafrr.storage.supabase.co/storage/v1/upload/resumable',
    retryDelays:[0,2000,5000,10000,20000],
    headers:{authorization:'Bearer '+session.access_token,apikey:cfg.SUPABASE_PUBLISHABLE_KEY||'', 'x-upsert':'false'},
    uploadDataDuringCreation:true,removeFingerprintOnSuccess:true,
    metadata:{bucketName:'medora-portfolio',objectName:path,contentType:file.type||'application/octet-stream',cacheControl:'3600'},
    chunkSize:6*1024*1024,
    onError:error=>reject(error),
    onProgress:(sent,total)=>setWorkUploadStatus('در حال بارگذاری مطمئن فایل: '+Math.round(sent/total*100)+'٪',sent/total*100),
    onSuccess:()=>resolve()
   });
   upload.findPreviousUploads().then(previous=>{
    if(previous.length)upload.resumeFromPreviousUpload(previous[0]);
    upload.start();
   }).catch(reject);
  });
 }
 setWorkUploadStatus('در حال بارگذاری فایل...',null);
 const {error}=await bucket.upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream',cacheControl:'3600'});
 if(error)throw error;
}
async function saveWork(event){
 event?.preventDefault?.();event?.stopPropagation?.();
 if(medoraWorkSaving)return;
 if(!onlineReady()){alert('ابتدا اتصال Supabase را در config.js کامل کنید.');return}
 const title=$('w_title').value.trim(),file=$('w_file').files[0],link=$('w_image').value.trim();
 if(!title){alert('عنوان نمونه‌کار را وارد کنید.');return}
 if(!file&&!link){alert('یک عکس یا فیلم انتخاب کنید یا لینک فایل بدهید.');return}
 if(file&&!file.type.startsWith('image/')&&!file.type.startsWith('video/')){alert('فقط فایل عکس یا ویدئو قابل ثبت است.');return}
 const button=document.querySelector('#panel-works button[onclick*="saveWork"]');
 medoraWorkSaving=true;if(button){button.disabled=true;button.dataset.originalText=button.textContent;button.textContent='در حال آماده‌سازی...'}
 let uploadedPath=null;
 try{
  let mediaUrl=link,type=/\.(mp4|webm|mov|m4v)(\?|$)/i.test(link)?'video':'image';
  if(file){
   const ext=(file.name.match(/\.([a-z0-9]{1,8})$/i)||[])[1]||'bin';
   const path='works/'+Date.now()+'-'+Math.random().toString(36).slice(2,9)+'.'+ext.toLowerCase();
   uploadedPath=path;
   setWorkUploadStatus(file.size>6*1024*1024?'در حال شروع بارگذاری مرحله‌ای...':'در حال بارگذاری فایل...',0);
   await uploadMedoraPortfolioFile(file,path);
   const {data}=supabaseClient.storage.from('medora-portfolio').getPublicUrl(path);
   mediaUrl=data.publicUrl;type=file.type.startsWith('video/')?'video':'image';
  }
  setWorkUploadStatus('فایل بارگذاری شد؛ در حال ثبت اطلاعات نمونه‌کار...',100);
  const row={title,description:$('w_desc').value,service_id:$('w_service').value||null,media_url:mediaUrl,media_type:type};
  const {data,error}=await supabaseClient.from('portfolio').insert(row).select().single();
  if(error)throw error;
  works.unshift({id:data.id,title:data.title,desc:data.description||'',image:data.media_url,type:data.media_type,service:data.service_id});
  persistLocal();renderWorks();renderAdminLists();
  ['w_title','w_desc','w_image'].forEach(k=>$(k).value='');$('w_file').value='';
  setWorkUploadStatus('نمونه‌کار با موفقیت ثبت شد.',100);
  alert('نمونه‌کار با موفقیت در سایت ثبت شد.');
 }catch(error){
  console.error('Medora portfolio upload failed:',error);
  if(uploadedPath){
   try{await supabaseClient.storage.from('medora-portfolio').remove([uploadedPath])}catch(cleanupError){console.warn('Upload cleanup failed:',cleanupError)}
  }
  const detail=error?.message||error?.error||String(error);
  setWorkUploadStatus('ثبت نمونه‌کار انجام نشد: '+detail,null,true);
  alert('ثبت نمونه‌کار انجام نشد.\n'+detail);
 }finally{
  medoraWorkSaving=false;
  if(button){button.disabled=false;button.textContent=button.dataset.originalText||'بارگذاری و افزودن نمونه‌کار';delete button.dataset.originalText}
 }
}
async function delWork(id){
if(!onlineReady()){alert('ابتدا اتصال Supabase را در config.js کامل کنید.');return}
if(!confirm('این نمونه‌کار حذف شود؟'))return;
const item=works.find(w=>String(w.id)===String(id));
const {error}=await supabaseClient.from('portfolio').delete().eq('id',id);if(error){alert('حذف نمونه‌کار ناموفق بود: '+error.message);return}
if(item?.image){const marker='/object/public/medora-portfolio/';const at=item.image.indexOf(marker);if(at>=0){const path=item.image.slice(at+marker.length);await supabaseClient.storage.from('medora-portfolio').remove([decodeURIComponent(path)]).catch(()=>{})}}
works=works.filter(w=>String(w.id)!==String(id));persistLocal();renderWorks();renderAdminLists();
}
function renderAdminLists(){
$('adminServiceList').innerHTML=services.map(s=>`<div class="admin-item"><span>${esc(s.icon)} <b>${esc(s.name)}</b></span><span><button class="btn btn-line" onclick="editService('${esc(s.id)}')">ویرایش</button> <button class="btn btn-line" onclick="delService('${esc(s.id)}')">حذف</button></span></div>`).join('');
$('adminWorkList').innerHTML=works.map(w=>`<div class="admin-item"><span><b>${esc(w.title)}</b><br><small>${esc(w.desc)} · ${w.type==='video'?'ویدئو':'تصویر'}</small></span><button class="btn btn-line" onclick="delWork('${esc(w.id)}')">حذف</button></div>`).join('');
$('w_service').innerHTML='<option value="">بدون دسته‌بندی</option>'+services.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
}
async function loadOnlineContent(){
if(!onlineReady())return;
const [settingsRes,servicesRes,worksRes]=await Promise.all([
supabaseClient.from('site_settings').select('content').eq('id',1).maybeSingle(),
supabaseClient.from('services').select('*').eq('active',true),
supabaseClient.from('portfolio').select('*').order('created_at',{ascending:false}).limit(50)
]);
if(settingsRes.error)console.warn(settingsRes.error);else if(settingsRes.data?.content){site={...DEFAULT_SITE,...settingsRes.data.content};applySite();applyAnimationSettings()}
if(servicesRes.error)console.warn(servicesRes.error);else if(servicesRes.data?.length){services=servicesRes.data.map(r=>({id:r.id,name:r.name,icon:r.icon||'✦',short:r.short_description||'',desc:r.description||'',detail:r.detail||'',price:Number(r.price||0),packages:r.packages||[],features:r.features||[],active:r.active}));renderServices()}
if(worksRes.error)console.warn(worksRes.error);else if(worksRes.data){works=worksRes.data.map(r=>({id:r.id,title:r.title,desc:r.description||'',image:r.media_url||'',type:r.media_type||'image',service:r.service_id}));renderWorks()}
persistLocal();renderAdminListsIfVisible();
}
function renderAdminListsIfVisible(){if(currentUser)renderAdminLists()}
async function seedServicesIfEmpty(){
if(!onlineReady())return;
const {data,error}=await supabaseClient.from('services').select('id').limit(1);if(error||data?.length)return;
const rows=DEFAULT_SERVICES.map(s=>({name:s.name,icon:s.icon,short_description:s.short,description:s.desc,detail:s.detail,price:s.price,packages:s.packages,features:s.features,active:true}));
const {data:insertedServices,error:insertError}=await supabaseClient.from('services').insert(rows).select();if(!insertError&&insertedServices){services=insertedServices.map(r=>({id:r.id,name:r.name,icon:r.icon||'✦',short:r.short_description||'',desc:r.description||'',detail:r.detail||'',price:Number(r.price||0),packages:r.packages||[],features:r.features||[],active:r.active}));persistLocal();renderServices();renderAdminLists()}
}
applySite();applyAnimationSettings();renderServices();renderWorks();loadOnlineContent().catch(e=>console.warn(e));restoreSession().catch(e=>console.warn(e));


// MEDORA animation preferences - persisted in site_settings for all visitors.
function applyAnimationSettings(){
  const prefs={welcome:true,hover:true,scroll:true,cinematic:true,...(site.animations||{})};
  document.body.classList.toggle('no-welcome-animation',!prefs.welcome);
  document.body.classList.toggle('no-hover-animation',!prefs.hover);
  document.body.classList.toggle('no-scroll-animation',!prefs.scroll);
  document.body.classList.toggle('no-cinematic-motion',!prefs.cinematic);
  const fields={animWelcome:'welcome',animHover:'hover',animScroll:'scroll',animCinematic:'cinematic'};
  Object.entries(fields).forEach(([id,key])=>{const el=$(id);if(el)el.checked=!!prefs[key]});
  initScrollReveal();
}
function initScrollReveal(){
  const enabled=site.animations?.scroll!==false;
  const targets=document.querySelectorAll('.section, .service-card, .contact-card, .work-tile');
  if(!enabled){
    targets.forEach(el=>el.classList.remove('medora-reveal','medora-visible'));
    return;
  }
  if(!('IntersectionObserver' in window)){
    targets.forEach(el=>el.classList.add('medora-visible'));
    return;
  }
  if(window.medoraRevealObserver)window.medoraRevealObserver.disconnect();
  window.medoraRevealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('medora-visible');
      }else{
        entry.target.classList.remove('medora-visible');
      }
    });
  },{threshold:.10,rootMargin:'0px 0px -4% 0px'});
  targets.forEach(el=>{
    el.classList.add('medora-reveal');
    window.medoraRevealObserver.observe(el);
  });
}
async function saveAnimationSettings(){
  site.animations={
    welcome:$('animWelcome').checked,
    hover:$('animHover').checked,
    scroll:$('animScroll').checked,
    cinematic:$('animCinematic').checked
  };
  applyAnimationSettings();
  persistLocal();
  try{
    await saveSettingsOnline();
    alert('تنظیمات انیمیشن برای بازدیدکنندگان سایت ذخیره شد.');
  }catch(e){
    alert('تنظیمات روی همین دستگاه اعمال شد؛ برای ذخیره آنلاین، ابتدا اتصال Supabase را کامل کنید. '+(e.message||''));
  }
}
window.addEventListener('popstate',()=>{
  if($('detailView') && $('detailView').style.display==='block')showHome(true);
});
document.addEventListener('DOMContentLoaded',applyAnimationSettings);


/* MEDORA global button ripple: one short-lived wave per actual tap */
(function initMedoraButtonRipple(){
 if(window.__medoraRippleReady)return;
 window.__medoraRippleReady=true;
 const selector='button,.btn,[role="button"],.admin-fab,.menu-btn';
 function wave(target,x,y){
  const button=target.closest(selector);
  if(!button||button.disabled||button.getAttribute('aria-disabled')==='true')return;
  const rect=button.getBoundingClientRect();
  const span=document.createElement('span');
  span.className='medora-ripple';
  span.style.setProperty('--ripple-x',(x-rect.left)+'px');
  span.style.setProperty('--ripple-y',(y-rect.top)+'px');
  button.appendChild(span);
  span.addEventListener('animationend',()=>span.remove(),{once:true});
  setTimeout(()=>span.remove(),850);
 }
 document.addEventListener('pointerdown',event=>wave(event.target,event.clientX,event.clientY),{passive:true,capture:true});
 document.addEventListener('click',event=>{
  if(event.detail===0){
   const button=event.target.closest?.(selector);
   if(button){const rect=button.getBoundingClientRect();wave(button,rect.left+rect.width/2,rect.top+rect.height/2)}
  }
 },true);
})();
