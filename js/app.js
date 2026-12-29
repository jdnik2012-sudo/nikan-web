const App = {
  data: null,
  currentPage: 'dashboard',

  init() {
    this.data = DB.load();
    this.bindNav();
    this.render('dashboard');
  },

  bindNav() {
    document.querySelectorAll('.bottom-nav button').forEach(btn => {
      btn.onclick = () => this.render(btn.dataset.page);
    });
  },

  render(page) {
    this.currentPage = page;
    document.querySelectorAll('.bottom-nav button').forEach(b => {
      b.classList.toggle('active', b.dataset.page === page);
    });
    const container = document.getElementById('main-content');
    const pages = {
      dashboard: () => Dashboard.render(this.data),
      invoices: () => Invoices.render(this.data),
      items: () => Items.render(this.data),
      parties: () => Parties.render(this.data),
      finance: () => Finance.render(this.data),
      reports: () => Reports.render(this.data),
      settings: () => Settings.render(this.data)
    };
    container.innerHTML = pages[page] ? pages[page]() : '<div class="empty-state">صفحه یافت نشد</div>';
    if (typeof window[page + 'Init'] === 'function') {
      window[page + 'Init'](this.data);
    }
  },

  reload() {
    this.data = DB.load();
    this.render(this.currentPage);
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());