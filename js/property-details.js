document.addEventListener('DOMContentLoaded', function () {
  const propertyId = new URLSearchParams(window.location.search).get('id') || 'PT-1045';
  const property = window.appConfig.properties.find(function (item) {
    return item.id === propertyId;
  }) || window.appConfig.properties[0];

  function statusClass(status) {
    const normalized = status.toLowerCase();
    if (normalized.includes('paid')) return 'paid';
    if (normalized.includes('pending')) return 'pending';
    if (normalized.includes('partial')) return 'partially';
    return 'neutral';
  }

  const outstandingBalance = Math.max(0, Number(property.annualTax || 0) - Number(property.paid || 0));

  document.getElementById('propertyIdValue').textContent = property.id;
  document.getElementById('propertyOwner').textContent = property.owner;
  document.getElementById('propertyAddress').textContent = property.address;
  document.getElementById('propertyType').textContent = property.type;
  document.getElementById('propertyArea').textContent = `${property.area.toLocaleString('en-IN')} sq. ft.`;
  document.getElementById('propertyYear').textContent = property.financialYear;
  document.getElementById('annualTax').textContent = window.appConfig.formatCurrency(property.annualTax);
  document.getElementById('amountPaidValue').textContent = window.appConfig.formatCurrency(property.paid);
  document.getElementById('outstandingBalance').textContent = window.appConfig.formatCurrency(outstandingBalance);
  document.getElementById('dueDateValue').textContent = window.appConfig.formatDate(property.dueDate);
  document.getElementById('paymentMethod').textContent = property.paymentMethod || 'Not available';
  document.getElementById('verificationStatus').textContent = property.verified ? 'Verified' : 'Pending';

  const paymentStatus = document.getElementById('paymentStatus');
  paymentStatus.textContent = property.status;
  paymentStatus.className = 'status-badge ' + statusClass(property.status);

  const paymentTable = document.getElementById('propertyPaymentTable');
  paymentTable.innerHTML = (property.payments || []).map(function (payment) {
    return `
      <tr>
        <td>${payment.id}</td>
        <td>${window.appConfig.formatDate(payment.date)}</td>
        <td>${window.appConfig.formatCurrency(payment.amount)}</td>
        <td><span class="status-badge ${statusClass(payment.status)}">${payment.status}</span></td>
      </tr>
    `;
  }).join('');

  const downloadButton = document.getElementById('downloadReceiptButton');
  if (property.payments.some(function (payment) { return payment.status === 'Verified'; })) {
    downloadButton.disabled = false;
    downloadButton.addEventListener('click', function () {
      alert('Demo receipt generated successfully. This is a frontend simulation only and no backend receipt has been saved.');
    });
  } else {
    downloadButton.disabled = true;
    downloadButton.style.opacity = '0.6';
  }

  const payButton = document.getElementById('payTaxButton');
  payButton.addEventListener('click', function () {
    alert('This is a demo payment flow only. No real payment or database update has been created yet.');
  });
});
