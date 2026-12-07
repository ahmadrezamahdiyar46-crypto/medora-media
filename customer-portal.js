/* MEDORA customer accounts, Jalali booking calendar and read-only notifications. */
(() => {
  'use strict';

  const CUSTOMER_KEY = 'medora_customer_profile_v1';
  const PRIMARY_ADMIN = 'ahmadrezamahdiyar74@gmail.com';
  const $ = id => document.getElementById(id);
  const escText = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const toEnglishDigits = value => String(value ?? '').replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const digitsOnly = value => toEnglishDigits(value).replace(/\D/g, '');
  const readCustomer = () => { try { return JSON.parse(localStorage.getItem(CUSTOMER_KEY) || 'null'); } catch { return null; } };

  let customer = readCustomer();
  if (customer && !customer.session_token) { localStorage.removeItem(CUSTOMER_KEY); customer = null; }
  let pendingCheckout = false;
  let selectedBookingDate = '';
  let selectedBookingSlot = '';
  let reservedSlots = new Map();
  let calendarLoading = false;
  let lastCalendarLoadedAt = 0;

  const SLOT_LABELS = {
    morning: 'صبح الی ظهر',
    evening: 'عصر الی شب'
  };

  const SLOT_TIMES = {
    morning: '۰۷:۰۰ الی ۱۴:۰۰',
    evening: '۱۶:۰۰ الی ۲۲:۰۰'
  };

  const originalOpenCart = window.openCart;
  const originalOpenMyOrders = window.openMyOrders;

  function saveCustomer(value) {
    customer = value;
    if (customer) localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
    else localStorage.removeItem(CUSTOMER_KEY);
    renderAccount();
    updateNotificationBadge();
  }

  function customerRoot() {
    let root = $('medoraCustomerRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'medoraCustomerRoot';
      document.body.appendChild(root);
    }
    return root;
  }

  function closeCustomerModal() {
    const root = $('medoraCustomerRoot');
    if (root) root.innerHTML = '';
  }

  function showCustomerModal(title, body, compact = true) {
    customerRoot().innerHTML = `
      <div class="mo-overlay medora-customer-overlay" id="medoraCustomerModal">
        <section class="mo-dialog medora-customer-dialog ${compact ? 'is-compact' : ''}" role="dialog" aria-modal="true">
          <header class="mo-head">
            <h2>${escText(title)}</h2>
            <button class="mo-close" type="button" id="medoraCustomerClose" aria-label="بستن">×</button>
          </header>
          <div class="mo-body">${body}</div>
        </section>
      </div>`;
    $('medoraCustomerClose').addEventListener('click', closeCustomerModal);
    $('medoraCustomerModal').addEventListener('click', e => {
      if (e.target.id === 'medoraCustomerModal') closeCustomerModal();
    });
  }

  function renderAccount() {
    const host = $('medoraAccountArea');
    if (!host) return;
    const menuEntry = document.querySelector('[data-medora-account-entry]');
    if (menuEntry) menuEntry.hidden = !!customer;

    if (!customer) {
      host.innerHTML = '<div class="medora-account-actions"><button type="button" class="medora-account-login" onclick="openCustomerAccess(\'login\')">ورود</button><button type="button" class="medora-account-register" onclick="openCustomerAccess(\'register\')">ثبت‌نام</button></div>';
      updateCustomerPanelButton();
      return;
    }

    host.innerHTML = `
      <div class="medora-account-box" id="medoraAccountBox">
        <span class="medora-account-name">${escText(customer.full_name)}</span>
        <button type="button" class="medora-account-icon" id="medoraAccountToggle" aria-label="گزینه‌های حساب کاربری" aria-expanded="false" title="گزینه‌های حساب کاربری">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm0 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm0 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"/></svg>
        </button>
        <div class="medora-account-pop" id="medoraAccountPop" hidden>
          <button type="button" id="medoraLogoutButton"><span>↪</span> خروج از حساب کاربری</button>
        </div>
      </div>`;

    const toggle = $('medoraAccountToggle');
    const pop = $('medoraAccountPop');
    toggle.addEventListener('click', () => {
      pop.hidden = !pop.hidden;
      toggle.classList.toggle('is-open', !pop.hidden);
      toggle.setAttribute('aria-expanded', String(!pop.hidden));
    });

    $('medoraLogoutButton').addEventListener('click', async () => {
      try { if (customer?.session_token) await supabaseClient.rpc('medora_customer_logout_secure',{p_session_token:customer.session_token}); } catch {}
      saveCustomer(null);
      selectedBookingDate = '';
      selectedBookingSlot = '';
      closeCustomerModal();
      alert('از حساب کاربری خارج شدید.');
    });
    updateCustomerPanelButton();
  }

  function updateCustomerPanelButton() {
    const fab = document.querySelector('.admin-fab');
    if (!fab) return;
    const welcome = document.getElementById('welcome');
    if (welcome && getComputedStyle(welcome).display !== 'none') {
      fab.style.display = 'none';
      return;
    }
    const admin = !!(typeof currentUser !== 'undefined' && currentUser?.id && typeof isMedoraPrimaryAdmin === 'function' && isMedoraPrimaryAdmin());
    if (admin || customer?.is_manager_candidate === true) {
      fab.style.display = '';
      fab.textContent = '⚙ پنل مدیریت';
      fab.onclick = () => openAdmin();
    } else if (customer) {
      fab.style.display = '';
      fab.textContent = 'پنل شخصی';
      fab.onclick = openCustomerDashboard;
    } else {
      fab.style.display = 'none';
    }
  }

  function openCustomerDashboard() {
    if (!customer) { openCustomerAccess('login'); return; }
    showCustomerModal('پنل شخصی مشتری', `
      <div class="medora-personal-dashboard">
        <div class="medora-dashboard-welcome"><b>${escText(customer.full_name)}</b><p>به پنل شخصی مدورا خوش آمدید</p></div>
        <button type="button" class="btn btn-line" data-dashboard-action="profile">پروفایل من</button>
        <button type="button" class="btn btn-line" data-dashboard-action="orders">سفارش‌های من</button>
        <button type="button" class="btn btn-line" data-dashboard-action="messages">پیام‌های مدیر</button>
        <button type="button" class="btn btn-gold" data-dashboard-action="cart">تکمیل سفارش</button>
      </div>`, false);
    document.querySelectorAll('[data-dashboard-action]').forEach(button => button.addEventListener('click', () => {
      const action = button.dataset.dashboardAction;
      if (action === 'profile') openCustomerProfile();
      if (action === 'orders') openCustomerOrders();
      if (action === 'messages') openCustomerMessages();
      if (action === 'cart') { closeCustomerModal(); window.openCart(); }
    }));
  }

  function accessForm(mode = 'register') {
    const isRegister = mode === 'register';
    return `
      <div class="medora-auth-intro">
        <span class="eyebrow">MEDORA CUSTOMER</span>
        <h3>${isRegister ? 'ساخت حساب کاربری' : 'ورود به حساب کاربری'}</h3>
        <p>${isRegister ? 'اطلاعات خود را وارد کنید تا سفارش‌ها و رزروها در حساب شما ثبت شود.' : 'برای ورود، نام و نام خانوادگی و کد ملی ثبت‌شده را وارد کنید.'}</p>
      </div>
      <form id="medoraCustomerForm" class="medora-customer-form" data-mode="${mode}" novalidate>
        ${isRegister ? `
          <label for="mcFullName">نام و نام خانوادگی</label><input id="mcFullName" maxlength="100" autocomplete="name" required>
          <label for="mcPhone">شماره تلفن</label><input id="mcPhone" inputmode="numeric" maxlength="11" autocomplete="tel" placeholder="مثلاً 09123456789" required>
          <label for="mcNationalId">کد ملی</label><input id="mcNationalId" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="۱۰ رقم کد ملی" required>
          <label for="mcCity">شهر محل سکونت</label><input id="mcCity" maxlength="60" autocomplete="address-level2" placeholder="مثلاً شیراز" required>
        ` : `
          <label for="mcFullName">نام و نام خانوادگی</label><input id="mcFullName" maxlength="100" autocomplete="name" required>
          <label for="mcNationalId">کد ملی</label><input id="mcNationalId" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="۱۰ رقم کد ملی" required>
        `}
        <button class="btn btn-gold medora-auth-submit" type="submit">${isRegister ? 'ثبت‌نام و ادامه' : 'ورود به حساب'}</button>
        <button class="medora-auth-switch" type="button" id="medoraAuthSwitch">${isRegister ? 'قبلاً ثبت‌نام کرده‌ام؛ ورود' : 'حساب ندارم؛ ثبت‌نام'}</button>
        <p class="medora-auth-error" id="medoraAuthError" aria-live="polite"></p>
      </form>`;
  }

  function bindDigitInput(el, max) {
    if (!el) return;
    el.addEventListener('input', () => {
      el.value = digitsOnly(el.value).slice(0, max);
    });
  }

  function openCustomerProfile() {
    if (!customer) { openCustomerAccess('login'); return; }
    const avatar = customer.avatar_url || '';
    showCustomerModal('پروفایل من', `
      <form id="medoraProfileForm" class="medora-profile-form">
        <div class="medora-profile-avatar-wrap">
          <img id="medoraProfilePreview" class="medora-profile-avatar" src="${avatar || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ccircle cx=%2250%22 cy=%2250%22 r=%2250%22 fill=%22%23232323%22/%3E%3Ccircle cx=%2250%22 cy=%2238%22 r=%2217%22 fill=%22%23c5a15b%22/%3E%3Cpath d=%22M18 91c2-20 15-30 32-30s30 10 32 30%22 fill=%22%23c5a15b%22/%3E%3C/svg%3E'}" alt="عکس پروفایل">
          <div class="medora-profile-photo-actions">
            <button class="medora-profile-upload" id="medoraChooseGallery" type="button">انتخاب از گالری</button>
            <button class="medora-profile-upload" id="medoraChooseCamera" type="button">گرفتن عکس با دوربین</button>
          </div>
          <input id="medoraProfileGallery" type="file" accept="image/*" hidden>
          <input id="medoraProfileCamera" type="file" accept="image/*" capture="user" hidden>
        </div>
        <label>نام و نام خانوادگی</label><input id="medoraProfileName" maxlength="100" required value="${escText(customer.full_name)}">
        <label>شماره تلفن</label><input value="${escText(customer.phone)}" readonly dir="ltr">
        <label>شهر</label><input id="medoraProfileCity" maxlength="60" required value="${escText(customer.city || '')}">
        <p id="medoraProfileError" class="medora-auth-error" aria-live="polite"></p>
        <button class="btn btn-gold medora-auth-submit" type="submit">ذخیره تغییرات</button>
      </form>`, true);
    let avatarData = avatar;
    const handleProfilePhoto = e => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 500 * 1024) {
        $('medoraProfileError').textContent = 'عکس باید JPG، PNG یا WebP و حداکثر ۵۰۰ کیلوبایت باشد.';
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        avatarData = String(reader.result);
        $('medoraProfilePreview').src = avatarData;
        $('medoraProfileError').textContent = '';
      };
      reader.readAsDataURL(file);
    };
    $('medoraChooseGallery').addEventListener('click', () => $('medoraProfileGallery').click());
    $('medoraChooseCamera').addEventListener('click', () => $('medoraProfileCamera').click());
    $('medoraProfileGallery').addEventListener('change', handleProfilePhoto);
    $('medoraProfileCamera').addEventListener('change', handleProfilePhoto);
    $('medoraProfileForm').addEventListener('submit', async e => {
      e.preventDefault();
      const fullName = $('medoraProfileName').value.trim().replace(/\s+/g,' ');
      const city = $('medoraProfileCity').value.trim();
      const err = $('medoraProfileError');
      const btn = e.currentTarget.querySelector('[type="submit"]');
      if (fullName.length < 3 || city.length < 2) { err.textContent='نام و شهر را کامل وارد کنید.'; return; }
      btn.disabled = true; btn.textContent='در حال ذخیره…';
      try {
        const {data,error} = await supabaseClient.rpc('medora_customer_update_profile_secure', {
          p_session_token: customer.session_token,
          p_full_name: fullName, p_city: city, p_avatar_url: avatarData || null
        });
        if (error) throw error;
        if (!data) throw new Error('اطلاعات ذخیره نشد.');
        saveCustomer({...customer,full_name:fullName,city,avatar_url:avatarData});
        closeCustomerModal();
        showCustomerModal('تغییرات ذخیره شد', '<div class="medora-profile-success"><span>✓</span><h3>اطلاعات شما با موفقیت ویرایش شد</h3><p>اطلاعات حساب کاربری شما به‌روزرسانی شد.</p></div>', true);
      } catch (error) {
        err.textContent = error.message || 'ذخیره اطلاعات انجام نشد.';
        btn.disabled = false; btn.textContent='ذخیره تغییرات';
      }
    });
  }

  function openCustomerAccess(mode = 'register', fromCheckout = false) {
    if (customer && !fromCheckout) {
      showCustomerModal('حساب کاربری شما', `
        <div class="medora-order-success">
          <h3>${escText(customer.full_name)}</h3>
          <p dir="ltr">${escText(customer.phone)}</p>
          <p>${escText(customer.city || '')}</p>
          <button type="button" class="btn btn-line" id="medoraMenuLogout">خروج از حساب کاربری</button>
        </div>`, true);

      $('medoraMenuLogout').addEventListener('click', async () => {
        try { if (customer?.session_token) await supabaseClient.rpc('medora_customer_logout_secure',{p_session_token:customer.session_token}); } catch {}
        saveCustomer(null);
        closeCustomerModal();
      });
      return;
    }

    if (fromCheckout) pendingCheckout = true;

    showCustomerModal(mode === 'login' ? 'ورود مشتریان' : 'ثبت‌نام مشتریان', accessForm(mode), true);
    bindDigitInput($('mcPhone'), 11);
    bindDigitInput($('mcNationalId'), 10);

    $('medoraAuthSwitch').addEventListener('click', () => {
      openCustomerAccess(mode === 'register' ? 'login' : 'register', pendingCheckout);
    });

    $('medoraCustomerForm').addEventListener('submit', submitCustomerAccess);
  }

  async function submitCustomerAccess(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const mode = form.dataset.mode;
    const fullName = $('mcFullName').value.trim().replace(/\s+/g, ' ');
    const nationalId = digitsOnly($('mcNationalId').value);
    const errorHost = $('medoraAuthError');
    const button = form.querySelector('button[type="submit"]');
    if (fullName.length < 3 || fullName.length > 100) { errorHost.textContent = 'نام و نام خانوادگی معتبر نیست.'; return; }
    if (!/^\d{10}$/.test(nationalId)) { errorHost.textContent = 'کد ملی باید دقیقاً ۱۰ رقم باشد.'; return; }
    if (mode === 'register') {
      const phone = digitsOnly($('mcPhone').value);
      const city = $('mcCity').value.trim();
      if (!/^\d{11}$/.test(phone)) { errorHost.textContent = 'شماره تلفن باید دقیقاً ۱۱ رقم باشد.'; return; }
      if (city.length < 2) { errorHost.textContent = 'نام شهر محل سکونت را وارد کنید.'; return; }
    }
    if (!window.supabase || typeof supabaseClient === 'undefined' || !supabaseClient) {
      errorHost.textContent = 'اتصال پایگاه داده برقرار نیست.'; return;
    }
    button.disabled = true; button.textContent = mode === 'register' ? 'در حال ثبت‌نام…' : 'در حال ورود…';
    try {
      if (mode === 'register') {
        const phone = digitsOnly($('mcPhone').value);
        const city = $('mcCity').value.trim();
        const {error:regError} = await supabaseClient.rpc('medora_register_customer', {
          p_full_name:fullName,p_phone:phone,p_national_id:nationalId,p_city:city
        });
        if (regError) throw regError;
      }
      const {data,error} = await supabaseClient.rpc('medora_customer_login_secure', {
        p_full_name:fullName,p_national_id:nationalId
      });
      if (error) throw error;
      if (!data?.id || !data?.session_token) throw new Error('ورود امن انجام نشد. دوباره تلاش کنید.');
      const managerCandidate = data.is_manager_candidate === true;
      saveCustomer({
        id:data.id, full_name:data.full_name, phone:data.phone, city:data.city,
        avatar_url:data.avatar_url || '', session_token:data.session_token,
        is_manager_candidate:managerCandidate
      });
      closeCustomerModal();
      if (pendingCheckout) { pendingCheckout=false; window.openCart(); }
      else alert(mode === 'register' ? 'ثبت‌نام با موفقیت انجام شد.' : 'با موفقیت وارد حساب شدید.');
    } catch (error) {
      errorHost.textContent = error.message || 'عملیات انجام نشد. دوباره تلاش کنید.';
      button.disabled=false; button.textContent=mode === 'register' ? 'ثبت‌نام و ادامه' : 'ورود به حساب';
    }
  }


  async function ensureAnnouncementsAdminUI() {
    const tabs=document.querySelector('.admin-tabs'), area=$('adminArea');
    if(!tabs||!area||$('medoraAnnouncementsTab')) return;
    const button=document.createElement('button'); button.id='medoraAnnouncementsTab'; button.type='button'; button.textContent='اطلاع‌رسانی عمومی'; button.style.display='none';
    button.addEventListener('click',()=>{if(!(typeof currentUser!=='undefined'&&currentUser?.id))return alert('برای انتشار اطلاعیه باید مدیر وارد شده باشد.');tab('announcements',button);loadAdminAnnouncements();});
    tabs.appendChild(button);
    const panel=document.createElement('div'); panel.className='admin-panel'; panel.id='panel-announcements';
    panel.innerHTML=`<h3>اطلاع‌رسانی عمومی</h3><p class="tiny">این اطلاعیه برای همه مشتریان ثبت‌نام‌شده نمایش داده می‌شود و با پیام خصوصی تفاوت دارد.</p>
      <div class="field"><label>عنوان اطلاعیه</label><input id="medoraAnnouncementTitle" maxlength="160"></div>
      <div class="field"><label>متن اطلاعیه</label><textarea id="medoraAnnouncementMessage" maxlength="5000"></textarea></div>
      <button class="btn btn-gold" id="medoraAnnouncementSave">انتشار اطلاعیه</button><div id="medoraAnnouncementsList"></div>`;
    area.appendChild(panel);
    $('medoraAnnouncementSave').addEventListener('click',saveAdminAnnouncement);
  }
  async function loadAdminAnnouncements() {
    const host=$('medoraAnnouncementsList'); if(!host||!(typeof currentUser!=='undefined'&&currentUser?.id))return;
    host.innerHTML='<p class="tiny">در حال دریافت…</p>';
    const {data,error}=await supabaseClient.rpc('medora_admin_list_announcements');
    if(error){host.innerHTML=`<p class="medora-calendar-error">${escText(error.message)}</p>`;return;}
    host.innerHTML=(data||[]).map(a=>`<article class="medora-notice-message"><b>${escText(a.title)}</b><p>${escText(a.message).replace(/\\n/g,'<br>')}</p><small>${new Date(a.created_at).toLocaleString('fa-IR')}</small><button class="btn btn-line" data-ann-delete="${escText(a.id)}">حذف</button></article>`).join('')||'<p class="tiny">هنوز اطلاعیه‌ای ثبت نشده است.</p>';
    host.querySelectorAll('[data-ann-delete]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('این اطلاعیه حذف شود؟'))return;const {error}=await supabaseClient.rpc('medora_admin_delete_announcement',{p_id:b.dataset.annDelete});if(error)alert(error.message);else loadAdminAnnouncements();}));
  }
  async function saveAdminAnnouncement() {
    const title=$('medoraAnnouncementTitle')?.value.trim(),message=$('medoraAnnouncementMessage')?.value.trim();
    if(!title||!message){alert('عنوان و متن اطلاعیه را وارد کنید.');return;}
    const {error}=await supabaseClient.rpc('medora_admin_save_announcement',{p_title:title,p_message:message});
    if(error){alert(error.message);return;}
    $('medoraAnnouncementTitle').value='';$('medoraAnnouncementMessage').value='';loadAdminAnnouncements();alert('اطلاعیه منتشر شد.');
  }
  function updateMedoraManagementVisibility() {
    updateCustomerPanelButton();
    const fab=document.querySelector('.admin-fab');
    const ann=$('medoraAnnouncementsTab'); if(ann)ann.style.display=(typeof isMedoraPrimaryAdmin==='function'&&isMedoraPrimaryAdmin())?'':'none';
  }

  window.updateCustomerPanelButton = updateCustomerPanelButton;
  window.openCustomerDashboard = openCustomerDashboard;
  window.openCustomerProfile = openCustomerProfile;
  window.openCustomerAccess = openCustomerAccess;
  window.openCustomerNotifications = openCustomerNotifications;
  window.openCustomerMessages = openCustomerMessages;

  window.openCart = function () {
    if (!customer) {
      pendingCheckout = true;
      openCustomerAccess('register', true);
      return;
    }

    if (typeof originalOpenCart === 'function') originalOpenCart();
    setTimeout(enhanceCartModal, 0);
  };

  window.openMyOrders = openCustomerOrders;

  const floatingProjectsButton = $('moCartFloat');
  if (floatingProjectsButton) floatingProjectsButton.onclick = window.openCart;

  function tehranDateKey(offset = 0) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone:'Asia/Tehran',
      year:'numeric',
      month:'2-digit',
      day:'2-digit'
    }).formatToParts(new Date());

    const val = Object.fromEntries(parts.map(p => [p.type,p.value]));
    const base = Date.UTC(Number(val.year), Number(val.month)-1, Number(val.day)) + offset*86400000;
    const d = new Date(base);

    return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }

  function jalaliLabel(key) {
    const date = new Date(`${key}T12:00:00+03:30`);
    try {
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        weekday:'long',
        day:'numeric',
        month:'long',
        timeZone:'Asia/Tehran'
      }).format(date);
    } catch {
      return date.toLocaleDateString('fa-IR');
    }
  }

  function getReservedForDate(date) {
    return reservedSlots.get(date) || new Set();
  }

  function isSlotReserved(date, slot) {
    const slots = getReservedForDate(date);
    return slots.has('legacy') || slots.has(slot);
  }

  function isDateFullyReserved(date) {
    const slots = getReservedForDate(date);
    return slots.has('legacy') || (slots.has('morning') && slots.has('evening'));
  }

  function renderBookingCalendar(host) {
    if (!host) return;

    const days = Array.from({length:10}, (_,i) => tehranDateKey(i+1));

    host.innerHTML = `
      <div class="medora-calendar-shell" id="medoraCalendarShell">
        <div class="medora-calendar-grid">
          ${days.map((key,i) => {
            const locked = isDateFullyReserved(key);
            const active = selectedBookingDate === key;

            return `
              <button type="button"
                class="medora-day ${locked ? 'is-reserved' : ''} ${active ? 'is-selected' : ''}"
                data-booking-date="${key}" ${locked ? 'disabled' : ''}>
                <span class="medora-day-index">روز ${(i+1).toLocaleString('fa-IR')}</span>
                <b>${jalaliLabel(key)}</b>
                <small>${locked ? '🔒 تکمیل ظرفیت' : 'انتخاب تاریخ'}</small>
              </button>`;
          }).join('')}
        </div>

        ${selectedBookingDate && !selectedBookingSlot ? `
          <div id="medoraBookingSlots" class="medora-slot-popover">
            ${renderBookingSlots()}
          </div>
        ` : ''}
      </div>

      <p class="medora-calendar-hint">
        هر تاریخ دو بازه زمانی مستقل دارد؛ با رزرو یک بازه، بازه دیگر همچنان قابل انتخاب است.
      </p>`;

    const shell = $('medoraCalendarShell');
    const popup = $('medoraBookingSlots');
    if (popup && shell) {
      const selectedButton = shell.querySelector(
        `[data-booking-date="${selectedBookingDate}"]`
      );

      if (selectedButton) {
        const width = Math.max(180, Math.min(300, shell.clientWidth - 16));
        const left = Math.max(
          8,
          Math.min(selectedButton.offsetLeft, shell.clientWidth - width - 8)
        );

        popup.style.width = width + 'px';
        popup.style.left = left + 'px';
        popup.style.top =
          (selectedButton.offsetTop + selectedButton.offsetHeight + 8) + 'px';
      }
    }

    host.querySelectorAll('[data-booking-date]').forEach(button => {
      button.addEventListener('click', () => {
        if (button.disabled) return;

        selectedBookingDate = button.dataset.bookingDate;
        selectedBookingSlot = '';
        renderBookingCalendar(host);
      });
    });

    host.querySelectorAll('[data-booking-slot]').forEach(button => {
      button.addEventListener('click', () => {
        if (button.disabled) return;

        selectedBookingSlot = button.dataset.bookingSlot;

        const popup = $('medoraBookingSlots');

        if (popup) {
          popup.classList.add('medora-slot-closing');

          setTimeout(() => {
            if (host.isConnected) renderBookingCalendar(host);
          }, 250);
        } else {
          renderBookingCalendar(host);
        }
      });
    });
  }

  function renderBookingSlots() {
    const slots = ['morning','evening'];

    return `
      <div class="medora-slot-panel">
        <h4>بازه زمانی ${jalaliLabel(selectedBookingDate)}</h4>
        <div class="medora-slot-grid">
          ${slots.map(slot => {
            const locked = isSlotReserved(selectedBookingDate, slot);
            const active = selectedBookingSlot === slot;

            return `
              <button type="button"
                class="medora-slot ${locked ? 'is-reserved' : ''} ${active ? 'is-selected' : ''}"
                data-booking-slot="${slot}" ${locked ? 'disabled' : ''}>
                <b>${SLOT_LABELS[slot]}</b>
                <span dir="ltr">${SLOT_TIMES[slot]}</span>
                <small>${locked ? '🔒 رزرو شده' : active ? '✓ انتخاب شده' : 'قابل رزرو'}</small>
              </button>`;
          }).join('')}
        </div>
        ${selectedBookingSlot
          ? `<p class="medora-calendar-hint">زمان انتخاب‌شده: <b>${SLOT_LABELS[selectedBookingSlot]} (${SLOT_TIMES[selectedBookingSlot]})</b></p>`
          : '<p class="medora-calendar-hint">یکی از بازه‌های آزاد را انتخاب کنید.</p>'}
      </div>`;
  }
    async function loadCalendar() {
    const host = $('medoraBookingCalendar');
    if (!host || calendarLoading || Date.now() - lastCalendarLoadedAt < 2500) return;

    calendarLoading = true;
    const start = tehranDateKey(1);
    host.innerHTML = '<p class="medora-calendar-loading">در حال دریافت تاریخ‌ها و ساعت‌های رزروشده…</p>';

    try {
      const {data,error} = await supabaseClient.rpc('medora_get_reserved_slots', {
        p_start_date:start,
        p_days:10
      });

      if (error) throw error;

      reservedSlots = new Map();

      (data || []).forEach(item => {
        const date = item.reserved_date;
        if (!reservedSlots.has(date)) reservedSlots.set(date, new Set());
        reservedSlots.get(date).add(item.reserved_slot);
      });

      if (selectedBookingDate && isDateFullyReserved(selectedBookingDate)) {
        selectedBookingDate = '';
        selectedBookingSlot = '';
      } else if (selectedBookingDate && selectedBookingSlot && isSlotReserved(selectedBookingDate, selectedBookingSlot)) {
        selectedBookingSlot = '';
      }

      renderBookingCalendar(host);
    } catch (error) {
      host.innerHTML = `
        <p class="medora-calendar-error">
          تقویم در دسترس نیست: ${escText(error.message)}
          <br>اتصال تابع جدید رزرو را در Supabase بررسی کنید.
        </p>`;
    }
    finally {
      calendarLoading = false;
      lastCalendarLoadedAt = Date.now();
    }
  }

  function enhanceCartModal() {
    const checkout = document.querySelector('#moCartModal .mo-checkout');
    if (!checkout || !customer || $('medoraBookingCalendar')) return;

    const name = $('moCustomerName');
    const phone = $('moCustomerPhone');

    if (name) {
      name.value = customer.full_name;
      name.style.display = 'none';
      const label = name.previousElementSibling;
      if (label?.tagName === 'LABEL') label.style.display = 'none';
    }

    if (phone) {
      phone.value = customer.phone;
      phone.style.display = 'none';
      const label = phone.previousElementSibling;
      if (label?.tagName === 'LABEL') label.style.display = 'none';
    }

    const button = $('moSubmitOrder');
    const box = document.createElement('div');
    box.className = 'medora-checkout-extra';

    box.innerHTML = `
      <div class="medora-customer-summary">
        <span>ثبت سفارش برای</span>
        <b>${escText(customer.full_name)}</b>
        <small dir="ltr">${escText(customer.phone)}</small>
      </div>
      <h3>انتخاب تاریخ و ساعت رزرو</h3>
      <p class="medora-calendar-subtitle">یک تاریخ از ۱۰ روز آینده و سپس یکی از بازه‌های زمانی آزاد را انتخاب کنید.</p>
      <div id="medoraBookingCalendar"></div>`;
    checkout.insertBefore(box, button);

    if (button) button.textContent = 'ثبت سفارش و دریافت فاکتور';

    loadCalendar();
  }

  async function submitCustomerOrder(button) {
    if (!customer) {
      pendingCheckout = true;
      openCustomerAccess('register', true);
      return;
    }

    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
      alert('اتصال پایگاه داده برقرار نیست.');
      return;
    }

    const cart = (() => {
      try {
        return JSON.parse(localStorage.getItem('medora_cart_v1') || '[]');
      } catch {
        return [];
      }
    })();

    if (!cart.length) {
      alert('هنوز پروژه‌ای انتخاب نکرده‌اید.');
      return;
    }

    if (!selectedBookingDate) {
      alert('لطفاً یک تاریخ آزاد در تقویم انتخاب کنید.');
      return;
    }

    if (!selectedBookingSlot) {
      alert('لطفاً بازه زمانی صبح یا عصر را انتخاب کنید.');
      return;
    }

    if (isDateFullyReserved(selectedBookingDate) || isSlotReserved(selectedBookingDate, selectedBookingSlot)) {
      alert('این بازه زمانی به‌تازگی رزرو شده است. لطفاً زمان دیگری انتخاب کنید.');
      selectedBookingSlot = '';
      await loadCalendar();
      return;
    }

    const items = cart.map(x => ({
      service_id:x.service_id,
      service_name:x.service_name,
      package_name:x.package_name,
      unit_price:Number(x.unit_price || 0),
      description:x.description || ''
    }));

    const total = items.reduce((sum,item) => sum + item.unit_price, 0);

    button.disabled = true;
    button.textContent = 'در حال ثبت سفارش…';

    try {
      const {data,error} = await supabaseClient.rpc('medora_customer_create_order_with_slot_secure', {
        p_session_token:customer.session_token,
        p_booking_date:selectedBookingDate,
        p_booking_slot:selectedBookingSlot,
        p_items:items,
        p_total:total
      });

      if (error) throw error;

      const orderDate = selectedBookingDate;
      const orderSlot = selectedBookingSlot;

      localStorage.removeItem('medora_cart_v1');

      try {
        window.dispatchEvent(new StorageEvent('storage', {
          key:'medora_cart_v1',
          newValue:null
        }));
      } catch {}

      const float = $('moCartFloat');
      if (float) {
        float.hidden = true;
        float.innerHTML = '';
      }

      if (typeof window.closeOrderModal === 'function') {
        window.closeOrderModal('moCartModal');
      }

      selectedBookingDate = '';
      selectedBookingSlot = '';

      showOrderSuccess({
        ...data,
        reserved_for:data.reserved_for || orderDate,
        reserved_slot:data.reserved_slot || orderSlot
      }, items, total);

    } catch (error) {
      button.disabled = false;
      button.textContent = 'ثبت سفارش و دریافت فاکتور';

      alert('ثبت سفارش انجام نشد: ' + (error.message || 'خطای نامشخص'));

      await loadCalendar();
    }
  }

  const cartObserver = new MutationObserver(() => {
    if (customer && $('moCartModal') && $('moSubmitOrder') && !$('medoraBookingCalendar')) {
      setTimeout(enhanceCartModal, 0);
    }
  });

  cartObserver.observe(document.body, {
    childList:true,
    subtree:true
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('#moSubmitOrder');
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    submitCustomerOrder(button);
  }, true);

  function showOrderSuccess(order, items = [], total = 0) {
    const date = order.reserved_for || selectedBookingDate;
    const slot = order.reserved_slot || selectedBookingSlot;

    const lines = items.map(it =>
      `<li>${escText(it.service_name)} — ${escText(it.package_name)}</li>`
    ).join('');

    const slotText = SLOT_LABELS[slot]
      ? `${SLOT_LABELS[slot]} (${SLOT_TIMES[slot]})`
      : '—';

    showCustomerModal('سفارش با موفقیت ثبت شد', `
      <div class="medora-order-success">
        <div class="medora-success-icon">✓</div>
        <h3>درخواست پروژه شما ثبت شد</h3>
        <p>شماره پیگیری: <b dir="ltr">${escText(order.invoice_no || '—')}</b></p>
        <p>تاریخ رزرو: <b>${date ? jalaliLabel(date) : '—'}</b></p>
        <p>بازه زمانی: <b>${escText(slotText)}</b></p>
        <p>وضعیت: در انتظار بررسی مدیر</p>
        <div class="medora-success-items">
          <b>خدمات ثبت‌شده</b>
          <ul>${lines}</ul>
          <p>جمع برآورد اولیه: <b>${Number(total).toLocaleString('fa-IR')} تومان</b></p>
        </div>
        <button class="btn btn-gold" id="medoraSeeOrders">مشاهده سفارش‌های من</button>
      </div>`, true);

    $('medoraSeeOrders').addEventListener('click', openCustomerOrders);
  }
  const statusLabels = {
    pending:'در انتظار بررسی',
    reviewing:'در حال بررسی',
    approved:'تأیید شده',
    in_progress:'در حال انجام',
    completed:'تکمیل شده',
    cancelled:'لغو شده'
  };

  async function openCustomerOrders() {
    if (!customer) {
      openCustomerAccess('login');
      return;
    }

    showCustomerModal('سفارش‌های من', '<p>در حال دریافت سفارش‌ها…</p>', false);

    const body = document.querySelector('#medoraCustomerModal .mo-body');

    try {
      const {data,error} = await supabaseClient.rpc('medora_customer_get_orders_secure', {
        p_session_token:customer.session_token
      });

      if (error) throw error;

      body.innerHTML = data?.length
        ? data.map(o => `
          <article class="medora-customer-order">
            <div>
              <b dir="ltr">${escText(o.invoice_no)}</b>
              <span>${escText(statusLabels[o.status] || o.status)}</span>
            </div>
            <p>تاریخ رزرو: ${o.reserved_for ? jalaliLabel(o.reserved_for) : 'ثبت نشده'}</p>
            <p>بازه زمانی: ${escText(
              o.reserved_slot === 'morning' ? 'صبح الی ظهر (۰۷:۰۰ الی ۱۴:۰۰)' :
              o.reserved_slot === 'evening' ? 'عصر الی شب (۱۶:۰۰ الی ۲۲:۰۰)' :
              o.reserved_slot === 'legacy' ? 'رزرو قدیمی؛ بازه نامشخص' : 'ثبت نشده'
            )}</p>
            <small>${new Date(o.created_at).toLocaleString('fa-IR')}</small>
            <div class="medora-order-lines">
              ${(o.items || []).map(it => `
                <p><b>${escText(it.service_name)}</b> — ${escText(it.package_name)}</p>
              `).join('')}
            </div>
          </article>
        `).join('')
        : '<p class="medora-calendar-hint">هنوز سفارشی برای حساب شما ثبت نشده است.</p>';

    } catch (error) {
      body.innerHTML = `<p class="medora-calendar-error">دریافت سفارش‌ها انجام نشد: ${escText(error.message)}</p>`;
    }
  }

  async function openCustomerMessages() {
    if (!customer) { openCustomerAccess('login'); return; }
    showCustomerModal('پیام از مدیر', '<p>در حال دریافت پیام‌ها…</p>', false);
    const body = document.querySelector('#medoraCustomerModal .mo-body');
    try {
      const {data,error} = await supabaseClient.rpc('medora_customer_get_messages_secure', {p_session_token:customer.session_token});
      if (error) throw error;
      body.innerHTML = data?.length ? data.map(m => `
        <article class="medora-notice-message"><div><b>پیام از مدیر</b><small>${new Date(m.created_at).toLocaleString('fa-IR')}</small></div>
        <p>${escText(m.message).replace(/\\n/g,'<br>')}</p></article>`).join('') :
        '<div class="medora-empty-notices"><span>✉</span><b>پیامی ندارید</b><p>پیام‌های خصوصی مدیر در این قسمت نمایش داده می‌شوند.</p></div>';
    } catch(error) { body.innerHTML=`<p class="medora-calendar-error">دریافت پیام‌ها انجام نشد: ${escText(error.message)}</p>`; }
  }

  async function updateNotificationBadge() {
    const ids=['medoraAccountNoticeBadge','medoraMenuNoticeBadge'];
    if(!customer?.session_token) { ids.forEach(id=>{const el=$(id);if(el)el.hidden=true;}); return; }
    try {
      const {data,error}=await supabaseClient.rpc('medora_customer_list_announcements',{p_session_token:customer.session_token});
      if(error) throw error;
      const seen=localStorage.getItem('medora_announcements_seen_at:' + customer.id) || '';
      const count=(data||[]).filter(a=>!seen || new Date(a.created_at).getTime()>new Date(seen).getTime()).length;
      ids.forEach(id=>{const el=$(id);if(el){el.textContent=String(count);el.hidden=count===0;}});
    } catch { ids.forEach(id=>{const el=$(id);if(el)el.hidden=true;}); }
  }

  async function openCustomerNotifications() {
    if (!customer) {
      openCustomerAccess('login');
      return;
    }

    showCustomerModal('اطلاع‌رسانی مدورا', '<p>در حال دریافت پیام‌ها…</p>', false);

    const body = document.querySelector('#medoraCustomerModal .mo-body');

    try {
      const {data,error} = await supabaseClient.rpc('medora_customer_list_announcements', {
        p_session_token:customer.session_token
      });

      if (error) throw error;
      localStorage.setItem('medora_announcements_seen_at:' + customer.id, new Date().toISOString());
      updateNotificationBadge();

      body.innerHTML = data?.length
        ? data.map(m => `
          <article class="medora-notice-message">
            <div>
              <b>${escText(m.title || 'اطلاعیه مدورا')}</b>
              <small>${new Date(m.created_at).toLocaleString('fa-IR')}</small>
            </div>
            <p>${escText(m.message).replace(/\n/g,'<br>')}</p>
          </article>
        `).join('')
        : `
          <div class="medora-empty-notices">
            <span>✉</span>
            <b>اطلاعیه‌ای منتشر نشده است</b>
            <p>اطلاعیه‌های عمومی مدورا در این قسمت نمایش داده می‌شوند.</p>
          </div>`;

    } catch (error) {
      body.innerHTML = `<p class="medora-calendar-error">دریافت اطلاع‌رسانی انجام نشد: ${escText(error.message)}</p>`;
    }
  }

  function isPrimaryAdmin() {
    try {
      return typeof currentUser !== 'undefined' &&
        String(currentUser?.email || '').toLowerCase() === PRIMARY_ADMIN;
    } catch {
      return false;
    }
  }

  function ensureCustomerAdminUI() {
    const tabs = document.querySelector('.admin-tabs');
    const area = $('adminArea');

    if (!tabs || !area) return;

    if (!$('medoraCustomersTab')) {
      const button = document.createElement('button');
      button.id = 'medoraCustomersTab';
      button.type = 'button';
      button.textContent = 'حساب کاربری مشتریان';
      button.style.display = 'none';

      button.addEventListener('click', () => {
        if (!isPrimaryAdmin()) {
          return alert('فقط مدیر اصلی به حساب مشتریان دسترسی دارد.');
        }

        tab('customers', button);
        loadAdminCustomers();
      });

      tabs.appendChild(button);

      const panel = document.createElement('div');
      panel.className = 'admin-panel';
      panel.id = 'panel-customers';
      panel.innerHTML = `
        <h3>حساب کاربری مشتریان</h3>
        <p class="tiny">فهرست ثبت‌نام‌ها و گفت‌وگوی یک‌طرفه مدیر با مشتریان.</p>
        <div id="medoraAdminCustomers">
          <p class="tiny">برای دریافت فهرست، دکمه زیر را بزنید.</p>
        </div>`;

      area.appendChild(panel);
    }

    updateCustomerAdminVisibility();
    ensureAnnouncementsAdminUI();
    updateMedoraManagementVisibility();
  }

  function updateCustomerAdminVisibility() {
    const button = $('medoraCustomersTab');
    const panel = $('panel-customers');
    const allowed = isPrimaryAdmin();

    if (button) button.style.display = allowed ? '' : 'none';
    if (!allowed && panel) panel.classList.remove('active');
  }

  
