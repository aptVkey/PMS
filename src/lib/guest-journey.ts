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

// Conteúdo apenas: a moldura com a marca do website (lib/email-layout) é
// aplicada no envio. PT primeiro, depois a versão em inglês.
const bilingual = (pt: string, en: string) =>
  `${pt}\n<hr>\n<p class="en">English</p>\n${en}`;

export const GUEST_JOURNEY: JourneyStep[] = [
  {
    templateName: "Jornada · 1. Confirmação da reserva",
    subject:
      "Reserva confirmada · {{property_name}} · {{check_in}} → {{check_out}}",
    bodyHtml: bilingual(
      `<p class="eyebrow">{{property_name}}</p>
<h1>A sua reserva está confirmada.</h1>
<p>Olá {{guest_first_name}}, obrigado por escolher ficar connosco. Está tudo tratado — agora é só contar os dias.</p>
<p class="details"><b>Reserva</b> #{{booking_number}}<br><b>Check-in</b> {{check_in}}, a partir das {{check_in_time}}<br><b>Check-out</b> {{check_out}}, até às {{check_out_time}}<br><b>Hóspedes</b> {{num_guests}}</p>
<p>Uns dias antes da chegada enviamos-lhe o link para o check-in online.</p>
<p>Até breve,<br>A equipa</p>`,
      `<h2>Your booking is confirmed.</h2>
<p>Hi {{guest_first_name}}, thank you for choosing to stay with us. Everything is set — now it's just a matter of counting the days.</p>
<p>A few days before arrival we'll send you the online check-in link.</p>`,
    ),
    trigger: { type: "booking_created", offsetMinutes: 0 },
  },
  {
    templateName: "Jornada · 2. Check-in online (48 h antes)",
    subject: "Faça o check-in online · Please complete your online check-in",
    bodyHtml: bilingual(
      `<p class="eyebrow">Faltam 2 dias</p>
<h1>Falta pouco para chegar a {{property_name}}.</h1>
<p>Olá {{guest_first_name}}, para a entrada ser rápida e cumprirmos o registo legal de hóspedes, pedimos que faça o check-in online. Demora 2 minutos.</p>
<a class="btn" href="{{checkin_link}}">Fazer check-in online</a>
<p class="muted">Vamos pedir o nome, a data de nascimento, o documento de identificação e a nacionalidade de cada pessoa.</p>`,
      `<h2>Almost time to arrive at {{property_name}}.</h2>
<p>Hi {{guest_first_name}}, to make your arrival quick and complete the mandatory guest registration, please fill in the online check-in. It takes 2 minutes.</p>
<a class="btn" href="{{checkin_link}}">Complete online check-in</a>`,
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
    bodyHtml: bilingual(
      `<p class="eyebrow">Hoje</p>
<h1>É hoje, {{guest_first_name}}.</h1>
<p>O check-in em <b>{{property_name}}</b> é a partir das <b>{{check_in_time}}</b>.</p>
<p>Uma hora antes vai receber outro email com os <b>códigos de acesso</b> às portas de entrada. Boa viagem!</p>`,
      `<h2>Today's the day, {{guest_first_name}}.</h2>
<p>Check-in at <b>{{property_name}}</b> is from <b>{{check_in_time}}</b>.</p>
<p>One hour before, you'll receive another email with the <b>door access codes</b>. Safe travels!</p>`,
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
    bodyHtml: bilingual(
      `<p class="eyebrow">{{room_name}}</p>
<h1>Bem-vindo(a). A casa está à sua espera.</h1>
<p>Estes são os seus códigos de acesso às portas de entrada:</p>
<p class="code">{{access_code}}</p>
<p>O check-in é a partir das {{check_in_time}}. Qualquer dúvida, basta responder a este email.</p>`,
      `<h2>Welcome. The house is ready for you.</h2>
<p>These are your door access codes (above). Check-in is from {{check_in_time}}. Any questions, just reply to this email.</p>`,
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
    bodyHtml: bilingual(
      `<p class="eyebrow">{{property_name}}</p>
<h1>Está tudo bem por aí?</h1>
<p>Olá {{guest_first_name}}, esperamos que esteja a gostar da estadia. Se precisar de alguma coisa — toalhas, uma dica de restaurante, o que for — basta responder a este email.</p>`,
      `<h2>Is everything OK?</h2>
<p>Hi {{guest_first_name}}, we hope you're enjoying your stay. If you need anything — towels, a restaurant tip, anything at all — just reply to this email.</p>`,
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
    bodyHtml: bilingual(
      `<p class="eyebrow">Amanhã</p>
<h1>Amanhã é dia de check-out.</h1>
<p>Olá {{guest_first_name}}, o check-out é amanhã, <b>{{check_out}}</b>, até às <b>{{check_out_time}}</b>.</p>
<p>Pode responder a este email com a <b>hora prevista de saída</b>? Ajuda-nos a preparar a casa para os próximos hóspedes.</p>`,
      `<h2>Check-out is tomorrow.</h2>
<p>Hi {{guest_first_name}}, check-out is tomorrow, <b>{{check_out}}</b>, by <b>{{check_out_time}}</b>.</p>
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
    bodyHtml: bilingual(
      `<p class="eyebrow">Até à próxima</p>
<h1>Obrigado por ter ficado connosco.</h1>
<p>Olá {{guest_first_name}}, hoje é o dia do check-out (até às {{check_out_time}}). Foi um prazer recebê-lo(a) em <b>{{property_name}}</b>.</p>
<p>A sua opinião ajuda outros viajantes a encontrar-nos — pode deixar-nos uma avaliação?</p>
<a class="btn" href="{{review_link}}">Deixar avaliação</a>
<p>Boa viagem!</p>`,
      `<h2>Thank you for staying with us.</h2>
<p>Hi {{guest_first_name}}, today is check-out day (by {{check_out_time}}). It was a pleasure hosting you at <b>{{property_name}}</b>.</p>
<p>Your feedback helps other travellers find us — would you leave us a review?</p>
<a class="btn" href="{{review_link}}">Leave a review</a>`,
    ),
    trigger: {
      type: "date_offset",
      reference: "check_out",
      offsetMinutes: 0,
      sendAtTime: "09:00",
    },
  },
];
