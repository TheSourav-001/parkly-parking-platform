<script setup>
import { ref } from 'vue'

const props = defineProps({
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
const invoiceSheetRef = ref(null)

function printInvoice() {
  const sheetEl = invoiceSheetRef.value
  if (!sheetEl) {
    window.print()
    return
  }

  // Build isolated print document in a hidden iframe so only the invoice prints cleanly on A4
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    window.print()
    return
  }

  const invoiceNo = props.booking?.invoice?.invoice_number || `INV-${props.booking?.id ? String(props.booking.id).padStart(6, '0') : '000842'}`

  doc.open()
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Parkly Tax Invoice - ${invoiceNo}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .invoice-sheet {
      width: 100%;
      padding: 8px 12px;
      background: #ffffff;
    }
    .top-accent-bar {
      height: 6px;
      background: linear-gradient(90deg, #0d9488 0%, #0f172a 100%);
      border-radius: 3px;
      margin-bottom: 18px;
    }
    .inv-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-bottom: 18px;
    }
    .brand-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
    .logo-circle {
      width: 34px; height: 34px; background: #0d9488; color: #fff;
      font-size: 18px; font-weight: 900; border-radius: 8px;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .logo-name { font-size: 22px; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; }
    .company-sub { font-size: 12.5px; color: #475569; margin: 2px 0; font-weight: 600; }
    .company-contact { font-size: 11.5px; color: #64748b; margin: 2px 0; }
    .inv-meta { text-align: right; }
    .inv-title { font-size: 18px; font-weight: 800; color: #0d9488; margin: 0 0 8px 0; letter-spacing: 0.6px; }
    .meta-table { font-size: 12px; border-collapse: collapse; margin-left: auto; }
    .meta-table td { padding: 2px 6px; text-align: right; color: #475569; }
    .paid-badge {
      background: #dcfce7; color: #166534; font-weight: 800;
      padding: 2px 8px; border-radius: 4px; font-size: 10.5px;
      border: 1px solid #bbf7d0;
    }
    .inv-divider { height: 1px; background: #e2e8f0; margin: 14px 0; }
    .inv-billing-row {
      display: grid; grid-template-columns: 1fr 1fr 110px; gap: 16px;
      margin-bottom: 16px; align-items: start;
    }
    .bill-box {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px;
    }
    .col-title {
      display: block; font-size: 10px; font-weight: 800; color: #64748b;
      letter-spacing: 0.8px; margin-bottom: 6px; text-transform: uppercase;
    }
    .cust-name { font-size: 14px; font-weight: 700; color: #0f172a; display: block; margin-bottom: 4px; }
    .bill-box p { font-size: 12px; color: #475569; margin: 2px 0; line-height: 1.4; }
    .qr-verify-box {
      border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px;
      text-align: center; background: #ffffff;
    }
    .qr-verify-box img { width: 84px; height: 84px; display: block; margin: 0 auto 4px; }
    .qr-verify-box span { font-size: 9px; font-weight: 700; color: #64748b; letter-spacing: 0.4px; }
    .inv-schedule-card {
      background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 8px;
      padding: 10px 16px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;
      margin-bottom: 16px;
    }
    .sched-item span { display: block; font-size: 10.5px; color: #0f766e; font-weight: 600; }
    .sched-item strong { font-size: 12.5px; color: #0f172a; }
    .inv-table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    .inv-table th {
      background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700;
      padding: 9px 10px; text-transform: uppercase; letter-spacing: 0.4px;
    }
    .inv-table td {
      padding: 11px 10px; border-bottom: 1px solid #e2e8f0; font-size: 12.5px; color: #334155;
    }
    .table-sub { font-size: 11px; color: #64748b; margin: 2px 0 0 0; }
    .text-left { text-align: left; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .font-bold { font-weight: 700; }
    .inv-calc-row {
      display: grid; grid-template-columns: 1.35fr 1fr; gap: 20px; align-items: start; margin-bottom: 18px;
    }
    .payment-verification-box {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;
      padding: 12px 14px; position: relative;
    }
    .box-tag { display: block; font-size: 10px; font-weight: 800; color: #0d9488; letter-spacing: 0.6px; margin-bottom: 6px; }
    .verify-details p { font-size: 11.5px; color: #1e293b; margin: 3px 0; }
    .status-verified { color: #16a34a; font-weight: 700; }
    .auth-stamp { position: absolute; top: 10px; right: 12px; }
    .stamp-circle {
      width: 48px; height: 48px; border: 2px dashed #0d9488; border-radius: 50%;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      color: #0d9488; font-size: 9px; font-weight: 800; transform: rotate(-14deg);
    }
    .stamp-small { font-size: 7px; }
    .totals-table { width: 100%; border-collapse: collapse; }
    .totals-table td { padding: 5px 0; font-size: 12.5px; color: #475569; }
    .totals-table td:last-child { text-align: right; color: #0f172a; }
    .grand-total-row td {
      border-top: 2px solid #0f172a; padding-top: 8px; font-size: 14px; font-weight: 800; color: #0f172a;
    }
    .grand-price { color: #0d9488 !important; font-size: 17px !important; }
    .inv-footer { border-top: 1px solid #e2e8f0; padding-top: 12px; }
    .terms-note { font-size: 10.5px; color: #64748b; line-height: 1.45; margin: 0 0 8px 0; }
    .footer-sign { font-size: 10.5px; color: #475569; text-align: center; font-weight: 600; }
  </style>
</head>
<body>
  <div class="invoice-sheet">${sheetEl.innerHTML}</div>
</body>
</html>`)
  doc.close()

  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 1000)
  }, 250)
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

      <!-- Daraz / Amazon-Style Commercial Tax Invoice Sheet -->
      <div ref="invoiceSheetRef" class="invoice-sheet" id="printable-invoice">
        <div class="top-accent-bar"></div>

        <!-- Invoice Header -->
        <header class="inv-header">
          <div class="inv-brand">
            <div class="brand-logo">
              <span class="logo-circle">P</span>
              <span class="logo-name">Parkly</span>
            </div>
            <p class="company-sub">Parkly Technologies BD Ltd. &bull; Smart Mobility Platform</p>
            <p class="company-contact">support@parkly.com.bd | +880 1700-000000 | BIN: 004829104-0102</p>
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

        <!-- Billing Details + QR Verification -->
        <section class="inv-billing-row">
          <div class="bill-box">
            <span class="col-title">Billed To (Customer)</span>
            <strong class="cust-name">{{ booking?.customer_name || 'Driver' }}</strong>
            <p>{{ booking?.customer_phone }}</p>
            <p>{{ booking?.customer_email || '—' }}</p>
            <p v-if="booking?.vehicle_plate_number" class="font-mono font-bold">Vehicle Reg: {{ booking.vehicle_plate_number }}</p>
          </div>

          <div class="bill-box">
            <span class="col-title">Parking Facility Details</span>
            <strong class="cust-name">{{ booking?.parking_facility?.name || booking?.parkingFacility?.name || 'Parking Facility' }}</strong>
            <p>{{ booking?.parking_facility?.address_text || booking?.parkingFacility?.address_text || booking?.parking_facility?.location?.name || 'Dhaka, Bangladesh' }}</p>
            <p>Facility ID: #{{ booking?.parking_facility_id || booking?.parking_facility?.id }}</p>
            <p>Vehicle Class: {{ booking?.vehicle_type?.name || booking?.vehicleType?.name || 'Vehicle' }}</p>
          </div>

          <div class="qr-verify-box">
            <img
              :src="`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(booking?.booking_reference || 'PARKLY-INV')}&color=0f172a`"
              alt="Invoice QR"
            />
            <span>E-INVOICE QR</span>
          </div>
        </section>

        <!-- Reservation Schedule Breakdown -->
        <section class="inv-schedule-card">
          <div class="sched-item">
            <span>Entry Time</span>
            <strong>{{ new Date(booking?.planned_start_at).toLocaleDateString('en-GB') }} {{ new Date(booking?.planned_start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</strong>
          </div>
          <div class="sched-item">
            <span>Expected Exit</span>
            <strong>{{ new Date(booking?.planned_end_at).toLocaleDateString('en-GB') }} {{ new Date(booking?.planned_end_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</strong>
          </div>
          <div class="sched-item">
            <span>Reserved Duration</span>
            <strong>{{ Math.ceil((booking?.duration_minutes || 60) / 60) }} Hours ({{ booking?.duration_minutes }} mins)</strong>
          </div>
        </section>

        <!-- Itemized Table (Daraz / Amazon Commercial Style) -->
        <section class="inv-table-section">
          <table class="inv-table">
            <thead>
              <tr>
                <th class="text-left">#</th>
                <th class="text-left">Item Description</th>
                <th class="text-center">Unit</th>
                <th class="text-right">Unit Rate</th>
                <th class="text-right">Qty / Hrs</th>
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
                  <p class="table-sub">Instant QR Gate Validation, Concurrency Bay Lock &amp; Receipt Dispatch</p>
                </td>
                <td class="text-center">Session</td>
                <td class="text-right font-mono">৳0.00</td>
                <td class="text-right">1</td>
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
              <p><strong>Payment Gateway:</strong> {{ booking?.payments?.[0]?.payment_method?.toUpperCase() || 'BKASH' }} (Verified)</p>
              <p><strong>Trx Reference:</strong> <span class="font-mono">{{ booking?.payments?.[0]?.transaction_reference || 'TRX-SANDBOX-VERIFIED' }}</span></p>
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
            * This is a computer-generated official commercial tax invoice issued by Parkly Technologies BD Ltd.
            Present your Digital Parking Pass QR code at the facility entrance barrier. For cancellations or support, contact support@parkly.com.bd at least 1 hour before scheduled entry.
          </p>
          <div class="footer-sign">
            <span>Parkly Bangladesh &bull; Official Digital Tax Receipt</span>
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
  background-color: rgba(15, 23, 42, 0.72);
  backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
}

.invoice-container {
  max-width: 860px;
  width: 100%;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  margin: auto;
}

.modal-toolbar {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 12px;
}

.btn-tool {
  padding: 9px 16px;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-tool.print {
  background: #0d9488;
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  box-shadow: 0 2px 6px rgba(13, 148, 136, 0.35);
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
  border-radius: var(--card-radius);
  padding: 28px 34px 30px;
  box-shadow: var(--card-shadow);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow-y: auto;
  border-block-start: 3px solid var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.top-accent-bar {
  height: 6px;
  background: linear-gradient(90deg, #0d9488 0%, #0f172a 100%);
  border-radius: 3px;
  margin-bottom: 20px;
}

.inv-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.logo-circle {
  width: 34px;
  height: 34px;
  background: #0d9488;
  color: #ffffff;
  font-size: 18px;
  font-weight: 900;
  border-radius: 8px;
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
  font-size: 12.5px;
  color: #475569;
  font-weight: 600;
  margin: 0;
}

.company-contact {
  font-size: 11.5px;
  color: #64748b;
  margin: 3px 0 0 0;
}

.inv-title {
  font-size: 18px;
  font-weight: 800;
  color: #0d9488;
  margin: 0 0 8px 0;
  text-align: right;
  letter-spacing: 0.6px;
}

.meta-table {
  font-size: 12px;
  border-collapse: collapse;
  margin-left: auto;
}

.meta-table td {
  padding: 2.5px 6px;
  text-align: right;
  color: #475569;
}

.paid-badge {
  background: #dcfce7;
  color: #166534;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10.5px;
  border: 1px solid #bbf7d0;
}

.inv-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 18px 0;
}

/* Billing Details + QR */
.inv-billing-row {
  display: grid;
  grid-template-columns: 1fr 1fr 112px;
  gap: 16px;
  margin-bottom: 18px;
  align-items: stretch;
}

@media (max-width: 680px) {
  .inv-billing-row {
    grid-template-columns: 1fr;
  }
}

.bill-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 14px;
}

.col-title {
  display: block;
  font-size: 10px;
  font-weight: 800;
  color: #64748b;
  letter-spacing: 0.8px;
  margin-bottom: 6px;
  text-transform: uppercase;
}

.cust-name {
  font-size: 14.5px;
  color: #0f172a;
  display: block;
  margin-bottom: 4px;
}

.bill-box p {
  font-size: 12px;
  color: #475569;
  margin: 2px 0;
  line-height: 1.4;
}

.qr-verify-box {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px;
  text-align: center;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.qr-verify-box img {
  width: 82px;
  height: 82px;
  display: block;
  margin-bottom: 4px;
}

.qr-verify-box span {
  font-size: 9px;
  font-weight: 700;
  color: #64748b;
  letter-spacing: 0.4px;
}

/* Schedule Card */
.inv-schedule-card {
  background: #f0fdfa;
  border: 1px solid #ccfbf1;
  border-radius: 8px;
  padding: 12px 16px;
  display: grid;
  grid-template-columns: 1fr 1fr 1.1fr;
  gap: 14px;
  margin-bottom: 20px;
}

.sched-item span {
  display: block;
  font-size: 11px;
  color: #0f766e;
  font-weight: 600;
  margin-bottom: 2px;
}

.sched-item strong {
  font-size: 12.5px;
  color: #0f172a;
}

/* Table */
.inv-table-section {
  margin-bottom: 20px;
}

.inv-table {
  width: 100%;
  border-collapse: collapse;
}

.inv-table th {
  background: #0f172a;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 10px 12px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.inv-table td {
  padding: 12px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 12.5px;
  color: #334155;
  vertical-align: middle;
}

.table-sub {
  font-size: 11.5px;
  color: #64748b;
  margin: 3px 0 0 0;
}

.text-left { text-align: left; }
.text-center { text-align: center; }
.text-right { text-align: right; }

/* Calculation Section */
.inv-calc-row {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 24px;
  align-items: start;
  margin-bottom: 22px;
}

.payment-verification-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px 16px;
  position: relative;
}

.box-tag {
  display: block;
  font-size: 10px;
  font-weight: 800;
  color: #0d9488;
  letter-spacing: 0.6px;
  margin-bottom: 6px;
}

.verify-details p {
  font-size: 12px;
  color: #1e293b;
  margin: 3px 0;
}

.status-verified {
  color: #16a34a;
  font-weight: 700;
}

.auth-stamp {
  position: absolute;
  top: 12px;
  right: 14px;
}

.stamp-circle {
  width: 50px;
  height: 50px;
  border: 2px dashed #0d9488;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #0d9488;
  font-size: 9.5px;
  font-weight: 800;
  transform: rotate(-14deg);
}

.stamp-small {
  font-size: 7.5px;
  letter-spacing: 0.4px;
}

.totals-table {
  width: 100%;
  border-collapse: collapse;
}

.totals-table td {
  padding: 5px 0;
  font-size: 12.5px;
  color: #475569;
}

.totals-table td:last-child {
  text-align: right;
  color: #0f172a;
}

.grand-total-row td {
  border-top: 2px solid #0f172a;
  padding-top: 8px;
  font-size: 14.5px;
  font-weight: 800;
  color: #0f172a;
}

.grand-price {
  color: #0d9488 !important;
  font-size: 18px !important;
}

.inv-footer {
  border-top: 1px solid #e2e8f0;
  padding-top: 14px;
}

.terms-note {
  font-size: 10.5px;
  color: #64748b;
  line-height: 1.5;
  margin: 0 0 8px 0;
}

.footer-sign {
  font-size: 10.5px;
  color: #475569;
  text-align: center;
  font-weight: 600;
}
</style>
