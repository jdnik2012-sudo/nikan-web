const Dashboard = {
  render(data) {
    const today = Utils.today();
    const monthPrefix = today.slice(0, 7);

    // ─── آمار امروز ───
    let todaySales = 0, todayPurchases = 0;
    data.invoices.forEach(inv => {
      if (inv.deleted_at) return;
      if (inv.type === 'sale' && inv.date === today) todaySales += inv.total;
      if (inv.type === 'purchase' && inv.date === today) todayPurchases += inv.total;
    });

    // ─── آمار ماه جاری ───
    let monthSales = 0, monthPurchases = 0, monthInflow = 0, monthOutflow = 0;

    data.invoices.forEach(inv => {
      if (inv.deleted_at || !inv.date.startsWith(monthPrefix)) return;
      if (inv.type === 'sale') monthSales += inv.total;
      if (inv.type === 'purchase') monthPurchases += inv.total;
    });
    data.receipts.forEach(r => {
      if (!r.deleted_at && r.date.startsWith(monthPrefix)) monthInflow += r.amount;
    });
    data.payments.forEach(p => {
      if (!p.deleted_at && p.date.startsWith(monthPrefix)) monthOutflow += p.amount;
    });
    data.expenses.forEach(e => {
      if (!e.deleted_at && e.date.startsWith(monthPrefix)) monthOutflow += e.amount;
    });
    data.other_incomes.forEach(o => {
      if (!o.deleted_at && o.date.startsWith(monthPrefix)) monthInflow += o.amount;
    });

    // ─── موجودی حساب‌ها ───
    const cash = data.accounts.filter(a => a.type === 'cash' && !a.deleted_at)
      .reduce((s, a) => s + DB.accountBalance(data, a.id), 0);
    const bank = data.accounts.filter(a => a.type === 'bank' && !a.deleted_at)
      .reduce((s, a) => s + DB.accountBalance(data, a.id), 0);

    // ─── چک‌های در جریان ───
    const openCheques = data.cheques
      .filter(c => !c.deleted_at && c.status === 'open')
      .sort((a, b) => a.due_date.localeCompare(b.due_date));

    // ─── بدهکاران ───
    const debtors = data.parties
      .filter(p => !p.deleted_at && p.is_active !== false)
      .map(p => ({ party: p, balance: DB.partyBalance(data, p.id) }))
      .filter(x => x.balance > 0)
      .sort((a, b) => b.balance - a.balance);
    const totalDebtors = debtors.reduce((s, x) => s + x.balance, 0);

    // ─── کالاهای منفی ───
    const negativeItems = data.items
      .filter(i => !i.deleted_at)
      .map(i => ({ item: i, stock: DB.itemStock(data, i.id) }))
      .filter(x => x.stock < 0);

    const monthLabel = this._monthName(parseInt(today.slice(5, 7), 10));

    return `
      <div style="margin-bottom:16px">
        <h2 style="font-size:18px;font-weight:700">داشبورد</h2>
        <p style="font-size:12px;color:var(--text-secondary);margin-top:4px">${Utils.displayDate(today)} — ${monthLabel}</p>
      </div>

      <!-- آمار امروز -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
        <div class="stat-card" style="border-right:3px solid var(--success)">
          <div class="label">فروش امروز</div>
          <div class="value success" style="font-size:15px">${Utils.formatNumber(todaySales)}</div>
        </div>
        <div class="stat-card" style="border-right:3px solid var(--error)">
          <div class="label">خرید امروز</div>
          <div class="value error" style="font-size:15px">${Utils.formatNumber(todayPurchases)}</div>
        </div>
      </div>

      <!-- نمودار خرید و فروش ماه -->
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-size:14px;font-weight:700;margin-bottom:12px">📊 خرید و فروش ${monthLabel}</div>
        ${this._buildPieChart([
          { label: 'فروش', value: monthSales, color: '#10B981' },
          { label: 'خرید', value: monthPurchases, color: '#EF4444' }
        ], 'فروش', 'خرید')}
      </div>

      <!-- نمودار ورود و خروج پول ماه -->
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-size:14px;font-weight:700;margin-bottom:12px">💵 ورود و خروج پول ${monthLabel}</div>
        ${this._buildPieChart([
          { label: 'ورود', value: monthInflow, color: '#3B82F6' },
          { label: 'خروج', value: monthOutflow, color: '#F59E0B' }
        ], 'ورود', 'خروج')}
      </div>

      <!-- موجودی حساب‌ها -->
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-size:14px;font-weight:700;margin-bottom:12px">🏦 موجودی حساب‌ها</div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed var(--border)">
          <span>💵 صندوق</span>
          <strong style="color:${cash >= 0 ? 'var(--success)' : 'var(--error)'}">${Utils.formatNumber(cash)} تومان</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:8px 0">
          <span>🏛️ بانک</span>
          <strong style="color:${bank >= 0 ? 'var(--success)' : 'var(--error)'}">${Utils.formatNumber(bank)} تومان</strong>
        </div>
      </div>

      <!-- بدهکاران -->
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="font-size:14px;font-weight:700">👥 بدهکاران (${Utils.toPersianDigits(debtors.length)})</div>
          ${debtors.length > 0 ? `<span style="font-size:12px;color:var(--success);font-weight:700">جمع: ${Utils.formatNumber(totalDebtors)}</span>` : ''}
        </div>
        ${debtors.length === 0
          ? `<div style="text-align:center;padding:16px;color:var(--text-secondary);font-size:12px">بدهکاری وجود ندارد ✅</div>`
          : debtors.slice(0, 5).map(x => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer" onclick="Reports.open('party_statement')">
                <div>
                  <div style="font-weight:600;font-size:13px">${x.party.name}</div>
                  ${x.party.phone ? `<div style="font-size:11px;color:var(--text-secondary)">${Utils.toPersianDigits(x.party.phone)}</div>` : ''}
                </div>
                <strong style="color:var(--success);font-size:13px">${Utils.formatNumber(x.balance)}</strong>
              </div>
            `).join('')}
        ${debtors.length > 5 ? `<div style="text-align:center;padding:8px;font-size:11px;color:var(--text-secondary)">و ${Utils.toPersianDigits(debtors.length - 5)} بدهکار دیگر...</div>` : ''}
      </div>

      <!-- چک‌های در جریان -->
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div style="font-size:14px;font-weight:700;margin-bottom:12px">📄 چک‌های در جریان (${Utils.toPersianDigits(openCheques.length)})</div>
        ${openCheques.length === 0
          ? `<div style="text-align:center;padding:16px;color:var(--text-secondary);font-size:12px">چک در جریانی وجود ندارد ✅</div>`
          : openCheques.slice(0, 5).map(c => {
              const party = data.parties.find(p => p.id === c.party_id);
              const daysLeft = Utils.daysBetween(today, c.due_date);
              const isPast = daysLeft < 0;
              const isNear = daysLeft >= 0 && daysLeft <= 7;
              const statusColor = isPast ? 'var(--error)' : isNear ? 'var(--warning)' : 'var(--text-secondary)';
              const statusText = isPast ? `${Utils.toPersianDigits(Math.abs(daysLeft))} روز گذشته` : daysLeft === 0 ? 'امروز' : `${Utils.toPersianDigits(daysLeft)} روز مانده`;
              const dirLabel = c.direction === 'received' ? 'دریافتی' : 'پرداختی';
              const dirColor = c.direction === 'received' ? 'var(--success)' : 'var(--error)';
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer" onclick="Finance.tab='cheques';App.render('finance')">
                  <div>
                    <div style="font-weight:600;font-size:13px">${dirLabel} · ${party?.name || '—'}</div>
                    <div style="font-size:11px;color:${statusColor}">${statusText} · سررسید: ${Utils.displayDate(c.due_date)}</div>
                  </div>
                  <strong style="color:${dirColor};font-size:13px">${Utils.formatNumber(c.amount)}</strong>
                </div>
              `;
            }).join('')}
        ${openCheques.length > 5 ? `<div style="text-align:center;padding:8px;font-size:11px;color:var(--text-secondary)">و ${Utils.toPersianDigits(openCheques.length - 5)} چک دیگر...</div>` : ''}
      </div>

      <!-- کالاهای منفی -->
      ${negativeItems.length > 0 ? `
        <div class="card" style="padding:14px;margin-bottom:12px;border:1px solid var(--error);background:#FEF2F2">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div style="font-size:14px;font-weight:700;color:var(--error)">⚠️ کالاهای با موجودی منفی (${Utils.toPersianDigits(negativeItems.length)})</div>
            <button class="btn btn-secondary" style="padding:4px 10px;font-size:11px" onclick="Reports.open('item_stock')">مشاهده</button>
          </div>
          ${negativeItems.slice(0, 3).map(x => `
            <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px">
              <span>${x.item.name}</span>
              <strong style="color:var(--error)">${Utils.formatNumber(x.stock)}</strong>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div style="height:20px"></div>
    `;
  },

  // ─── نام ماه شمسی ───
  _monthName(m) {
    const names = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
      'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
    return names[m - 1] || '';
  },

  // ─── نمودار دایره‌ای SVG ───
  _buildPieChart(series, label1, label2) {
    const total = series.reduce((s, x) => s + x.value, 0);

    // اگر همه صفر → دایرهٔ خالی
    if (total === 0) {
      return `
        <div style="text-align:center;padding:20px 0">
          <svg viewBox="0 0 200 200" style="width:160px;height:160px;display:block;margin:0 auto">
            <circle cx="100" cy="100" r="70" fill="none" stroke="#E5E7EB" stroke-width="20"/>
          </svg>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:8px">هنوز داده‌ای برای این ماه ثبت نشده</div>
        </div>
      `;
    }

    const radius = 70;
    const cx = 100;
    const cy = 100;
    const circumference = 2 * Math.PI * radius;

    // محاسبهٔ نسبت‌ها
    let offset = 0;
    let segments = '';

    series.forEach(s => {
      if (s.value === 0) return;
      const ratio = s.value / total;
      const dash = ratio * circumference;
      segments += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${s.color}" stroke-width="20" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += dash;
    });

    // درصدها
    const pct = series.map(s => total > 0 ? Math.round((s.value / total) * 100) : 0);

    return `
      <div style="display:flex;align-items:center;gap:16px;justify-content:center">
        <svg viewBox="0 0 200 200" style="width:140px;height:140px;flex-shrink:0">
          <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#F0F4F2" stroke-width="20"/>
          ${segments}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="13" fill="#6B7280" font-family="Vazirmatn">جمع</text>
          <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#1F2937" font-family="Vazirmatn">${Utils.formatNumber(total)}</text>
        </svg>
        <div style="flex:1">
          ${series.map((s, i) => `
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
              <div style="width:12px;height:12px;background:${s.color};border-radius:3px;flex-shrink:0"></div>
              <div style="flex:1">
                <div style="font-size:12px;font-weight:600">${s.label}</div>
                <div style="font-size:11px;color:var(--text-secondary)">${Utils.formatNumber(s.value)} — ${Utils.toPersianDigits(pct[i])}٪</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
};