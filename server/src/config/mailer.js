// ============================================================
// Email Notification Engine (config/mailer.js)
// Nodemailer ke through real Gmail SMTP (SevaSetu <sevasetu.rdx@gmail.com>)
// se Welcome, Login Alert, Gmail OTP, Booking Steps, Payment, Refund
// aur Vendor KYC emails bhejta hai.
// ============================================================

const nodemailer = require('nodemailer');
const { AppError } = require('../middleware/errorHandler');

let transporter = null;
let transporterKey = '';
let etherealTransporter = null;

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatIstTime = (date = new Date()) => {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(date);
  } catch {
    return new Date(date).toISOString();
  }
};

const getFromAddress = () =>
  process.env.SMTP_FROM ||
  (process.env.SMTP_USER
    ? `SevaSetu <${String(process.env.SMTP_USER).trim()}>`
    : 'SevaSetu <no-reply@sevasetu.in>');

const getClientBaseUrl = () => {
  const first = String(process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim();
  return first.replace(/\/+$/, '');
};

const isMailerConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const isEtherealFallbackAllowed = () => process.env.NODE_ENV !== 'production';

const getTransporter = async () => {
  if (isMailerConfigured()) {
    const host = String(process.env.SMTP_HOST || '').trim();
    const user = String(process.env.SMTP_USER || '').trim();
    // Gmail displays App Passwords in 4-letter groups with spaces — strip them automatically
    const pass = String(process.env.SMTP_PASS || '').replace(/\s+/g, '');
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;

    const key = `${host}|${user}|${port}|${secure}|${pass.length}`;
    if (!transporter || transporterKey !== key) {
      const isGmail = host.toLowerCase().includes('gmail.com');
      transporter = nodemailer.createTransport(
        isGmail
          ? {
              service: 'gmail',
              auth: { user, pass },
            }
          : {
              host,
              port,
              secure,
              auth: { user, pass },
            }
      );
      transporterKey = key;
    }
    return { client: transporter, isEthereal: false };
  }

  if (!isEtherealFallbackAllowed()) {
    throw new AppError(
      'Email service (SMTP) is not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.',
      503
    );
  }

  // Zero-signup real SMTP sandbox via Ethereal Email for local dev/viva demos
  if (!etherealTransporter) {
    const testAccount = await nodemailer.createTestAccount();
    etherealTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`Ethereal dev SMTP ready: ${testAccount.user}`);
  }

  return { client: etherealTransporter, isEthereal: true };
};

const renderEmailLayout = ({
  badge = 'SevaSetu Update',
  badgeColor = '#d97706',
  title,
  greeting = 'Hi there,',
  bodyHtml = '',
  ctaLabel = '',
  ctaUrl = '',
  footerNote = 'This is an automated notification from SevaSetu — All India Home Services.',
}) => `
  <div style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(11,46,51,0.08);">
      <div style="background:linear-gradient(135deg,#071e22 0%,#0f3d44 100%);color:#ffffff;padding:24px 28px;border-bottom:3px solid #d97706;">
        <div style="display:inline-block;background:${escapeHtml(badgeColor)};color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;padding:4px 10px;border-radius:999px;margin-bottom:10px;">
          ${escapeHtml(badge)}
        </div>
        <h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#ffffff;">${escapeHtml(title)}</h1>
        <p style="margin:6px 0 0;font-size:12px;color:#cbd5e1;">SevaSetu &bull; All India Real-Time Home Services</p>
      </div>
      <div style="padding:26px 28px;font-size:14px;line-height:1.6;color:#334155;">
        <p style="margin:0 0 12px;font-size:15px;color:#0f172a;"><strong>${escapeHtml(greeting)}</strong></p>
        ${bodyHtml}
        ${
          ctaLabel && ctaUrl
            ? `<div style="margin:24px 0 6px;">
                <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:11px 22px;border-radius:10px;">
                  ${escapeHtml(ctaLabel)}
                </a>
              </div>`
            : ''
        }
      </div>
      <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:12px;color:#64748b;line-height:1.5;">
        ${escapeHtml(footerNote)}
      </div>
    </div>
  </div>
`;

const sendMailSafe = async ({ to, subject, html, label = 'Email' }) => {
  if (!to || process.env.NODE_ENV === 'test') {
    return { sent: false, skipped: true, isEthereal: false, previewUrl: null };
  }

  try {
    const { client, isEthereal } = await getTransporter();
    const info = await client.sendMail({
      from: getFromAddress(),
      to: String(to).trim(),
      subject,
      html,
    });

    if (isEthereal) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log(`[SevaSetu Dev ${label} Preview] ${to} -> ${previewUrl}`);
      }
      return { sent: true, isEthereal: true, previewUrl: previewUrl || null };
    }

    console.log(`[SevaSetu Gmail Sent] (${label}) -> ${to}`);
    return { sent: true, isEthereal: false, previewUrl: null };
  } catch (err) {
    console.warn(`[SevaSetu Email Warning] (${label}) failed for ${to}: ${err.message}`);
    return { sent: false, isEthereal: false, previewUrl: null, error: err.message };
  }
};

