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
  let pendingCheckout = false;
  let selectedBookingDate = '';
  let selectedBookingSlot = '';
  let reservedSlots = new Map();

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

    if (!customer) {
      host.innerHTML = '<div class="medora-account-actions"><button type="button" class="medora-account-login" onclick="openCustomerAccess(\'login\')">ورود</button><button type="button" class="medora-account-register" onclick="openCustomerAccess(\'register\')">ثبت‌نام</button></div>';
      return;
    }

    host.innerHTML = `
      <div class="medora-account-box">
        <span class="medora-account-name">${escText(customer.full_name)}</span>
        <button type="button" class="medora-account-toggle" id="medoraAccountToggle" aria-label="گزینه‌های حساب" aria-expanded="false">⌄</button>
        <div class="medora-account-pop" id="medoraAccountPop" hidden>
          <button type="button" id="medoraLogoutButton"><span>↪</span> خروج از حساب کاربری</button>
        </div>
      </div>`;

    $('medoraAccountToggle').addEventListener('click', () => {
      const pop = $('medoraAccountPop');
      pop.hidden = !pop.hidden;
      $('medoraAccountToggle').setAttribute('aria-expanded', String(!pop.hidden));
    });

    $('medoraLogoutButton').addEventListener('click', () => {
      saveCustomer(null);
      selectedBookingDate = '';
      selectedBookingSlot = '';
      closeCustomerModal();
      alert('از حساب کاربری خارج شدید.');
    });
  }

  function accessForm(mode = 'register') {
    const isRegister = mode === 'register';

    return `
      <div class="medora-auth-intro">
        <span class="eyebrow">MEDORA CUSTOMER</span>
        <h3>${isRegister ? 'ساخت حساب کاربری' : 'ورود به حساب کاربری'}</h3>
        <p>${isRegister ? 'اطلاعات خود را وارد کنید تا سفارش‌ها و تاریخ رزروتان در حساب شما ثبت شود.' : 'برای ورود، شماره تلفنی را وارد کنید که هنگام ثبت‌نام ثبت کرده‌اید.'}</p>
        </div>
      <form id="medoraCustomerForm" class="medora-customer-form" data-mode="${mode}" novalidate>
        ${isRegister ? `<label for="mcFullName">نام و نام خانوادگی</label><input id="mcFullName" maxlength="100" autocomplete="name" placeholder="نام و نام خانوادگی" required>` : ''}
        <label for="mcPhone">شماره تلفن</label>
        <input id="mcPhone" inputmode="numeric" maxlength="11" autocomplete="tel" placeholder="مثلاً 09123456789" required>
        ${isRegister ? `
          <label for="mcNationalId">کد ملی</label>
          <input id="mcNationalId" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="۱۰ رقم کد ملی" required>
          <label for="mcCity">شهر محل سکونت</label>
          <input id="mcCity" maxlength="60" autocomplete="address-level2" placeholder="مثلاً شیراز" required>
        ` : ''}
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
        <label>کد ملی (برای تأیید مالکیت حساب)</label><input id="medoraProfileNationalId" inputmode="numeric" maxlength="10" required placeholder="کد ملی ثبت‌شده هنگام ثبت‌نام"><label>شهر</label><input id="medoraProfileCity" maxlength="60" required value="${escText(customer.city || '')}">
        <p id="medoraProfileError" class="medora-auth-error" aria-live="polite"></p>
        <button class="btn btn-gold medora-auth-submit" type="submit">ذخیره تغییرات</button>
      </form>`, true);
    bindDigitInput($('medoraProfileNationalId'), 10);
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
      const nationalId = digitsOnly($('medoraProfileNationalId').value);
      const err = $('medoraProfileError');
      const btn = e.currentTarget.querySelector('[type="submit"]');
      if (fullName.length < 3 || city.length < 2) { err.textContent='نام و شهر را کامل وارد کنید.'; return; }
      if (!/^\d{10}$/.test(nationalId)) { err.textContent='کد ملی باید دقیقاً ۱۰ رقم باشد.'; return; }
      btn.disabled = true; btn.textContent='در حال ذخیره…';
      try {
        const {data,error} = await supabaseClient.rpc('medora_update_customer_profile', {
          p_customer_id: customer.id, p_phone: customer.phone, p_national_id: nationalId,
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

      $('medoraMenuLogout').addEventListener('click', () => {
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
    const phone = digitsOnly($('mcPhone').value);
    const errorHost = $('medoraAuthError');
    const button = form.querySelector('button[type="submit"]');

    if (!/^\d{11}$/.test(phone)) {
      errorHost.textContent = 'شماره تلفن باید دقیقاً ۱۱ رقم و فقط شامل عدد باشد.';
      return;
    }

    let args;
    let rpcName;

    if (mode === 'register') {
      const fullName = $('mcFullName').value.trim().replace(/\s+/g, ' ');
      const nationalId = digitsOnly($('mcNationalId').value);
      const city = $('mcCity').value.trim();

      if (fullName.length < 3) {
        errorHost.textContent = 'نام و نام خانوادگی را کامل وارد کنید.';
        return;
      }
      if (!/^\d{10}$/.test(nationalId)) {
        errorHost.textContent = 'کد ملی باید دقیقاً ۱۰ رقم و فقط شامل عدد باشد.';
        return;
      }
      if (city.length < 2) {
        errorHost.textContent = 'نام شهر محل سکونت را وارد کنید.';
        return;
      }

      args = {p_full_name:fullName,p_phone:phone,p_national_id:nationalId,p_city:city};
      rpcName = 'medora_register_customer';
    } else {
      args = {p_phone:phone};
      rpcName = 'medora_customer_login';
    }

    if (!window.supabase || typeof supabaseClient === 'undefined' || !supabaseClient) {
      errorHost.textContent = 'اتصال پایگاه داده برقرار نیست.';
      return;
    }

    button.disabled = true;
    button.textContent = mode === 'register' ? 'در حال ثبت‌نام…' : 'در حال ورود…';

    try {
      const {data,error} = await supabaseClient.rpc(rpcName,args);
      if (error) throw error;
      if (!data || !data.id) {
        throw new Error(mode === 'login'
          ? 'با این شماره تلفن حسابی پیدا نشد؛ ابتدا ثبت‌نام کنید.'
          : 'اطلاعات حساب دریافت نشد.');
      }

      saveCustomer({
        id:data.id,
        full_name:data.full_name,
        phone:data.phone,
        city:data.city
      });

      closeCustomerModal();

      if (pendingCheckout) {
        pendingCheckout = false;
        window.openCart();
      } else {
        alert(mode === 'register' ? 'ثبت‌نام با موفقیت انجام شد.' : 'با موفقیت وارد حساب شدید.');
      }
    } catch (error) {
      errorHost.textContent = error.message || 'عملیات انجام نشد. دوباره تلاش کنید.';
      button.disabled = false;
      button.textContent = mode === 'register' ? 'ثبت‌نام و ادامه' : 'ورود به حساب';
    }
  }

  window.openCustomerProfile = openCustomerProfile;
  window.openCustomerAccess = openCustomerAccess;
  const mobileMenu = $('mobileMenu');
  if (mobileMenu && !mobileMenu.querySelector('[data-medora-profile]')) {
    const profileLink = document.createElement('button');
    profileLink.type = 'button'; profileLink.dataset.medoraProfile = 'true';
    profileLink.textContent = 'پروفایل';
    profileLink.addEventListener('click', () => { if (typeof window.toggleMedoraMenu === 'function') window.toggleMedoraMenu(false); openCustomerProfile(); });
    mobileMenu.insertBefore(profileLink, mobileMenu.firstElementChild);
  }
  window.openCustomerNotifications = openCustomerNotifications;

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

  function ensureBookingModalStyles() {
    if (document.getElementById('medoraBookingModalStyles')) return;

    const style = document.createElement('style');
    style.id = 'medoraBookingModalStyles';
    style.textContent = `
      .medora-booking-overlay {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(0,0,0,.68);
        backdrop-filter: blur(9px);
        -webkit-backdrop-filter: blur(9px);
        opacity: 0;
        transition: opacity .22s ease;
      }
      .medora-booking-overlay.is-visible { opacity: 1; }

      .medora-booking-dialog {
        width: min(420px, 100%);
        max-height: 85vh;
        overflow-y: auto;
        padding: 25px 20px;
        border: 1px solid rgba(212,175,55,.42);
        border-radius: 22px;
        color: #f8f2df;
        background: linear-gradient(145deg,#191714,#090909);
        box-shadow: 0 22px 75px rgba(0,0,0,.6),
                    0 0 30px rgba(212,175,55,.10);
        transform: translateY(18px) scale(.97);
        transition: transform .25s ease;
      }
      .medora-booking-overlay.is-visible .medora-booking-dialog {
        transform: translateY(0) scale(1);
      }
      .medora-booking-dialog h3 {
        margin: 0 0 8px;
        color: #e6c66a;
        font-size: 19px;
        text-align: center;
      }
      .medora-booking-dialog .medora-modal-date {
        margin: 0 0 22px;
        color: #c9c1ad;
        text-align: center;
        font-size: 13px;
      }
      .medora-booking-dialog .medora-slot-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .medora-booking-dialog .medora-slot {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 9px;
        min-height: 115px;
        padding: 17px 9px;
        border: 1px solid rgba(212,175,55,.35);
        border-radius: 15px;
        color: #f5edda;
        background: #211e18;
        cursor: pointer;
        transition: .2s ease;
      }
      .medora-booking-dialog .medora-slot:not(:disabled):hover {
        border-color: #e5c46b;
        background: #302719;
        transform: translateY(-3px);
      }
      .medora-booking-dialog .medora-slot.is-selected {
        border-color: #e6c66a;
        background: #49391e;
      }
      .medora-booking-dialog .medora-slot.is-reserved {
        opacity: .42;
        cursor: not-allowed;
      }
      .medora-booking-dialog .medora-slot span {
        color: #d7bd77;
        font-size: 13px;
      }
      .medora-booking-dialog .medora-slot small {
        color: #bdb4a1;
        font-size: 11px;
      }
      .medora-booking-dialog .medora-calendar-hint {
        margin: 17px 0 0;
        color: #c9c1ad;
        font-size: 12px;
        text-align: center;
      }
      .medora-booking-close {
        display: block;
        width: 100%;
        margin-top: 20px;
        padding: 12px;
        border: 1px solid rgba(212,175,55,.35);
        border-radius: 12px;
        color: #e6c66a;
        background: transparent;
        cursor: pointer;
      }
      .medora-booking-selection {
        margin: 14px 0;
        padding: 12px;
        border: 1px solid rgba(212,175,55,.25);
        border-radius: 12px;
        color: #e9d69f;
        background: rgba(212,175,55,.07);
        text-align: center;
        font-size: 13px;
      }
      @media (prefers-reduced-motion: reduce) {
        .medora-booking-overlay,
        .medora-booking-dialog,
        .medora-booking-dialog .medora-slot {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function closeBookingSlotModal() {
    const overlay = document.getElementById('medoraBookingSlotModal');
    if (!overlay) return;

    overlay.classList.remove('is-visible');
    setTimeout(() => overlay.remove(), 230);
  }

  function showBookingSlotModal() {
    if (!selectedBookingDate) return;

    ensureBookingModalStyles();
    closeBookingSlotModal();

    const overlay = document.createElement('div');
    overlay.id = 'medoraBookingSlotModal';
    overlay.className = 'medora-booking-overlay';

    overlay.innerHTML = `
      <div class="medora-booking-dialog" role="dialog"
           aria-modal="true" aria-label="انتخاب ساعت رزرو">
        <h3>انتخاب بازه زمانی</h3>
        <p class="medora-modal-date">${jalaliLabel(selectedBookingDate)}</p>
        ${renderBookingSlots()}
        <button type="button" class="medora-booking-close">
          بستن پنجره
        </button>
      </div>
    `;

    document.body.appendChild(overlay);

    requestAnimationFrame(() => overlay.classList.add('is-visible'));

    overlay.addEventListener('click', event => {
      if (event.target === overlay ||
          event.target.closest('.medora-booking-close')) {
        closeBookingSlotModal();
      }
    });

    overlay.querySelectorAll('[data-booking-slot]').forEach(button => {
      button.addEventListener('click', () => {
        if (button.disabled) return;

        selectedBookingSlot = button.dataset.bookingSlot;
        closeBookingSlotModal();

        const host = document.getElementById('medoraBookingCalendar');
        if (host) renderBookingCalendar(host);
      });
    });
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

        ${selectedBookingDate ? `
          <div class="medora-booking-selection">
            <div>تاریخ انتخاب‌شده: <b>${jalaliLabel(selectedBookingDate)}</b></div>
            ${selectedBookingSlot
              ? `<div style="margin-top:7px">زمان انتخاب‌شده: <b>${SLOT_LABELS[selectedBookingSlot]} (${SLOT_TIMES[selectedBookingSlot]})</b></div>`
              : `<div style="margin-top:7px">هنوز بازه زمانی انتخاب نشده است.</div>`}
            <button type="button" id="medoraChangeBookingSlot"
              style="margin-top:10px;padding:7px 14px;border:1px solid #c9a84c;border-radius:9px;background:transparent;color:#e6c66a;cursor:pointer">
              ${selectedBookingSlot ? 'تغییر ساعت' : 'انتخاب ساعت'}
            </button>
          </div>
        ` : ''}
      </div>

      <p class="medora-calendar-hint">
        هر تاریخ دو بازه زمانی مستقل دارد؛ با رزرو یک بازه، بازه دیگر همچنان قابل انتخاب است.
      </p>`;

    host.querySelectorAll('[data-booking-date]').forEach(button => {
      button.addEventListener('click', () => {
        if (button.disabled) return;

        selectedBookingDate = button.dataset.bookingDate;
        selectedBookingSlot = '';
        renderBookingCalendar(host);
        showBookingSlotModal();
      });
    });

    const changeButton = host.querySelector('#medoraChangeBookingSlot');
    if (changeButton) {
      changeButton.addEventListener('click', showBookingSlotModal);
    }
  }

  function renderBookingSlots() {
    const slots = ['morning','evening'];

    return `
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
      <p class="medora-calendar-hint">
        یکی از بازه‌های آزاد را انتخاب کنید.
      </p>`;
  }

    async function loadCalendar() {
    const host = $('medoraBookingCalendar');
    if (!host) return;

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
      const {data,error} = await supabaseClient.rpc('medora_create_customer_order_with_slot', {
        p_customer_id:customer.id,
        p_customer_phone:customer.phone,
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
      const {data,error} = await supabaseClient.rpc('medora_customer_get_orders', {
        p_phone:customer.phone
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

  async function openCustomerNotifications() {
    if (!customer) {
      openCustomerAccess('login');
      return;
    }

    showCustomerModal('اطلاع‌رسانی مدورا', '<p>در حال دریافت پیام‌ها…</p>', false);

    const body = document.querySelector('#medoraCustomerModal .mo-body');

    try {
      const {data,error} = await supabaseClient.rpc('medora_customer_get_messages', {
        p_phone:customer.phone
      });

      if (error) throw error;

      body.innerHTML = data?.length
        ? data.map(m => `
          <article class="medora-notice-message">
            <div>
              <b>پیام از مدیر</b>
              <small>${new Date(m.created_at).toLocaleString('fa-IR')}</small>
            </div>
            <p>${escText(m.message).replace(/\n/g,'<br>')}</p>
          </article>
        `).join('')
        : `
          <div class="medora-empty-notices">
            <span>✉</span>
            <b>پیامی ندارید</b>
            <p>اگر مدیر برای شما پیامی ارسال کند، در همین بخش نمایش داده می‌شود.</p>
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
        <span>کد ملی: <b dir="ltr">${escText(c.national_id || '-')}</b></span>
        <span>شهر: <b>${escText(c.city || '-')}</b></span>
        <span>تاریخ ثبت‌نام: <b>${new Date(c.created_at).toLocaleDateString('fa-IR')}</b></span>
         </div>

      <button class="btn btn-line" type="button"
        data-customer-chat="${escText(c.id)}">
        مشاهده گفتگو / ارسال پیام
      </button>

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

    const oldLogin = window.adminLogin;

    if (oldLogin && !oldLogin.__medoraCustomerWrapped) {
      const wrapped = async function () {
        await oldLogin();
        ensureCustomerAdminUI();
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

  if (typeof supabaseClient !== 'undefined' && supabaseClient?.auth?.onAuthStateChange) {
    supabaseClient.auth.onAuthStateChange(() => {
      setTimeout(() => {
        ensureCustomerAdminUI();
        updateCustomerAdminVisibility();
        if (isPrimaryAdmin()) loadAdminCustomers();
      }, 0);
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && $('moCartModal') && customer) loadCalendar();
  });

  window.addEventListener('focus', () => {
    if ($('moCartModal') && customer) loadCalendar();
  });

  if (customer && typeof originalOpenMyOrders === 'function') {
    /* Session is restored from this browser's saved customer profile. */
  }
})();
