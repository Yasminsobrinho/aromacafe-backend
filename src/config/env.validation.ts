
export function validateEnv(config: Record<string, unknown>) {
  const obrigatorias = [
    'MONGODB_URI',
    'JWT_SECRET',
  ];
  if (config.MERCADO_PAGO_ACCESS_TOKEN) {
    obrigatorias.push('MERCADO_PAGO_WEBHOOK_SECRET');
  }
  if (config.NOTIFY_WHATSAPP_PROVIDER === 'meta') {
    obrigatorias.push('WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_ACCESS_TOKEN');
  }

  const faltando = obrigatorias.filter((nome) => !config[nome]);

  if (faltando.length > 0) {
    throw new Error(
      `Variáveis de ambiente ausentes no .env: ${faltando.join(', ')}`,
    );
  }

  return config;
}
