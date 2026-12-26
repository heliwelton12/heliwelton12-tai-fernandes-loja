// Pure checkout formatting: no request, database write or message transmission.
export function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function buildOrderMessage({cart,customerName,customerPhone,fulfillment,address,storeSettings,paymentMethod,needsChange,changeFor,orderNotes}) {
  const productLines = cart.map((item, index) => {
    const details = []

    if (item.selectedSize && !['A definir', 'Não se aplica'].includes(item.selectedSize)) {
      details.push(`Tamanho: ${item.selectedSize}`)
    }

    if (item.selectedColor && item.selectedColor !== 'A definir') {
      details.push(`Cor: ${item.selectedColor}`)
    }

    const unitText = item.quantity > 1 ? ` · ${formatBRL(item.price)} cada` : ''
    const detailsText = details.length ? `\n   ${details.join(' · ')}` : ''

    return `${index + 1}. ${item.quantity}x ${item.name} — ${formatBRL(item.price * item.quantity)}${unitText}${detailsText}`
  })

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  const deliveryLines =
    fulfillment === 'Entrega'
      ? [
          '*Recebimento:* Entrega',
          `Endereço: ${address.street}, ${address.number}`,
          `Bairro: ${address.neighborhood}`,
          address.complement.trim() ? `Complemento: ${address.complement.trim()}` : '',
          address.reference.trim() ? `Referência: ${address.reference.trim()}` : '',
          storeSettings.delivery_fee_note ? `Taxa de entrega: ${storeSettings.delivery_fee_note}` : '',
        ].filter(Boolean)
      : [
          '*Recebimento:* Retirada',
          storeSettings.pickup_note ? `Retirada: ${storeSettings.pickup_note}` : '',
        ]

  const paymentLines = [
    `*Pagamento:* ${paymentMethod}`,
    paymentMethod === 'Dinheiro'
      ? needsChange
        ? `Troco para: ${changeFor.trim()}`
        : 'Troco: não precisa'
      : '',
  ].filter(Boolean)

  const message = [
    '*PEDIDO — TAI FERNANDES*',
    '',
    `*Cliente:* ${customerName.trim()}`,
    customerPhone.trim() ? `*Telefone:* ${customerPhone.trim()}` : '',
    '',
    '*Produtos:*',
    ...productLines,
    '',
    `*Subtotal:* ${formatBRL(total)}`,
    '',
    ...paymentLines,
    ...deliveryLines,
    orderNotes.trim() ? `*Observações:* ${orderNotes.trim()}` : '',
    '',
    'Pedido enviado pelo site. Aguardo a confirmação da disponibilidade e do valor final.',
  ]
    .filter(Boolean)
    .join('\n')
  return message
}

export function buildOrderUrl(whatsappNumber,order) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(buildOrderMessage(order))}`
}
