import { jsPDF } from 'jspdf'
import { formatDateTime } from './utils.js'

// Neobrutalist theme colors from src/index.css @theme
const COLORS = {
  primary: [152, 16, 32],      // #981020
  accent: [248, 120, 104],     // #F87868
  accentAlt: [80, 200, 200],   // #50C8C8
  ink: [20, 16, 14],           // #14100E
  background: [248, 240, 224], // #F8F0E0
  surface: [255, 255, 255],    // #FFFFFF
  muted: [104, 99, 92],        // #68635C
}

function pdfCurrency(amount) {
  const num = Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `Rs. ${num}`
}

function drawBrutalBox(doc, x, y, w, h, fillColor = COLORS.surface, shadowOffset = 1.5) {
  // Hard offset shadow
  doc.setFillColor(...COLORS.ink)
  doc.rect(x + shadowOffset, y + shadowOffset, w, h, 'F')

  // Main box
  doc.setFillColor(...fillColor)
  doc.setDrawColor(...COLORS.ink)
  doc.setLineWidth(0.6)
  doc.rect(x, y, w, h, 'FD')
}

export function downloadInvoicePdf(order) {
  if (!order) return

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 14
  const contentW = pageW - margin * 2

  // Cream background
  doc.setFillColor(...COLORS.background)
  doc.rect(0, 0, pageW, pageH, 'F')

  // Header card
  let y = 14
  drawBrutalBox(doc, margin, y, contentW, 28, COLORS.surface)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(...COLORS.primary)
  doc.text('SHEBUILDS TAMIL NADU', margin + 6, y + 11)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...COLORS.muted)
  doc.text('Community Merch Store · Tamil Nadu, India', margin + 6, y + 18)

  // Invoice badge on right
  const badgeW = 44
  const badgeX = margin + contentW - badgeW - 6
  drawBrutalBox(doc, badgeX, y + 6, badgeW, 14, COLORS.accent, 1)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...COLORS.ink)
  doc.text('FINAL INVOICE', badgeX + badgeW / 2, y + 14.5, { align: 'center' })

  y += 35

  // Order & Billing info two-column cards
  const colW = (contentW - 6) / 2
  const invoiceNo = order.gst_invoice?.invoice_number || order.order_number
  const isPaid = order.payment_status === 'PAID'

  // Left card: Invoice details
  drawBrutalBox(doc, margin, y, colW, 34, COLORS.surface)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...COLORS.primary)
  doc.text('INVOICE DETAILS', margin + 5, y + 7)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...COLORS.ink)
  doc.text(`Invoice No: ${invoiceNo}`, margin + 5, y + 14)
  doc.text(`Order No:   #${order.order_number}`, margin + 5, y + 20)
  doc.text(`Date:       ${formatDateTime(order.created_at)}`, margin + 5, y + 26)
  doc.text(
    `Payment:    ${order.payment_method || 'N/A'} (${isPaid ? 'PAID' : order.payment_status || 'PENDING'})`,
    margin + 5,
    y + 31.5
  )

  // Right card: Billed To
  const rightX = margin + colW + 6
  drawBrutalBox(doc, rightX, y, colW, 34, COLORS.surface)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...COLORS.primary)
  doc.text('BILLED TO', rightX + 5, y + 7)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(...COLORS.ink)
  doc.text(order.customer_name || 'Customer', rightX + 5, y + 14)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...COLORS.muted)
  const addr = order.shipping_address || {}
  const addrLine1 = [addr.line1, addr.line2].filter(Boolean).join(', ')
  const addrLine2 = [addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')
  if (addrLine1) doc.text(addrLine1.slice(0, 46), rightX + 5, y + 20)
  if (addrLine2) doc.text(addrLine2.slice(0, 46), rightX + 5, y + 25.5)
  if (addr.phone) doc.text(`Phone: ${addr.phone}`, rightX + 5, y + 31)

  y += 42

  // Items table
  const items = order.order_items || []
  const rowH = 9
  const tableH = 10 + Math.max(1, items.length) * rowH + 4
  drawBrutalBox(doc, margin, y, contentW, tableH, COLORS.surface)

  // Table header
  doc.setFillColor(...COLORS.accentAlt)
  doc.setDrawColor(...COLORS.ink)
  doc.rect(margin, y, contentW, 9, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(...COLORS.ink)
  doc.text('ITEM', margin + 5, y + 6)
  doc.text('QTY', margin + contentW - 58, y + 6, { align: 'right' })
  doc.text('UNIT PRICE', margin + contentW - 30, y + 6, { align: 'right' })
  doc.text('TOTAL', margin + contentW - 5, y + 6, { align: 'right' })

  let rowY = y + 15
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)

  for (const item of items) {
    const label = `${item.product_name} (${item.variant_name})`
    doc.setTextColor(...COLORS.ink)
    doc.text(label.slice(0, 55), margin + 5, rowY)
    doc.text(String(item.quantity), margin + contentW - 58, rowY, { align: 'right' })
    doc.text(pdfCurrency(item.unit_price ?? item.total / (item.quantity || 1)), margin + contentW - 30, rowY, {
      align: 'right',
    })
    doc.setFont('helvetica', 'bold')
    doc.text(pdfCurrency(item.total), margin + contentW - 5, rowY, { align: 'right' })
    doc.setFont('helvetica', 'normal')
    rowY += rowH
  }

  y += tableH + 8

  // Totals card (right-aligned)
  const totalsW = 82
  const totalsX = margin + contentW - totalsW
  const hasDiscount = Number(order.discount_amount || 0) > 0
  const totalsH = hasDiscount ? 42 : 36
  drawBrutalBox(doc, totalsX, y, totalsW, totalsH, COLORS.surface)

  let ty = y + 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...COLORS.muted)

  doc.text('Shipping', totalsX + 5, ty)
  doc.text(
    Number(order.shipping_amount || 0) === 0 ? 'Free' : pdfCurrency(order.shipping_amount),
    totalsX + totalsW - 5,
    ty,
    { align: 'right' }
  )
  ty += 6

  if (hasDiscount) {
    doc.setTextColor(...COLORS.primary)
    doc.text(`Discount${order.coupon_code ? ` (${order.coupon_code})` : ''}`, totalsX + 5, ty)
    doc.text(`-${pdfCurrency(order.discount_amount)}`, totalsX + totalsW - 5, ty, { align: 'right' })
    ty += 6
    doc.setTextColor(...COLORS.muted)
  }

  const gstTotal = Number(order.cgst_amount || 0) + Number(order.sgst_amount || 0)
  doc.text('CGST + SGST', totalsX + 5, ty)
  doc.text(pdfCurrency(gstTotal), totalsX + totalsW - 5, ty, { align: 'right' })
  ty += 4

  // Divider
  doc.setDrawColor(...COLORS.ink)
  doc.setLineWidth(0.5)
  doc.line(totalsX + 4, ty, totalsX + totalsW - 4, ty)
  ty += 7

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.setTextColor(...COLORS.ink)
  doc.text(isPaid ? 'Total Paid' : 'Total Due', totalsX + 5, ty)
  doc.setTextColor(...COLORS.primary)
  doc.text(pdfCurrency(order.total), totalsX + totalsW - 5, ty, { align: 'right' })

  // Footer
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...COLORS.muted)
  doc.text(
    'Thank you for supporting SheBuilds Tamil Nadu!',
    pageW / 2,
    pageH - 12,
    { align: 'center' }
  )

  doc.save(`SheBuilds-Invoice-${order.order_number || order.id}.pdf`)
}
