// @ts-nocheck - Vercel runtime types
import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * ══════════════════════════════════════════════════════════════════════════
 * LIRE UN REFUS DE BREVO
 * ──────────────────────────────────────────────────────────────────────────
 * Brevo renvoie 401 pour DEUX causes très différentes, avec le même code
 * `unauthorized` :
 *
 *   · la clé est fausse            → {"message":"Key not found", …}
 *   · l'IP appelante n'est pas     → {"message":"Unrecognised IP address.
 *     dans la liste autorisée         You can add it to the list of
 *                                     authorised IPs …", …}
 *
 * L'ancien code traitait les deux comme « vérifiez la valeur de la clé »,
 * ce qui envoyait l'utilisateur vérifier encore et encore une clé qui était
 * parfaitement valide.
 *
 * La distinction compte, parce que la seconde cause NE SE RÉGLE PAS en
 * autorisant une IP : une fonction Vercel sort par un pool d'adresses
 * partagées qui change d'un appel à l'autre. Autoriser l'IP du jour fait
 * repasser UN envoi, puis l'invocation suivante sort par une autre adresse
 * et le 401 revient. La seule issue est de désactiver la restriction d'IP
 * côté Brevo. Le message le dit, au lieu de laisser deviner.
 * ══════════════════════════════════════════════════════════════════════════
 */
function describeBrevoFailure(status: number, bodyText: string) {
  let brevoMessage = '';
  let brevoCode = '';
  try {
    const parsed = JSON.parse(bodyText);
    brevoMessage = String(parsed?.message || '');
    brevoCode = String(parsed?.code || '');
  } catch {
    brevoMessage = (bodyText || '').slice(0, 300);
  }

  const haystack = `${brevoCode} ${brevoMessage}`.toLowerCase();
  const mentionsIp =
    haystack.includes('ip address') ||
    haystack.includes('ip adress') || // Brevo a longtemps écrit la faute
    haystack.includes('authorised ip') ||
    haystack.includes('authorized ip') ||
    haystack.includes('unrecognised ip') ||
    haystack.includes('unrecognized ip');

  if ((status === 401 || status === 403) && mentionsIp) {
    return {
      httpStatus: 502,
      code: 'EMAIL_IP_BLOCKED',
      error:
        "Brevo a refusé l'appel parce que l'adresse IP du serveur n'est pas " +
        'dans sa liste d\'IP autorisées. Les fonctions Vercel changent d\'adresse ' +
        'à chaque appel : autoriser une IP ne règle le problème que pour un envoi. ' +
        'Désactivez la restriction d\'IP dans Brevo (Paramètres → Sécurité → ' +
        'IP autorisées / Authorised IPs), puis réessayez.',
      brevoMessage,
    };
  }

  if (status === 401 || status === 403) {
    return {
      httpStatus: 502,
      code: 'EMAIL_AUTH_FAILED',
      error:
        `Brevo a refusé la clé API (${status}). Vérifiez que BREVO_API_KEY est bien ` +
        "une clé API v3 (elle commence par « xkeysib- ») et non une clé SMTP " +
        '(« xsmtpsib- »), puis redéployez le projet Vercel.' +
        (brevoMessage ? ` Réponse de Brevo : ${brevoMessage}` : ''),
      brevoMessage,
    };
  }

  // L'expéditeur doit être une adresse vérifiée dans le compte Brevo.
  if (status === 400 && haystack.includes('sender')) {
    return {
      httpStatus: 502,
      code: 'EMAIL_SENDER_INVALID',
      error:
        "L'adresse d'expéditeur n'est pas validée dans Brevo. Ajoutez-la dans " +
        'Brevo (Expéditeurs, domaines & IP dédiées → Expéditeurs) ou renseignez ' +
        'BREVO_SENDER_EMAIL avec une adresse déjà vérifiée.' +
        (brevoMessage ? ` Réponse de Brevo : ${brevoMessage}` : ''),
      brevoMessage,
    };
  }

  return {
    httpStatus: 502,
    code: 'EMAIL_SEND_FAILED',
    error:
      `Brevo a refusé l'envoi (${status}).` +
      (brevoMessage ? ` Réponse de Brevo : ${brevoMessage}` : ''),
    brevoMessage,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-client-info, apikey');
    res.status(200).send('ok');
    return;
  }

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-client-info, apikey');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const payload = req.body;

    // Validate required fields
    if (!payload.email || !payload.pdfBase64) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email or pdfBase64',
      });
    }

    console.log(`📧 Processing email for: ${payload.email}`);
    console.log(`📄 Document Type: ${payload.documentType}`);
    console.log(`👤 Language: ${payload.language}`);

    // BREVO EMAIL SERVICE INTEGRATION
    // Accept the several names the key may have been stored under, so a deployment
    // that used e.g. VITE_BREVO_API_KEY keeps working.
    const BREVO_API_KEY = (
      process.env.BREVO_API_KEY ||
      process.env.VITE_BREVO_API_KEY ||
      process.env.BREVO_KEY ||
      process.env.SENDINBLUE_API_KEY ||
      ''
    ).trim();

    if (!BREVO_API_KEY) {
      console.error(
        '❌ No Brevo API key found in the environment. Set BREVO_API_KEY in the ' +
          'Vercel project (Settings → Environment Variables) and redeploy.'
      );
      return res.status(503).json({
        success: false,
        code: 'EMAIL_NOT_CONFIGURED',
        error:
          "Le service d'envoi d'email n'est pas configuré sur le serveur " +
          '(clé API Brevo manquante). Ajoutez la variable BREVO_API_KEY dans ' +
          'les paramètres du projet Vercel, puis redéployez.',
      });
    }

    const SENDER_EMAIL = (
      payload.sender ||
      process.env.BREVO_SENDER_EMAIL ||
      'noreply@autolocation.com'
    ).trim();

    // Build document type label
    const documentTypeLabels: Record<string, Record<string, string>> = {
      contract: { fr: 'Contrat de Location', ar: 'عقد التأجير' },
      inspection: { fr: "Rapport d'Inspection", ar: 'تقرير فحص المركبة' },
      engagement: { fr: "Lettre d'Engagement", ar: 'رسالة الالتزام' },
      recu: { fr: 'Reçu de Paiement', ar: 'إيصال الدفع' },
      facture: { fr: 'Facture', ar: 'الفاتورة' },
      devis: { fr: 'Devis', ar: 'عرض الأسعار' },
    };

    const docType = payload.documentType || 'contract';
    const docLabel =
      documentTypeLabels[docType]?.[payload.language || 'fr'] ||
      documentTypeLabels['contract'][payload.language || 'fr'];

    console.log('📤 Sending email via Brevo API with PDF attachment...');

    // Send email using Brevo SMTP Send API with PDF attachment
    const emailResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: 'AUTO LOCATION',
          email: SENDER_EMAIL,
        },
        to: [
          {
            email: payload.email,
          },
        ],
        subject:
          payload.language === 'fr'
            ? `${docLabel} - AUTO LOCATION`
            : `${docLabel} - AUTO LOCATION`,
        htmlContent: `
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="text-align: center; margin-bottom: 20px;">
      <h2 style="color: #2d7a4d; margin: 0;">AUTO LOCATION</h2>
    </div>
    <p style="font-size: 14px;">
      ${
        payload.language === 'fr'
          ? `Bonjour ${payload.clientName},<br><br>Veuillez trouver ci-joint votre ${docLabel.toLowerCase()} en format PDF.<br><br>Cordialement,<br>AUTO LOCATION`
          : `مرحبا ${payload.clientName},<br><br>يرجى العثور على ${docLabel} الخاص بك في المرفق بصيغة PDF.<br><br>مع أطيب التحيات,<br>أوتو لوكيشن`
      }
    </p>
  </div>
</body>
</html>
        `,
        attachment: [
          {
            content: payload.pdfBase64,
            name: `${docType}_${payload.reservationId}.pdf`,
          },
        ],
      }),
    });

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text();
      console.error('❌ Brevo API error:', emailResponse.status, errorText);
      const failure = describeBrevoFailure(emailResponse.status, errorText);
      return res.status(failure.httpStatus).json({
        success: false,
        code: failure.code,
        error: failure.error,
      });
    }

    const emailData = await emailResponse.json();

    console.log('✅ Email with PDF attachment sent successfully via Brevo!');
    console.log('📧 Message ID:', emailData.messageId);

    // Copie interne OPTIONNELLE, desactivee par defaut.
    //
    // Avant, une adresse etait codee en dur ici : CHAQUE document partait donc
    // aussi chez ce tiers, quelle que soit l'agence qui envoyait. C'est le
    // « deuxieme expediteur » que l'utilisateur recevait, et une fuite des
    // donnees du client. Desormais le client est le seul destinataire, sauf si
    // le deploiement definit explicitement BREVO_COPY_EMAIL.
    const COPY_EMAIL = (process.env.BREVO_COPY_EMAIL || '').trim();
    let copySent: boolean | undefined;
    let copyError = '';

    if (COPY_EMAIL) {
      console.log(`📤 Sending copy to ${COPY_EMAIL}`);
      const copyResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': BREVO_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: {
            name: 'AUTO LOCATION',
            email: SENDER_EMAIL,
          },
          to: [{ email: COPY_EMAIL }],
          subject:
            payload.language === 'fr'
              ? `[Copie] ${docLabel} - ${payload.clientName}`
              : `[نسخة] ${docLabel} - ${payload.clientName}`,
          htmlContent: `
  <html>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h2 style="color: #2d7a4d; margin: 0;">AUTO LOCATION</h2>
      </div>
      <p style="font-size: 14px;">
        ${
          payload.language === 'fr'
            ? `Copie de l'email envoyé à ${payload.clientName} (${payload.email}).<br><br>Veuillez trouver ci-joint le ${docLabel.toLowerCase()} en format PDF.`
            : `نسخة من البريد المرسل إلى ${payload.clientName} (${payload.email}).<br><br>يرجى العثور على ${docLabel} في المرفق بصيغة PDF.`
        }
      </p>
    </div>
  </body>
  </html>
          `,
          attachment: [
            {
              content: payload.pdfBase64,
              name: `${docType}_${payload.reservationId}.pdf`,
            },
          ],
        }),
      });
      // L'envoi au client a réussi : l'échec de la copie interne ne doit pas
      // transformer la requête en erreur. Mais il ne doit pas non plus
      // disparaître — il est remonté dans la réponse.
      if (!copyResponse.ok) {
        const errText = await copyResponse.text();
        copySent = false;
        copyError = describeBrevoFailure(copyResponse.status, errText).error;
        console.error('❌ Failed to send copy:', copyResponse.status, errText);
      } else {
        copySent = true;
        console.log('✅ Copy sent successfully!');
      }
    }

    const response = {
      success: true,
      message: `${docLabel} PDF sent successfully`,
      details: {
        to: payload.email,
        from: SENDER_EMAIL,
        subject:
          payload.language === 'fr'
            ? `${docLabel} - AUTO LOCATION`
            : `${docLabel} - AUTO LOCATION`,
        documentType: docType,
        language: payload.language,
        messageId: emailData.messageId,
        ...(copySent === undefined ? {} : { copySent }),
        ...(copyError ? { copyError } : {}),
      },
    };

    return res.status(200).json(response);
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error',
    });
  }
}
