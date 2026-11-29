import { z } from "zod";
import { NATIONALITY_TO_MAP_NAME } from "@/lib/geo";

// Check-in online: o hóspede abre /checkin/<token> (link enviado pela equipa)
// e regista todas as pessoas da reserva.

export const CHECKIN_DOCUMENT_TYPES = [
  "passaporte",
  "cartao_identificacao",
] as const;
export type CheckinDocumentType = (typeof CHECKIN_DOCUMENT_TYPES)[number];

export const MAX_CHECKIN_GUESTS = 16;

export type CheckinGuest = {
  id?: string;
  booking_id?: string;
  position: number;
  first_name: string;
  last_name: string;
  birth_date: string;
  document_type: CheckinDocumentType;
  document_number: string;
  nationality: string;
};

export type CheckinLang = "pt" | "en";

// Países (guardados em português, como no resto da app) com o nome em inglês.
export const CHECKIN_COUNTRIES: { pt: string; en: string }[] = [
  { pt: "Portugal", en: "Portugal" },
  ...Object.entries(NATIONALITY_TO_MAP_NAME)
    .filter(([pt]) => pt !== "Portugal")
    .map(([pt, en]) => ({
      pt,
      en: en === "United States of America" ? "United States" : en,
    })),
];

const today = () => new Date().toISOString().slice(0, 10);

export const checkinGuestSchema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(120),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((v) => v >= "1900-01-01" && v <= today()),
  document_type: z.enum(CHECKIN_DOCUMENT_TYPES),
  document_number: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[A-Za-z0-9 .\-/]+$/),
  nationality: z.string().trim().min(2).max(60),
});

export const checkinSubmissionSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  guests: z.array(checkinGuestSchema).min(1).max(MAX_CHECKIN_GUESTS),
  // NIF para a fatura (opcional).
  // Contacto do hóspede principal (opcional) — vai para a ficha no CRM.
  contact_email: z.email().max(200).optional().or(z.literal("")),
  contact_phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{6,30}$/)
    .optional()
    .or(z.literal("")),
  invoice_tax_number: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9 .-]{5,30}$/)
    .optional()
    .or(z.literal("")),
});

export const CHECKIN_TEXT = {
  pt: {
    title: "Check-in online",
    intro:
      "Para agilizar a tua chegada e cumprir o registo legal de hóspedes, preenche os dados de todas as pessoas que vão ficar no alojamento.",
    stay: "A tua estadia",
    checkIn: "Check-in",
    checkOut: "Check-out",
    nights: (n: number) => `${n} ${n === 1 ? "noite" : "noites"}`,
    guest: (n: number) => `Hóspede ${n}`,
    mainGuest: "Hóspede principal",
    firstName: "Nome",
    lastName: "Apelido",
    birthDate: "Data de nascimento",
    documentType: "Documento de identificação",
    passport: "Passaporte",
    idCard: "Cartão de identificação",
    documentNumber: "N.º do documento",
    nationality: "Nacionalidade",
    choose: "Selecionar…",
    otherCountry: "Outro país…",
    otherCountryLabel: "Indica o país",
    addGuest: "Adicionar pessoa",
    removeGuest: "Remover",
    submit: "Concluir check-in",
    submitting: "A enviar…",
    update: "Atualizar dados",
    privacy:
      "Os teus dados são usados apenas para o registo obrigatório de hóspedes (SIBA) e guardados de forma segura.",
    doneTitle: "Check-in concluído",
    doneText: "Obrigado! Recebemos os dados de todos os hóspedes. Até breve.",
    doneEdit: "Podes corrigir os dados até ao dia de check-out.",
    closedTitle: "Check-in indisponível",
    closedText:
      "Esta reserva já terminou ou foi cancelada. Se precisares de ajuda, contacta-nos.",
    error: "Verifica os campos assinalados e tenta novamente.",
    serverError:
      "Não foi possível guardar os dados. Tenta novamente ou pede-nos um novo link.",
    invoiceTitle: "Contacto e fatura (opcional)",
    contactEmail: "Email",
    contactPhone: "Telemóvel",
    invoiceHint:
      "O teu contacto ajuda-nos a enviar os códigos de acesso e a fatura. Se precisares de fatura com contribuinte, indica o NIF — sem NIF, emitimos como consumidor final.",
    invoiceTaxNumber: "NIF / contribuinte",
    language: "English",
  },
  en: {
    title: "Online check-in",
    intro:
      "To speed up your arrival and complete the mandatory guest registration, please fill in the details of everyone staying at the property.",
    stay: "Your stay",
    checkIn: "Check-in",
    checkOut: "Check-out",
    nights: (n: number) => `${n} ${n === 1 ? "night" : "nights"}`,
    guest: (n: number) => `Guest ${n}`,
    mainGuest: "Main guest",
    firstName: "First name",
    lastName: "Last name",
    birthDate: "Date of birth",
    documentType: "Identity document",
    passport: "Passport",
    idCard: "ID card",
    documentNumber: "Document number",
    nationality: "Nationality",
    choose: "Select…",
    otherCountry: "Other country…",
    otherCountryLabel: "Enter the country",
    addGuest: "Add guest",
    removeGuest: "Remove",
    submit: "Complete check-in",
    submitting: "Sending…",
    update: "Update details",
    privacy:
      "Your details are only used for the mandatory guest registration (SIBA) and stored securely.",
    doneTitle: "Check-in complete",
    doneText: "Thank you! We have received everyone's details. See you soon.",
    doneEdit: "You can correct your details until the check-out date.",
    closedTitle: "Check-in unavailable",
    closedText:
      "This booking has ended or was cancelled. If you need help, please contact us.",
    error: "Please check the highlighted fields and try again.",
    serverError:
      "We couldn't save your details. Please try again or ask us for a new link.",
    invoiceTitle: "Contact & invoice (optional)",
    contactEmail: "Email",
    contactPhone: "Mobile phone",
    invoiceHint:
      "Your contact helps us send you the access codes and the invoice. If you need an invoice with a tax number, enter it here — without it, we issue it to a final consumer.",
    invoiceTaxNumber: "Tax ID (VAT number)",
    language: "Português",
  },
} as const;

export type CheckinText = (typeof CHECKIN_TEXT)[CheckinLang];
