export interface ClientCategoryHint {
  id: string;
  name: string;
  type: 'income' | 'expense';
}

export interface ParsedReceiptOutput {
  isReceipt: boolean;
  reason: string;
  merchantName: string;
  transactionType: 'expense' | 'income';
  totalAmount: number;
  date: string;
  time: string;
  suggestedCategoryId: string;
  items: string[];
  note: string;
  confidence: 'high' | 'medium' | 'low';
}

export const ALLOWED_RECEIPT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const RECEIPT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    isReceipt: { type: 'boolean' },
    reason: { type: 'string' },
    merchantName: { type: 'string' },
    transactionType: { type: 'string', enum: ['expense', 'income'] },
    totalAmount: { type: 'integer' },
    date: { type: 'string' },
    time: { type: 'string' },
    suggestedCategoryId: { type: 'string' },
    items: {
      type: 'array',
      items: { type: 'string' },
    },
    note: { type: 'string' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
  },
  required: [
    'isReceipt',
    'reason',
    'merchantName',
    'transactionType',
    'totalAmount',
    'date',
    'time',
    'suggestedCategoryId',
    'items',
    'note',
    'confidence',
  ],
} as const;

export function sanitizeIsoDate(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return '';
  const parsed = new Date(`${trimmed}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? '' : trimmed;
}

export function sanitizeTimeHHMM(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!/^\d{2}:\d{2}$/.test(trimmed)) return '';
  const [hh, mm] = trimmed.split(':').map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
  return trimmed;
}

export function sanitizeCategoryHints(raw: unknown): ClientCategoryHint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (c): c is ClientCategoryHint =>
        Boolean(c) &&
        typeof (c as ClientCategoryHint).id === 'string' &&
        typeof (c as ClientCategoryHint).name === 'string' &&
        ((c as ClientCategoryHint).type === 'expense' ||
          (c as ClientCategoryHint).type === 'income')
    )
    .slice(0, 60);
}

export function buildReceiptPrompt(categoryHints: ClientCategoryHint[]): string {
  const categoryListText =
    categoryHints.length > 0
      ? categoryHints
          .map((c) => `${c.id}|${c.name}|${c.type === 'income' ? 'in' : 'out'}`)
          .join('; ')
      : 'cat-makan|Makan & Minum|out; cat-belanja|Belanja|out; cat-lainnya-out|Lainnya|out';

  return [
    'Ekstrak data struk/nota/bukti transfer Indonesia ini ke JSON.',
    'Jika bukan bukti transaksi, isi isReceipt=false dan reason singkat.',
    'Jika valid: merchantName (maks 50 huruf); transactionType ("expense" kecuali jelas uang masuk/refund -> "income"); totalAmount (integer Rupiah TOTAL AKHIR yang dibayar, abaikan Tunai/Cash & Kembalian serta titik/koma ribuan); date (YYYY-MM-DD atau ""); time (HH:mm 24j atau ""); suggestedCategoryId (pilih 1 ID dari: ' +
      categoryListText +
      '); items (daftar item yang dibeli, maksimal 8 item ringkas tanpa harga); note (ringkasan singkat); confidence ("high"|"medium"|"low").',
  ].join('\n');
}

export function buildReceiptHistoryNote(
  merchantName: string,
  items: string[],
  fallbackNote = '',
  maxLength = 200
): string {
  const cleanMerchant = merchantName.trim();
  const cleanItems = items
    .map((item) => item.trim().replace(/\s+/g, ' '))
    .filter(Boolean);

  let combined = '';
  if (cleanItems.length > 0) {
    const itemsText = cleanItems.join(', ');
    combined = cleanMerchant ? `${cleanMerchant} — ${itemsText}` : itemsText;
  } else {
    combined = fallbackNote.trim() || cleanMerchant || 'Pembelian';
  }

  if (combined.length <= maxLength) {
    return combined;
  }

  return `${combined.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function normalizeParsedReceipt(
  rawText: string,
  categoryHints: ClientCategoryHint[]
):
  | { ok: true; data: Omit<ParsedReceiptOutput, 'reason'> }
  | { ok: false; status: number; error: string } {
  let parsed: Partial<ParsedReceiptOutput>;
  try {
    parsed = JSON.parse(rawText) as Partial<ParsedReceiptOutput>;
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Hasil pembacaan struk tidak dapat diproses. Coba pindai ulang.',
    };
  }

  if (!parsed.isReceipt) {
    return {
      ok: false,
      status: 422,
      error:
        typeof parsed.reason === 'string' && parsed.reason.trim()
          ? parsed.reason.trim()
          : 'Gambar tidak terdeteksi sebagai struk atau bukti pembelian. Coba foto ulang lebih jelas.',
    };
  }

  const totalAmount =
    typeof parsed.totalAmount === 'number' && Number.isFinite(parsed.totalAmount)
      ? Math.max(0, Math.round(parsed.totalAmount))
      : 0;

  if (totalAmount <= 0) {
    return {
      ok: false,
      status: 422,
      error:
        'Total nominal pada struk tidak terbaca dengan jelas. Pastikan bagian total terlihat terang dan fokus.',
    };
  }

  const validCategoryIds = new Set(categoryHints.map((c) => c.id));
  const suggestedCategoryId =
    typeof parsed.suggestedCategoryId === 'string' &&
    validCategoryIds.has(parsed.suggestedCategoryId)
      ? parsed.suggestedCategoryId
      : '';

  const transactionType: 'expense' | 'income' =
    parsed.transactionType === 'income' ? 'income' : 'expense';

  const items = Array.isArray(parsed.items)
    ? parsed.items
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 60))
        .slice(0, 8)
    : [];

  const merchantName =
    typeof parsed.merchantName === 'string' && parsed.merchantName.trim()
      ? parsed.merchantName.trim().slice(0, 60)
      : 'Pembelian';

  const fallbackNote = typeof parsed.note === 'string' ? parsed.note.trim() : '';
  const note = buildReceiptHistoryNote(merchantName, items, fallbackNote, 200);

  const confidence: 'high' | 'medium' | 'low' =
    parsed.confidence === 'high' ||
    parsed.confidence === 'medium' ||
    parsed.confidence === 'low'
      ? parsed.confidence
      : 'medium';

  return {
    ok: true,
    data: {
      isReceipt: true,
      merchantName,
      transactionType,
      totalAmount,
      date: sanitizeIsoDate(parsed.date),
      time: sanitizeTimeHHMM(parsed.time),
      suggestedCategoryId,
      items,
      note,
      confidence,
    },
  };
}
