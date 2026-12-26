import test from 'node:test'
import assert from 'node:assert/strict'
import {displaySizes} from '../src/lib/catalogFilters.js'
test('Exibe a grade padrão sem alterar tamanhos cadastrados',()=>{
 const sizes=['GG','M','XG']
 assert.deepEqual(displaySizes(sizes), ['PP','P','M','G','GG','XG'])
 assert.deepEqual(sizes,['GG','M','XG'])
 assert.equal(displaySizes([]).length,5)
})