const sendOtpEmail = async ({ to, name, otp }) => {
  const { client, isEthereal } = await getTransporter();

  const html = renderEmailLayout({
    badge: 'Password Reset',
    badgeColor: '#0f766e',
    title: 'Your SevaSetu Reset OTP',
    greeting: `Hi ${name || 'User'},`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Use the 6-digit OTP below to reset your SevaSetu password. It expires in <strong>10 minutes</strong>.</p>
      <div style="background:#f0fdfa;border:1px dashed #0f766e;border-radius:10px;padding:18px;text-align:center;margin:18px 0;">
        <span style="font-size:30px;letter-spacing:8px;font-weight:700;color:#0f766e;">${escapeHtml(otp)}</span>
      </div>
      <p style="margin:0;font-size:13px;color:#64748b;">If you did not request a password reset, you can safely ignore this email.</p>
    `,
  });

  const info = await client.sendMail({
    from: getFromAddress(),
    to,
    subject: 'SevaSetu Password Reset OTP',
    html,
  });

  if (isEthereal) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[SevaSetu Dev OTP Email Preview] ${to} -> ${previewUrl}`);
    }
    return { isEthereal: true, previewUrl: previewUrl || null };
  }

  return { isEthereal: false, previewUrl: null };
};

const sendWelcomeEmail = async ({ to, name, role = 'customer', locality, businessName }) => {
  const isVendor = role === 'vendor';
  const baseUrl = getClientBaseUrl();
  const dashboardUrl = isVendor ? `${baseUrl}/vendor/dashboard` : `${baseUrl}/services`;

  const html = renderEmailLayout({
    badge: isVendor ? 'Vendor Account Created' : 'Welcome to SevaSetu',
    badgeColor: isVendor ? '#d97706' : '#0f766e',
    title: isVendor ? 'Your Provider Account Is Ready!' : 'Welcome to India’s Home Service Hub',
    greeting: `Hi ${name || 'there'},`,
    bodyHtml: isVendor
      ? `
        <p style="margin:0 0 12px;">Thank you for joining <strong>SevaSetu</strong> as a service partner${businessName ? ` for <strong>${escapeHtml(businessName)}</strong>` : ''} in <strong>${escapeHtml(locality || 'India')}</strong>.</p>
        <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 16px;margin:14px 0;">
          <p style="margin:0;color:#92400e;"><strong>Next Step:</strong> Submit your KYC documents from your Vendor Dashboard so our Admin can approve your account and let you start accepting bookings.</p>
        </div>
        <p style="margin:0;">Once verified, you will receive instant email alerts whenever customers book your services.</p>
      `
      : `
        <p style="margin:0 0 12px;">Your <strong>SevaSetu</strong> customer account has been created successfully for <strong>${escapeHtml(locality || 'India')}</strong>.</p>
        <p style="margin:0 0 12px;">Book verified plumbers, electricians, cleaners, and salon experts with live tracking, chat, and instant invoices.</p>
        <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px 16px;margin:14px 0;">
          <p style="margin:0;color:#115e59;"><strong>Welcome Perks:</strong> Try coupon code <strong>WELCOME15</strong> or <strong>DOON50</strong> at checkout!</p>
        </div>
      `,
    ctaLabel: isVendor ? 'Open Vendor Dashboard' : 'Explore Services',
    ctaUrl: dashboardUrl,
  });

  return sendMailSafe({
    to,
    subject: isVendor
      ? 'Welcome to SevaSetu Partner Network — Complete Your KYC'
      : 'Welcome to SevaSetu — Your Account Is Ready!',
    html,
    label: 'Signup',
  });
};

