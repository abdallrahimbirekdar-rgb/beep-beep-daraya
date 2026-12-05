const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),sharp=require('sharp');
test('PNG and WebP cards get smaller previews without changing their full-size originals',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'daraya-previews-'));
 try{
  await fs.mkdir(path.join(root,'images'));
  const raw=crypto.randomBytes(900*900*3),source=sharp(raw,{raw:{width:900,height:900,channels:3}});
  const originals={'photo.png':await source.clone().png().toBuffer(),'photo.webp':await source.clone().webp({quality:95}).toBuffer()};
  for(const [name,bytes] of Object.entries(originals))await fs.writeFile(path.join(root,'images',name),bytes);
  const previews=JSON.parse(execFileSync(process.execPath,['scripts/build_catalog_previews.cjs',root],{encoding:'utf8'}));
  for(const [name,bytes] of Object.entries(originals)){
   const url=previews['/images/'+name];assert.ok(url,name+' preview exists');
   const preview=await fs.readFile(path.join(root,url));assert.ok(preview.length<bytes.length);
   const metadata=await sharp(preview).metadata();assert.ok(metadata.width<=480&&metadata.height<=480);
   assert.deepEqual(await fs.readFile(path.join(root,'images',name)),bytes);
  }
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
