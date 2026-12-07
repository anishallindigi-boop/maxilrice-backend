'use strict';

const nodemailer = require('nodemailer');
const { escapeHtml } = require('./utils');

function transporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.hostinger.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function siteName() {
  return process.env.SITE_NAME || 'SKRM India';
}

async function sendEnquiryEmail({ name, email, phone, company, subject, message, productName }) {
  try {
    const from = `"${siteName()} Enquiries" <${process.env.SMTP_USER}>`;
    const to = process.env.ADMIN_ENQUIRY_EMAIL || process.env.ADMIN_EMAIL || 'admin@example.com';
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';

    const adminHtml = `
      <h2>New Enquiry: ${escapeHtml(subject)}</h2>
      <table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse">
        <tr><th align="left">Name</th><td>${escapeHtml(name)}</td></tr>
        <tr><th align="left">Email</th><td>${escapeHtml(email)}</td></tr>
        <tr><th align="left">Phone</th><td>${escapeHtml(phone)}</td></tr>
        <tr><th align="left">Company</th><td>${escapeHtml(company)}</td></tr>
        <tr><th align="left">Product</th><td>${escapeHtml(productName)}</td></tr>
      </table>
      <h3>Message</h3><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`;

    await transporter().sendMail({
      from,
      to,
      subject: `New Enquiry: ${subject}`,
      html: adminHtml,
    });

    const replyHtml = `
      <h2>Thank you for your enquiry</h2>
      <p>Dear ${escapeHtml(name)},</p>
      <p>We have received your enquiry regarding <strong>${escapeHtml(subject)}</strong>
         and will get back to you shortly.</p>
      <p>Explore more at <a href="${escapeHtml(siteUrl)}/products">Our Products</a> and
         <a href="${escapeHtml(siteUrl)}/about-us">About Us</a>.</p>
      <p>Regards,<br>${escapeHtml(siteName())}</p>`;

    await transporter().sendMail({
      from: `"${siteName()}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Thank you for your enquiry - ${siteName()}`,
      html: replyHtml,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function sendEnquiryReplyEmail({ name, email, subject, message, adminReply }) {
  try {
    const html = `
      <h2>Re: ${escapeHtml(subject)}</h2>
      <p>Dear ${escapeHtml(name)},</p>
      <p><strong>Your message:</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
      <p><strong>Our reply:</strong></p>
      <p>${escapeHtml(adminReply).replace(/\n/g, '<br>')}</p>
      <p>Regards,<br>${escapeHtml(siteName())}</p>`;

    await transporter().sendMail({
      from: `"${siteName()}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Re: ${subject}`,
      html,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = { sendEnquiryEmail, sendEnquiryReplyEmail };
