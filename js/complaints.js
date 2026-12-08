document.addEventListener('DOMContentLoaded', function () {
  const complaintForm = document.getElementById('complaintForm');
  const complaintList = document.getElementById('complaintList');

  function renderComplaints() {
    complaintList.innerHTML = window.appConfig.complaints.map(function (complaint) {
      return `
        <article class="complaint-item">
          <div class="complaint-meta">
            <h4>${complaint.subject}</h4>
            <span class="status-badge ${complaint.status === 'Resolved' ? 'paid' : complaint.status === 'Open' ? 'pending' : 'neutral'}">${complaint.status}</span>
          </div>
          <p><strong>Property ID:</strong> ${complaint.propertyId}</p>
          <p>${complaint.description}</p>
        </article>
      `;
    }).join('');
  }

  complaintForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const complaint = {
      id: `CMP-${Math.floor(Math.random() * 900 + 100)}`,
      subject: document.getElementById('complaintSubject').value.trim(),
      propertyId: document.getElementById('complaintPropertyId').value.trim(),
      description: document.getElementById('complaintDescription').value.trim(),
      status: 'Open'
    };

    if (!complaint.subject || !complaint.propertyId || !complaint.description) {
      document.getElementById('complaintFormMessage').textContent = 'Please complete all fields before submitting.';
      document.getElementById('complaintFormMessage').className = 'form-message error';
      return;
    }

    window.appConfig.complaints.unshift(complaint);
    complaintForm.reset();
    renderComplaints();
    document.getElementById('complaintFormMessage').textContent = 'Complaint submitted in demo mode. No live database is connected.';
    document.getElementById('complaintFormMessage').className = 'form-message success';
  });

  renderComplaints();
});
