const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const nodemailer = require('nodemailer');
const express = require('express');
require('dotenv').config();

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const TOKEN           = process.env.DISCORD_TOKEN;
const CLIENT_ID       = process.env.DISCORD_CLIENT_ID;
const ROL_REQUERIDO   = process.env.ROL_NOMBRE || '🟡 Profesor';
const EMAIL_REMITENTE = process.env.EMAIL_HOTMAIL;
const EMAIL_PASS      = process.env.EMAIL_PASSWORD;
const NOMBRE_NEGOCIO  = process.env.NOMBRE_NEGOCIO || 'Tu Academia';
const PORT            = process.env.PORT || 3000;
// ──────────────────────────────────────────────────────────────────────────────

// ─── SERVIDOR HTTP (necesario para Render Web Service) ────────────────────────
const app = express();
app.get('/', (req, res) => res.send('Bot activo ✅'));
app.listen(PORT, () => console.log(`🌐 Servidor HTTP escuchando en puerto ${PORT}`));
// ──────────────────────────────────────────────────────────────────────────────

// ─── TRANSPORTE SMTP HOTMAIL ──────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: 'smtp-mail.outlook.com',
  port: 587,
  secure: false,
  auth: {
    user: EMAIL_REMITENTE,
    pass: EMAIL_PASS,
  },
  tls: { ciphers: 'SSLv3' },
});

