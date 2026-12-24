// Each authenticated, site-scoped subject owns a different book.
// A changed, masked or absent contact email must never hide the owner's records.
export function bookOwner(headers,session){
 const id=headers.get('oai-authenticated-user-id')?.trim()||session?.userId?.trim()
 if(!id||id.length>256)return null
 return id
}
export const pupilActions=new Set(['view','info','start','answer','finish','flag'])
