import test from 'node:test'
import assert from 'node:assert/strict'
import {buildOrderMessage,buildOrderUrl,formatBRL} from '../src/lib/orderMessage.js'

const args={
  cart:[{name:'Camisola Encanto Rosé',selectedSize:'GG',selectedColor:'Branco',quantity:2,price:22}],
  customerName:'CLIENTE TESTE - NAO ENVIAR',customerPhone:'00000000000',
  fulfillment:'Entrega',address:{street:'RUA FICTICIA TESTE',number:'0',neighborhood:'BAIRRO FICTICIO',complement:'',reference:''},
  storeSettings:{delivery_fee_note:'A combinar',pickup_note:'A combinar'},
  paymentMethod:'Dinheiro',needsChange:true,changeFor:'100,00',orderNotes:'TESTE TECNICO - NAO ENVIAR'
}
test('pedido de teste preserva peças, tamanho, cor, quantidade, subtotal, endereço, troco e observações no link do WhatsApp',()=>{
 const link=new URL(buildOrderUrl('5500000000000',args))
 assert.equal(link.origin,'https://wa.me')
 assert.equal(link.pathname,'/5500000000000')
 const msg=link.searchParams.get('text')
 assert.equal(msg,buildOrderMessage(args))
 assert.ok(msg.includes('2x Camisola Encanto Rosé — '+formatBRL(44)+' · '+formatBRL(22)+' cada'))
 assert.ok(msg.includes('Tamanho: GG · Cor: Branco'))
 assert.ok(msg.includes('*Subtotal:* '+formatBRL(44)))
 for(const text of ['*Pagamento:* Dinheiro','Troco para: 100,00','*Recebimento:* Entrega','Endereço: RUA FICTICIA TESTE, 0','Bairro: BAIRRO FICTICIO','Taxa de entrega: A combinar','TESTE TECNICO - NAO ENVIAR'])assert.ok(msg.includes(text))
})
test('Pix e Cartão com retirada não incluem troco ou endereço de entrega',()=>{
 for(const paymentMethod of ['Pix','Cartão']){
  const msg=buildOrderMessage({...args,paymentMethod,fulfillment:'Retirada',customerPhone:'',orderNotes:''})
  assert.ok(msg.includes('*Pagamento:* '+paymentMethod))
  assert.ok(msg.includes('*Recebimento:* Retirada'))
  assert.ok(msg.includes('Retirada: A combinar'))
  assert.ok(!/Troco|Endereço:|Bairro:|Telefone:|Observações:/.test(msg))
 }
})
test('dinheiro sem troco, múltiplas peças e total correto',()=>{
 const cart=[...args.cart,{name:'Peça de teste',selectedSize:'Não se aplica',selectedColor:'A definir',quantity:1,price:18}]
 const msg=buildOrderMessage({...args,cart,needsChange:false,changeFor:''})
 assert.ok(msg.includes('Troco: não precisa'))
 assert.ok(msg.includes('2. 1x Peça de teste — '+formatBRL(18)))
 assert.ok(msg.includes('*Subtotal:* '+formatBRL(62)))
 assert.ok(!msg.includes('Tamanho: Não se aplica'))
 assert.ok(!msg.includes('Cor: A definir'))
})