const sendLoginOtpEmail = async ({ to, name, role = 'customer', otp }) => {
  const { client, isEthereal } = await getTransporter();
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

  const html = renderEmailLayout({
    badge: `${roleLabel} Login OTP`,
    badgeColor: '#d97706',
    title: 'Your SevaSetu Login OTP',
    greeting: `Hi ${name || 'User'},`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Use the 6-digit OTP below to sign in to your <strong>${escapeHtml(roleLabel)}</strong> account on SevaSetu. This code expires in <strong>10 minutes</strong>.</p>
      <div style="background:#fffbeb;border:1px dashed #d97706;border-radius:10px;padding:18px;text-align:center;margin:18px 0;">
        <span style="font-size:32px;letter-spacing:9px;font-weight:700;color:#b45309;">${escapeHtml(otp)}</span>
      </div>
      <p style="margin:0;font-size:13px;color:#64748b;">Do not share this OTP with anyone. If you did not try to log in, you can safely ignore this email.</p>
    `,
  });

  const info = await client.sendMail({
    from: getFromAddress(),
    to,
    subject: `SevaSetu Login OTP (${roleLabel}) — ${otp}`,
    html,
  });

  if (isEthereal) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[SevaSetu Dev Login OTP Email Preview] ${to} -> ${previewUrl}`);
    }
    return { isEthereal: true, previewUrl: previewUrl || null };
  }

  console.log(`[SevaSetu Gmail Sent] (Login OTP) -> ${to}`);
  return { isEthereal: false, previewUrl: null };
};

