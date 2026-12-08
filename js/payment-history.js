document.addEventListener('DOMContentLoaded', function () {
  const paymentRows = document.getElementById('paymentHistoryTable');
  const searchInput = document.getElementById('paymentSearch');
  const statusFilter = document.getElementById('paymentStatusFilter');
  const emptyState = document.getElementById('emptyPaymentState');

  function getStatusClass(status) {
    const normalized = status.toLowerCase();
    if (normalized.includes('verified')) return 'paid';
    if (normalized.includes('pending')) return 'pending';
    if (normalized.includes('failed')) return 'danger';
    return 'neutral';
  }

  function renderPayments() {
    const query = searchInput.value.trim().toLowerCase();
    const filterValue = statusFilter.value;

    const filtered = window.appConfig.payments.filter(function (payment) {
      const matchesQuery = !query || payment.transactionId.toLowerCase().includes(query) || payment.propertyId.toLowerCase().includes(query);
      const matchesStatus = filterValue === 'All' || payment.status === filterValue;
      return matchesQuery && matchesStatus;
    });

    if (!filtered.length) {
      paymentRows.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    paymentRows.innerHTML = filtered.map(function (payment) {
      return `
        <tr>
          <td>${payment.transactionId}</td>
          <td>${payment.propertyId}</td>
          <td>${payment.financialYear}</td>
          <td>${window.appConfig.formatDate(payment.paymentDate)}</td>
          <td>${window.appConfig.formatCurrency(payment.amount)}</td>
          <td>${payment.method}</td>
          <td><span class="status-badge ${getStatusClass(payment.status)}">${payment.status}</span></td>
          <td>
            <div class="d-flex gap-2">
              <button class="btn btn-outline-primary btn-sm" type="button" data-print="${payment.transactionId}">Print</button>
              <button class="btn btn-link btn-sm" type="button" data-download="${payment.transactionId}">Receipt</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  searchInput.addEventListener('input', renderPayments);
  statusFilter.addEventListener('change', renderPayments);

  paymentRows.addEventListener('click', function (event) {
    const target = event.target;
    if (target.dataset.print) {
      window.print();
      return;
    }

    if (target.dataset.download) {
      alert('Demo receipt download only. No file is being saved to a real backend yet.');
    }
  });

  renderPayments();
});
