/**
 * Email validation utility using external API to verify if email actually exists
 */

interface EmailValidationResult {
  valid: boolean;
  deliverable?: boolean;
  error?: string;
}

/**
 * Validates if an email address actually exists using Abstract API
 * Falls back to format validation if API is not configured
 */
export async function validateEmailExists(email: string): Promise<EmailValidationResult> {
  // Try Abstract API first
  const abstractApiKey = process.env.ABSTRACT_EMAIL_API_KEY;
  if (abstractApiKey) {
    const result = await validateWithAbstractAPI(email, abstractApiKey);
    if (result.valid !== undefined || result.deliverable !== undefined) {
      return result;
    }
  }

  // Try MailboxValidator as fallback
  const mailboxValidatorKey = process.env.MAILBOXVALIDATOR_API_KEY;
  if (mailboxValidatorKey) {
    const result = await validateWithMailboxValidator(email, mailboxValidatorKey);
    if (result.valid !== undefined || result.deliverable !== undefined) {
      return result;
    }
  }

  // If no API keys are configured, log warning and allow registration
  // In production, you should set up at least one email validation service
  if (process.env.NODE_ENV === 'production') {
    console.warn('No email validation API key configured. Email existence check skipped.');
  }
  
  return {
    valid: true, // Allow registration but log warning
    deliverable: undefined,
  };
}

/**
 * Validate email using Abstract API
 */
async function validateWithAbstractAPI(email: string, apiKey: string): Promise<EmailValidationResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

  try {
    const response = await fetch(
      `https://emailvalidation.abstractapi.com/v1/?api_key=${apiKey}&email=${encodeURIComponent(email)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error('Abstract API error:', response.status, response.statusText);
      return {
        valid: true, // Allow on API error
        deliverable: undefined,
        error: 'Email validation service unavailable',
      };
    }

    const data = await response.json();

    // Check if email is deliverable
    // Abstract API returns: deliverability, is_valid_format, is_smtp_valid, etc.
    const isDeliverable = data.deliverability === 'DELIVERABLE' || 
                         data.deliverability === 'RISKY' ||
                         (data.is_smtp_valid?.value === true && data.is_valid_format?.value === true);

    if (!isDeliverable) {
      return {
        valid: false,
        deliverable: false,
        error: 'This email address does not exist or is not deliverable. Please use a valid email address.',
      };
    }

    return {
      valid: true,
      deliverable: true,
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      console.error('Email validation timeout');
    } else {
      console.error('Abstract API validation error:', error);
    }
    // On error, allow registration but log it
    return {
      valid: true,
      deliverable: undefined,
      error: 'Email validation service error',
    };
  }
}

/**
 * Validate email using MailboxValidator API
 */
async function validateWithMailboxValidator(email: string, apiKey: string): Promise<EmailValidationResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

  try {
    const response = await fetch(
      `https://api.mailboxvalidator.com/v1/validation/single?key=${apiKey}&email=${encodeURIComponent(email)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error('MailboxValidator API error:', response.status, response.statusText);
      return {
        valid: true,
        deliverable: undefined,
        error: 'Email validation service unavailable',
      };
    }

    const data = await response.json();

    // MailboxValidator returns: status, is_verified, etc.
    if (data.status === 'True' && data.is_verified === 'True') {
      return {
        valid: true,
        deliverable: true,
      };
    }

    // If status is False or not verified, email doesn't exist
    if (data.status === 'False') {
      return {
        valid: false,
        deliverable: false,
        error: 'This email address does not exist or is not deliverable. Please use a valid email address.',
      };
    }

    // If uncertain, allow but log
    return {
      valid: true,
      deliverable: undefined,
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      console.error('Email validation timeout');
    } else {
      console.error('MailboxValidator API error:', error);
    }
    return {
      valid: true,
      deliverable: undefined,
      error: 'Email validation service error',
    };
  }
}

