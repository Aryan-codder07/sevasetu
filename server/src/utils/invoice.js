// ============================================================
// PDF Invoice Generator (utils/invoice.js)
// PDFKit se booking & payment summary ka professional downloadable
// PDF invoice banata hai (10% platform commission + 90% payout note).
// ============================================================

const PDFDocument = require('pdfkit');

const formatINR = (num) =>
  `Rs. ${Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const generateInvoicePdf = ({ booking, payment, customer, vendor, service }, res) => {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });

  const invoiceNumber =
    payment?.invoiceNumber || `INV-${booking.bookingNumber || booking._id.toString().slice(-6).toUpperCase()}`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="SevaSetu-${invoiceNumber}.pdf"`);

  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 108).fill('#0f766e');
  doc
    .fillColor('#ffffff')
    .fontSize(26)
    .font('Helvetica-Bold')
    .text('SevaSetu', 48, 32);
  doc
    .fontSize(10)
    .font('Helvetica')
    .fillColor('#ccfbf1')
    .text('Real-Time Home Service Booking Platform  |  All India', 48, 66);

  doc
    .fillColor('#ffffff')
    .fontSize(16)
    .font('Helvetica-Bold')
    .text('TAX INVOICE', 400, 34, { align: 'right', width: 147 });
  doc
    .fontSize(9.5)
    .font('Helvetica')
    .fillColor('#ccfbf1')
    .text(`Invoice #: ${invoiceNumber}`, 360, 56, { align: 'right', width: 187 })
    .text(`Date: ${new Date(payment?.paidAt || booking.updatedAt || Date.now()).toLocaleDateString('en-IN')}`, 360, 70, {
      align: 'right',
      width: 187,
    });

  // Meta Section
  let y = 132;
  doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold').text('BILLED TO', 48, y);
  doc.text('SERVICE PROVIDER', 230, y);
  doc.text('BOOKING INFO', 405, y);

  y += 16;
  doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
  doc.text(customer?.name || 'Customer', 48, y);
  doc.text(customer?.email || '', 48, y + 14);
  doc.text(customer?.phone || '', 48, y + 28);
  doc.text(`${booking.address}`, 48, y + 42, { width: 165 });
  doc.text(`${booking.locality}, India`, 48, y + 66);

  doc.text(vendor?.vendorProfile?.businessName || vendor?.name || 'Vendor', 230, y);
  doc.text(vendor?.name || '', 230, y + 14);
  doc.text(vendor?.phone || '', 230, y + 28);
  doc.text('Verified SevaSetu Partner', 230, y + 42);

  doc.text(`Booking #: ${booking.bookingNumber}`, 405, y);
  doc.text(`Service Date: ${booking.date}`, 405, y + 14);
  doc.text(`Slot: ${booking.slot}`, 405, y + 28);
  doc.text(`Status: ${booking.status}`, 405, y + 42);
  doc.text(`Payment: ${booking.paymentMethod.toUpperCase()} (${booking.paymentStatus.toUpperCase()})`, 405, y + 56);

  // Table Header
  y = 250;
  doc.rect(48, y, 499, 26).fill('#f1f5f9');
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5);
  doc.text('DESCRIPTION', 58, y + 8);
  doc.text('CATEGORY', 290, y + 8);
  doc.text('DURATION', 380, y + 8);
  doc.text('AMOUNT', 460, y + 8, { align: 'right', width: 76 });

  // Line Item
  y += 34;
  doc.font('Helvetica').fontSize(10).fillColor('#1e293b');
  doc.text(service?.title || 'Home Service', 58, y, { width: 220 });
  doc.text(service?.category || 'Service', 290, y);
  doc.text(`${service?.duration || 60} mins`, 380, y);
  doc.text(formatINR(booking.baseAmount), 460, y, { align: 'right', width: 76 });

  y += 32;
  doc.moveTo(48, y).lineTo(547, y).strokeColor('#e2e8f0').lineWidth(1).stroke();

  // Totals
  y += 18;
  const labelX = 340;
  const valX = 445;
  const valW = 91;

  doc.font('Helvetica').fontSize(9.5).fillColor('#475569');
  doc.text('Subtotal:', labelX, y);
  doc.text(formatINR(booking.baseAmount), valX, y, { align: 'right', width: valW });

  if (booking.discountAmount > 0) {
    y += 18;
    doc.fillColor('#059669');
    doc.text(`Coupon (${booking.couponCode || 'DISCOUNT'}):`, labelX, y);
    doc.text(`- ${formatINR(booking.discountAmount)}`, valX, y, { align: 'right', width: valW });
  }

  y += 22;
  doc.rect(labelX - 10, y - 6, 217, 28).fill('#f0fdfa');
  doc.fillColor('#0f766e').font('Helvetica-Bold').fontSize(11);
  doc.text('Total Paid / Due:', labelX, y + 2);
  doc.text(formatINR(booking.totalAmount), valX, y + 2, { align: 'right', width: valW });

  // Payment & Commission Summary Box
  y += 52;
  doc.rect(48, y, 499, 86).fillAndStroke('#f8fafc', '#e2e8f0');
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(10).text('Payment Details', 62, y + 12);
  doc.font('Helvetica').fontSize(9).fillColor('#334155');
  doc.text(`Method: ${payment?.method === 'razorpay' ? 'Online (Razorpay)' : 'Cash on Delivery (COD)'}`, 62, y + 30);
  doc.text(`Channel: ${(payment?.paymentChannel || booking.paymentMethod).toUpperCase()}`, 62, y + 45);
  if (payment?.razorpayOrderId) {
    doc.text(`Razorpay Order ID: ${payment.razorpayOrderId}`, 62, y + 60);
  }
  if (payment?.razorpayPaymentId) {
    doc.text(`Razorpay Payment ID: ${payment.razorpayPaymentId}`, 285, y + 30);
  }
  doc.text(`Platform Fee (${Math.round(booking.commissionRate * 100)}%): ${formatINR(booking.commissionAmount)}`, 285, y + 45);
  doc.text(`Vendor Payout (90%): ${formatINR(booking.vendorPayoutAmount)}`, 285, y + 60);

  if (payment?.refundStatus === 'processed') {
    y += 102;
    doc.rect(48, y, 499, 34).fillAndStroke('#fef2f2', '#fecaca');
    doc
      .fillColor('#b91c1c')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(
        `REFUND PROCESSED: ${formatINR(payment.refundAmount)} (Refund ID: ${payment.refundId})`,
        62,
        y + 11
      );
  }

  // Footer
  const footerY = doc.page.height - 76;
  doc.moveTo(48, footerY).lineTo(547, footerY).strokeColor('#e2e8f0').stroke();
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#64748b')
    .text(
      'Thank you for choosing SevaSetu! For support contact support@sevasetu.in | All India Home Services',
      48,
      footerY + 12,
      { align: 'center', width: 499 }
    )
    .text('This is a computer-generated invoice and does not require a physical signature.', 48, footerY + 26, {
      align: 'center',
      width: 499,
    });

  doc.end();
};

module.exports = {
  generateInvoicePdf,
};
