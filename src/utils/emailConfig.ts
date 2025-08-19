// Email Configuration Utility
// Reads SMTP settings from environment variables
// Development: Mailtrap Sandbox (no real delivery)
// Production: Real SMTP with SPF/DKIM

export interface EmailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  secure: boolean;
}

// Get email configuration based on environment
export const getEmailConfig = (): EmailConfig => {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (isDevelopment) {
    // Development: Mailtrap Sandbox (safe to log, no real delivery)
    console.log('🔧 Email Config: Using Mailtrap Sandbox (Development Mode)');
    return {
      host: process.env.SMTP_HOST || 'sandbox.smtp.mailtrap.io',
      port: parseInt(process.env.SMTP_PORT || '2525'),
      user: process.env.SMTP_USER || 'your_mailtrap_user',
      pass: process.env.SMTP_PASS || 'your_mailtrap_pass',
      from: process.env.SMTP_FROM || 'noreply@grubly-dev.com',
      secure: process.env.SMTP_SECURE === 'true'
    };
  } else {
    // Production: Real SMTP (don't log credentials)
    console.log('🔧 Email Config: Using Production SMTP');
    return {
      host: process.env.SMTP_HOST || '',
      port: parseInt(process.env.SMTP_PORT || '587'),
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
      from: process.env.SMTP_FROM || '',
      secure: process.env.SMTP_SECURE === 'true'
    };
  }
};

// Validate email configuration
export const validateEmailConfig = (config: EmailConfig): boolean => {
  const requiredFields = ['host', 'user', 'pass', 'from'];
  const missingFields = requiredFields.filter(field => !config[field as keyof EmailConfig]);
  
  if (missingFields.length > 0) {
    console.error('❌ Email configuration error: Missing required fields:', missingFields);
    return false;
  }
  
  if (config.port < 1 || config.port > 65535) {
    console.error('❌ Email configuration error: Invalid port number:', config.port);
    return false;
  }
  
  return true;
};

// Get environment-specific email configuration with validation
export const getValidatedEmailConfig = (): EmailConfig | null => {
  const config = getEmailConfig();
  
  if (!validateEmailConfig(config)) {
    console.error('❌ Email configuration validation failed');
    return null;
  }
  
  return config;
};
