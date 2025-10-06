import nodemailer from 'nodemailer';

/**
 * Email service for sending verification and password reset emails
 */
class EmailService {
  constructor() {
    this.transporter = null;
    this.from = process.env.EMAIL_FROM || 'noreply@studyai.com';
    this.appUrl = process.env.APP_URL || 'http://localhost:3000';
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      // Create transporter based on environment
      if (process.env.EMAIL_SERVICE === 'gmail') {
        // Gmail configuration
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
          }
        });
      } else if (process.env.SMTP_HOST) {
        // SMTP configuration
        this.transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '587'),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
          }
        });
      } else {
        // Development: Use ethereal.email test account
        const testAccount = await nodemailer.createTestAccount();
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        });
        console.log('📧 Email service using Ethereal test account');
        console.log('   Preview emails at: https://ethereal.email');
      }

      this.initialized = true;
      console.log('✅ Email service initialized');
    } catch (error) {
      console.error('❌ Email service initialization failed:', error.message);
      // Don't throw - allow app to continue without email
    }
  }

  async sendEmail({ to, subject, html, text }) {
    await this.initialize();

    if (!this.transporter) {
      console.warn('⚠️  Email not sent - transporter not configured');
      return { success: false, error: 'Email service not configured' };
    }

    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to,
        subject,
        text,
        html
      });

      console.log('📧 Email sent:', info.messageId);

      // Log preview URL for ethereal
      if (process.env.NODE_ENV === 'development' && !process.env.SMTP_HOST) {
        console.log('   Preview URL:', nodemailer.getTestMessageUrl(info));
      }

      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Email send failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  async sendVerificationEmail(email, name, token) {
    const verificationUrl = `${this.appUrl}/verify-email?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; padding: 12px 30px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to StudyAI!</h1>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>Thank you for registering with StudyAI. Please verify your email address to activate your account.</p>
            <p>Click the button below to verify your email:</p>
            <a href="${verificationUrl}" class="button">Verify Email Address</a>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #4F46E5;">${verificationUrl}</p>
            <p>This link will expire in 24 hours.</p>
            <div class="footer">
              <p>If you didn't create an account with StudyAI, you can safely ignore this email.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Hi ${name},

      Thank you for registering with StudyAI. Please verify your email address to activate your account.

      Verify your email by clicking this link: ${verificationUrl}

      This link will expire in 24 hours.

      If you didn't create an account with StudyAI, you can safely ignore this email.
    `;

    return this.sendEmail({
      to: email,
      subject: 'Verify Your Email - StudyAI',
      html,
      text
    });
  }

  async sendPasswordResetEmail(email, name, token) {
    const resetUrl = `${this.appUrl}/reset-password?token=${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #DC2626; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; padding: 12px 30px; background: #DC2626; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
          .warning { background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 12px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>We received a request to reset your password for your StudyAI account.</p>
            <p>Click the button below to reset your password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #DC2626;">${resetUrl}</p>
            <div class="warning">
              <strong>⚠️ Security Notice:</strong> This link will expire in 1 hour for security reasons.
            </div>
            <div class="footer">
              <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
              <p>For security, never share this link with anyone.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Hi ${name},

      We received a request to reset your password for your StudyAI account.

      Reset your password by clicking this link: ${resetUrl}

      This link will expire in 1 hour for security reasons.

      If you didn't request a password reset, please ignore this email. Your password will remain unchanged.
    `;

    return this.sendEmail({
      to: email,
      subject: 'Reset Your Password - StudyAI',
      html,
      text
    });
  }

  async sendPasswordChangedEmail(email, name) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #10B981; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Changed Successfully</h1>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>This is a confirmation that your StudyAI account password has been successfully changed.</p>
            <p>If you did not make this change, please contact our support team immediately.</p>
            <div class="footer">
              <p>This is an automated security notification from StudyAI.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Hi ${name},

      This is a confirmation that your StudyAI account password has been successfully changed.

      If you did not make this change, please contact our support team immediately.
    `;

    return this.sendEmail({
      to: email,
      subject: 'Password Changed - StudyAI',
      html,
      text
    });
  }
}

// Export singleton instance
export const emailService = new EmailService();
