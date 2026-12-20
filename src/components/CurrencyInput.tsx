import { InputHTMLAttributes } from 'react';
import { formatThousandDigits } from '../utils/finance';

export interface CurrencyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'inputMode'> {
  value: string | number;
  onValueChange: (rawDigits: string) => void;
  allowNegative?: boolean;
}

function extractRawDigits(input: string, allowNegative: boolean): string {
  const trimmed = input.trim();
  const isNeg = allowNegative && trimmed.startsWith('-');
  const digits = trimmed.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
  if (!digits) return isNeg ? '-' : '';
  return isNeg ? `-${digits}` : digits;
}

export function CurrencyInput({
  value,
  onValueChange,
  allowNegative = false,
  className = '',
  placeholder = '0',
  ...rest
}: CurrencyInputProps) {
  const formattedValue = formatThousandDigits(value, allowNegative);

  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      value={formattedValue}
      placeholder={placeholder}
      onChange={(e) => {
        const nextRaw = extractRawDigits(e.target.value, allowNegative);
        onValueChange(nextRaw);
      }}
      className={className}
    />
  );
}
