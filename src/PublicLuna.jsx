import PieceAssistant from './PieceAssistant'
import {useCatalogProducts} from './lib/catalogBackend'
import {useStoreSettings,normalizeWhatsapp} from './lib/storeSettings'
const fallback=[]
export default function PublicLuna(){
 const {products}=useCatalogProducts(fallback)
 const {settings}=useStoreSettings()
 const methods=[settings.accept_pix&&'Pix',settings.accept_card&&'Cartão',settings.accept_cash&&'Dinheiro'].filter(Boolean)
 return <PieceAssistant store={settings} products={products} payments={methods} phone={normalizeWhatsapp(settings.whatsapp)} onOpen={p=>location.assign('/?peca='+encodeURIComponent(p.id))}/>
}
