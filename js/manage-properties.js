document.addEventListener('DOMContentLoaded', function () {
  const propertyTable = document.getElementById('adminPropertyTable');
  const searchInput = document.getElementById('propertySearchInput');
  const addForm = document.getElementById('addPropertyForm');
  const editForm = document.getElementById('editPropertyForm');
  const propertyFormMessage = document.getElementById('propertyFormMessage');
  const editPropertyMessage = document.getElementById('editPropertyMessage');

  function renderProperties() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = window.appConfig.properties.filter(function (property) {
      return !query || property.id.toLowerCase().includes(query) || property.owner.toLowerCase().includes(query);
    });

    propertyTable.innerHTML = filtered.map(function (property) {
      return `
        <tr>
          <td>${property.id}</td>
          <td>${property.owner}</td>
          <td>${property.address}</td>
          <td>${property.type}</td>
          <td>${property.area}</td>
          <td>${window.appConfig.formatCurrency(property.annualTax)}</td>
          <td>
            <div class="d-flex gap-2">
              <button class="btn btn-outline-primary btn-sm" type="button" data-action="edit" data-id="${property.id}">Edit</button>
              <button class="btn btn-outline-danger btn-sm" type="button" data-action="delete" data-id="${property.id}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    if (!filtered.length) {
      propertyTable.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No properties match your search.</td></tr>';
    }
  }

  propertyTable.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const propertyId = button.dataset.id;
    const property = window.appConfig.properties.find(function (item) {
      return item.id === propertyId;
    });

    if (!property) return;

    if (button.dataset.action === 'edit') {
      document.getElementById('editPropertyId').value = property.id;
      document.getElementById('editOwner').value = property.owner;
      document.getElementById('editAddress').value = property.address;
      document.getElementById('editPropertyType').value = property.type;
      document.getElementById('editArea').value = property.area;
      document.getElementById('editAnnualTax').value = property.annualTax;
      document.getElementById('editPropertyMessage').textContent = '';
      document.getElementById('editPropertyMessage').className = 'form-message';
      window.scrollTo({ top: document.getElementById('editPropertyForm').offsetTop - 50, behavior: 'smooth' });
    }

    if (button.dataset.action === 'delete') {
      const confirmed = window.confirm('This will remove the property from the demo list. Continue?');
      if (!confirmed) return;
      const index = window.appConfig.properties.findIndex(function (item) {
        return item.id === propertyId;
      });
      if (index >= 0) {
        window.appConfig.properties.splice(index, 1);
        renderProperties();
        editPropertyMessage.textContent = 'Property removed from the demo list.';
        editPropertyMessage.className = 'form-message success';
      }
    }
  });

  addForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const newProperty = {
      id: document.getElementById('newPropertyId').value.trim(),
      owner: document.getElementById('newOwner').value.trim(),
      address: document.getElementById('newAddress').value.trim(),
      type: document.getElementById('newPropertyType').value.trim(),
      area: Number(document.getElementById('newArea').value),
      financialYear: '2025-26',
      annualTax: Number(document.getElementById('newAnnualTax').value),
      paid: 0,
      dueDate: '2026-03-31',
      status: 'Pending',
      paymentMethod: 'Not Selected',
      verified: false,
      payments: []
    };

    if (!newProperty.id || !newProperty.owner || !newProperty.address || !newProperty.type || !newProperty.area || !newProperty.annualTax) {
      propertyFormMessage.textContent = 'Please complete every field before adding a property.';
      propertyFormMessage.className = 'form-message error';
      return;
    }

    window.appConfig.properties.push(newProperty);
    addForm.reset();
    renderProperties();
    propertyFormMessage.textContent = 'Demo mode: property added successfully to the current browser session only.';
    propertyFormMessage.className = 'form-message success';
  });

  editForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const propertyId = document.getElementById('editPropertyId').value;
    const property = window.appConfig.properties.find(function (item) {
      return item.id === propertyId;
    });

    if (!property) {
      editPropertyMessage.textContent = 'Property not found.';
      editPropertyMessage.className = 'form-message error';
      return;
    }

    property.owner = document.getElementById('editOwner').value.trim();
    property.address = document.getElementById('editAddress').value.trim();
    property.type = document.getElementById('editPropertyType').value.trim();
    property.area = Number(document.getElementById('editArea').value);
    property.annualTax = Number(document.getElementById('editAnnualTax').value);

    renderProperties();
    editPropertyMessage.textContent = 'Demo mode: property details updated in the browser session only.';
    editPropertyMessage.className = 'form-message success';
  });

  document.getElementById('cancelEditBtn').addEventListener('click', function () {
    editForm.reset();
    editPropertyMessage.textContent = 'Edit form cleared.';
    editPropertyMessage.className = 'form-message';
  });

  searchInput.addEventListener('input', renderProperties);
  renderProperties();
});
