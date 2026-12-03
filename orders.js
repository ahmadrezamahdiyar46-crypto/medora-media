/* MEDORA order flow. Requires the existing Supabase client and MEDORA globals. */
(() => {
  'use strict';
  const CART_KEY = 'medora_cart_v1';
  const TOKEN_KEY = 'medora_order_access_v1';
  let cart = (() => { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { return []; } })();
  const money = n => Number(n || 0).toLocaleString('fa-IR') + ' تومان';
  const statusLabel = s => ({pending:'در انتظار بررسی',reviewing:'در حال بررسی',approved:'تأیید شده',in_progress:'در حال انجام',completed:'تکمیل شده',cancelled:'لغو شده'})[s] || s || 'در انتظار بررسی';
  const safe = v => typeof esc === 'function' ? esc(v) : String(v ?? '');
  const saveCart = () => localStorage.setItem(CART_KEY, JSON.stringify(cart));
  const orderToken = () => localStorage.getItem(TOKEN_KEY) || '';
  const getRoot = () => {
    let root = document.getElementById('medoraOrderRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'medoraOrderRoot';
      document.body.appendChild(root);
    }
    return root;
  };
  const makeModal = (id, title, body) => `
    <div class="mo-overlay" id="${id}" role="dialog" aria-modal="true">
      <section class="mo-dialog">
        <header class="mo-head"><h2>${title}</h2><button class="mo-close" type="button" onclick="closeOrderModal('${id}')" aria-label="بستن">×</button></header>
        ${body}
      </section>
    </div>`;
  window.closeOrderModal = id => { const el=document.getElementById(id); if(el) el.remove(); };
  window.openCart = () => renderCartModal();
  window.openMyOrders = () => renderMyOrders();

  function ensureMobileOrderLinks() {
    const menu=document.getElementById('mobileMenu');
    if(!menu) return;
    if(!menu.querySelector('[data-medora-my-orders]')) {
      const ordersButton=document.createElement('button');
      ordersButton.type='button'; ordersButton.dataset.medoraMyOrders='1';
      ordersButton.textContent='سفارش‌های من'; ordersButton.addEventListener('click',()=>{menu.hidden=true;window.openMyOrders();});
      menu.appendChild(ordersButton);
    }
    if(!menu.querySelector('[data-medora-cart]')) {
      const cartButton=document.createElement('button');
      cartButton.type='button'; cartButton.dataset.medoraCart='1';
      cartButton.textContent='تکمیل سفارش'; cartButton.addEventListener('click',()=>{menu.hidden=true;window.openCart();});
      menu.appendChild(cartButton);
    }
  }

  function renderOrderControls(serviceId) {
    const s = services.find(x => String(x.id) === String(serviceId));
    const host = document.getElementById('detailContent');
    if (!s || !host || host.querySelector('.mo-add-order')) return;
    const packs = Array.isArray(s.packages) ? s.packages : [];
    const options = packs.length
      ? packs.map((p,i)=>`<option value="${i}">${safe(p.name)} — ${money(p.price)}</option>`).join('')
      : `<option value="base">تعرفه پایه — ${Number(s.price)>0?money(s.price):'پس از بررسی مدیر'}</option>`;
    const box = document.createElement('section');
    box.className = 'mo-add-order';
    box.innerHTML = `<div class="mo-add-copy"><span class="eyebrow">START YOUR ORDER</span><h3>ثبت سفارش این خدمت</h3><p>پکیج موردنظر را انتخاب کنید و در بخش پروژه‌های من، توضیحات اختصاصی خود را بنویسید.</p></div>
      <div class="mo-add-controls">
        <label for="moPackage">انتخاب پکیج</label><select id="moPackage">${options}</select>
        <button class="btn btn-gold" type="button" id="moAddBtn">افزودن به پروژه‌های من</button>
      </div>`;
    host.appendChild(box);
    box.querySelector('#moAddBtn').addEventListener('click', () => {
      const val=box.querySelector('#moPackage').value;
      const p=val==='base'?null:packs[Number(val)];
      cart.push({
        key: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+Math.random()),
        service_id:String(s.id), service_name:s.name,
        package_name:p?.name || 'تعرفه پایه',
        unit_price:Number(p?.price ?? s.price ?? 0),
        description:''
      });
      saveCart();
      renderCartButton();
      box.querySelector('#moAddBtn').textContent='به پروژه‌های من اضافه شد ✓';
      setTimeout(()=>{if(box.querySelector('#moAddBtn'))box.querySelector('#moAddBtn').textContent='افزودن به پروژه‌های من'},1600);
    });
  }

  function renderCartButton() {
    let b = document.getElementById('moCartFloat');

    if (!cart.length) {
      if (b) b.hidden = true;
      return;
    }

    if (!b) {
      b = document.createElement('button');
      b.id = 'moCartFloat';
      b.className = 'mo-cart-float';
      b.type = 'button';
      b.onclick = window.openCart;
      document.body.appendChild(b);
    }

    b.hidden = false;
    b.innerHTML = `پروژه‌های من <span>${cart.length.toLocaleString('fa-IR')}</span>`;
  }

  function renderCartModal() {
    const items = cart.map((it,i)=>`<article class="mo-cart-item">
      <div class="mo-item-title"><b>${safe(it.service_name)}</b><span>${safe(it.package_name)} · ${Number(it.unit_price)>0?money(it.unit_price):'قیمت پس از بررسی'}</span></div>
      <label>توضیحات و خواسته‌های شما برای این خدمت</label>
      <textarea data-desc="${i}" rows="3" placeholder="جزئیات پروژه، تاریخ مدنظر، سبک موردنظر و...">${safe(it.description)}</textarea>
      <button class="mo-remove" type="button" data-remove="${i}">حذف خدمت</button>
    </article>`).join('');
    const total=cart.reduce((a,x)=>a+Number(x.unit_price||0),0);
    getRoot().innerHTML=makeModal('moCartModal','پروژه‌های من',`
      <div class="mo-body">
      ${items || '<p class="mo-empty">فهرست پروژه‌های انتخابی شما خالی است. از بخش خدمات، یک خدمت یا پکیج انتخاب کنید.</p>'}
      ${cart.length?`<div class="mo-total"><span>جمع برآورد اولیه</span><b>${money(total)}</b></div><p class="mo-note">مبلغ‌های نمایش‌داده‌شده برآورد اولیه‌اند؛ مبلغ نهایی پس از بررسی و تأیید مدیر مشخص می‌شود.</p>
      <div class="mo-checkout"><h3>اطلاعات ثبت سفارش</h3>
      <label for="moCustomerName">نام و نام خانوادگی</label><input id="moCustomerName" autocomplete="name" maxlength="100" placeholder="نام کامل شما">
      <label for="moCustomerPhone">شماره تماس</label><input id="moCustomerPhone" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="مثلاً 09123456789">
      <button class="btn btn-gold" id="moSubmitOrder" type="button">ثبت سفارش و دریافت فاکتور</button></div>`:''}
      </div>`);
    document.querySelectorAll('#moCartModal [data-desc]').forEach(el=>el.addEventListener('input',e=>{cart[Number(e.target.dataset.desc)].description=e.target.value;saveCart()}));
    document.querySelectorAll('#moCartModal [data-remove]').forEach(el=>el.addEventListener('click',e=>{cart.splice(Number(e.currentTarget.dataset.remove),1);saveCart();renderCartModal();renderCartButton()}));
    const submit=document.getElementById('moSubmitOrder');
    if(submit)submit.addEventListener('click',submitOrder);
    renderCartButton();
  }

  async function submitOrder() {
    if(!window.supabase || !supabaseClient){alert('اتصال پایگاه داده برقرار نیست.');return;}
    if(!cart.length){alert('هنوز پروژه‌ای انتخاب نکرده‌اید.');return;}
    const name=document.getElementById('moCustomerName').value.trim();
    const phone=document.getElementById('moCustomerPhone').value.trim();
    if(name.length<3){alert('نام و نام خانوادگی را کامل وارد کنید.');return;}
    if(!/^[+0-9۰-۹٠-٩\s()-]{8,20}$/.test(phone)){alert('شماره تماس را درست وارد کنید.');return;}
    const btn=document.getElementById('moSubmitOrder');btn.disabled=true;btn.textContent='در حال ثبت سفارش…';
    const items=cart.map(x=>({service_id:x.service_id,service_name:x.service_name,package_name:x.package_name,unit_price:Number(x.unit_price||0),description:x.description||''}));
    const total=items.reduce((a,x)=>a+x.unit_price,0);
    try {
      const {data,error}=await supabaseClient.rpc('medora_create_order',{p_customer_name:name,p_phone:phone,p_items:items,p_total:total});
      if(error)throw error;
      if(!data?.access_token || !data?.invoice_no)throw new Error('پاسخ ثبت سفارش کامل دریافت نشد.');
      localStorage.setItem(TOKEN_KEY,data.access_token);
      const invoice={invoice_no:data.invoice_no,created_at:data.created_at||new Date().toISOString(),customer_name:name,phone,items,total,status:'در انتظار بررسی'};
      cart=[];saveCart();renderCartButton();window.closeOrderModal('moCartModal');
      showInvoice(invoice);
    } catch(e) {
      btn.disabled=false;btn.textContent='ثبت سفارش و دریافت فاکتور';
      alert('ثبت سفارش انجام نشد: '+(e.message||'خطای نامشخص')+'\\nاگر هنوز مهاجرت سفارش‌ها را در Supabase اجرا نکرده‌اید، ابتدا فایل SQL همراه بسته را اجرا کنید.');
    }
  }

  function invoiceHtml(o) {
    const rows=(o.items||[]).map((it,i)=>`<tr><td>${i+1}</td><td>${safe(it.service_name)}<small>${safe(it.package_name)}</small><small>${safe(it.description||'')}</small></td><td>${Number(it.unit_price)>0?money(it.unit_price):'پس از بررسی'}</td></tr>`).join('');
    return `<div class="mo-invoice" id="moInvoice">
      <div class="mo-invoice-top"><div><div class="mo-invoice-brand">MEDORA</div><small>MEDIA TEAM</small></div><div class="mo-invoice-title"><h2>فاکتور ثبت سفارش</h2><b>${safe(o.invoice_no)}</b></div></div>
      <div class="mo-invoice-meta"><div><span>تاریخ ثبت</span><b>${new Date(o.created_at||Date.now()).toLocaleString('fa-IR')}</b></div><div><span>وضعیت سفارش</span><b class="mo-status">${safe(statusLabel(o.status))}</b></div></div>
      <div class="mo-customer"><div><span>نام مشتری</span><b>${safe(o.customer_name)}</b></div><div><span>شماره تماس</span><b dir="ltr">${safe(o.phone)}</b></div></div>
      <table class="mo-invoice-table"><thead><tr><th>ردیف</th><th>شرح خدمات و توضیحات</th><th>مبلغ برآوردی</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="mo-invoice-total"><span>جمع برآورد اولیه</span><b>${money(o.total)}</b></div>
      <p class="mo-invoice-note">این سند رسید ثبت سفارش است و رسید پرداخت یا فاکتور مالیاتی محسوب نمی‌شود. مبلغ نهایی و زمان اجرا پس از بررسی و تأیید کارشناسان مدورا اعلام خواهد شد.</p>
      <div class="mo-invoice-foot">از اعتماد شما به گروه رسانه‌ای مدورا سپاسگزاریم.</div></div>`;
  }

  function showInvoice(o) {
    getRoot().innerHTML=makeModal('moInvoiceModal','سفارش شما ثبت شد',`<div class="mo-body">${invoiceHtml(o)}<div class="mo-invoice-actions"><button class="btn btn-gold" id="moPrintInvoice">چاپ / ذخیره PDF</button><button class="btn btn-line" type="button" onclick="closeOrderModal('moInvoiceModal')">بستن</button></div></div>`);
    document.getElementById('moPrintInvoice').addEventListener('click',()=>printInvoice(o));
  }
  function printInvoice(o) {
    const w=window.open('','_blank','width=850,height=900');
    if(!w){alert('مرورگر پنجره چاپ را مسدود کرد. اجازه بازشدن پنجره را فعال کنید.');return;}
    w.document.write(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>${safe(o.invoice_no)}</title><style>
      body{font-family:Tahoma,Arial,sans-serif;color:#222;padding:28px;line-height:2}.mo-invoice{max-width:760px;margin:auto;border:1px solid #ddd;border-radius:18px;padding:28px}.mo-invoice-top,.mo-invoice-meta,.mo-customer,.mo-invoice-total{display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap}.mo-invoice-brand{font-size:28px;font-weight:900;letter-spacing:4px;color:#98743a}.mo-invoice-title{text-align:left}.mo-invoice-meta,.mo-customer{background:#f6f3ed;padding:14px;border-radius:10px;margin:18px 0}.mo-invoice-meta div,.mo-customer div{display:grid}.mo-invoice-meta span,.mo-customer span{color:#777;font-size:12px}.mo-status{color:#946d27}.mo-invoice-table{width:100%;border-collapse:collapse;margin:22px 0}.mo-invoice-table th,.mo-invoice-table td{border-bottom:1px solid #ddd;padding:12px;text-align:right}.mo-invoice-table small{display:block;color:#666}.mo-invoice-total{border-top:2px solid #98743a;padding:16px;font-size:18px}.mo-invoice-note{background:#faf7ef;padding:14px;border-radius:10px;font-size:12px}.mo-invoice-foot{text-align:center;color:#777;margin-top:30px}@media print{body{padding:0}.mo-invoice{border:0}}
    </style><body>${invoiceHtml(o)}<script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  async function renderMyOrders() {
    const token=orderToken();
    getRoot().innerHTML=makeModal('moMyOrdersModal','سفارش‌های من',`<div class="mo-body" id="moMyOrdersBody">${token?'<p>در حال دریافت سفارش‌ها…</p>':'<p class="mo-empty">سفارشی روی این مرورگر ذخیره نشده است. پس از ثبت سفارش، فاکتور و سوابق آن از همین بخش قابل مشاهده خواهد بود.</p>'}</div>`);
    if(!token || !supabaseClient)return;
    const host=document.getElementById('moMyOrdersBody');
    try {
      const {data,error}=await supabaseClient.rpc('medora_get_my_orders',{p_access_token:token});
      if(error)throw error;
      const list=Array.isArray(data)?data:[];
      host.innerHTML=list.length?list.map((o,i)=>`<article class="mo-history-item">
        <div>
          <b>${safe(o.invoice_no)}</b>
          <span>${new Date(o.created_at).toLocaleString('fa-IR')} · ${safe(statusLabel(o.status))}</span>
        </div>
        <div class="mo-invoice-actions">
          <button class="btn btn-line" type="button" data-invoice="${i}">مشاهده فاکتور</button>
          <button class="btn btn-gold" type="button" data-download-invoice="${i}">دانلود فاکتور PDF</button>
        </div>
      </article>`).join(''):'<p class="mo-empty">هنوز سفارشی برای این دسترسی پیدا نشد.</p>';

      host.querySelectorAll('[data-invoice]').forEach(b=>
        b.addEventListener('click',()=>showInvoice(list[Number(b.dataset.invoice)]))
      );

      host.querySelectorAll('[data-download-invoice]').forEach(b=>
        b.addEventListener('click',()=>printInvoice(list[Number(b.dataset.downloadInvoice)]))
      );
    } catch(e) {host.innerHTML=`<p class="mo-empty">دریافت سفارش‌ها ممکن نشد: ${safe(e.message)}</p>`;}
  }

  function addAdminOrdersUI() {
    const tabs=document.querySelector('.admin-tabs'),area=document.getElementById('adminArea');
    if(!tabs||!area||tabs.querySelector('[data-mo-orders]'))return;
    const button=document.createElement('button');button.type='button';button.dataset.moOrders='1';button.textContent='سفارش‌های مشتریان';button.onclick=function(){tab('orders',this);loadAdminOrders();};tabs.appendChild(button);
    const panel=document.createElement('div');panel.className='admin-panel';panel.id='panel-orders';
    panel.innerHTML='<h3>مدیریت سفارش‌های مشتریان</h3><p class="tiny">اطلاعات تماس، خدمات انتخابی و توضیحات مشتری را بررسی و وضعیت سفارش را به‌روزرسانی کنید.</p><div id="moAdminOrdersList"><p class="tiny">برای مشاهده سفارش‌ها، این بخش را باز کنید.</p></div>';
    area.appendChild(panel);
  }
  
async function loadAdminOrders() {
  const host = document.getElementById('moAdminOrdersList');
  if (!host || !currentUser || !supabaseClient) return;

  host.innerHTML = '<p class="tiny">در حال دریافت سفارش‌ها…</p>';

  const { data, error } = await supabaseClient
    .from('orders')
    .select('id,invoice_no,customer_name,phone,items,total,status,created_at,reserved_for,reserved_slot')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    host.innerHTML = `<p class="mo-admin-error">خطا در دریافت سفارش‌ها: ${safe(error.message)}</p>`;
    return;
  }

  if (!data?.length) {
    host.innerHTML = '<p class="mo-empty">هنوز سفارشی ثبت نشده است.</p>';
    return;
  }

  host.innerHTML = data.map(o => {
    const dateText = o.reserved_for
      ? new Date(o.reserved_for + 'T12:00:00+03:30').toLocaleDateString('fa-IR-u-ca-persian')
      : '';

    const slotText = {
      morning: 'صبح الی ظهر | 07:00 الی 14:00',
      evening: 'عصر الی شب | 16:00 الی 22:00',
      legacy: 'رزرو قدیمی؛ بازه نامشخص'
    }[o.reserved_slot] || '';

    const bookingText = o.reserved_for
      ? `رزرو: ${dateText}${slotText ? ' · ' + slotText : ''}`
      : 'بدون تاریخ رزرو';

    return `
      <article class="mo-admin-order">
        <div class="mo-admin-order-head">
          <div>
            <b>${safe(o.invoice_no)}</b>
            <span>${safe(o.customer_name)} · ${safe(o.phone)}</span>
            <small>${new Date(o.created_at).toLocaleString('fa-IR')}</small>
            <small>${safe(bookingText)}</small>
          </div>
          <b>${money(o.total)}</b>
        </div>

        <div class="mo-admin-items">
          ${(o.items || []).map(it => `
            <div>
              <b>${safe(it.service_name)} / ${safe(it.package_name)}</b>
              <p>${safe(it.description || 'بدون توضیحات')}</p>
            </div>
          `).join('')}
        </div>

        <div class="mo-admin-actions">
          <select id="moStatus-${safe(o.id)}">
            <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>در انتظار بررسی</option>
            <option value="reviewing" ${o.status === 'reviewing' ? 'selected' : ''}>در حال بررسی</option>
            <option value="approved" ${o.status === 'approved' ? 'selected' : ''}>تأیید شده</option>
            <option value="in_progress" ${o.status === 'in_progress' ? 'selected' : ''}>در حال انجام</option>
            <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>تکمیل شده</option>
            <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>لغو شده</option>
          </select>

          <button class="btn btn-gold" type="button" data-save-status="${safe(o.id)}">
            ذخیره وضعیت
          </button>

          <button
            class="btn btn-line"
            type="button"
            data-reject-order="${safe(o.id)}"
            ${o.status === 'cancelled' ? 'disabled' : ''}
          >
            ${o.status === 'cancelled' ? 'سفارش رد شده' : 'رد سفارش'}
          </button>
        </div>
      </article>
    `;
  }).join('');

  host.querySelectorAll('[data-save-status]').forEach(b => {
    b.addEventListener('click', async () => {
      const id = b.dataset.saveStatus;
      const status = document.getElementById('moStatus-' + id).value;

      b.disabled = true;

      const { error: updateError } = await supabaseClient.rpc(
        'medora_admin_update_order_status',
        { p_order_id: id, p_new_status: status }
      );

      b.disabled = false;

      if (updateError) {
        alert('به‌روزرسانی وضعیت انجام نشد: ' + updateError.message);
      } else {
        alert('وضعیت سفارش به‌روزرسانی شد.');
        loadAdminOrders();
      }
    });
  });

  host.querySelectorAll('[data-reject-order]').forEach(b => {
    b.addEventListener('click', async () => {
      const id = b.dataset.rejectOrder;

      if (!confirm('آیا مطمئنی می‌خواهی این سفارش را رد کنی؟ بازه زمانی آن آزاد خواهد شد.')) {
        return;
      }

      b.disabled = true;
      b.textContent = 'در حال لغو…';

      const { error: updateError } = await supabaseClient.rpc(
        'medora_admin_update_order_status',
        { p_order_id: id, p_new_status: 'cancelled' }
      );

      if (updateError) {
        b.disabled = false;
        b.textContent = 'رد سفارش';
        alert('رد سفارش انجام نشد: ' + updateError.message);
      } else {
        alert('سفارش با موفقیت رد شد و بازه رزرو آن آزاد شد.');
        loadAdminOrders();
      }
    });
  });
}


  function renderEnamad() {
    const slot=document.getElementById('enamadSlot');if(!slot)return;
    const image=site.enamadImage||'',link=site.enamadLink||'';
    const validUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'&&x.hostname==='trustseal.enamad.ir'}catch{return false}};
    if(!validUrl(image)||!validUrl(link)){slot.hidden=true;slot.innerHTML='';return;}
    slot.hidden=false;slot.innerHTML=`<a href="${safe(link)}" target="_blank" rel="noopener noreferrer" aria-label="مشاهده اعتبار نماد اعتماد"><img src="${safe(image)}" alt="نماد اعتماد الکترونیکی"></a>`;
  }

  function addEnamadAdminFields() {
    const panel=document.getElementById('panel-contactAdmin');if(!panel||panel.querySelector('#e_enamadImage'))return;
    const box=document.createElement('div');box.className='mo-enamad-admin';
    box.innerHTML='<h3>نماد اعتماد الکترونیکی</h3><p class="tiny">پس از دریافت اینماد، نشانی تصویر رسمی و پیوند اعتبارسنجی را از پنل اینماد وارد کنید. تا آن زمان هیچ نشان تأییدنشده‌ای نمایش داده نمی‌شود.</p><label>نشانی تصویر رسمی (trustseal.enamad.ir)</label><input id="e_enamadImage" type="url" placeholder="https://trustseal.enamad.ir/..."><label>پیوند اعتبارسنجی رسمی</label><input id="e_enamadLink" type="url" placeholder="https://trustseal.enamad.ir/...">';
    panel.appendChild(box);
  }
  const oldFillAdmin=window.fillAdmin;
  if(typeof oldFillAdmin==='function')window.fillAdmin=function(){oldFillAdmin();addEnamadAdminFields();document.getElementById('e_enamadImage').value=site.enamadImage||'';document.getElementById('e_enamadLink').value=site.enamadLink||'';};
  const oldSaveContact=window.saveContact;
  if(typeof oldSaveContact==='function')window.saveContact=async function(){
    const image=document.getElementById('e_enamadImage')?.value.trim()||'';
    const link=document.getElementById('e_enamadLink')?.value.trim()||'';
    const validUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'&&x.hostname==='trustseal.enamad.ir'}catch{return false}};
    if((image||link)&&(!validUrl(image)||!validUrl(link))){alert('برای نمایش نماد، هر دو نشانی باید از دامنه رسمی trustseal.enamad.ir باشند.');return;}
    site.enamadImage=image;site.enamadLink=link;
    await oldSaveContact();renderEnamad();
  };

  const oldLoadOnlineContent=window.loadOnlineContent;
  if(typeof oldLoadOnlineContent==='function')window.loadOnlineContent=async function(){await oldLoadOnlineContent();renderEnamad();};
  const oldOpenService=window.openService;
  if(typeof oldOpenService==='function')window.openService=async function(id){await oldOpenService(id);renderOrderControls(id);};
  const oldAdminLogin=window.adminLogin;
  if(typeof oldAdminLogin==='function')window.adminLogin=async function(){await oldAdminLogin();if(currentUser){addAdminOrdersUI();addEnamadAdminFields();await loadAdminOrders();}};
  const oldRestoreSession=window.restoreSession;
  if(typeof oldRestoreSession==='function')window.restoreSession=async function(){await oldRestoreSession();if(currentUser){addAdminOrdersUI();addEnamadAdminFields();await loadAdminOrders();}};
  renderCartButton();
  ensureMobileOrderLinks();
  addAdminOrdersUI();
  addEnamadAdminFields();
  renderEnamad();
  if(typeof window.loadOnlineContent==='function')window.loadOnlineContent().catch(e=>console.warn(e));
  if(currentUser)loadAdminOrders();
  if(typeof window.restoreSession==='function')window.restoreSession().catch(e=>console.warn(e));
  window.addEventListener('storage',e=>{if(e.key===CART_KEY){cart=JSON.parse(e.newValue||'[]');renderCartButton();}});
})();
