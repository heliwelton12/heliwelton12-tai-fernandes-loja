import test from 'node:test'
import assert from 'node:assert/strict'
import { answer, questions } from '../src/lib/pieceAssistant.js'
const p={category:'Pijamas',description:'Blusa e short com cintura elástica.',sizes:['G'],colors:['Vermelho'],price:18}
test('responde com a informação registrada, sem inventar acabamento ou composição',()=>{
 assert.match(answer(questions(p)[0],p).text,/cintura elástica/)
 for(const q of ['É de algodão?', 'O elástico é embutido?', 'Tem forro?', 'Qual a embalagem?'])assert.equal(answer(q,p).contact,true)
})
test('apresenta as opções e o preço do produto aberto',()=>{
 assert.match(answer('cores?',p).text,/Vermelho/)
 assert.match(answer('quanto custa?',p).text,/18,00/)
 assert.match(answer('Tem G?',{...p,soldOut:true}).text,/esgotada/)
 assert.match(answer('como pagar?',p,{},['Pix']).text,/Pix/)
})
