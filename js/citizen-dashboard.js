document.addEventListener('DOMContentLoaded', function () {
  const properties = window.appConfig.properties;
  const yearFilter = document.getElementById('yearFilter');
  const propertySearchInput = document.getElementById('propertySearchInput');
  const searchButton = document.getElementById('propertySearchBtn');
  const propertyTable = document.getElementById('citizenPropertyTable');
  const recentPaymentsList = document.getElementById('recentPaymentsList');

  function getStatusClass(status) {
    const normalized = status.toLowerCase();
    if (normalized.includes('paid')) return 'paid';
    if (normalized.includes('pending')) return 'pending';
    if (normalized.includes('partial')) return 'partially';
    return 'neutral';
  }

  function renderSummary() {
    const totalProperties = properties.length;
    const totalTaxDue = properties.reduce(function (total, item) {
      return total + Number(item.annualTax || 0);
    }, 0);
    const amountPaid = properties.reduce(function (total, item) {
      return total + Number(item.paid || 0);
    }, 0);
    const pendingTax = properties.reduce(function (total, item) {
      return total + Math.max(0, Number(item.annualTax || 0) - Number(item.paid || 0));
    }, 0);

    document.getElementById('totalProperties').textContent = String(totalProperties);
    document.getElementById('totalTaxDue').textContent = window.appConfig.formatCurrency(totalTaxDue);
    document.getElementById('amountPaid').textContent = window.appConfig.formatCurrency(amountPaid);
    document.getElementById('pendingTax').textContent = window.appConfig.formatCurrency(pendingTax);
  }

  function renderTable() {
    const selectedYear = yearFilter.value;
    const searchValue = propertySearchInput.value.trim().toLowerCase();

    const filtered = properties.filter(function (item) {
      const matchesYear = item.financialYear === selectedYear;
      const matchesSearch = !searchValue || item.id.toLowerCase().includes(searchValue) || item.address.toLowerCase().includes(searchValue);
      return matchesYear && matchesSearch;
    });

    propertyTable.innerHTML = filtered.map(function (property) {
      return `
        <tr>
          <td>${property.id}</td>
          <td>${property.address}</td>
          <td>${window.appConfig.formatCurrency(property.annualTax)}</td>
          <td><span class="status-badge ${getStatusClass(property.status)}">${property.status}</span></td>
          <td><a class="text-link" href="property-details.html?id=${property.id}">View</a></td>
        </tr>
      `;
    }).join('');

    if (!filtered.length) {
      propertyTable.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-muted">No properties matched this search.</td>
        </tr>
      `;
    }
  }

  function renderRecentPayments() {
    recentPaymentsList.innerHTML = window.appConfig.payments.slice().reverse().map(function (payment) {
      return `
        <li>
          <span class="avatar">${payment.propertyId.slice(-2)}</span>
          <div>
            <strong>${payment.propertyId}</strong>
            <span>${window.appConfig.formatCurrency(payment.amount)} • ${payment.method}</span>
          </div>
        </li>
      `;
    }).join('');
  }

  function renderChart() {
    const ctx = document.getElementById('citizenTrendChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
        datasets: [{
          label: 'Tax collected',
          data: [6400, 9100, 12300, 11800, 14000, 15600],
          borderColor: '#176B45',
          backgroundColor: 'rgba(23, 107, 69, 0.1)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#176B45'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            ticks: {
              callback: function (value) {
                return '₹' + value.toLocaleString('en-IN');
              }
            }
          }
        }
      }
    });
  }

  yearFilter.addEventListener('change', renderTable);
  searchButton.addEventListener('click', renderTable);
  propertySearchInput.addEventListener('input', renderTable);

  renderSummary();
  renderTable();
  renderRecentPayments();
  renderChart();
});
