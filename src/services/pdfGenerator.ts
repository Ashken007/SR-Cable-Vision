import { jsPDF } from 'jspdf';
import { Payment, Customer } from '../types';
import { Storage } from '../lib/storage';

export function generateInvoicePDF(payment: Payment, customer?: Customer) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const admin = Storage.getAdmin();

  // Colors
  const primaryColor = [2, 132, 199]; // Sky 600 / SR Blue
  const darkText = [30, 41, 59]; // Slate 800
  const lightBg = [248, 250, 252]; // Slate 50
  const accentColor = [16, 185, 129]; // Emerald 500

  // Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 32, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('SR CABLE VISION', 14, 18);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Digital Cable TV & High-Speed Broadband Services', 14, 25);

  // Invoice Tag Right Aligned
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', 196, 18, { align: 'right' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Invoice No: ${payment.invoiceNo}`, 196, 25, { align: 'right' });

  // Operator Info Box (Left)
  let y = 42;
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('SERVICE PROVIDER DETAILS:', 14, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  y += 5;
  doc.text(`SR CABLE VISION (Prop. ${admin.name})`, 14, y);
  y += 4;
  doc.text(admin.officeAddress, 14, y, { maxWidth: 85 });
  y += 8;
  doc.text(`Phone: +91 ${admin.mobile} | Email: ${admin.email}`, 14, y);
  y += 4;
  doc.text('GSTIN: 33AABCU9603R1ZM (Tamil Nadu)', 14, y);

  // Bill To Customer Info Box (Right)
  y = 42;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CUSTOMER / BILL TO:', 120, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  y += 5;
  doc.text(`Name: ${customer?.fullName || payment.customerName}`, 120, y);
  y += 4;
  doc.text(`Customer ID: ${payment.customerId}`, 120, y);
  y += 4;
  doc.text(`Set-Top Box ID: ${payment.stbId}`, 120, y);
  y += 4;
  doc.text(`Mobile: +91 ${customer?.mobile || 'N/A'}`, 120, y);
  y += 4;
  if (customer?.address) {
    doc.text(`Address: ${customer.address}, ${customer.area}`, 120, y, { maxWidth: 80 });
  }

  // Divider Line
  y += 12;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(14, y, 196, y);

  // Payment Metadata Table Bar
  y += 6;
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(14, y, 182, 10, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('PAYMENT DATE', 18, y + 6);
  doc.text('PAYMENT METHOD', 68, y + 6);
  doc.text('TRANSACTION / RZP ID', 118, y + 6);
  doc.text('PAYMENT STATUS', 168, y + 6);

  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  
  const dateStr = new Date(payment.paidAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.text(dateStr, 18, y);
  doc.text(payment.paymentMethod, 68, y);
  doc.text(payment.transactionRef || payment.collectedBy || 'CASH/DIRECT', 118, y);

  // Status Badge
  if (payment.paymentStatus === 'Success') {
    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFont('helvetica', 'bold');
    doc.text('PAID SUCCESSFUL', 168, y);
  } else {
    doc.setTextColor(220, 38, 38);
    doc.setFont('helvetica', 'bold');
    doc.text(payment.paymentStatus.toUpperCase(), 168, y);
  }

  // Line Items Table Header
  y += 12;
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(14, y, 182, 9, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SL', 18, y + 6);
  doc.text('SUBSCRIPTION PLAN / SERVICE DESCRIPTION', 32, y + 6);
  doc.text('HSN/SAC', 130, y + 6);
  doc.text('AMOUNT (INR)', 190, y + 6, { align: 'right' });

  // Line Item Row
  y += 14;
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('1.', 18, y);
  doc.text(payment.planName, 32, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('998413 (Cable & Broadband Telecommunication Services)', 130, y);

  const basePrice = Math.round(payment.amount / 1.18);
  const gstAmount = payment.amount - basePrice;
  const cgst = Math.round(gstAmount / 2);
  const sgst = gstAmount - cgst;

  doc.setFontSize(9);
  doc.text(`₹${basePrice.toFixed(2)}`, 190, y, { align: 'right' });

  // Subtotal & Tax Breakdown
  y += 12;
  doc.line(14, y, 196, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal (Taxable Value):', 140, y);
  doc.text(`₹${basePrice.toFixed(2)}`, 190, y, { align: 'right' });

  y += 5;
  doc.text('CGST @ 9%:', 140, y);
  doc.text(`₹${cgst.toFixed(2)}`, 190, y, { align: 'right' });

  y += 5;
  doc.text('SGST @ 9%:', 140, y);
  doc.text(`₹${sgst.toFixed(2)}`, 190, y, { align: 'right' });

  y += 6;
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(130, y - 4, 66, 10, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('TOTAL PAID:', 135, y + 3);
  doc.text(`₹${payment.amount.toFixed(2)}`, 190, y + 3, { align: 'right' });

  // Paid Stamp Watermark
  doc.setLineWidth(1);
  doc.setDrawColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(20, y - 10, 48, 20, 2, 2, 'FD');

  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('PAID & ACTIVATED', 44, y + 2, { align: 'center' });

  // Footer & Terms
  y = 240;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);

  y += 6;
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('TERMS & CONDITIONS:', 14, y);

  doc.setFont('helvetica', 'normal');
  y += 4;
  doc.text('1. Subscription validity commences from date of invoice generation.', 14, y);
  y += 4;
  doc.text('2. Computer-generated tax invoice — no physical signature required.', 14, y);
  y += 4;
  doc.text('3. For support or complaints, call +91 9487865332 or email sragencies1976@gmail.com', 14, y);

  // Authorized Signatory Box Right
  doc.text('For SR CABLE VISION', 160, 246, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  doc.text(admin.name, 160, 262, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('(Authorized Signatory)', 160, 266, { align: 'center' });

  // Save PDF
  doc.save(`SR_Cable_Vision_Invoice_${payment.invoiceNo}.pdf`);
}
