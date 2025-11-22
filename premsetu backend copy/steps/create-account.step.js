const { supabaseAdmin } = require('../lib/supabaseClient');
const db = require('../lib/supabaseDb');

module.exports.config = {
  name: 'CreateAccount',
  type: 'event',
  subscribes: ['payment.success'], 
  emits: ['account.created']
};

module.exports.handler = async (event, { emit, logger }) => {
  try {
    const { email, jobId, orderId } = event.data || event;

    if (!email) {
      logger.error('[CreateAccount] No email provided');
      return;
    }

    logger.info(`[CreateAccount] Processing for: ${email} | Job: ${jobId}`);

    // 1. GET OR CREATE USER
    let userId = null;
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const foundUser = existingUsers.users.find(u => u.email === email);

    if (foundUser) {
      userId = foundUser.id;
      logger.info(`[CreateAccount] User exists: ${userId}`);
    } else {
      const { data: newUser, error } = await supabaseAdmin.auth.admin.createUser({
        email: email,
        email_confirm: true,
        password: "TempPassword_" + Math.random().toString(36).slice(-8)
      });
      if (error) throw error;
      userId = newUser.user.id;
      logger.info(`[CreateAccount] Created NEW user: ${userId}`);
    }

    // 2. LINK ORDER
    if (orderId) {
      const { error: orderError } = await supabaseAdmin
        .from('orders')
        .update({ user_id: userId })
        .eq('id', orderId); // Explicitly using supabaseAdmin to bypass RLS
      
      if (orderError) logger.error('[CreateAccount] Failed to link order', orderError);
      else logger.info(`[CreateAccount] Order linked to user.`);
    }

    // 3. LINK PHOTOS (The Critical Part)
    // We update ALL photos belonging to this Job ID to be owned by the User
    const { data: photosUpdated, error: photoError } = await supabaseAdmin
      .from('photos')
      .update({ owner_id: userId })
      .eq('job_id', jobId)
      .select(); // Return the updated rows so we know it worked

    if (photoError) {
      logger.error('[CreateAccount] Failed to link photos', photoError);
    } else {
      logger.info(`[CreateAccount] Linked ${photosUpdated?.length || 0} photos to user.`);
    }

    // 4. GENERATE MAGIC LINK
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin
      .generateLink({
        type: 'magiclink',
        email: email,
        options: { redirectTo: 'http://localhost:5173/dashboard' }
      });

    if (linkError) throw linkError;

    // 5. TRIGGER EMAIL
    await emit({ 
      topic: 'account.created', 
      data: { email, loginLink: linkData.properties.action_link, jobId } 
    });

  } catch (err) {
    logger.error('[CreateAccount] Error', err);
  }
};