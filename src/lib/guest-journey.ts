import type {
  OffsetReference,
  SendCondition,
  TriggerType,
} from "@/lib/email-marketing";

// Jornada do hóspede pré-montada (Email marketing → "Criar jornada do
// hóspede"). Fica como ponto de partida: textos e tempos editam-se no canvas
// e nos modelos. Emails bilingues (PT + EN) — a maioria dos hóspedes é
// estrangeira.

export type JourneyStep = {
  templateName: string;
  subject: string;
  bodyHtml: string;
  trigger: {
    type: TriggerType;
    reference?: OffsetReference;
    offsetMinutes: number;
    sendAtTime?: string;
  };
  condition?: SendCondition;
};

const wrap = (
  pt: string,
  en: string,
) => `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1d1a16;max-width:560px">
${pt}
<hr style="border:none;border-top:1px solid #ddd2c2;margin:28px 0">
<div style="color:#554e45">
${en}
</div>
</div>`;

const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#1d1a16;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">${label}</a></p>`;

export const GUEST_JOURNEY: JourneyStep[] = [
  {
    templateName: "Jornada · 1. Confirmação da reserva",
    subject:
      "Reserva confirmada · {{property_name}} · {{check_in}} → {{check_out}}",
    bodyHtml: wrap(
      `<p>Olá {{guest_first_name}},</p>
<p>A sua reserva <b>#{{booking_number}}</b> em <b>{{property_name}}</b> está confirmada. Obrigado pela preferência!</p>
<p><b>Check-in:</b> {{check_in}} a partir das {{check_in_time}}<br><b>Check-out:</b> {{check_out}} até às {{check_out_time}}<br><b>Hóspedes:</b> {{num_guests}}</p>
<p>Uns dias antes da chegada enviamos o link para o check-in online.</p>
<p>Até breve!</p>`,
      `<p>Hi {{guest_first_name}},</p>
<p>Your booking <b>#{{booking_number}}</b> at <b>{{property_name}}</b> is confirmed. Thank you!</p>
<p><b>Check-in:</b> {{check_in}} from {{check_in_time}}<br><b>Check-out:</b> {{check_out}} by {{check_out_time}}<br><b>Guests:</b> {{num_guests}}</p>
<p>A few days before arrival we'll send you the online check-in link.</p>`,
    ),
    trigger: { type: "booking_created", offsetMinutes: 0 },
  },
  {
    templateName: "Jornada · 2. Check-in online (48 h antes)",
    subject: "Faça o check-in online · Please complete your online check-in",
    bodyHtml: wrap(
      `<p>Olá {{guest_first_name}},</p>
<p>Faltam 2 dias para a sua chegada a <b>{{property_name}}</b>! Para agilizar a entrada e cumprir o registo legal de hóspedes, preencha o check-in online (demora 2 minutos):</p>
${button("{{checkin_link}}", "Fazer check-in online")}
<p>Precisamos dos dados de todas as pessoas: nome, data de nascimento, documento de identificação e nacionalidade.</p>`,
      `<p>Hi {{guest_first_name}},</p>
<p>Only 2 days until your arrival at <b>{{property_name}}</b>! To speed up your arrival and complete the mandatory guest registration, please fill in the online check-in (takes 2 minutes):</p>
${button("{{checkin_link}}", "Complete online check-in")}`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_in",
      offsetMinutes: -48 * 60,
    },
    condition: "checkin_pending",
  },
  {
    templateName: "Jornada · 3. Hoje é o dia do check-in",
    subject: "Hoje é dia de check-in! · Today is check-in day!",
    bodyHtml: wrap(
      `<p>Bom dia {{guest_first_name}},</p>
<p>Hoje é o dia! O check-in em <b>{{property_name}}</b> é a partir das <b>{{check_in_time}}</b>.</p>
<p>1 hora antes do check-in vai receber outro email com os <b>códigos de acesso</b> às portas de entrada.</p>
<p>Boa viagem!</p>`,
      `<p>Good morning {{guest_first_name}},</p>
<p>Today is the day! Check-in at <b>{{property_name}}</b> is from <b>{{check_in_time}}</b>.</p>
<p>1 hour before check-in you'll receive another email with the <b>door access codes</b>.</p>
<p>Safe travels!</p>`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_in",
      offsetMinutes: 0,
      sendAtTime: "09:00",
    },
  },
  {
    templateName: "Jornada · 4. Códigos de acesso (1 h antes)",
    subject: "Códigos de acesso · Access codes · {{property_name}}",
    bodyHtml: wrap(
      `<p>Olá {{guest_first_name}},</p>
<p>Seja bem-vindo(a)! Estes são os seus códigos de acesso para <b>{{room_name}}</b>:</p>
<p style="font-size:22px;font-weight:bold;letter-spacing:2px">{{access_code}}</p>
<p>O check-in é a partir das {{check_in_time}}. Qualquer dúvida, responda a este email.</p>`,
      `<p>Hi {{guest_first_name}},</p>
<p>Welcome! These are your access codes for <b>{{room_name}}</b>:</p>
<p style="font-size:22px;font-weight:bold;letter-spacing:2px">{{access_code}}</p>
<p>Check-in is from {{check_in_time}}. Any questions, just reply to this email.</p>`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_in",
      offsetMinutes: -60,
    },
  },
  {
    templateName: "Jornada · 5. Está tudo bem? (24 h depois)",
    subject: "Está tudo bem? · Is everything OK?",
    bodyHtml: wrap(
      `<p>Olá {{guest_first_name}},</p>
<p>Esperamos que esteja a gostar da estadia em <b>{{property_name}}</b>. Está tudo bem? Se precisar de alguma coisa, basta responder a este email.</p>`,
      `<p>Hi {{guest_first_name}},</p>
<p>We hope you're enjoying your stay at <b>{{property_name}}</b>. Is everything OK? If you need anything, just reply to this email.</p>`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_in",
      offsetMinutes: 24 * 60,
    },
  },
  {
    templateName: "Jornada · 6. Amanhã é o check-out",
    subject: "Amanhã é dia de check-out · Check-out is tomorrow",
    bodyHtml: wrap(
      `<p>Olá {{guest_first_name}},</p>
<p>Amanhã ({{check_out}}) é o dia do check-out, até às <b>{{check_out_time}}</b>.</p>
<p>Pode responder a este email com a <b>hora prevista de saída</b>? Ajuda-nos a preparar a casa para os próximos hóspedes.</p>`,
      `<p>Hi {{guest_first_name}},</p>
<p>Tomorrow ({{check_out}}) is check-out day, by <b>{{check_out_time}}</b>.</p>
<p>Could you reply with your <b>estimated departure time</b>? It helps us prepare for the next guests.</p>`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_out",
      offsetMinutes: -24 * 60,
    },
  },
  {
    templateName: "Jornada · 7. Dia do check-out + avaliação",
    subject: "Obrigado pela estadia! · Thank you for staying with us!",
    bodyHtml: wrap(
      `<p>Bom dia {{guest_first_name}},</p>
<p>Hoje é o dia do check-out (até às {{check_out_time}}). Foi um prazer recebê-lo(a) em <b>{{property_name}}</b>!</p>
<p>A sua opinião ajuda-nos muito — pode deixar-nos uma avaliação?</p>
${button("{{review_link}}", "Deixar avaliação")}
<p>Boa viagem e até à próxima!</p>`,
      `<p>Good morning {{guest_first_name}},</p>
<p>Today is check-out day (by {{check_out_time}}). It was a pleasure hosting you at <b>{{property_name}}</b>!</p>
<p>Your feedback means a lot — would you leave us a review?</p>
${button("{{review_link}}", "Leave a review")}
<p>Safe travels and see you next time!</p>`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_out",
      offsetMinutes: 0,
      sendAtTime: "09:00",
    },
  },
];
