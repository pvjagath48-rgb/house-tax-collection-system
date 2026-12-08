document.addEventListener('DOMContentLoaded', function () {
  const taxRecordTable = document.getElementById('taxRecordTable');
  const taxSearchInput = document.getElementById('taxSearchInput');
  const taxStatusFilter = document.getElementById('taxStatusFilter');
  const taxPropertySelect = document.getElementById('taxPropertyId');
  const taxForm = document.getElementById('taxForm');
  const taxFormMessage = document.getElementById('taxFormMessage');

  function populatePropertyOptions() {
    taxPropertySelect.innerHTML = window.appConfig.properties.map(function (property) {
      return `<option value="${property.id}">${property.id} — ${property.owner}</option>`;
    }).join('');
  }

  function renderTaxRecords() {
    const query = taxSearchInput.value.trim().toLowerCase();
    const filterValue = taxStatusFilter.value;

    const filtered = window.appConfig.taxRecords.filter(function (record) {
      const matchesQuery = !query || record.propertyId.toLowerCase().includes(query);
      const matchesStatus = filterValue === 'All' || record.status === filterValue;
      return matchesQuery && matchesStatus;
    });

    taxRecordTable.innerHTML = filtered.map(function (record) {
      return `
        <tr>
          <td>${record.propertyId}</td>
          <td>${record.financialYear}</td>
          <td>${window.appConfig.formatCurrency(record.assessment)}</td>
          <td>${window.appConfig.formatDate(record.dueDate)}</td>
          <td><span class="status-badge ${record.status === 'Paid' ? 'paid' : record.status === 'Partially Paid' ? 'partially' : 'pending'}">${record.status}</span></td>
        </tr>
      `;
    }).join('');

    if (!filtered.length) {
      taxRecordTable.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No tax records match your filters.</td></tr>';
    }
  }

  taxSearchInput.addEventListener('input', renderTaxRecords);
  taxStatusFilter.addEventListener('change', renderTaxRecords);

  taxForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const record = {
      propertyId: taxPropertySelect.value,
      financialYear: document.getElementById('taxYear').value,
      assessment: Number(document.getElementById('taxAssessment').value),
      dueDate: document.getElementById('taxDueDate').value,
      status: document.getElementById('taxStatus').value
    };

    if (!record.propertyId || !record.assessment || !record.dueDate) {
      taxFormMessage.textContent = 'Please fill in the property, amount, and due date before saving.';
      taxFormMessage.className = 'form-message error';
      return;
    }

    window.appConfig.taxRecords.push(record);
    taxForm.reset();
    renderTaxRecords();
    taxFormMessage.textContent = 'Demo mode: tax record saved only for this browser session.';
    taxFormMessage.className = 'form-message success';
  });

  populatePropertyOptions();
  renderTaxRecords();
});