const sendLoginAlertEmail = async ({ to, name, role = 'customer', ip = '', userAgent = '', method = 'Password' }) => {
  const baseUrl = getClientBaseUrl();
  const timeIst = formatIstTime();
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const shortDevice = userAgent ? String(userAgent).slice(0, 120) : 'Web Browser';

  const html = renderEmailLayout({
    badge: 'Login Alert',
    badgeColor: '#0284c7',
    title: 'New Sign-In to Your SevaSetu Account',
    greeting: `Hi ${name || 'User'},`,
    bodyHtml: `
      <p style="margin:0 0 14px;">We noticed a new login to your <strong>${escapeHtml(roleLabel)}</strong> account on SevaSetu.</p>
      <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;font-size:13px;">
        <tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;width:36%;">Account</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;">${escapeHtml(to)}</td></tr>
        <tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Role</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(roleLabel)}</td></tr>
        <tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Method</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(method)}</td></tr>
        <tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Time (IST)</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(timeIst)}</td></tr>
        ${ip ? `<tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">IP Address</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(ip)}</td></tr>` : ''}
        <tr><td style="padding:10px 14px;color:#64748b;">Device</td><td style="padding:10px 14px;color:#0f172a;">${escapeHtml(shortDevice)}</td></tr>
      </table>
      <p style="margin:14px 0 0;font-size:13px;color:#64748b;">If this was you, no action is needed. If you don't recognize this login, please reset your password immediately.</p>
    `,
    ctaLabel: 'Reset Password If Needed',
    ctaUrl: `${baseUrl}/forgot-password`,
  });

  return sendMailSafe({
    to,
    subject: `SevaSetu Login Alert (${roleLabel}) — ${timeIst}`,
    html,
    label: 'Login',
  });
};

const STATUS_BADGE_COLORS = {
  Pending: '#d97706',
  Accepted: '#0f766e',
  'On-The-Way': '#0284c7',
  'In-Progress': '#7c3aed',
  Completed: '#15803d',
  Cancelled: '#dc2626',
};

const sendBookingEmail = async ({
  to,
  name,
  subject,
  badge,
  title,
  message,
  booking,
  serviceTitle,
  counterpartyLabel = '',
  counterpartyName = '',
  note = '',
}) => {
  const baseUrl = getClientBaseUrl();
  const status = booking?.status || 'Pending';
  const badgeColor = STATUS_BADGE_COLORS[status] || '#0f766e';
  const bookingUrl = booking?._id ? `${baseUrl}/bookings/${booking._id}` : baseUrl;

  const html = renderEmailLayout({
    badge: badge || `Booking ${status}`,
    badgeColor,
    title: title || `Booking ${booking?.bookingNumber || ''} — ${status}`,
    greeting: `Hi ${name || 'User'},`,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(message)}</p>
      <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;font-size:13px;">
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;width:38%;">Booking ID</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">${escapeHtml(booking?.bookingNumber)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Service</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(serviceTitle || 'Home Service')}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Status</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;font-weight:700;color:${escapeHtml(badgeColor)};">${escapeHtml(status)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Schedule</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(booking?.date)} &bull; ${escapeHtml(booking?.slot)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Locality</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(booking?.locality)}</td></tr>
        ${
          counterpartyLabel && counterpartyName
            ? `<tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">${escapeHtml(counterpartyLabel)}</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(counterpartyName)}</td></tr>`
            : ''
        }
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Total Amount</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">&#8377;${escapeHtml(booking?.totalAmount)}</td></tr>
        <tr><td style="padding:9px 14px;color:#64748b;">Payment</td><td style="padding:9px 14px;color:#0f172a;text-transform:uppercase;">${escapeHtml(booking?.paymentMethod || 'cod')} (${escapeHtml(booking?.paymentStatus || 'pending')})</td></tr>
      </table>
      ${
        note
          ? `<div style="margin:14px 0 0;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px 14px;font-size:13px;color:#92400e;"><strong>Note:</strong> ${escapeHtml(note)}</div>`
          : ''
      }
    `,
    ctaLabel: 'Track Booking Details',
    ctaUrl: bookingUrl,
  });

  return sendMailSafe({
    to,
    subject: subject || `[SevaSetu] Booking ${booking?.bookingNumber} — ${status}`,
    html,
    label: `Booking ${status}`,
  });
};

const sendPaymentEmail = async ({
  to,
  name,
  subject,
  badge = 'Payment Update',
  badgeColor = '#15803d',
  title,
  message,
  bookingId,
  bookingNumber,
  amount,
  invoiceNumber = '',
  paymentChannel = '',
  refundId = '',
}) => {
  const baseUrl = getClientBaseUrl();
  const bookingUrl = bookingId ? `${baseUrl}/bookings/${bookingId}` : baseUrl;

  const html = renderEmailLayout({
    badge,
    badgeColor,
    title,
    greeting: `Hi ${name || 'User'},`,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(message)}</p>
      <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;font-size:13px;">
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;width:38%;">Booking ID</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">${escapeHtml(bookingNumber)}</td></tr>
        <tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Amount</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">&#8377;${escapeHtml(amount)}</td></tr>
        ${invoiceNumber ? `<tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Invoice</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(invoiceNumber)}</td></tr>` : ''}
        ${paymentChannel ? `<tr><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Method</td><td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;text-transform:uppercase;">${escapeHtml(paymentChannel)}</td></tr>` : ''}
        ${refundId ? `<tr><td style="padding:9px 14px;color:#64748b;">Refund ID</td><td style="padding:9px 14px;color:#0f172a;font-weight:700;">${escapeHtml(refundId)}</td></tr>` : ''}
      </table>
    `,
    ctaLabel: 'View Booking & Invoice',
    ctaUrl: bookingUrl,
  });

  return sendMailSafe({
    to,
    subject,
    html,
    label: 'Payment',
  });
};

const sendKycStatusEmail = async ({ to, name, businessName, status, reason = '', isAdminAlert = false }) => {
  const baseUrl = getClientBaseUrl();
  const isApproved = status === 'approved';
  const isRejected = status === 'rejected';

  const badge = isAdminAlert
    ? 'Admin KYC Alert'
    : isApproved
      ? 'KYC Approved'
      : isRejected
        ? 'KYC Rejected'
        : 'KYC Submitted';

  const badgeColor = isApproved ? '#15803d' : isRejected ? '#dc2626' : '#d97706';

  const title = isAdminAlert
    ? `New KYC Pending: ${businessName || name}`
    : isApproved
      ? 'Your Vendor KYC Is Approved!'
      : isRejected
        ? 'Action Needed: Vendor KYC Rejected'
        : 'We Received Your KYC Documents';

  const bodyMessage = isAdminAlert
    ? `${businessName || name} submitted KYC verification documents. Please review them in the Admin Dashboard.`
    : isApproved
      ? `Congratulations! Your vendor profile${businessName ? ` (${businessName})` : ''} has been verified. You can now list services and accept customer bookings across India.`
      : isRejected
        ? `Your KYC submission could not be approved at this time. Reason: ${reason || 'Documents unclear or incomplete'}. Please re-submit valid documents from your Vendor Dashboard.`
        : `Thank you for submitting your KYC documents${businessName ? ` for ${businessName}` : ''}. Our Admin team will review and notify you shortly.`;

  const html = renderEmailLayout({
    badge,
    badgeColor,
    title,
    greeting: isAdminAlert ? 'Hi Admin,' : `Hi ${name || 'Partner'},`,
    bodyHtml: `<p style="margin:0;">${escapeHtml(bodyMessage)}</p>`,
    ctaLabel: isAdminAlert ? 'Open Admin Dashboard' : 'Open Vendor Dashboard',
    ctaUrl: isAdminAlert ? `${baseUrl}/admin/dashboard` : `${baseUrl}/vendor/dashboard`,
  });

  return sendMailSafe({
    to,
    subject: `[SevaSetu] ${title}`,
    html,
    label: 'KYC',
  });
};

module.exports = {
  isMailerConfigured,
  isEtherealFallbackAllowed,
  getTransporter,
  sendMailSafe,
  sendOtpEmail,
  sendLoginOtpEmail,
  sendWelcomeEmail,
  sendLoginAlertEmail,
  sendBookingEmail,
  sendPaymentEmail,
  sendKycStatusEmail,
};
