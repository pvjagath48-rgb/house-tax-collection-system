document.addEventListener('DOMContentLoaded', function () {
  const properties = window.appConfig.properties;
  const payments = window.appConfig.payments;
  const yearFilter = document.getElementById('adminYearFilter');

  function renderSummary() {
    const totalProperties = properties.length;
    const assessedTax = properties.reduce(function (sum, property) {
      return sum + Number(property.annualTax || 0);
    }, 0);
    const verifiedCollection = payments.filter(function (payment) {
      return payment.status === 'Verified';
    }).reduce(function (sum, payment) {
      return sum + Number(payment.amount || 0);
    }, 0);
    const outstandingTax = properties.reduce(function (sum, property) {
      return sum + Math.max(0, Number(property.annualTax || 0) - Number(property.paid || 0));
    }, 0);

    document.getElementById('adminTotalProperties').textContent = String(totalProperties);
    document.getElementById('adminAssessedTax').textContent = window.appConfig.formatCurrency(assessedTax);
    document.getElementById('adminVerifiedCollection').textContent = window.appConfig.formatCurrency(verifiedCollection);
    document.getElementById('adminOutstandingTax').textContent = window.appConfig.formatCurrency(outstandingTax);
  }

  function renderRecentTransactions() {
    const rows = document.getElementById('recentTransactionsTable');
    rows.innerHTML = payments.slice().reverse().map(function (payment) {
      return `
        <tr>
          <td>${payment.propertyId}</td>
          <td>${window.appConfig.formatCurrency(payment.amount)}</td>
          <td><span class="status-badge ${payment.status === 'Verified' ? 'paid' : 'pending'}">${payment.status}</span></td>
        </tr>
      `;
    }).join('');
  }

  function renderRecentRegistrations() {
    const list = document.getElementById('recentRegistrationsList');
    list.innerHTML = properties.map(function (property) {
      return `
        <li>
          <span class="avatar">${property.owner.split(' ').map(function (word) { return word[0]; }).join('').slice(0, 2)}</span>
          <div>
            <strong>${property.owner}</strong>
            <span>${property.id} • ${property.type}</span>
          </div>
        </li>
      `;
    }).join('');
  }

  function renderCharts() {
    const collectionCtx = document.getElementById('monthlyCollectionChart');
    const assessmentCtx = document.getElementById('assessmentStatusChart');

    if (collectionCtx && typeof Chart !== 'undefined') {
      new Chart(collectionCtx, {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [{
            label: 'Collection',
            data: [12000, 15000, 14500, 17000, 18000, 22000],
            borderColor: '#176B45',
            backgroundColor: 'rgba(23, 107, 69, 0.12)',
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

    if (assessmentCtx && typeof Chart !== 'undefined') {
      new Chart(assessmentCtx, {
        type: 'doughnut',
        data: {
          labels: ['Paid', 'Unpaid'],
          datasets: [{
            data: [2, 1],
            backgroundColor: ['#176B45', '#E5A63D'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }
  }

  yearFilter.addEventListener('change', renderSummary);
  renderSummary();
  renderRecentTransactions();
  renderRecentRegistrations();
  renderCharts();
});
