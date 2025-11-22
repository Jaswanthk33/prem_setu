const { Resend } = require('resend');

module.exports.config = {
  name: 'SendEmail',
  type: 'event',
  subscribes: ['account.created'],
  emits: []
};

module.exports.handler = async (event, { logger }) => {
  try {
    const { email, loginLink, jobId } = event.data || event;
    
    logger.info(`[SendEmail] Preparing email for ${email}...`);

    // --- DEV MODE: LOG LINK IF NO API KEY ---
    if (!process.env.RESEND_API_KEY) {
      logger.warn("---------------------------------------------------");
      logger.warn("⚠️  NO RESEND_API_KEY FOUND. SIMULATING EMAIL.");
      logger.warn(`To: ${email}`);
      logger.warn(`Subject: Your Baby Photos are Ready!`);
      logger.warn(`Magic Link: ${loginLink}`);
      logger.warn("---------------------------------------------------");
      return;
    }

    // --- PRODUCTION MODE: SEND EMAIL ---
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { data, error } = await resend.emails.send({
      from: 'Baby Magic <onboarding@resend.dev>', // Update this if you have a domain
      to: [email],
      subject: 'Your Baby Photoshoot is Ready! 📸',
      html: `
        <div style="font-family: sans-serif; text-align: center; padding: 20px;">
          <h1>Your Photos are Ready!</h1>
          <p>Your AI photoshoot has been generated and secured.</p>
          <br/>
          <a href="${loginLink}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">
            View & Download Photos
          </a>
          <br/><br/>
          <p style="color: #666; font-size: 12px;">
            (If the button doesn't work, copy this link: ${loginLink})
          </p>
        </div>
      `
    });

    if (error) {
      logger.error('[SendEmail] Failed to send', error);
      return;
    }

    logger.info(`[SendEmail] Email sent successfully! ID: ${data.id}`);

  } catch (err) {
    logger.error('[SendEmail] Critical Error', err);
  }
};