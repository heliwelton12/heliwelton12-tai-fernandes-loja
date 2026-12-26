export default function SizeGuide({product,phone}){
 if(product.categorySlug==='sex-shop'||product.category==='Sex Shop')return null
 return <details className="tf-piece tf-size-guide"><summary>Guia de tamanhos</summary>
  <div>{product.sizeGuide?<p className="tf-preline">{product.sizeGuide}</p>:<>
   <p>Os tamanhos podem variar conforme a modelagem. Ainda não temos as medidas específicas deste modelo.</p>
   <ul><li>Busto: meça ao redor da parte mais larga.</li><li>Cintura: meça na linha natural da cintura.</li><li>Quadril: meça ao redor da parte mais larga.</li></ul>
   <p>Use uma fita métrica sem apertar. Compare com as medidas da peça antes de escolher.</p>
  </>}
  {!!product.sizes?.length&&<p><b>Tamanhos cadastrados:</b> {product.sizes.join(', ')}</p>}
  {phone&&<a href={'https://wa.me/'+phone+'?text='+encodeURIComponent('Olá! Gostaria de conferir as medidas de '+product.name+'.')} rel="noopener noreferrer" target="_blank">Confirmar medidas com a equipe ↗</a>}</div>
 </details>
}