async function loadAdminCustomers() {
  const host = $('medoraAdminCustomers');

  if (!host || !isPrimaryAdmin()) return;

  host.innerHTML = '<p class="tiny">در حال دریافت فهرست مشتریان…</p>';

  const { data, error } = await supabaseClient.rpc('medora_admin_list_customers');

  if (error) {
    host.innerHTML = `<p class="medora-calendar-error">دریافت مشتریان انجام نشد: ${escText(error.message)}</p>`;
    return;
  }

  if (!data?.length) {
    host.innerHTML = '<p class="tiny">هنوز مشتری‌ای ثبت‌نام نکرده است.</p>';
    return;
  }

  host.innerHTML = data.map(c => `
    <article class="medora-admin-customer">

      <div class="medora-admin-customer-head">
        <div style="display:flex;align-items:center;gap:12px;">

          ${
            c.avatar_url
              ? `<img src="${escText(c.avatar_url)}"
                   alt="عکس پروفایل"
                   style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #c5a45b;">`
              : `<div style="width:64px;height:64px;border-radius:50%;background:#252525;border:2px solid #c5a45b;display:flex;align-items:center;justify-content:center;color:#c5a45b;">بدون عکس</div>`
          }

          <div>
            <b>${escText(c.full_name || 'بدون نام')}</b>
            <small dir="ltr">${escText(c.phone || '-')}</small>
          </div>
        </div>

        <span>${new Date(c.created_at).toLocaleDateString('fa-IR')}</span>
      </div>

      <div class="medora-admin-customer-data">
        <span>شهر: <b>${escText(c.city || '-')}</b></span>
        <span>تاریخ ثبت‌نام: <b>${new Date(c.created_at).toLocaleDateString('fa-IR')}</b></span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
        <button class="btn btn-line" type="button"
          data-customer-chat="${escText(c.id)}">
          مشاهده گفتگو / ارسال پیام
        </button>
        ${c.id === '9c29b5de-3c87-4adf-acb7-3c62a1d2393e'
          ? '<button class="btn btn-line" type="button" disabled title="حساب دسترسی مدیریت قابل حذف نیست">حساب مدیریت</button>'
          : `<button class="btn btn-line" style="border-color:#b94b4b;color:#e58b8b" type="button" data-customer-delete="${escText(c.id)}">حذف حساب</button>`}
      </div>

      <div class="medora-admin-chat"
        id="medoraChat-${escText(c.id)}" hidden></div>

    </article>
  `).join('');

  host.querySelectorAll('[data-customer-chat]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.customerChat;
      const chat = document.getElementById(`medoraChat-${id}`);

      if (!chat) return;

      chat.hidden = !chat.hidden;

      if (!chat.hidden) loadAdminChat(id, chat);
    });
  });

  host.querySelectorAll('[data-customer-delete]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.customerDelete;
      if (!confirm('این حساب مشتری برای همیشه حذف شود؟ نشست‌ها و گفت‌وگوهای او نیز حذف می‌شوند؛ سفارش‌های ثبت‌شده باقی می‌مانند.')) return;
      btn.disabled = true;
      btn.textContent = 'در حال حذف…';
      const { error: deleteError } = await supabaseClient.rpc('medora_admin_delete_customer', { p_customer_id: id });
      if (deleteError) {
        alert('حذف حساب انجام نشد: ' + deleteError.message);
        btn.disabled = false;
        btn.textContent = 'حذف حساب';
        return;
      }
      loadAdminCustomers();
    });
  });
}

  async function loadAdminChat(customerId, host) {
    host.innerHTML = '<p class="tiny">در حال دریافت گفتگو…</p>';

    const {data,error} = await supabaseClient.rpc('medora_admin_get_customer_messages', {
      p_customer_id:customerId
    });

    if (error) {
      host.innerHTML = `<p class="medora-calendar-error">${escText(error.message)}</p>`;
      return;
    }

    host.innerHTML = `
      <div class="medora-admin-chat-list">
        ${(data || []).map(m => `
          <div class="medora-admin-chat-item">
            <small>${new Date(m.created_at).toLocaleString('fa-IR')}</small>
            <p>${escText(m.message).replace(/\n/g,'<br>')}</p>
          </div>
        `).join('') || '<p class="tiny">هنوز پیامی ارسال نشده است.</p>'}
      </div>
      <label>پیام جدید برای مشتری</label>
      <textarea rows="3" maxlength="3000" placeholder="متن پیام مدیر…"></textarea>
      <button type="button" class="btn btn-gold">ارسال پیام</button>`;

    const input = host.querySelector('textarea');
    const send = host.querySelector('button');

    send.addEventListener('click', async () => {
      const message = input.value.trim();

      if (!message) return alert('متن پیام را بنویسید.');

      send.disabled = true;
      send.textContent = 'در حال ارسال…';

      const {error:sendError} = await supabaseClient.rpc('medora_admin_send_customer_message', {
        p_customer_id:customerId,
        p_message:message
      });

      if (sendError) {
        alert('ارسال پیام ناموفق بود: ' + sendError.message);
        send.disabled = false;
        send.textContent = 'ارسال پیام';
        return;
      }

      await loadAdminChat(customerId, host);
    });
  }

  function bindAdminPanels() {
    ensureCustomerAdminUI();
    ensureAnnouncementsAdminUI();
    updateMedoraManagementVisibility();

    const oldLogin = window.adminLogin;

    if (oldLogin && !oldLogin.__medoraCustomerWrapped) {
      const wrapped = async function () {
        await oldLogin();
        ensureCustomerAdminUI();
    ensureAnnouncementsAdminUI();
    updateMedoraManagementVisibility();
        if (isPrimaryAdmin()) loadAdminCustomers();
      };

      wrapped.__medoraCustomerWrapped = true;
      window.adminLogin = wrapped;
    }

    const oldRestore = window.restoreSession;

    if (oldRestore && !oldRestore.__medoraCustomerWrapped) {
      const wrapped = async function () {
        await oldRestore();
        ensureCustomerAdminUI();
    ensureAnnouncementsAdminUI();
    updateMedoraManagementVisibility();
        if (isPrimaryAdmin()) loadAdminCustomers();
      };

      wrapped.__medoraCustomerWrapped = true;
      window.restoreSession = wrapped;

      wrapped().catch(error => console.warn('MEDORA customer admin session:', error));
    }

    const oldLogout = window.adminLogout;

    if (oldLogout && !oldLogout.__medoraCustomerWrapped) {
      const wrapped = async function () {
        await oldLogout();
        updateCustomerAdminVisibility();
        updateCustomerPanelButton();
      };

      wrapped.__medoraCustomerWrapped = true;
      window.adminLogout = wrapped;
    }
  }

  document.addEventListener('click', event => {
    if (!event.target.closest('#medoraAccountArea')) {
      const pop = $('medoraAccountPop');
      const toggle = $('medoraAccountToggle');

      if (pop && !pop.hidden) {
        pop.hidden = true;
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    renderAccount();
    bindAdminPanels();
  });

  renderAccount();
  bindAdminPanels();
  updateCustomerPanelButton();
  updateNotificationBadge();

  if (typeof supabaseClient !== 'undefined' && supabaseClient?.auth?.onAuthStateChange) {
    supabaseClient.auth.onAuthStateChange(() => {
      setTimeout(() => {
        ensureCustomerAdminUI();
    ensureAnnouncementsAdminUI();
    updateMedoraManagementVisibility();
        updateCustomerAdminVisibility();
        if (isPrimaryAdmin()) loadAdminCustomers();
      }, 0);
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && $('moCartModal') && customer) loadCalendar();
  });

  window.addEventListener('focus', () => {
    updateNotificationBadge();
    if ($('moCartModal') && customer) loadCalendar();
  });

  if (customer && typeof originalOpenMyOrders === 'function') {
    /* Session is restored from this browser's saved customer profile. */
  }
})();
