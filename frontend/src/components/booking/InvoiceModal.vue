<script setup>
defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  booking: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['close'])

function printInvoice() {
  window.print()
}
</script>

<template>
  <div v-if="show" class="invoice-modal-backdrop" @click.self="emit('close')">
    <div class="invoice-container">
      <!-- Modal Controls -->
      <div class="modal-toolbar no-print">
        <button class="btn-tool print" @click="printInvoice">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 6 2 18 2 18 9"/>
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
            <rect x="6" y="14" width="12" height="8"/>
          </svg>
          Print / Save as PDF
        </button>
        <button class="btn-tool close" @click="emit('close')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:text-bottom;margin-right:4px;">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          Close
        </button>
      </div>

      <!-- Daraz / Commercial Invoice Sheet -->
      <div class="invoice-sheet" id="printable-invoice">
        <!-- Invoice Header -->
        <header class="inv-header">
          <div class="inv-brand">
            <div class="brand-logo">
              <span class="logo-circle">P</span>
              <span class="logo-name">Parkly</span>
            </div>
            <p class="company-sub">Dhaka Smart Parking &amp; Mobility Platform</p>
            <p class="company-contact">support@parkly.com.bd | +880 1700-000000</p>
          </div>

          <div class="inv-meta">
            <h1 class="inv-title">TAX INVOICE / RECEIPT</h1>
            <table class="meta-table">
              <tr>
                <td>Invoice No:</td>
                <td><strong>#{{ booking?.invoice?.invoice_number || `INV-${booking?.id ? String(booking.id).padStart(6, '0') : '000842'}` }}</strong></td>
              </tr>
              <tr>
                <td>Booking Ref:</td>
                <td class="font-mono"><strong>{{ booking?.booking_reference || 'PKY-2025-000842' }}</strong></td>
              </tr>
              <tr>
                <td>Date Issued:</td>
                <td>{{ new Date(booking?.invoice?.issued_at || booking?.created_at || Date.now()).toLocaleDateString('en-GB') }}</td>
              </tr>
              <tr>
                <td>Payment Status:</td>
                <td><span class="paid-badge">PAID</span></td>
              </tr>
            </table>
          </div>
        </header>

        <div class="inv-divider"></div>

        <!-- Billing Details -->
        <section class="inv-billing-row">
          <div class="bill-col">
            <span class="col-title">BILLED TO (CUSTOMER)</span>
            <strong class="cust-name">{{ booking?.customer_name || 'Driver' }}</strong>
            <p>{{ booking?.customer_phone }}</p>
            <p>{{ booking?.customer_email || '—' }}</p>
            <p v-if="booking?.vehicle_plate_number" class="font-mono font-bold">Vehicle Reg: {{ booking.vehicle_plate_number }}</p>
          </div>

          <div class="bill-col">
            <span class="col-title">PARKING FACILITY DETAILS</span>
            <strong class="cust-name">{{ booking?.parking_facility?.name || booking?.parkingFacility?.name || 'Parking Facility' }}</strong>
            <p>{{ booking?.parking_facility?.address_text || booking?.parkingFacility?.address_text || booking?.parking_facility?.location?.name || 'Dhaka, Bangladesh' }}</p>
            <p>Facility ID: #{{ booking?.parking_facility_id || booking?.parking_facility?.id }}</p>
            <p>Vehicle Type: {{ booking?.vehicle_type?.name || booking?.vehicleType?.name || 'Vehicle' }}</p>
          </div>
        </section>

        <!-- Reservation Schedule Breakdown -->
        <section class="inv-schedule-card">
          <div class="sched-item">
            <span>Entry Time:</span>
            <strong>{{ new Date(booking?.planned_start_at).toLocaleDateString() }} {{ new Date(booking?.planned_start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</strong>
          </div>
          <div class="sched-item">
            <span>Exit Time:</span>
            <strong>{{ new Date(booking?.planned_end_at).toLocaleDateString() }} {{ new Date(booking?.planned_end_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</strong>
          </div>
          <div class="sched-item">
            <span>Duration:</span>
            <strong>{{ Math.ceil((booking?.duration_minutes || 60) / 60) }} Hours ({{ booking?.duration_minutes }} mins)</strong>
          </div>
        </section>

        <!-- Itemized Table (Amazon/Daraz Style) -->
        <section class="inv-table-section">
          <table class="inv-table">
            <thead>
              <tr>
                <th class="text-left">#</th>
                <th class="text-left">Item Description</th>
                <th class="text-center">Rate Unit</th>
                <th class="text-right">Unit Rate</th>
                <th class="text-right">Duration</th>
                <th class="text-right">Amount (BDT)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td>
                  <strong>Designated Parking Bay Allocation</strong>
                  <p class="table-sub">{{ booking?.parking_facility?.name || booking?.parkingFacility?.name }} &bull; {{ booking?.vehicle_type?.name || booking?.vehicleType?.name }}</p>
                </td>
                <td class="text-center">{{ booking?.rate_unit || 'Hourly' }}</td>
                <td class="text-right font-mono">৳{{ Number(booking?.unit_rate || 50).toFixed(2) }}</td>
                <td class="text-right">{{ Math.ceil((booking?.duration_minutes || 60) / 60) }} hr</td>
                <td class="text-right font-mono font-bold">৳{{ Number(booking?.base_amount || 150).toFixed(2) }}</td>
              </tr>
              <tr>
                <td>2</td>
                <td>
                  <strong>Digital Pass &amp; Automated Barrier Access</strong>
                  <p class="table-sub">Instant QR Validation, Concurrency Bay Lock &amp; SMS Dispatch</p>
                </td>
                <td class="text-center">Flat</td>
                <td class="text-right font-mono">৳0.00</td>
                <td class="text-right">1 session</td>
                <td class="text-right font-mono font-bold">৳0.00</td>
              </tr>
            </tbody>
          </table>
        </section>

        <!-- Calculation Subtotals -->
        <section class="inv-calc-row">
          <div class="payment-verification-box">
            <span class="box-tag">SECURE DIGITAL TRANSACTION</span>
            <div class="verify-details">
              <p><strong>Payment Gateway:</strong> {{ booking?.payments?.[0]?.payment_method?.toUpperCase() || 'BKASH' }} (Sandbox Verified)</p>
              <p><strong>Trx Reference:</strong> <span class="font-mono">{{ booking?.payments?.[0]?.transaction_reference || 'TRX-DXBRLY-1795980553' }}</span></p>
              <p><strong>Payment Status:</strong> <span class="status-verified">PAID &amp; CONFIRMED</span></p>
            </div>
            <div class="auth-stamp">
              <div class="stamp-circle">
                <span>PARKLY</span>
                <span class="stamp-small">VERIFIED</span>
              </div>
            </div>
          </div>

          <div class="totals-col">
            <table class="totals-table">
              <tr>
                <td>Subtotal:</td>
                <td class="font-mono">৳{{ Number(booking?.base_amount || 150).toFixed(2) }}</td>
              </tr>
              <tr>
                <td>Platform Fee:</td>
                <td class="font-mono">৳0.00</td>
              </tr>
              <tr>
                <td>VAT / Tax (0%):</td>
                <td class="font-mono">৳0.00</td>
              </tr>
              <tr class="grand-total-row">
                <td>Total Paid:</td>
                <td class="font-mono font-bold grand-price">৳{{ Number(booking?.total_amount || 150).toFixed(2) }}</td>
              </tr>
            </table>
          </div>
        </section>

        <!-- Terms & Footer -->
        <footer class="inv-footer">
          <p class="terms-note">
            * This document is a computer-generated official commercial tax receipt issued by Parkly Technologies BD Ltd.
            Valid for parking entry upon scanning the QR code at the entrance boom barrier. For cancellations or inquiries, contact support@parkly.com.bd within 1 hour prior to scheduled entry.
          </p>
          <div class="footer-sign">
            <span>Parkly Bangladesh &bull; Official Digital Receipt</span>
          </div>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.invoice-modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
}

.invoice-container {
  max-width: 840px;
  width: 100%;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  margin: auto;
}

.modal-toolbar {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: 12px;
}

.btn-tool {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-tool.print {
  background: #0d9488;
  color: #ffffff;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-tool.print:hover {
  background: #0f766e;
}

.btn-tool.close {
  background: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
}

.btn-tool.close:hover {
  background: #f1f5f9;
}

/* Printable Sheet */
.invoice-sheet {
  background: #ffffff;
  color: #0f172a;
  border-radius: 10px;
  padding: 40px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow-y: auto;
}

.inv-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.logo-circle {
  width: 32px;
  height: 32px;
  background: #0d9488;
  color: #ffffff;
  font-size: 18px;
  font-weight: 900;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-name {
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.5px;
}

.company-sub {
  font-size: 13px;
  color: #64748b;
  margin: 0;
}

.company-contact {
  font-size: 12px;
  color: #94a3b8;
  margin: 2px 0 0 0;
}

.inv-title {
  font-size: 18px;
  font-weight: 800;
  color: #0d9488;
  margin: 0 0 10px 0;
  text-align: right;
  letter-spacing: 0.5px;
}

.meta-table {
  font-size: 12.5px;
  border-collapse: collapse;
}

.meta-table td {
  padding: 3px 6px;
  text-align: right;
  color: #475569;
}

.paid-badge {
  background: #dcfce7;
  color: #166534;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
}

.inv-divider {
  height: 2px;
  background: #f1f5f9;
  margin: 24px 0;
}

/* Billing Details */
.inv-billing-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
  margin-bottom: 24px;
}

.col-title {
  display: block;
  font-size: 11px;
  font-weight: 700;
  color: #94a3b8;
  letter-spacing: 0.8px;
  margin-bottom: 6px;
}

.cust-name {
  font-size: 15px;
  color: #0f172a;
  display: block;
  margin-bottom: 4px;
}

.bill-col p {
  font-size: 13px;
  color: #475569;
  margin: 2px 0;
}

/* Schedule Card */
.inv-schedule-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px 20px;
  display: grid;
  grid-template-columns: 1fr 1fr 1.2fr;
  gap: 16px;
  margin-bottom: 28px;
}

.sched-item span {
  display: block;
  font-size: 11.5px;
  color: #64748b;
  margin-bottom: 2px;
}

.sched-item strong {
  font-size: 13px;
  color: #0f172a;
}

/* Table */
.inv-table-section {
  margin-bottom: 24px;
}

.inv-table {
  width: 100%;
  border-collapse: collapse;
}

.inv-table th {
  background: #f8fafc;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
  padding: 10px 12px;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #cbd5e1;
}

.inv-table td {
  padding: 14px 12px;
  border-bottom: 1px solid #f1f5f9;
  font-size: 13px;
  color: #334155;
  vertical-align: middle;
}

.table-sub {
  font-size: 12px;
  color: #64748b;
  margin: 3px 0 0 0;
}

.text-left { text-align: left; }
.text-center { text-align: center; }
.text-right { text-align: right; }

/* Calculation Section */
.inv-calc-row {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 28px;
  align-items: start;
  margin-bottom: 30px;
}

.payment-verification-box {
  background: #f0fdfa;
  border: 1px solid #ccfbf1;
  border-radius: 8px;
  padding: 16px;
  position: relative;
}

.box-tag {
  display: block;
  font-size: 10.5px;
  font-weight: 800;
  color: #0f766e;
  letter-spacing: 0.6px;
  margin-bottom: 8px;
}

.verify-details p {
  font-size: 12px;
  color: #1e293b;
  margin: 4px 0;
}

.status-verified {
  color: #16a34a;
  font-weight: 700;
}

.auth-stamp {
  position: absolute;
  top: 14px;
  right: 14px;
}

.stamp-circle {
  width: 52px;
  height: 52px;
  border: 2px dashed #0d9488;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #0d9488;
  font-size: 10px;
  font-weight: 800;
  transform: rotate(-15deg);
}

.stamp-small {
  font-size: 8px;
  letter-spacing: 0.5px;
}

.totals-table {
  width: 100%;
  border-collapse: collapse;
}

.totals-table td {
  padding: 6px 0;
  font-size: 13px;
  color: #64748b;
}

.totals-table td:last-child {
  text-align: right;
  color: #0f172a;
}

.grand-total-row td {
  border-top: 2px solid #e2e8f0;
  padding-top: 10px;
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
}

.grand-price {
  color: #0d9488 !important;
  font-size: 18px !important;
}

.inv-footer {
  border-top: 1px solid #f1f5f9;
  padding-top: 16px;
}

.terms-note {
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.5;
  margin: 0 0 10px 0;
}

.footer-sign {
  font-size: 11px;
  color: #64748b;
  text-align: center;
  font-weight: 600;
}

/* Print CSS */
@media print {
  body * {
    visibility: hidden;
  }
  .invoice-modal-backdrop {
    position: static;
    background: none;
    padding: 0;
  }
  #printable-invoice, #printable-invoice * {
    visibility: visible;
  }
  #printable-invoice {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    padding: 20px;
    box-shadow: none;
  }
  .no-print {
    display: none !important;
  }
}
</style>