// ─── COMANDOS SLASH ───────────────────────────────────────────────────────────
const commands = [
  new SlashCommandBuilder()
    .setName('confirmarcita')
    .setDescription('Envía un email de confirmación de cita al alumno')
    .addStringOption(op =>
      op.setName('email').setDescription('Email del alumno').setRequired(true)
    )
    .addStringOption(op =>
      op.setName('fecha').setDescription('Fecha y hora de la cita (ej: Lunes 14 Abril a las 10:00h)').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('recordatoriopago')
    .setDescription('Envía un recordatorio de pago del plan al alumno')
    .addStringOption(op =>
      op.setName('email').setDescription('Email del alumno').setRequired(true)
    )
    .addStringOption(op =>
      op.setName('plan').setDescription('Nombre del plan (ej: Plan Premium Mensual)').setRequired(true)
    )
    .addStringOption(op =>
      op.setName('importe').setDescription('Importe a pagar (ej: 49.99€)').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('confirmar')
    .setDescription('Envía un email genérico de confirmación')
    .addStringOption(op =>
      op.setName('email').setDescription('Email del destinatario').setRequired(true)
    )
    .addStringOption(op =>
      op.setName('mensaje').setDescription('Mensaje personalizado a enviar').setRequired(true)
    ),
];

// ─── REGISTRO DE COMANDOS EN DISCORD ──────────────────────────────────────────
async function registrarComandos() {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    console.log('⏳ Registrando comandos slash...');
    await rest.put(Routes.applicationCommands(CLIENT_ID), {
      body: commands.map(c => c.toJSON()),
    });
    console.log('✅ Comandos registrados correctamente.');
  } catch (err) {
    console.error('❌ Error registrando comandos:', err);
  }
}

// ─── PLANTILLAS DE EMAIL ───────────────────────────────────────────────────────
function emailConfirmacionCita(email, fecha) {
  return {
    from: `"${NOMBRE_NEGOCIO}" <${EMAIL_REMITENTE}>`,
    to: email,
    subject: `✅ Cita confirmada – ${NOMBRE_NEGOCIO}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;">
        <div style="background:#f5c518;padding:24px;text-align:center;">
          <h1 style="margin:0;color:#1a1a1a;font-size:24px;">✅ Cita Confirmada</h1>
        </div>
        <div style="padding:28px;color:#333;">
          <p>Hola,</p>
          <p>Tu cita ha sido <strong>confirmada correctamente</strong>. Aquí tienes los detalles:</p>
          <div style="background:#fffbea;border-left:4px solid #f5c518;padding:16px;border-radius:4px;margin:20px 0;">
            <p style="margin:0;font-size:18px;font-weight:bold;">📅 ${fecha}</p>
          </div>
          <p>Si necesitas cancelar o cambiar tu cita, responde a este email con al menos 24h de antelación.</p>
          <p>¡Nos vemos pronto!</p>
          <p>Un saludo,<br><strong>${NOMBRE_NEGOCIO}</strong></p>
        </div>
        <div style="background:#f5f5f5;padding:12px;text-align:center;font-size:12px;color:#999;">
          Este email fue enviado desde ${EMAIL_REMITENTE}
        </div>
      </div>
    `,
  };
}

function emailRecordatorioPago(email, plan, importe) {
  return {
    from: `"${NOMBRE_NEGOCIO}" <${EMAIL_REMITENTE}>`,
    to: email,
    subject: `💳 Recordatorio de pago – ${plan}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;">
        <div style="background:#1a1a2e;padding:24px;text-align:center;">
          <h1 style="margin:0;color:#f5c518;font-size:24px;">💳 Recordatorio de Pago</h1>
        </div>
        <div style="padding:28px;color:#333;">
          <p>Hola,</p>
          <p>Te recordamos que tienes un pago pendiente correspondiente a tu plan:</p>
          <div style="background:#f0f4ff;border:1px solid #c0d0ff;border-radius:8px;padding:20px;margin:20px 0;text-align:center;">
            <p style="margin:0 0 8px;font-size:14px;color:#666;">Plan contratado</p>
            <p style="margin:0 0 8px;font-size:20px;font-weight:bold;color:#1a1a2e;">${plan}</p>
            <p style="margin:0;font-size:28px;font-weight:bold;color:#f5c518;">${importe}</p>
          </div>
          <p>Por favor, realiza el pago lo antes posible para evitar interrupciones en tu servicio.</p>
          <p>Si ya has realizado el pago, ignora este mensaje o responde a este email para confirmarnos.</p>
          <p>Gracias por confiar en nosotros.</p>
          <p>Un saludo,<br><strong>${NOMBRE_NEGOCIO}</strong></p>
        </div>
        <div style="background:#f5f5f5;padding:12px;text-align:center;font-size:12px;color:#999;">
          Este email fue enviado desde ${EMAIL_REMITENTE}
        </div>
      </div>
    `,
  };
}

function emailGenerico(email, mensaje) {
  return {
    from: `"${NOMBRE_NEGOCIO}" <${EMAIL_REMITENTE}>`,
    to: email,
    subject: `Mensaje de ${NOMBRE_NEGOCIO}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;">
        <div style="background:#f5c518;padding:24px;text-align:center;">
          <h1 style="margin:0;color:#1a1a1a;font-size:24px;">${NOMBRE_NEGOCIO}</h1>
        </div>
        <div style="padding:28px;color:#333;">
          <p>${mensaje.replace(/\n/g, '<br>')}</p>
          <p>Un saludo,<br><strong>${NOMBRE_NEGOCIO}</strong></p>
        </div>
        <div style="background:#f5f5f5;padding:12px;text-align:center;font-size:12px;color:#999;">
          Este email fue enviado desde ${EMAIL_REMITENTE}
        </div>
      </div>
    `,
  };
}

// ─── CLIENTE DISCORD ───────────────────────────────────────────────────────────
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', () => {
  console.log(`🤖 Bot conectado como ${client.user.tag}`);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  // ── VERIFICAR ROL ──────────────────────────────────────────────────────────
  const miembro = interaction.member;
  const tieneRol = miembro.roles.cache.some(r => r.name === ROL_REQUERIDO);

  if (!tieneRol) {
    return interaction.reply({
      content: `❌ Solo los miembros con el rol **${ROL_REQUERIDO}** pueden usar estos comandos.`,
      ephemeral: true,
    });
  }

  await interaction.deferReply({ ephemeral: true });

  const { commandName } = interaction;

  try {
    if (commandName === 'confirmarcita') {
      const email = interaction.options.getString('email');
      const fecha = interaction.options.getString('fecha');
      await transporter.sendMail(emailConfirmacionCita(email, fecha));
      await interaction.editReply(`✅ Email de confirmación de cita enviado a **${email}**`);

    } else if (commandName === 'recordatoriopago') {
      const email   = interaction.options.getString('email');
      const plan    = interaction.options.getString('plan');
      const importe = interaction.options.getString('importe');
      await transporter.sendMail(emailRecordatorioPago(email, plan, importe));
      await interaction.editReply(`✅ Recordatorio de pago enviado a **${email}**`);

    } else if (commandName === 'confirmar') {
      const email   = interaction.options.getString('email');
      const mensaje = interaction.options.getString('mensaje');
      await transporter.sendMail(emailGenerico(email, mensaje));
      await interaction.editReply(`✅ Email enviado a **${email}**`);
    }

  } catch (err) {
    console.error('❌ Error enviando email:', err);
    await interaction.editReply(
      `❌ Error al enviar el email: \`${err.message}\``
    );
  }
});

// ─── INICIO ───────────────────────────────────────────────────────────────────
registrarComandos().then(() => client.login(TOKEN));
